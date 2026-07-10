# Chapter 01: Nepal Fiscal Year & Calendar System

> **Volume 8:** Nepal Localization  
> **Chapter:** 01 of 08  
> **Est. Pages:** 25  
> **Status:** ✅ Complete  
> **Last updated:** 2026-07-04

---

## 1. Nepal Fiscal Year

Nepal follows a fiscal year based on the Bikram Sambat (BS) calendar:

| Property | Value |
|----------|-------|
| **Start** | Shrawan 1 (BS) — approximately July 17 (Gregorian) |
| **End** | Ashad 31 (BS) — approximately July 16 (Gregorian) |
| **Naming** | FY 2081/2082 (starting year / ending year) |
| **Current** | FY 2082/2083 (2026-07-17 to 2027-07-16) |

### Fiscal Year Months

| # | Month (Nepali) | Month (English) | Approx Gregorian |
|---|---------------|-----------------|------------------|
| 1 | Shrawan | Shrawan | Jul-Aug |
| 2 | Bhadra | Bhadra | Aug-Sep |
| 3 | Ashwin | Ashwin | Sep-Oct |
| 4 | Kartik | Kartik | Oct-Nov |
| 5 | Mangsir | Mangsir | Nov-Dec |
| 6 | Poush | Poush | Dec-Jan |
| 7 | Magh | Magh | Jan-Feb |
| 8 | Falgun | Falgun | Feb-Mar |
| 9 | Chaitra | Chaitra | Mar-Apr |
| 10 | Baishakh | Baishakh | Apr-May |
| 11 | Jestha | Jestha | May-Jun |
| 12 | Ashad | Ashad | Jun-Jul |

---

## 2. Bikram Sambat Date System

### 2.1 Date Conversion

The system supports bidirectional conversion between Gregorian (AD) and Bikram Sambat (BS):

```
AD → BS:   2026-07-17  →  2083-03-31 (2083 Shrawan 1)
BS → AD:   2083-01-01  →  2026-04-14
```

### 2.2 BS Date Properties

- BS year is approximately 56.7 years ahead of AD
- BS months vary in days (29-32 days per month)
- BS new year falls on or around April 13-14 (Gregorian)

### 2.3 Implementation

```python
# Pseudocode for date conversion
class NepaliDateConverter:
    def to_bs(self, gregorian_date: date) -> NepaliDate: ...
    def to_ad(self, nepali_date: NepaliDate) -> date: ...
    def current_bs_date(self) -> NepaliDate: ...
    def fiscal_year(self, date=None) -> tuple: ...
```

---

## 3. Nepal Public Holidays

Pre-seeded holiday calendar:

| Date (BS) | Holiday | Type |
|-----------|---------|------|
| Baishakh 1 | Nepali New Year | National |
| Kartik 15 | Dashain (main day) | National |
| Kartik 30 | Tihar (main day) | National |
| Poush 15 | Constitution Day | National |
| Magh 1 | Democracy Day | National |
| Falgun 7 | Martyrs' Day | National |
| Falgun 15 | Maha Shivaratri | National |
| Chaitra 1 | Fagu Purnima (Holi) | National |

---

*End of Chapter 01: Nepal Fiscal Year & Calendar*
