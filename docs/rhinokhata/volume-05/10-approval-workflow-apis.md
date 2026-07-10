# Chapter 10: Approval & Workflow APIs

> **Volume 5:** API Documentation  
> **Chapter:** 10 of 20  
> **Est. Pages:** 20  
> **Status:** ✅ Complete  
> **Last updated:** 2026-07-03

---

## 1. Workflow Definitions

### GET /api/v1/workflows

List configured workflows per document type.

```json
{
  "data": [
    {
      "id": "wf-001",
      "name": "Purchase Order Approval",
      "targetModel": "purchase_order",
      "isActive": true,
      "steps": [
        { "stepOrder": 1, "name": "Manager Approval", "approverType": "manager", "approverId": null },
        { "stepOrder": 2, "name": "Finance Approval", "approverType": "role", "approverId": "role-finance", "condition": { "field": "total", "operator": "gte", "value": 100000 } }
      ]
    }
  ]
}
```

### POST /api/v1/workflows

Create a workflow definition.

```json
{
  "name": "Sales Order Approval",
  "targetModel": "sales_order",
  "steps": [
    { "stepOrder": 1, "name": "Sales Manager", "approverType": "role", "approverId": "role-sales-mgr", "deadlineHours": 24 },
    { "stepOrder": 2, "name": "Director", "approverType": "role", "approverId": "role-director", "deadlineHours": 48, "condition": { "field": "total", "operator": "gte", "value": 500000 } }
  ]
}
```

---

## 2. Approval Actions

### GET /api/v1/approvals/pending

List pending approvals for current user.

```json
{
  "data": [
    {
      "id": "app-001",
      "workflowName": "Purchase Order Approval",
      "documentType": "purchase_order",
      "documentId": "PO-2026-0055",
      "documentSummary": "Hari Steels — ₹3,27,700",
      "stepName": "Manager Approval",
      "submittedBy": "usr-002",
      "submittedAt": "2026-07-15T10:30:00Z",
      "deadline": "2026-07-16T10:30:00Z",
      "isOverdue": false
    }
  ]
}
```

### POST /api/v1/approvals/{approvalId}/approve

```json
{
  "comment": "Approved. Budget available."
}
```

### POST /api/v1/approvals/{approvalId}/reject

```json
{
  "comment": "Exceeds department budget. Please reduce quantity."
}
```

### POST /api/v1/approvals/{approvalId}/send-back

Return to previous step with comments.

---

## 3. My Requests

### GET /api/v1/approvals/my-requests

Documents I submitted for approval.

```json
{
  "data": [
    {
      "documentType": "purchase_order",
      "documentId": "PO-2026-0055",
      "status": "pending",
      "currentStep": "Manager Approval",
      "submittedAt": "2026-07-15T10:30:00Z",
      "history": [
        { "step": "Submitted", "action": "submit", "by": "usr-002", "at": "2026-07-15T10:30:00Z" }
      ]
    }
  ]
}
```

---

*End of Chapter 10: Approval & Workflow APIs*
