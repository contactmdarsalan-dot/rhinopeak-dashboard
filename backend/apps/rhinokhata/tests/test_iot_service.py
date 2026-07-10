"""
Tests for iot_service.py — Machine registration, sensor data ingestion, production counters, dashboard
"""
from __future__ import annotations
import uuid
from django.test import SimpleTestCase, override_settings
from apps.rhinokhata.data.mongo import collection, ensure_indexes, mongo_client
from apps.rhinokhata.services.iot_service import (
    register_machine, list_machines, get_machine, update_machine, delete_machine,
    ingest_sensor_data, get_machine_readings,
    record_production_counter, list_production_counters,
    get_iot_dashboard,
)


def _seed_ws():
    wid = f'ws-{uuid.uuid4().hex[:12]}'
    collection('workspaces').insert_one({'workspaceId': wid, 'name': 'Test WS'})
    return wid


class IotServiceTestCase(SimpleTestCase):
    maxDiff = None

    @classmethod
    def setUpClass(cls):
        cls.mongo_database_name = f'rhinokhata_test_iot_{uuid.uuid4().hex}'
        cls.settings_override = override_settings(MONGO_DB_NAME=cls.mongo_database_name)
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
        self.wid = _seed_ws()

    def _machine_body(self, overrides=None):
        body = {
            'name': 'CNC Machine 1',
            'machineCode': 'CNC-001',
            'workCenterId': 'wc-001',
            'workCenterName': 'Machining Center',
            'type': 'CNC',
            'manufacturer': 'HAAS',
            'model': 'VF-2',
            'serialNumber': 'SN-12345',
            'installationDate': '2025-01-15',
            'status': 'Active',
            'specifications': {'spindleSpeed': 12000, 'power': 30},
            'sensors': [{'sensorId': 'temp-01', 'name': 'Spindle Temp', 'unit': 'C'}],
            'connectionType': 'MQTT',
            'connectionEndpoint': 'mqtt://broker:1883',
            'apiKey': 'key-12345',
        }
        if overrides:
            body.update(overrides)
        return body

    def _sensor_data_body(self, machine_id, overrides=None):
        body = {
            'machineId': machine_id,
            'readings': [
                {'sensorId': 'temp-01', 'value': 45.2, 'unit': 'C', 'timestamp': '2026-06-01T10:00:00Z'},
                {'sensorId': 'vib-01', 'value': 0.5, 'unit': 'mm/s', 'timestamp': '2026-06-01T10:00:00Z'},
            ],
        }
        if overrides:
            body.update(overrides)
        return body

    def _counter_body(self, machine_id, overrides=None):
        body = {
            'machineId': machine_id,
            'goodCount': 100,
            'rejectCount': 5,
            'runTimeMinutes': 480,
            'downtimeMinutes': 30,
            'timestamp': '2026-06-01T10:00:00Z',
            'shift': 'Day',
            'operator': 'Operator A',
        }
        if overrides:
            body.update(overrides)
        return body

    # ─── Machine Registration CRUD ──────────────────────────────────────

    def test_register_machine(self):
        result = register_machine(self.wid, self._machine_body())
        self.assertIn('machine', result)
        machine = result['machine']
        self.assertEqual(machine['name'], 'CNC Machine 1')
        self.assertEqual(machine['machineCode'], 'CNC-001')
        self.assertEqual(machine['status'], 'Active')
        self.assertIn('id', machine)

    def test_list_machines_empty(self):
        result = list_machines(self.wid)
        self.assertEqual(result['total'], 0)
        self.assertEqual(result['machines'], [])

    def test_list_machines_with_data(self):
        register_machine(self.wid, self._machine_body())
        result = list_machines(self.wid)
        self.assertEqual(result['total'], 1)
        self.assertEqual(len(result['machines']), 1)
        self.assertEqual(result['machines'][0]['name'], 'CNC Machine 1')

    def test_list_machines_filter_by_work_center(self):
        register_machine(self.wid, self._machine_body())
        register_machine(self.wid, self._machine_body({'machineCode': 'CNC-002', 'workCenterId': 'wc-002'}))
        result = list_machines(self.wid, work_center_id='wc-001')
        self.assertEqual(result['total'], 1)

    def test_get_machine(self):
        created = register_machine(self.wid, self._machine_body())
        machine_id = created['machine']['id']
        result = get_machine(self.wid, machine_id)
        self.assertEqual(result['id'], machine_id)
        self.assertEqual(result['name'], 'CNC Machine 1')

    def test_get_machine_not_found(self):
        result = get_machine(self.wid, 'nonexistent')
        self.assertIn('error', result)

    def test_update_machine(self):
        created = register_machine(self.wid, self._machine_body())
        machine_id = created['machine']['id']
        result = update_machine(self.wid, machine_id, {'name': 'Updated CNC', 'status': 'Idle'})
        self.assertEqual(result['machine']['name'], 'Updated CNC')
        self.assertEqual(result['machine']['status'], 'Idle')

    def test_update_machine_not_found(self):
        result = update_machine(self.wid, 'nonexistent', {'name': 'Nope'})
        self.assertIn('error', result)

    def test_delete_machine(self):
        created = register_machine(self.wid, self._machine_body())
        machine_id = created['machine']['id']
        result = delete_machine(self.wid, machine_id)
        self.assertEqual(result['ok'], True)
        result2 = get_machine(self.wid, machine_id)
        self.assertIn('error', result2)

    # ─── Sensor Data Ingestion ──────────────────────────────────────────

    def test_ingest_sensor_data(self):
        created = register_machine(self.wid, self._machine_body())
        machine_id = created['machine']['id']
        result = ingest_sensor_data(self.wid, self._sensor_data_body(machine_id))
        self.assertEqual(result['readingsStored'], 2)
        self.assertEqual(result['machineId'], machine_id)

    def test_ingest_sensor_data_missing_fields(self):
        result = ingest_sensor_data(self.wid, {})
        self.assertIn('error', result)

    def test_ingest_sensor_data_no_readings(self):
        result = ingest_sensor_data(self.wid, {'machineId': 'm-001', 'readings': []})
        self.assertIn('error', result)

    def test_get_machine_readings(self):
        created = register_machine(self.wid, self._machine_body())
        machine_id = created['machine']['id']
        ingest_sensor_data(self.wid, self._sensor_data_body(machine_id))
        result = get_machine_readings(self.wid, machine_id)
        self.assertEqual(len(result['readings']), 2)

    def test_get_machine_readings_filter_by_sensor(self):
        created = register_machine(self.wid, self._machine_body())
        machine_id = created['machine']['id']
        ingest_sensor_data(self.wid, self._sensor_data_body(machine_id))
        result = get_machine_readings(self.wid, machine_id, sensor_id='temp-01')
        self.assertEqual(len(result['readings']), 1)
        self.assertEqual(result['readings'][0]['sensorId'], 'temp-01')

    def test_get_machine_readings_empty(self):
        result = get_machine_readings(self.wid, 'nonexistent')
        self.assertEqual(result['readings'], [])

    def test_ingest_updates_machine_last_reading(self):
        created = register_machine(self.wid, self._machine_body())
        machine_id = created['machine']['id']
        ingest_sensor_data(self.wid, self._sensor_data_body(machine_id))
        machine = get_machine(self.wid, machine_id)
        self.assertIn('lastReadingAt', machine)
        self.assertIn('lastValue', machine)

    # ─── Production Counters ────────────────────────────────────────────

    def test_record_production_counter(self):
        created = register_machine(self.wid, self._machine_body())
        machine_id = created['machine']['id']
        result = record_production_counter(self.wid, self._counter_body(machine_id))
        self.assertIn('counter', result)
        counter = result['counter']
        self.assertEqual(counter['goodCount'], 100)
        self.assertEqual(counter['rejectCount'], 5)
        self.assertEqual(counter['totalCount'], 105)

    def test_list_production_counters_empty(self):
        result = list_production_counters(self.wid)
        self.assertEqual(result['total'], 0)

    def test_list_production_counters_with_data(self):
        created = register_machine(self.wid, self._machine_body())
        machine_id = created['machine']['id']
        record_production_counter(self.wid, self._counter_body(machine_id))
        result = list_production_counters(self.wid)
        self.assertEqual(result['total'], 1)
        self.assertEqual(len(result['counters']), 1)

    def test_list_production_counters_filter_by_machine(self):
        m1 = register_machine(self.wid, self._machine_body())
        m2 = register_machine(self.wid, self._machine_body({'machineCode': 'CNC-002'}))
        record_production_counter(self.wid, self._counter_body(m1['machine']['id']))
        record_production_counter(self.wid, self._counter_body(m2['machine']['id']))
        result = list_production_counters(self.wid, machine_id=m1['machine']['id'])
        self.assertEqual(result['total'], 1)

    def test_record_counter_zero_values(self):
        created = register_machine(self.wid, self._machine_body())
        machine_id = created['machine']['id']
        result = record_production_counter(self.wid, self._counter_body(machine_id, {'goodCount': 0, 'rejectCount': 0}))
        self.assertEqual(result['counter']['totalCount'], 0)

    # ─── IoT Dashboard ──────────────────────────────────────────────────

    def test_iot_dashboard_empty(self):
        result = get_iot_dashboard(self.wid)
        self.assertEqual(result['totalMachines'], 0)
        self.assertEqual(result['totalGoodCount'], 0)
        self.assertEqual(result['totalRejectCount'], 0)
        self.assertEqual(result['yieldPercent'], 100)

    def test_iot_dashboard_with_machines(self):
        register_machine(self.wid, self._machine_body())
        register_machine(self.wid, self._machine_body({'machineCode': 'CNC-002', 'status': 'Idle'}))
        result = get_iot_dashboard(self.wid)
        self.assertEqual(result['totalMachines'], 2)
        self.assertEqual(result['activeMachines'], 1)
        self.assertEqual(result['idleMachines'], 1)
        self.assertEqual(result['downMachines'], 0)

    def test_iot_dashboard_with_counters(self):
        created = register_machine(self.wid, self._machine_body())
        machine_id = created['machine']['id']
        record_production_counter(self.wid, self._counter_body(machine_id))
        record_production_counter(self.wid, self._counter_body(machine_id, {'goodCount': 50, 'rejectCount': 2}))
        result = get_iot_dashboard(self.wid)
        self.assertEqual(result['totalGoodCount'], 150)
        self.assertEqual(result['totalRejectCount'], 7)
        self.assertGreater(result['totalRunMinutes'], 0)
        self.assertAlmostEqual(result['yieldPercent'], 95.5, places=1)
