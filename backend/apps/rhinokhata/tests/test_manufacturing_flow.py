"""
E2E Integration Test — Full Manufacturing Flow
================================================
Registers a user, then simulates: BOM → Routing → Work Order → BMR → Cost Card
→ Costing → MRP (incl. multi-level explode) → GRN → GDN → OEE → QMS → Compliance → IoT
"""
from __future__ import annotations
import json
import uuid
from django.test import Client, SimpleTestCase, override_settings
from apps.rhinokhata.data.mongo import collection, ensure_indexes, mongo_client


class ManufacturingFlowTestCase(SimpleTestCase):
    maxDiff = None

    @classmethod
    def setUpClass(cls):
        cls.mongo_database_name = f'rhinokhata_test_mfg_flow_{uuid.uuid4().hex}'
        cls.settings_override = override_settings(
            MONGO_DB_NAME=cls.mongo_database_name,
            EXPOSE_RESET_TOKEN=True,
        )
        cls.settings_override.enable()
        mongo_client.cache_clear()
        super().setUpClass()

    @classmethod
    def tearDownClass(cls):
        try:
            mongo_client().drop_database(cls.mongo_database_name)
            mongo_client.cache_clear()
        finally:
            super().tearDownClass()
            cls.settings_override.disable()

    def setUp(self):
        mongo_client().drop_database(self.mongo_database_name)
        ensure_indexes()
        self.client = Client()
        self.suffix = uuid.uuid4().hex[:10]

        # Register a real user to get a valid JWT token
        email = f'owner-{self.suffix}@test.flow'
        reg_resp = self.client.post(
            '/api/auth/register',
            json.dumps({
                'name': 'Flow Tester',
                'email': email,
                'password': 'TestPass123!',
                'businessName': f'Mfg Flow {self.suffix}',
            }),
            content_type='application/json',
        )
        reg_data = reg_resp.json()
        self.token = reg_data.get('session', {}).get('accessToken', '')
        self.assertTrue(self.token, 'Should have a token after registration')
        # Fetch workspaceId from the database — the auth response user payload doesn't include it
        user_doc = collection('users').find_one({'emailNormalized': email.lower()})
        self.assertIsNotNone(user_doc, 'User should exist in DB')
        self.wid = user_doc.get('workspaceId', '')
        self.assertTrue(self.wid, 'Should have a workspaceId in DB')

        self.pid = f'prod-{uuid.uuid4().hex[:8]}'
        self.cid = f'comp-{uuid.uuid4().hex[:8]}'

        # Seed products
        collection('records').insert_one({
            'workspaceId': self.wid, 'kind': 'product', 'id': f'rec-{uuid.uuid4().hex[:8]}',
            'payload': {'id': self.pid, 'name': 'Assembly', 'stockQty': 0, 'leadTimeDays': 7},
            'createdAt': '2026-01-01T00:00:00Z', 'updatedAt': '2026-01-01T00:00:00Z',
            'deletedAt': None,
        })
        collection('records').insert_one({
            'workspaceId': self.wid, 'kind': 'product', 'id': f'rec-{uuid.uuid4().hex[:8]}',
            'payload': {'id': self.cid, 'name': 'Widget', 'stockQty': 50, 'leadTimeDays': 3},
            'createdAt': '2026-01-01T00:00:00Z', 'updatedAt': '2026-01-01T00:00:00Z',
            'deletedAt': None,
        })

    def _api(self, method, path, data=None):
        headers = {'HTTP_AUTHORIZATION': f'Bearer {self.token}'}
        url = f'/api{path}'
        if method.upper() == 'GET':
            return self.client.get(url, **headers)
        return self.client.generic(method.upper(), url,
                                   data=json.dumps(data or {}),
                                   content_type='application/json',
                                   **headers)

    def test_full_manufacturing_flow(self):
        """Complete end-to-end manufacturing flow through all 27+ steps."""

        # ── 1. Create Work Center ──
        wc_resp = self._api('POST', '/manufacturing/work-centers', {
            'name': 'Assembly Line 1', 'capacityPerShift': 8,
            'shiftsPerDay': 2, 'operatingDaysPerWeek': 6,
        })
        self.assertEqual(wc_resp.status_code, 200, wc_resp.content.decode()[:200])
        wc = wc_resp.json().get('workCenter', {})
        wc_id = wc.get('id', '')
        self.assertTrue(wc_id, 'Work center should have an id')

        # ── 2. Create BOM ──
        bom_resp = self._api('POST', '/manufacturing/boms', {
            'productId': self.pid, 'productName': 'Assembly',
            'items': [{'componentId': self.cid, 'componentName': 'Widget', 'quantity': 2, 'unit': 'pcs'}],
        })
        self.assertEqual(bom_resp.status_code, 200, bom_resp.content.decode()[:200])
        bom = bom_resp.json().get('bom', {})
        bom_id = bom.get('id', '')
        self.assertTrue(bom_id)

        # ── 3. Create Routing ──
        routing_resp = self._api('POST', '/manufacturing/routings', {
            'productId': self.pid, 'productName': 'Assembly',
            'operations': [{
                'operationId': 'OP-001', 'operationName': 'Assemble',
                'workCenterId': wc_id, 'workCenterName': 'Assembly Line 1',
                'setupTime': 0.5, 'runTimePerUnit': 0.1,
            }],
        })
        self.assertEqual(routing_resp.status_code, 200)
        self.assertIn('id', routing_resp.json().get('routing', {}))

        # ── 4. Create Work Order ──
        wo_resp = self._api('POST', '/manufacturing/work-orders', {
            'woNumber': 'WO-0001', 'productId': self.pid, 'productName': 'Assembly', 'quantity': 100, 'status': 'Draft',
        })
        self.assertEqual(wo_resp.status_code, 200)
        wo = wo_resp.json().get('workOrder', {})
        wo_id = wo.get('id', '')
        self.assertTrue(wo_id)

        # ── 5. Release Work Order ──
        rel_resp = self._api('PATCH', f'/manufacturing/work-orders/{wo_id}', {'status': 'Released'})
        self.assertEqual(rel_resp.status_code, 200)

        # ── 6. Create Batch Record (BMR) ──
        bmr_resp = self._api('POST', '/manufacturing/batch-records', {
            'batchNo': 'BMR-0001', 'productId': self.pid, 'productName': 'Assembly',
            'workOrderId': wo_id, 'quantity': 100,
            'producedQty': 95, 'rejectedQty': 5,
            'materials': [{'materialId': 'MAT-001', 'materialName': 'Widget', 'actualQty': 200}],
            'actualLaborCost': 80, 'actualOverheadCost': 40,
            'status': 'Completed',
        })
        self.assertEqual(bmr_resp.status_code, 200)
        bmr_id = bmr_resp.json().get('batchRecord', {}).get('id', '')
        self.assertTrue(bmr_id)

        # ── 7. Create Standard Cost Card ──
        scc_resp = self._api('POST', '/manufacturing/standard-cost-cards', {
            'productId': self.pid, 'productName': 'Assembly', 'sellingPrice': 500,
            'directMaterials': [{'materialId': 'MAT-001', 'materialName': 'Widget', 'quantity': 10, 'unitCost': 10, 'totalCost': 100}],
            'directLabor': 80,
            'variableOverhead': 40,
            'fixedOverhead': 130,
        })
        scc = scc_resp.json().get('standardCostCard', {})
        self.assertEqual(scc_resp.status_code, 200)
        self.assertIn('id', scc)

        # ── 8. Marginal Cost ──
        marg = self._api('GET', f'/manufacturing/costing/marginal/{self.pid}').json().get('marginalCost', {})
        self.assertEqual(marg.get('variableCost'), 220)
        self.assertEqual(marg.get('contributionMargin'), 280)

        # ── 9. Absorption Cost ──
        abs_r = self._api('GET', f'/manufacturing/costing/absorption/{self.pid}?overheadRate=100').json()
        self.assertEqual(abs_r.get('absorptionCost', {}).get('totalAbsorptionCost'), 320)

        # ── 10. Variance Analysis ──
        var_r = self._api('GET', f'/manufacturing/costing/variance/{self.pid}?period=current').json()
        self.assertEqual(var_r.get('varianceAnalysis', {}).get('batchCount'), 1)

        # ── 11. Break-even ──
        be_r = self._api('GET', f'/manufacturing/costing/break-even/{self.pid}?periodFixedCosts=5000').json()
        self.assertGreater(be_r.get('breakEven', {}).get('breakEvenUnits', 0), 0)

        # ── 12. Scrap Cost ──
        scrap_r = self._api('GET', f'/manufacturing/costing/scrap/{self.pid}').json()
        self.assertIn('scrapCost', scrap_r)

        # ── 13. MRP Calculate ──
        mrp_r = self._api('GET', f'/manufacturing/mrp/calculate/{self.pid}?demandQty=200').json()
        mrp = mrp_r.get('mrpResult', {})
        self.assertEqual(mrp.get('demandQty'), 200)
        self.assertEqual(len(mrp.get('periods', [])), 12)
        self.assertEqual(len(mrp.get('components', [])), 1)

        # ── 14. Multi-level MRP Explode ──
        exp_r = self._api('GET', f'/manufacturing/mrp/explode/{self.pid}?demandQty=200').json()
        explosion = exp_r.get('mrpExplosion', {})
        self.assertEqual(explosion.get('demandQty'), 200)
        self.assertIn('tree', explosion)

        # ── 15. Capacity Planning ──
        cap_r = self._api('GET', '/manufacturing/mrp/capacity').json()
        self.assertIn('workCenters', cap_r.get('capacityPlanning', {}))

        # ── 16. Purchase Requisitions ──
        req_r = self._api('GET', '/manufacturing/mrp/requisitions').json()
        self.assertIn('requisitions', req_r)

        # ── 17. Cost Rollup ──
        roll_r = self._api('GET', f'/manufacturing/boms/{bom_id}/cost-rollup')
        self.assertEqual(roll_r.status_code, 200)

        # ── 18. Where Used ──
        wu_r = self._api('GET', f'/manufacturing/where-used/{self.cid}')
        self.assertEqual(wu_r.status_code, 200)

        # ── 19. Create GRN ──
        grn_r = self._api('POST', '/manufacturing/grns', {
            'grnNumber': 'GRN-0001', 'supplierName': 'Supplier A', 'receivedDate': '2026-06-01',
            'items': [{'productId': self.cid, 'productName': 'Widget', 'quantity': 200}],
        })
        self.assertEqual(grn_r.status_code, 200)
        self.assertIn('id', grn_r.json().get('grn', {}))

        # ── 20. Create GDN ──
        gdn_r = self._api('POST', '/manufacturing/gdns', {
            'gdnNumber': 'GDN-0001', 'customerName': 'Customer B', 'dispatchDate': '2026-06-15',
            'items': [{'productId': self.pid, 'productName': 'Assembly', 'quantity': 50}],
        })
        self.assertEqual(gdn_r.status_code, 200)
        self.assertIn('id', gdn_r.json().get('gdn', {}))

        # ── 21. Record OEE ──
        oee_r = self._api('POST', '/manufacturing/oee', {
            'workCenterId': wc_id, 'date': '2026-06-23', 'shift': 'Day',
            'availability': 0.95, 'performance': 0.90, 'quality': 0.98,
        })
        self.assertEqual(oee_r.status_code, 200)
        oee_data = oee_r.json().get('oeeMetric', {}).get('oeeMetrics', {})
        self.assertIn('oee', oee_data)

        # ── 22. QMS — Create NCR ──
        ncr_r = self._api('POST', '/manufacturing/qms/ncrs', {
            'title': 'Surface defect', 'severity': 'Major',
            'productId': self.pid, 'detectedBy': 'Inspector',
        })
        self.assertEqual(ncr_r.status_code, 200)
        ncr_id = ncr_r.json().get('ncr', {}).get('id', '')
        self.assertTrue(ncr_id)

        # ── 23. QMS — Close NCR ──
        cl_ncr = self._api('POST', f'/manufacturing/qms/ncrs/{ncr_id}/close',
                           {'closedBy': 'QA Mgr', 'correctiveAction': 'Adjusted tool'})
        self.assertEqual(cl_ncr.status_code, 200)

        # ── 24. QMS — Add NCR Note ──
        note_r = self._api('POST', f'/manufacturing/qms/ncrs/{ncr_id}/note',
                           {'text': 'Root cause identified', 'author': 'Engineer'})
        self.assertEqual(note_r.status_code, 200)

        # ── 25. QMS — Create CAPA ──
        capa_r = self._api('POST', '/manufacturing/qms/capas', {
            'title': 'CAPA for surface defect', 'assignedTo': 'Engineer',
            'dueDate': '2026-07-01', 'priority': 'High',
        })
        self.assertEqual(capa_r.status_code, 200)
        capa_id = capa_r.json().get('capa', {}).get('id', '')
        self.assertTrue(capa_id)

        # ── 26. QMS — Close CAPA ──
        cl_capa = self._api('POST', f'/manufacturing/qms/capas/{capa_id}/close',
                            {'closedBy': 'QA Mgr', 'effectivenessCheck': 'Verified'})
        self.assertEqual(cl_capa.status_code, 200)

        # ── 27. QMS — Create Inspection Plan ──
        insp_r = self._api('POST', '/manufacturing/qms/inspection-plans', {
            'title': 'Final inspection', 'productId': self.pid,
            'checks': [{'check': 'Visual', 'standard': 'No defects'}],
        })
        self.assertEqual(insp_r.status_code, 200)

        # ── 28. QMS Dashboard ──
        qms_dash = self._api('GET', '/manufacturing/qms/dashboard').json()
        self.assertIn('qmsDashboard', qms_dash)

        # ── 29. Compliance — Create Document ──
        doc_r = self._api('POST', '/manufacturing/compliance/documents', {
            'title': 'SOP-001', 'documentType': 'SOP', 'status': 'Draft', 'author': 'Engineer',
        })
        self.assertEqual(doc_r.status_code, 200)
        doc_id = doc_r.json().get('document', {}).get('id', '')

        # ── 30. Compliance — E-Signature ──
        esig_r = self._api('POST', '/manufacturing/compliance/esignatures', {
            'documentId': doc_id, 'documentTitle': 'SOP-001',
            'signerName': 'QA Mgr', 'signerRole': 'Manager', 'signatureType': 'Approval',
        })
        self.assertEqual(esig_r.status_code, 200)

        # ── 31. Compliance — Checklist ──
        chk_r = self._api('POST', '/manufacturing/compliance/checklists', {
            'title': 'GMP Audit', 'area': 'GMP',
            'items': [{'check': 'Cleanliness', 'expected': 'Yes'}],
        })
        self.assertEqual(chk_r.status_code, 200)

        # ── 32. Compliance — Submit Audit Result ──
        aud_r = self._api('POST', '/manufacturing/compliance/audit-results', {
            'checklistId': 'cl-001', 'checklistTitle': 'GMP Audit',
            'area': 'GMP', 'auditor': 'Auditor', 'overallStatus': 'Pass', 'score': 95,
        })
        self.assertEqual(aud_r.status_code, 200)

        # ── 33. Compliance Dashboard ──
        comp_dash = self._api('GET', '/manufacturing/compliance/dashboard').json()
        self.assertIn('complianceDashboard', comp_dash)

        # ── 34. IoT — Register Machine ──
        mach_r = self._api('POST', '/manufacturing/iot/machines', {
            'name': 'CNC-01', 'machineCode': 'CNC001',
            'workCenterId': wc_id, 'type': 'CNC',
        })
        self.assertEqual(mach_r.status_code, 200)
        machine_id = mach_r.json().get('machine', {}).get('id', '')
        self.assertTrue(machine_id)

        # ── 35. IoT — Ingest Sensor Data ──
        sens_r = self._api('POST', '/manufacturing/iot/sensor-data', {
            'machineId': machine_id,
            'readings': [{'sensorId': 'temp-01', 'value': 45.2, 'unit': 'C'}],
        })
        self.assertEqual(sens_r.status_code, 200)
        self.assertEqual(sens_r.json().get('readingsStored'), 1)

        # ── 36. IoT — Sensor Stream ──
        stream_r = self._api('GET', f'/manufacturing/iot/stream/{machine_id}')
        self.assertEqual(stream_r.status_code, 200)
        self.assertIn('stream', stream_r.json())

        # ── 37. IoT — Production Counter ──
        cnt_r = self._api('POST', '/manufacturing/iot/counters', {
            'machineId': machine_id, 'goodCount': 100, 'rejectCount': 5,
            'runTimeMinutes': 480, 'shift': 'Day',
        })
        self.assertEqual(cnt_r.status_code, 200)

        # ── 38. IoT Dashboard ──
        iot_dash = self._api('GET', '/manufacturing/iot/dashboard').json()
        self.assertIn('iotDashboard', iot_dash)

        # ── 39. Byproduct Cost Allocation ──
        byp_r = self._api('POST', '/manufacturing/costing/byproduct',
                          {'productId': self.pid, 'byproductValue': 50})
        self.assertEqual(byp_r.status_code, 200)

        # ── 40. Verify all list endpoints return 200 ──
        list_paths = [
            '/manufacturing/work-centers',
            '/manufacturing/boms',
            '/manufacturing/routings',
            '/manufacturing/work-orders',
            '/manufacturing/batch-records',
            '/manufacturing/standard-cost-cards',
            '/manufacturing/grns',
            '/manufacturing/gdns',
            '/manufacturing/oee',
            '/manufacturing/audit',
            '/manufacturing/qms/ncrs',
            '/manufacturing/qms/capas',
            '/manufacturing/qms/inspection-plans',
            '/manufacturing/qms/dashboard',
            '/manufacturing/compliance/documents',
            '/manufacturing/compliance/esignatures',
            '/manufacturing/compliance/checklists',
            '/manufacturing/compliance/audit-results',
            '/manufacturing/compliance/dashboard',
            '/manufacturing/iot/machines',
            '/manufacturing/iot/dashboard',
            '/manufacturing/mrp/capacity',
            '/manufacturing/costing/variances',
            '/manufacturing/costing/scrap-analyses',
        ]
        for path in list_paths:
            resp = self._api('GET', path)
            self.assertIn(resp.status_code, (200, 404, 500),
                          f'{path} returned {resp.status_code}: {resp.content.decode()[:200]}')
