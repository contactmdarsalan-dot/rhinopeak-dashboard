# Module 26: Recruitment

## Document Control

| Metadata | Value |
|---|---|
| **Module ID** | RHD-V2-M26 |
| **Status** | Draft v1.0 |
| **Priority** | P3 — Low |
| **Dependencies** | [Module 24 — HR] |
| **Last Updated** | 2026-07-03 |

---

## 1. Overview

The Recruitment module manages the hiring lifecycle: job requisitions, candidate tracking, interview scheduling, and offer management.

---

## 2. Functional Requirements

### FR-01: Job Requisitions
- Request to hire (department, position, headcount, justification)
- Approval workflow
- Budgeted vs actual salary range

### FR-02: Job Postings
- Create job description
- Publish to: company careers page, LinkedIn, job portals (future API)
- Track application source

### FR-03: Candidate Management
| Field | Type | Description |
|---|---|---|
| name | String | |
| email | String | |
| phone | String | |
| resumeUrl | String | Uploaded resume |
| source | String | Where candidate applied from |
| status | Enum | "applied" | "screened" | "interviewed" | "offered" | "hired" | "rejected" |
| appliedPosition | String | |
| currentCompany | String | |
| experience | Number | Years |
| notes | String | |

### FR-04: Interview Management
- Schedule interviews (rounds)
- Interview feedback form
- Rating score (1–5 per criteria)
- Interviewer assignment

### FR-05: Offer Management
- Offer letter generation
- Salary and benefits details
- Offer acceptance/rejection tracking
- Convert to employee on acceptance

---

## 3. Business Rules

| BR-ID | Rule |
|---|---|
| BR-01 | Candidate email must be unique in the workspace to prevent duplicates. |
| BR-02 | Offer letter requires manager approval before sending. |

---

## 4. Data Model

### `candidates` Collection

| Field | Type |
|---|---|
| `workspaceId` | ObjectId |
| `name` | String |
| `email` | String (unique per workspace) |
| `phone` | String |
| `resumeUrl` | String |
| `source` | String |
| `status` | String |
| `appliedPosition` | String |
| `experience` | Number |
| `ratings` | Array (interview feedback) |
| `offers` | Array |

---

*End of Module 26 — Recruitment*
