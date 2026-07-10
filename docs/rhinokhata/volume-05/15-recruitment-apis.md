# Chapter 15: Recruitment APIs

> **Volume 5:** API Documentation  
> **Chapter:** 15 of 20  
> **Est. Pages:** 15  
> **Status:** ✅ Complete  
> **Last updated:** 2026-07-04

---

## 1. Job Requisitions

### GET /api/v1/hr/requisitions

**Query Parameters:** `?status=approved&departmentId=DEPT-001`

### POST /api/v1/hr/requisitions

```json
{
  "title": "Senior Accountant",
  "departmentId": "DEPT-001",
  "designation": "Accountant",
  "vacancies": 2,
  "location": "Kathmandu",
  "type": "replacement",
  "jobDescription": "Manage day-to-day accounting...",
  "qualifications": "CA intermediate or equivalent",
  "experience": "3-5 years",
  "budgetedSalary": { "min": 50000, "max": 80000, "currency": "NPR" }
}
```

### PATCH /api/v1/hr/requisitions/{reqId}

### POST /api/v1/hr/requisitions/{reqId}/submit

Submit for approval.

### POST /api/v1/hr/requisitions/{reqId}/approve

### POST /api/v1/hr/requisitions/{reqId}/reject

```json
{ "reason": "Headcount frozen this quarter" }
```

---

## 2. Candidates

### GET /api/v1/hr/candidates

**Query Parameters:** `?status=screening&requisitionId=REQ-001&source=referral`

### POST /api/v1/hr/candidates

```json
{
  "firstName": "Anita",
  "lastName": "Sharma",
  "email": "anita.sharma@email.com",
  "phone": "9841234567",
  "source": "referral",
  "requisitionId": "REQ-001",
  "resumeUrl": "https://storage.rhinokhata.com/resumes/anita-sharma.pdf",
  "notes": "Referred by current employee"
}
```

### GET /api/v1/hr/candidates/{candidateId}

### PATCH /api/v1/hr/candidates/{candidateId}

Update status.

```json
{ "status": "shortlisted" }
```

---

## 3. Applications

### GET /api/v1/hr/applications

### POST /api/v1/hr/applications

```json
{
  "candidateId": "CAND-001",
  "requisitionId": "REQ-001",
  "coverNote": "I am interested in this position..."
}
```

### PATCH /api/v1/hr/applications/{appId}/stage

```json
{ "stage": "interview", "rating": 4 }
```

---

## 4. Interviews

### GET /api/v1/hr/interviews

### POST /api/v1/hr/interviews

```json
{
  "applicationId": "APP-001",
  "round": 1,
  "mode": "virtual",
  "scheduledAt": "2026-07-20T10:00:00Z",
  "panelIds": ["usr-002", "usr-003"],
  "durationMinutes": 60
}
```

### POST /api/v1/hr/interviews/{interviewId}/feedback

```json
{
  "result": "strong_hire",
  "score": 4.5,
  "comments": "Excellent technical skills",
  "parameters": [
    { "name": "Technical Knowledge", "score": 5 },
    { "name": "Communication", "score": 4 }
  ]
}
```

---

## 5. Offers & Onboarding

### POST /api/v1/hr/offers

```json
{
  "applicationId": "APP-001",
  "baseSalary": 65000,
  "benefits": ["SSF", "EPF", "Insurance"],
  "joiningDate": "2026-08-01",
  "offerLetterUrl": "https://storage.rhinokhata.com/offers/offer-001.pdf"
}
```

### POST /api/v1/hr/offers/{offerId}/accept

### POST /api/v1/hr/offers/{offerId}/reject

### POST /api/v1/hr/offers/{offerId}/onboard

Convert candidate to employee.

---

## 6. Recruitment Reports

### GET /api/v1/hr/reports/hiring-funnel

**Query Parameters:** `?from=2026-01-01&to=2026-12-31`

```json
{
  "data": {
    "applications": 120,
    "screened": 85,
    "interviewed": 45,
    "offered": 15,
    "hired": 12,
    "conversionRate": 10.0
  }
}
```

### GET /api/v1/hr/reports/time-to-hire

### GET /api/v1/hr/reports/open-positions

---

*End of Chapter 15: Recruitment APIs*
