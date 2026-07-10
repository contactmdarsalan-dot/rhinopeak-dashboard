# Chapter 08: HR, Payroll & Fixed Assets APIs

> **Volume 5:** API Documentation  
> **Chapter:** 08 of 20  
> **Est. Pages:** 25  
> **Status:** ✅ Complete  
> **Last updated:** 2026-07-03

---

## 1. Employees

### GET /api/v1/hr/employees

### POST /api/v1/hr/employees

```json
{
  "employeeCode": "EMP-001",
  "firstName": "Ram",
  "lastName": "Sharma",
  "email": "ram.sharma@company.com",
  "phone": "9841234567",
  "departmentId": "DEPT-001",
  "designationId": "DESIG-001",
  "grade": "G3",
  "reportingManagerId": "EMP-000",
  "employmentType": "permanent",
  "joiningDate": "2026-01-15",
  "workLocation": "Factory"
}
```

### GET /api/v1/hr/employees/{employeeId}

### PATCH /api/v1/hr/employees/{employeeId}

---

## 2. Departments

### GET /api/v1/hr/departments

### POST /api/v1/hr/departments

```json
{
  "name": "Production",
  "code": "PROD",
  "headId": "EMP-001",
  "parentDepartmentId": null
}
```

### GET /api/v1/hr/org-chart

Returns hierarchical organization structure.

---

## 3. Payroll

### GET /api/v1/payroll/pay-structures

### POST /api/v1/payroll/pay-structures

```json
{
  "name": "Standard Monthly",
  "components": [
    { "name": "Basic", "type": "earning", "calculationType": "fixed", "calculationValue": 30000 },
    { "name": "DA", "type": "earning", "calculationType": "percentOfBasic", "calculationValue": 15 },
    { "name": "HRA", "type": "earning", "calculationType": "percentOfBasic", "calculationValue": 10 },
    { "name": "EPF", "type": "deduction", "calculationType": "percentOfBasic", "calculationValue": 10 },
    { "name": "SSF", "type": "deduction", "calculationType": "percentOfBasic", "calculationValue": 1 },
    { "name": "CIT", "type": "deduction", "calculationType": "fixed", "calculationValue": 1000 }
  ]
}
```

### POST /api/v1/payroll/employee-pay

Assign pay structure to employee.

```json
{
  "employeeId": "EMP-001",
  "payStructureId": "PS-001",
  "effectiveFrom": "2026-01-01"
}
```

### POST /api/v1/payroll/runs

Trigger payroll run (async).

```json
{
  "periodYear": 2081,
  "periodMonth": 3,
  "payGroup": "monthly"
}
```

### GET /api/v1/payroll/runs/{runId}/payslips

Get all payslips for a payroll run.

```json
{
  "data": [
    {
      "employeeId": "EMP-001",
      "employeeName": "Ram Sharma",
      "grossPay": 50000.00,
      "deductions": [
        { "component": "EPF", "amount": 3500.00 },
        { "component": "SSF", "amount": 300.00 },
        { "component": "CIT", "amount": 1000.00 },
        { "component": "TDS", "amount": 2000.00 }
      ],
      "totalDeductions": 9800.00,
      "netPay": 40200.00
    }
  ]
}
```

### POST /api/v1/payroll/runs/{runId}/approve

Approve payroll run. Posts journal entries.

### GET /api/v1/payroll/runs/{runId}/bank-file

Generate bank transfer file (NEFT/ACH format).

---

## 4. Leave & Attendance

### POST /api/v1/attendance/clock-in

```json
{
  "latitude": 27.7172,
  "longitude": 85.3240,
  "deviceId": "device-001"
}
```

### POST /api/v1/attendance/clock-out

### GET /api/v1/attendance/register

**Query Parameters:** `?date=2026-07-15&departmentId=DEPT-001`

### GET /api/v1/attendance/my-attendance

### POST /api/v1/leave/request

```json
{
  "leaveTypeId": "LT-001",
  "startDate": "2026-07-20",
  "endDate": "2026-07-22",
  "reason": "Medical appointment"
}
```

### GET /api/v1/leave/balance

### GET /api/v1/leave/approvals

### POST /api/v1/leave/requests/{requestId}/approve

### POST /api/v1/leave/requests/{requestId}/reject

---

## 5. Fixed Assets

### GET /api/v1/fixed-assets/assets

### POST /api/v1/fixed-assets/assets

```json
{
  "name": "CNC Machine X-200",
  "code": "FA-CNC-001",
  "category": "machinery",
  "acquisitionDate": "2026-01-15",
  "originalCost": 500000.00,
  "salvageValue": 50000.00,
  "usefulLife": 5,
  "depreciationMethod": "straight_line",
  "location": "Factory Floor A",
  "custodian": "EMP-001",
  "glAssetAccount": "ACC-1510",
  "glDepreciationAccount": "ACC-6110",
  "glAccumDepAccount": "ACC-1520"
}
```

### GET /api/v1/fixed-assets/assets/{assetId}/depreciation-schedule

```json
{
  "data": [
    { "year": 1, "depreciation": 90000.00, "nbvStart": 500000.00, "nbvEnd": 410000.00 },
    { "year": 2, "depreciation": 90000.00, "nbvStart": 410000.00, "nbvEnd": 320000.00 },
    { "year": 3, "depreciation": 90000.00, "nbvStart": 320000.00, "nbvEnd": 230000.00 },
    { "year": 4, "depreciation": 90000.00, "nbvStart": 230000.00, "nbvEnd": 140000.00 },
    { "year": 5, "depreciation": 90000.00, "nbvStart": 140000.00, "nbvEnd": 50000.00 }
  ]
}
```

### POST /api/v1/fixed-assets/depreciation-run

Run monthly depreciation batch.

### POST /api/v1/fixed-assets/assets/{assetId}/dispose

```json
{
  "disposalType": "sale",
  "disposalDate": "2026-12-15",
  "proceeds": 300000.00,
  "reason": "Upgraded to newer model"
}
```

---

*End of Chapter 08: HR, Payroll & Fixed Assets APIs*
