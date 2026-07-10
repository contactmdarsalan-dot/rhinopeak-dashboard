# Chapter 5: Business Goals & OKRs

## Document Control

| Metadata | Value |
|---|---|
| **Document ID** | RHD-V1-CH05 |
| **Volume** | Volume 1 — Business Analysis |
| **Status** | Draft v1.0 |
| **Last Updated** | 2026-07-03 |

---

## 5.1 Strategic Goal Framework

RhinoKhata's business goals are structured using the **OKR (Objectives and Key Results)** methodology, cascading from a 3-year strategic vision down to quarterly tactical objectives.

### Goal Hierarchy

```
              Vision Statement
                    │
              3-Year Strategic Goals
                    │
          ┌────────┴────────┐
          │                 │
    Annual OKRs      Annual OKRs
          │                 │
    ┌─────┴─────┐     ┌─────┴─────┐
    │           │     │           │
  Q1 Q2 Q3 Q4    Q1 Q2 Q3 Q4
```

---

## 5.2 Vision Statement

> **"To be the default business operating system for every SME in Nepal — powering their accounting, manufacturing, and growth with a unified, intelligent, mobile-first platform."**

---

## 5.3 3-Year Strategic Goals (2026–2029)

### Goal A: Market Leadership in Nepal ERP
Establish RhinoKhata as the #1 cloud-based ERP for manufacturing SMEs in Nepal.

| KR | Metric | Year 1 | Year 2 | Year 3 |
|---|---|---|---|---|
| A.1 | Paid workspaces | 100 | 1,500 | 7,000 |
| A.2 | Market share (manufacturing SME) | 1% | 5% | 15% |
| A.3 | Brand awareness (top-of-mind in target segment) | 10% | 30% | 60% |
| A.4 | Partner network (CA firms, IT consultants) | 5 | 30 | 100 |

### Goal B: Sustainable SaaS Business
Build a healthy, profitable SaaS business with predictable recurring revenue.

| KR | Metric | Year 1 | Year 2 | Year 3 |
|---|---|---|---|---|
| B.1 | Annual Recurring Revenue (ARR) | $46K | $692K | $3.2M |
| B.2 | Gross MRR churn rate | <8% | <5% | <3% |
| B.3 | Customer Acquisition Cost (CAC) payback | <12 months | <9 months | <6 months |
| B.4 | Net Revenue Retention (NRR) | >90% | >100% | >110% |
| B.5 | Contribution margin | Negative | Break-even | >20% |

### Goal C: Product Excellence
Deliver a product that users love, trust, and recommend.

| KR | Metric | Year 1 | Year 2 | Year 3 |
|---|---|---|---|---|
| C.1 | Net Promoter Score (NPS) | >30 | >45 | >60 |
| C.2 | Weekly active users (WAU) per workspace | >3 | >5 | >8 |
| C.3 | Feature adoption (core modules >80%) | 5 modules | 15 modules | 25 modules |
| C.4 | System uptime (SLA) | 99.5% | 99.9% | 99.95% |
| C.5 | Average page load time (P95) | <2s | <1.5s | <1s |

### Goal D: Nepal Compliance Authority
Become the gold standard for Nepal compliance automation.

| KR | Metric | Year 1 | Year 2 | Year 3 |
|---|---|---|---|---|
| D.1 | IRD e-Invoicing integration | Pilot | Live (50% of invoices via IRD) | Full (90% via IRD) |
| D.2 | TDS auto-return filing | Manual | Semi-automated | Fully automated |
| D.3 | VAT return automation | Manual | Semi-automated | Fully automated |
| D.4 | Nepal-specific features (BS calendar, language, fiscal year) | BS calendar | BS calendar + fiscal year | Full Nepali language UI |

---

## 5.4 Year 1 Annual OKRs (2026–2027)

### Objective 1: Launch and Validate Product-Market Fit
**Owner:** Product / CEO

| Key Result | Target | Owner |
|---|---|---|
| KR 1.1 | Onboard 100 paid workspaces | Sales |
| KR 1.2 | Achieve 80% retention (10+ active days/month) for onboarded workspaces | Product |
| KR 1.3 | Conduct 30 customer interviews with qualitative PMF score >7/10 | Product |
| KR 1.4 | Complete production hardening (live payments, email, rate limiting, security audit) | Engineering |
| KR 1.5 | Ship mobile app (Flutter) with offline sync for core modules | Engineering |

### Objective 2: Build Foundational Revenue Engine
**Owner:** Growth / Sales

| Key Result | Target | Owner |
|---|---|---|
| KR 2.1 | Achieve $46K ARR ($3.8K MRR) | Sales |
| KR 2.2 | Acquire 5 implementation partner CA firms | Sales |
| KR 2.3 | Establish sales playbook and pipeline process | Growth |
| KR 2.4 | Launch self-service signup flow with <5-min time-to-value | Product |
| KR 2.5 | Monthly lead generation >100 qualified leads | Marketing |

### Objective 3: Achieve Core Product Stability and Performance
**Owner:** Engineering

| Key Result | Target | Owner |
|---|---|---|
| KR 3.1 | 99.5% uptime SLA (no single P0/P1 incident >4 hours) | DevOps |
| KR 3.2 | P95 API response time <500ms for all critical endpoints | Backend |
| KR 3.3 | Frontend Lighthouse score >90 for all core pages | Frontend |
| KR 3.4 | 90% test coverage for critical services (Auth, Sales, Accounting, Manufacturing) | QA |
| KR 3.5 | Zero P0 security vulnerabilities (penetration test pass) | Security |

### Objective 4: Deepen Manufacturing Vertical
**Owner:** Product / Engineering

| Key Result | Target | Owner |
|---|---|---|
| KR 4.1 | Ship MRP (Material Requirements Planning) engine | Engineering |
| KR 4.2 | Deliver shop floor mobile UI for Kabir persona | Engineering |
| KR 4.3 | Achieve 3 reference customers in manufacturing vertical | Sales |
| KR 4.4 | Ship QMS module (NCR, CAPA, inspection plans) | Engineering |
| KR 4.5 | IoT machine integration pilot with 2 customers | Engineering |

### Objective 5: Establish Nepal Compliance Leadership
**Owner:** Engineering / Legal

| Key Result | Target | Owner |
|---|---|---|
| KR 5.1 | Live IRD e-Invoicing integration (pilot with 5 customers) | Engineering |
| KR 5.2 | Automated TDS calculation in payroll and AP | Engineering |
| KR 5.3 | Bikram Sambat calendar support (date picker, fiscal year) | Engineering |
| KR 5.4 | VAT return generation in IRD format | Engineering |
| KR 5.5 | Compliance documentation and audit trail export | Product |

---

## 5.5 Q1 2026–2027 Quarterly OKRs (Example)

### Q1 Objectives

| KR | Q1 Target | Status |
|---|---|---|
| KR 1.1 | 15 paid workspaces | Planned |
| KR 1.4 | Complete payment gateway integration (stripe mock → live) | Planned |
| KR 1.5 | Mobile app MVP (bootstrap + sales module) | Planned |
| KR 2.1 | $5,700 MRR (15 workspaces × NPR 5,000 avg) | Planned |
| KR 3.1 | 99% uptime baseline established | Planned |
| KR 4.1 | MRP engine design complete, development started | Planned |
| KR 5.1 | IRD sandbox integration complete | Planned |

### Q2 Objectives

| KR | Q2 Target | Status |
|---|---|---|
| KR 1.1 | 30 paid workspaces | Planned |
| KR 1.2 | PMF interviews with first 15 customers | Planned |
| KR 2.2 | 2 CA partner firms onboarded | Planned |
| KR 3.4 | Core module test coverage >50% | Planned |
| KR 4.2 | Shop floor UI beta | Planned |
| KR 5.3 | BS calendar date picker shipped | Planned |

### Q3 Objectives

| KR | Q3 Target | Status |
|---|---|---|
| KR 1.1 | 60 paid workspaces | Planned |
| KR 1.5 | Mobile app with offline mode (sales + inventory) | Planned |
| KR 2.3 | Sales playbook v1 complete | Planned |
| KR 3.2 | API P95 <500ms | Planned |
| KR 4.1 | MRP engine v1 shipped | Planned |
| KR 5.1 | IRD e-Invoicing live with 2 pilot customers | Planned |

### Q4 Objectives

| KR | Q4 Target | Status |
|---|---|---|
| KR 1.1 | 100 paid workspaces | Planned |
| KR 2.1 | $3.8K MRR achieved | Planned |
| KR 3.1 | 99.5% uptime sustained for 3 months | Planned |
| KR 4.3 | 3 manufacturing reference customers | Planned |
| KR 5.4 | VAT return generation shipped | Planned |

---

## 5.6 Key Initiatives Mapping

| Initiative | Objectives Supported | Investment | Timeline |
|---|---|---|---|
| Production hardening (payments, email, rate limiting, security) | O1, O3 | High | Q1–Q2 |
| Mobile app (Flutter) development | O1, O4 | High | Q1–Q3 |
| Manufacturing MRP engine | O4 | High | Q1–Q3 |
| Shop floor mobile UI | O4 | Medium | Q2–Q3 |
| Sales & marketing engine | O2 | Medium | Ongoing |
| Partner program (CA firms) | O2 | Low | Q2–Q4 |
| IRD e-Invoicing integration | O5 | Medium | Q1–Q3 |
| BS calendar & Nepal localization | O5 | Medium | Q2 |
| Security audit & penetration testing | O3 | Medium | Q2 |
| Customer success program | O1, O2 | Low | Q3–Q4 |

---

## 5.7 Risk-Adjusted OKR Targets

| Risk Factor | Impact | OKR Adjustment |
|---|---|---|
| Payment gateway integration delays | Revenue target delay | Buffer 2 months on KR 2.1 |
| Mobile app complexity | Ship MVP (core modules only), defer advanced features | Reduce KR 1.5 scope |
| IRD API changes/publication delay | Pilot with manual fallback | Reduce KR 5.1 to sandbox-only |
| Slow sales cycle (SME decision-making) | Longer CAC payback | Target micro-SaaS for short-term revenue |
| Competitor response (Tally cloud) | Accelerate manufacturing depth | De-prioritize non-core modules |

---

## 5.8 OKR Review Cadence

| Review | Frequency | Participants | Output |
|---|---|---|---|
| Weekly check-in | Weekly | Team leads | Green/yellow/red on KRs |
| Monthly review | Monthly | Full team | Progress update, course correction |
| Quarterly review | Quarterly | Leadership + team | OKR scoring (0–1.0), next quarter planning |
| Annual review | Yearly | Leadership | OKR reset, strategic alignment |

---

## 5.9 Key Takeaways

1. **Year 1 is about PMF, not revenue** — O1 (PMF) and O3 (Stability) are the foundation
2. **Manufacturing is the wedge** — O4 ensures the product is differentiated from the start
3. **$46K ARR year 1** is conservative and achievable with 100 paid workspaces
4. **Nepal compliance is the moat** — O5 builds defensibility that competitors cannot easily replicate
5. **Quarterly OKRs are progressive** — each quarter builds on the last, with accelerating targets

---

*End of Chapter 5 — Business Goals & OKRs*
