# Chapter 16: Marketing APIs

> **Volume 5:** API Documentation  
> **Chapter:** 16 of 20  
> **Est. Pages:** 20  
> **Status:** ✅ Complete  
> **Last updated:** 2026-07-04

---

## 1. Campaigns

### GET /api/v1/marketing/campaigns

**Query Parameters:** `?status=running&type=email&from=2026-01-01`

### POST /api/v1/marketing/campaigns

```json
{
  "name": "Monsoon Sale 2026",
  "type": "email",
  "budget": 50000.00,
  "targetAudience": { "segmentId": "SEG-001" },
  "schedule": {
    "sendAt": "2026-07-20T09:00:00Z",
    "timezone": "Asia/Kathmandu",
    "isRecurring": false
  }
}
```

### GET /api/v1/marketing/campaigns/{campaignId}

### PATCH /api/v1/marketing/campaigns/{campaignId}

### POST /api/v1/marketing/campaigns/{campaignId}/send

Send campaign immediately.

---

## 2. Email Marketing

### GET /api/v1/marketing/email-templates

### POST /api/v1/marketing/email-templates

```json
{
  "name": "Promotional Template",
  "subject": "Special Offer Just for You {{customer_name}}",
  "bodyHtml": "<html>...</html>",
  "variables": ["customer_name", "offer_details"]
}
```

### POST /api/v1/marketing/email/send-bulk

```json
{
  "templateId": "TMPL-001",
  "segmentId": "SEG-001",
  "subjectOverrides": {},
  "tracking": { "enableOpen": true, "enableClick": true }
}
```

### GET /api/v1/marketing/email/campaigns/{campaignId}/stats

```json
{
  "data": {
    "sent": 5000,
    "delivered": 4850,
    "opened": 2100,
    "clicked": 850,
    "bounced": 150,
    "unsubscribed": 25,
    "openRate": 43.3,
    "clickRate": 17.5
  }
}
```

---

## 3. SMS Marketing

### GET /api/v1/marketing/sms-templates

### POST /api/v1/marketing/sms-templates

```json
{
  "name": "Flash Sale Alert",
  "body": "{{customer_name}}, flash sale ends today! Shop now at {{shop_url}}",
  "variables": ["customer_name", "shop_url"]
}
```

### POST /api/v1/marketing/sms/send-bulk

```json
{
  "templateId": "TMPL-SMS-001",
  "segmentId": "SEG-001",
  "senderId": "Rhinokhata"
}
```

### GET /api/v1/marketing/sms/campaigns/{campaignId}/delivery

```json
{
  "data": {
    "submitted": 3000,
    "delivered": 2850,
    "failed": 150,
    "deliveryRate": 95.0
  }
}
```

---

## 4. Lead Generation

### GET /api/v1/marketing/leads

### POST /api/v1/marketing/leads

```json
{
  "firstName": "Krishna",
  "lastName": "Thapa",
  "email": "krishna@example.com",
  "phone": "9841122334",
  "source": "web_to_lead",
  "campaignId": "CAMP-001",
  "score": 75,
  "notes": "Interested in inventory module"
}
```

### PATCH /api/v1/marketing/leads/{leadId}/assign

```json
{ "assignedTo": "usr-002" }
```

### PATCH /api/v1/marketing/leads/{leadId}/convert

Convert lead to customer.

---

## 5. Segmentation

### GET /api/v1/marketing/segments

### POST /api/v1/marketing/segments

```json
{
  "name": "Wholesale Buyers - Kathmandu",
  "isDynamic": true,
  "rules": [
    { "field": "segment", "operator": "equals", "value": "wholesale" },
    { "field": "address.city", "operator": "equals", "value": "Kathmandu" }
  ]
}
```

### GET /api/v1/marketing/segments/{segmentId}/preview-count

```json
{ "data": { "count": 450 } }
```

---

## 6. Campaign Reports

### GET /api/v1/marketing/reports/campaign-performance

```json
{
  "data": {
    "totalCampaigns": 12,
    "activeCampaigns": 3,
    "totalSent": 25000,
    "totalOpened": 10500,
    "totalClicked": 3200,
    "totalConverted": 180,
    "totalROI": 450000.00,
    "roiPercentage": 180.0
  }
}
```

---

*End of Chapter 16: Marketing APIs*
