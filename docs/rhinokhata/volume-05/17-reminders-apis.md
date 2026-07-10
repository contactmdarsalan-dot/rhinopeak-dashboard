# Chapter 17: Reminders APIs

> **Volume 5:** API Documentation  
> **Chapter:** 17 of 20  
> **Est. Pages:** 20  
> **Status:** ✅ Complete  
> **Last updated:** 2026-07-04

---

## 1. Notification Templates

### GET /api/v1/notifications/templates

### POST /api/v1/notifications/templates

```json
{
  "name": "Payment Due Reminder",
  "eventType": "payment.due",
  "channels": ["in_app", "email", "sms"],
  "templates": {
    "in_app": { "title": "Payment Due", "body": "Payment of NPR {{amount}} is due for {{customer_name}}" },
    "email": { "subject": "Payment Reminder", "bodyHtml": "<p>Dear {{customer_name}},</p><p>Your payment of NPR {{amount}} is due on {{due_date}}.</p>" },
    "sms": { "body": "Payment of NPR {{amount}} due on {{due_date}}. - RhinoKhata" }
  },
  "variables": ["customer_name", "amount", "due_date"],
  "isActive": true
}
```

### PATCH /api/v1/notifications/templates/{templateId}

---

## 2. Reminder Rules

### GET /api/v1/reminders/rules

### POST /api/v1/reminders/rules

```json
{
  "name": "Invoice Due Reminder - 3 days before",
  "trigger": {
    "entityType": "sales.order",
    "event": "due_date_approaching",
    "condition": "dueDate - 3 days"
  },
  "action": {
    "templateId": "TMPL-NOT-001",
    "channels": ["email", "sms"]
  },
  "escalation": {
    "enabled": true,
    "intervalHours": 24,
    "maxAttempts": 3
  },
  "isActive": true
}
```

### PATCH /api/v1/reminders/rules/{ruleId}

---

## 3. Sending Notifications

### POST /api/v1/notifications/send

Manually send a notification.

```json
{
  "templateId": "TMPL-NOT-001",
  "recipients": { "userIds": ["usr-001"], "partyIds": ["CUS-001"] },
  "variables": { "customer_name": "Ram Steel Traders", "amount": 91247.50, "due_date": "2026-08-14" },
  "channels": ["email", "sms"]
}
```

### GET /api/v1/notifications

List notifications for the authenticated user.

**Query Parameters:** `?isRead=false&type=in_app&limit=20`

### PATCH /api/v1/notifications/read-all

Mark all as read.

### GET /api/v1/notifications/unread-count

```json
{ "data": { "count": 5 } }
```

---

## 4. Reminder Execution Log

### GET /api/v1/reminders/logs

**Query Parameters:** `?ruleId=RUL-001&status=delivered&from=2026-07-01`

```json
{
  "data": [
    {
      "id": "LOG-001",
      "ruleId": "RUL-001",
      "entityType": "sales.order",
      "entityId": "SALE-2026-0042",
      "channel": "sms",
      "recipient": "9841234567",
      "status": "delivered",
      "attempt": 1,
      "sentAt": "2026-07-12T09:00:00Z",
      "deliveredAt": "2026-07-12T09:00:05Z"
    }
  ]
}
```

### POST /api/v1/reminders/logs/{logId}/retry

Retry failed delivery.

---

## 5. User Preferences

### GET /api/v1/notifications/preferences

Get current user's notification preferences.

### PATCH /api/v1/notifications/preferences

```json
{
  "channels": { "email": true, "sms": false, "push": true },
  "quietHours": { "enabled": true, "start": "22:00", "end": "07:00", "timezone": "Asia/Kathmandu" },
  "digest": { "enabled": true, "frequency": "daily", "time": "08:00" }
}
```

---

## 6. WhatsApp Deep-Link

### GET /api/v1/reminders/whatsapp-link

Generate a WhatsApp deep-link for sharing.

**Query Parameters:** `?phone=9779841234567&text=Your+invoice+INV-2026-0042+of+NPR+91,247.50+is+due+on+Aug+14`

**Response:**
```json
{
  "data": {
    "deepLink": "https://wa.me/9779841234567?text=Your+invoice+INV-2026-0042+of+NPR+91,247.50+is+due+on+Aug+14",
    "qrCodeUrl": "https://storage.rhinokhata.com/qr/wa-link-001.png"
  }
}
```

---

*End of Chapter 17: Reminders APIs*
