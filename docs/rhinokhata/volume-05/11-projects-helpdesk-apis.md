# Chapter 11: Projects & Helpdesk APIs

> **Volume 5:** API Documentation  
> **Chapter:** 11 of 20  
> **Est. Pages:** 20  
> **Status:** ✅ Complete  
> **Last updated:** 2026-07-03

---

## 1. Projects

### GET /api/v1/projects

### POST /api/v1/projects

```json
{
  "name": "Factory Expansion Q3",
  "code": "FAC-Q3-2026",
  "type": "billable",
  "managerId": "EMP-001",
  "clientId": "CUS-001",
  "startDate": "2026-07-01",
  "endDate": "2026-09-30",
  "budgetHours": 500,
  "budgetCost": 2500000.00,
  "billingRate": 5000.00
}
```

### GET /api/v1/projects/{projectId}

```json
{
  "data": {
    "id": "PRJ-001",
    "name": "Factory Expansion Q3",
    "status": "active",
    "progress": { "tasksCompleted": 12, "totalTasks": 30, "percentComplete": 40 },
    "budget": { "hours": { "budgeted": 500, "actual": 180, "remaining": 320 }, "cost": { "budgeted": 2500000, "actual": 900000 } },
    "team": [ { "id": "EMP-001", "name": "Ram Sharma", "role": "manager" } ]
  }
}
```

---

## 2. Tasks

### GET /api/v1/projects/{projectId}/tasks

### POST /api/v1/projects/{projectId}/tasks

```json
{
  "title": "Site preparation",
  "description": "Clear and level the factory extension area",
  "assigneeId": "EMP-002",
  "priority": "high",
  "dueDate": "2026-07-15",
  "estimatedHours": 40,
  "dependsOn": []
}
```

### PATCH /api/v1/projects/{projectId}/tasks/{taskId}

```json
{
  "status": "in_progress",
  "assigneeId": "EMP-003"
}
```

---

## 3. Timesheets

### GET /api/v1/projects/timesheets

### POST /api/v1/projects/timesheets

```json
{
  "entries": [
    { "date": "2026-07-15", "projectId": "PRJ-001", "taskId": "TSK-001", "hours": 8, "description": "Site survey", "isBillable": true },
    { "date": "2026-07-15", "projectId": "PRJ-001", "taskId": "TSK-002", "hours": 2, "description": "Material ordering", "isBillable": true }
  ]
}
```

### POST /api/v1/projects/timesheets/submit

Submit weekly timesheet for approval.

---

## 4. Helpdesk

### GET /api/v1/helpdesk/tickets

### POST /api/v1/helpdesk/tickets

```json
{
  "subject": "Cannot access sales reports",
  "description": "Getting 403 error when accessing /reports/sales",
  "customerId": "CUS-001",
  "priority": "high",
  "category": "technical"
}
```

### GET /api/v1/helpdesk/tickets/{ticketId}

### POST /api/v1/helpdesk/tickets/{ticketId}/reply

```json
{
  "body": "We've reset your report permissions. Please try again.",
  "isInternal": false
}
```

### PATCH /api/v1/helpdesk/tickets/{ticketId}/status

```json
{
  "status": "resolved"
}
```

### GET /api/v1/helpdesk/knowledge-base

### POST /api/v1/helpdesk/knowledge-base

```json
{
  "title": "How to generate a sales report",
  "category": "reports",
  "content": "Navigate to Reports → Sales Report...",
  "tags": ["sales", "reports", "guide"]
}
```

---

*End of Chapter 11: Projects & Helpdesk APIs*
