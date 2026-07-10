# Module 24: Recruitment

> **Volume 2:** Complete SRS  
> **Module:** 24 of 35  
> **Est. Pages:** 20  
> **Status:** ✅ Complete  
> **Last updated:** 2026-07-03  
> **Dependencies:** Module 22 (Employees)

---

## 1. Description & Purpose

The Recruitment module manages the hiring pipeline: job requisitions, candidate sourcing, application tracking, interview scheduling, offer management, and hiring analytics. Supports the full recruitment lifecycle from vacancy approval to employee onboarding.

## 2. Functional Requirements

### 2.1 Job Requisition

| ID | Requirement | Priority |
|----|-------------|----------|
| RK-REQ-REC-001 | Job requisition: title, department, designation, vacancies, location | P0 |
| RK-REQ-REC-002 | Requisition type: New position, Replacement, Contract | P0 |
| RK-REQ-REC-003 | Requisition with job description, qualifications, experience | P0 |
| RK-REQ-REC-004 | Requisition approval workflow | P0 |
| RK-REQ-REC-005 | Budgeted salary range per position | P1 |

### 2.2 Candidate Management

| ID | Requirement | Priority |
|----|-------------|----------|
| RK-REQ-REC-010 | Candidate profile: name, contact, resume, source, applied position | P0 |
| RK-REQ-REC-011 | Resume parsing: extract skills, experience, education | P1 |
| RK-REQ-REC-012 | Candidate status: New, Screening, Shortlisted, Interview, Offered, Hired, Rejected | P0 |
| RK-REQ-REC-013 | Candidate sourcing: job portal, referral, agency, direct, campus | P1 |

### 2.3 Application Tracking

| ID | Requirement | Priority |
|----|-------------|----------|
| RK-REQ-REC-020 | Application per candidate + job requisition | P0 |
| RK-REQ-REC-021 | Kanban view: application status pipeline | P1 |
| RK-REQ-REC-022 | Application notes and communication log | P0 |
| RK-REQ-REC-023 | Resume and document attachment | P0 |
| RK-REQ-REC-024 | Candidate rating per round | P1 |

### 2.4 Interview Management

| ID | Requirement | Priority |
|----|-------------|----------|
| RK-REQ-REC-030 | Interview scheduling: date, time, panel, mode (in-person/virtual) | P0 |
| RK-REQ-REC-031 | Interview feedback form per round | P1 |
| RK-REQ-REC-032 | Interview result: Strong Hire, Hire, Hold, Reject | P0 |
| RK-REQ-REC-033 | Calendar integration for interview scheduling | P2 |

### 2.5 Offer & Onboarding

| ID | Requirement | Priority |
|----|-------------|----------|
| RK-REQ-REC-040 | Offer letter generation with terms | P0 |
| RK-REQ-REC-041 | Offer approval workflow | P1 |
| RK-REQ-REC-042 | Offer acceptance/rejection tracking | P0 |
| RK-REQ-REC-043 | Candidate → Employee conversion on acceptance | P0 |
| RK-REQ-REC-044 | Pre-onboarding checklist trigger | P1 |

### 2.6 Reports

| ID | Requirement | Priority |
|----|-------------|----------|
| RK-REQ-REC-050 | Hiring funnel: applications → screened → interviewed → offered → hired | P1 |
| RK-REQ-REC-051 | Time-to-hire: days from requisition to acceptance | P1 |
| RK-REQ-REC-052 | Source effectiveness: hire by source | P1 |
| RK-REQ-REC-053 | Open positions report | P0 |

## 3. Business Rules

| ID | Rule |
|----|------|
| RK-BR-REC-001 | Requisition must be approved before posting |
| RK-BR-REC-002 | Same candidate cannot apply to same position twice |
| RK-BR-REC-003 | Offer requires HR manager approval above threshold salary |
| RK-BR-REC-004 | Candidate → Employee conversion creates employee record and user account |
| RK-BR-REC-005 | Rejected candidate: cool-off period before reapplying (configurable) |

## 4. Data Requirements

### Requisition Entity

| Field | Type |
|-------|------|
| id | string |
| title | string |
| departmentId | string |
| designationId | string |
| vacancies | int |
| location | string |
| type | enum (new, replacement, contract) |
| status | enum (draft, approved, open, closed, cancelled) |
| salaryRangeMin | decimal |
| salaryRangeMax | decimal |
| hiringManager | string |

### Candidate Entity

| Field | Type |
|-------|------|
| id | string |
| firstName | string |
| lastName | string |
| email | string |
| phone | string |
| resumeUrl | string |
| source | enum |
| skills | string[] |
| totalExperience | decimal (years) |
| currentCompany | string |
| currentDesignation | string |

### Application Entity

| Field | Type |
|-------|------|
| id | string |
| candidateId | string |
| requisitionId | string |
| status | enum |
| appliedAt | datetime |
| currentRound | int |
| overallRating | decimal |
| feedback | InterviewFeedback[] |

## 5. UI Requirements

### Pages

| Page | Route |
|------|-------|
| Recruitment Dashboard | /recruitment |
| Job Requisitions | /recruitment/requisitions |
| Requisition Detail | /recruitment/requisitions/:id |
| Candidates | /recruitment/candidates |
| Candidate Profile | /recruitment/candidates/:id |
| Application Pipeline | /recruitment/pipeline |
| Interview Schedule | /recruitment/interviews |
| Offers | /recruitment/offers |
| Recruitment Reports | /recruitment/reports |
| Settings | /recruitment/settings |

## 6. Reports

| Report | Description |
|--------|-------------|
| Hiring Funnel | Application → Hired conversion rates |
| Time-to-Hire | Average days to fill positions |
| Source Effectiveness | Best performing sourcing channels |
| Open Positions | All unfilled requisitions |
| Offer Acceptance Rate | Offers accepted vs rejected |
| Department Hiring | Hires by department per period |

## 7. Integration Points

| Module | Integration |
|--------|-------------|
| Employees | Candidate → Employee on hire |
| Email | Application confirmation, interview invite, offer letter |
| Calendar | Interview scheduling |
| HR Dashboard | Recruitment KPIs |
| Workflow | Requisition and offer approvals |

---

## Related Documentation
- **API**: [Recruitment APIs](../../volume-05/15-recruitment-apis.md)
- **SRS**: [Module Recruitment](./README.md) (this document)

---

---

## Related Documentation
- **API**: [Recruitment APIs](../../volume-05/15-recruitment-apis.md)
- **SRS**: [Module Recruitment](./README.md) (this document)

---

*End of Module 24: Recruitment*
