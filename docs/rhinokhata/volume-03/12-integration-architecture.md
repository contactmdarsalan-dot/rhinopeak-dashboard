# Chapter 12: Integration Architecture & Data Flows

> **Volume 3:** System Architecture & Microservices  
> **Chapter:** 12 of 13  
> **Est. Pages:** 35  
> **Status:** ✅ Complete  
> **Last updated:** 2026-07-03

---

## 1. Integration Architecture Overview

RhinoKhata provides a comprehensive integration framework for connecting with external systems, payment gateways, government APIs, and third-party services.

```
┌──────────────────────────────────────────────────────────────┐
│                    RHINOKHATA PLATFORM                         │
├──────────────────────────────────────────────────────────────┤
│  INTEGRATION SERVICE                                          │
│  ┌─────────────┐ ┌─────────────┐ ┌──────────────────────┐   │
│  │ Webhook     │ │ API Key     │ │ Connector            │   │
│  │ Engine      │ │ Manager     │ │ Framework            │   │
│  └─────────────┘ └─────────────┘ └──────────────────────┘   │
│         │               │               │                     │
├─────────┼───────────────┼───────────────┼─────────────────────┤
│         ▼               ▼               ▼                     │
│  ┌──────────────┐ ┌──────────┐ ┌───────────────────────┐     │
│  │ Event Bus    │ │ API      │ │ External Systems       │     │
│  │ (RabbitMQ)   │ │ Gateway  │ │ ┌───────────────────┐ │     │
│  └──────────────┘ └──────────┘ │ │ Stripe / esewa     │ │     │
│                                │ │ IRD Nepal API      │ │     │
│                                │ │ SMS Gateways       │ │     │
│                                │ │ BI Tools           │ │     │
│                                │ │ Tally ERP          │ │     │
│                                │ │ Customs Dept API   │ │     │
│                                │ └───────────────────┘ │     │
│                                └───────────────────────┘     │
└──────────────────────────────────────────────────────────────┘
```

## 2. Webhook System

### 2.1 Webhook Event Catalog

| Event | Trigger | Payload Size | Typical Consumers |
|-------|---------|-------------|-------------------|
| `order.created` | Sales order confirmed | 2-10 KB | ERP connectors, notification |
| `invoice.posted` | Invoice posted to accounting | 1-5 KB | Tally, accounting firm |
| `payment.received` | Payment recorded | 1-3 KB | Bank integration |
| `stock.below_rol` | Stock below reorder level | 1 KB | Procurement system |
| `manufacturing.wo.completed` | Work order done | 2-8 KB | OEE system, ERP |
| `attendance.recorded` | Clock-in/out | 1 KB | Payroll system |

### 2.2 Webhook Delivery

```python
# Webhook delivery with retry
def deliver_webhook(webhook_id, event):
    webhook = Webhook.objects.get(id=webhook_id)
    payload = {
        'event': event.type,
        'data': event.data,
        'timestamp': event.time.isoformat(),
        'signature': generate_signature(event.data, webhook.secret),
    }
    
    for attempt in range(3):
        try:
            response = requests.post(
                webhook.target_url,
                json=payload,
                timeout=10,
                headers={'User-Agent': 'RhinoKhata-Webhook/1.0'}
            )
            if response.status_code == 200:
                webhook.last_success = datetime.now()
                webhook.save()
                return
        except requests.Timeout:
            time.sleep(2 ** attempt)  # Exponential backoff
    
    # After 3 failures → move to dead letter queue
    webhook.status = 'failed'
    webhook.last_error = 'Max retries exceeded'
    webhook.save()
    notify_admin(f"Webhook {webhook_id} failed permanently")
```

## 3. Third-Party Payment Gateways

### 3.1 Supported Gateways

| Gateway | Integration | Transactions | Regions |
|---------|------------|--------------|---------|
| **Stripe** | Direct API (PCI-DSS compliant) | Cards, Alipay, WeChat | International |
| **esewa** | REST API + OTP verification | Wallet, QR | Nepal |
| **Khalti** | REST API | Wallet, Bank, QR | Nepal |
| **ConnectIPS** | Bank redirect + callback | Bank transfer | Nepal |

### 3.2 Payment Flow

```
1. User initiates payment → Gateway selection → API creates payment intent
2. Frontend redirects to gateway hosted page (or shows QR)
3. User completes payment on gateway side
4. Gateway calls webhook callback → Integration Service
5. Integration Service:
    ├── Verify payment signature
    ├── Update payment status in Sales/Accounting
    ├── Emit payment.received event
    └── Redirect user to success page
```

## 4. IRD Nepal Integration

### 4.1 Real-time Invoice API

The Inland Revenue Department (IRD) Nepal mandates real-time invoice reporting for VAT-registered businesses.

```python
# IRD invoice submission
def submit_invoice_to_ird(invoice):
    # 1. Generate IRD-compliant JSON payload
    ird_payload = {
        "buyerPan": invoice.customer.pan,
        "buyerName": invoice.customer.name,
        "invoiceNumber": invoice.invoice_no,
        "invoiceDate": invoice.date.strftime("%Y-%m-%d"),
        "totalAmount": float(invoice.total),
        "taxableAmount": float(invoice.taxable_total),
        "taxAmount": float(invoice.tax_total),
        "items": [
            {
                "description": item.description,
                "quantity": item.quantity,
                "rate": float(item.unit_price),
                "amount": float(item.total),
            }
            for item in invoice.items
        ]
    }
    
    # 2. Sign with IRD-registered digital certificate
    signature = sign_with_ird_certificate(ird_payload)
    
    # 3. POST to IRD API
    response = requests.post(
        IRD_API_URL,
        json={"invoice": ird_payload, "signature": signature},
        headers={"Authorization": f"Bearer {IRD_TOKEN}"},
        timeout=15
    )
    
    # 4. Handle response
    if response.status_code == 200:
        invoice.ird_submitted = True
        invoice.ird_reference = response.json()['referenceNo']
        invoice.save()
    else:
        # Queue for retry
        RetryQueue.objects.create(
            model='invoice',
            model_id=invoice.id,
            attempt=1,
            error=response.text
        )
```

## 5. SMS Gateway Integration

### 5.1 Supported Providers

| Provider | Protocol | Features | Fallback Order |
|----------|----------|----------|---------------|
| **Sparrow SMS** | REST API | High delivery, Nepal | 1st |
| **Aakash SMS** | REST API | Low cost, bulk | 2nd |
| **Twilio** | REST API | Global, reliable | 3rd (international) |

### 5.2 Failover Logic

```python
SMS_PROVIDERS = [
    {'name': 'sparrow', 'api_url': SPARROW_URL, 'api_key': SPARROW_KEY},
    {'name': 'aakash', 'api_url': AAKASH_URL, 'api_key': AAKASH_KEY},
    {'name': 'twilio', 'account_sid': TWILIO_SID, 'auth_token': TWILIO_TOKEN},
]

def send_sms(to, message, priority='normal'):
    for provider in SMS_PROVIDERS:
        try:
            response = send_via_provider(provider, to, message)
            if response.success:
                log_sms_success(provider, to)
                return
        except Exception as e:
            log_sms_failure(provider, to, str(e))
            continue
    
    # All providers failed → queue for later retry
    SmsQueue.objects.create(to=to, message=message, retry_count=0)
```

## 6. Biometric Integration

### 6.1 Supported Devices

| Device | Protocol | Data Format | Sync Method |
|--------|----------|-------------|-------------|
| ZKTeco | TCP/IP, USB | CSV, JSON, SDK | Push (device→server) or Pull (server→device) |
| Mantra | USB (RD Service) | JSON | Polling by server |

### 6.2 Data Flow

```
Biometric device → records punch → stores locally
    │
    ├── Push mode: Device sends punches to Attendance Service API every N minutes
    ├── Pull mode: Attendance Service polls device via SDK every N minutes
    │
    ▼
Attendance Service:
    ├── Record punch in database
    ├── Calculate daily attendance (auto-deduce late/absent)
    └── Emit attendance.recorded event
```

## 7. Tally ERP Integration

### 7.1 Export to Tally

```python
# Generate Tally XML for journal entries
def export_to_tally(journal_entries):
    xml = '<?xml version="1.0" encoding="UTF-8"?><ENVELOPE><HEADER>...</HEADER><BODY>'
    for entry in journal_entries:
        xml += f'''
        <VOUCHER>
            <VOUCHERTYPENAME>Journal</VOUCHERTYPENAME>
            <DATE>{entry.date}</DATE>
            <NARRATION>{entry.memo}</NARRATION>
            <ALLLEDGERENTRIES.LIST>
                {"".join(
                    f'<ALLLEDGERENTRIES><LEDGERNAME>{line.account}</LEDGERNAME>'
                    f'<AMOUNT>{line.amount}</AMOUNT></ALLLEDGERENTRIES>'
                    for line in entry.lines
                )}
            </ALLLEDGERENTRIES.LIST>
        </VOUCHER>'''
    xml += '</BODY></ENVELOPE>'
    return xml
```

## 8. Data Import/Export

### 8.1 Bulk Import Pipeline

```
Upload CSV → Validate headers → Preview (first 10 rows)
    → User confirms → Background job:
        1. Parse all rows
        2. Validate each row (field types, required, unique)
        3. Generate error report for invalid rows
        4. Insert valid rows in batch
        5. Notify user on completion
```

### 8.2 Export Formats

| Format | Use Case | Implementation |
|--------|----------|----------------|
| **PDF** | Invoices, reports, pay slips | WeasyPrint (HTML → PDF) |
| **XLSX** | Data analysis, accounting | OpenPyXL |
| **CSV** | Data migration, BI import | Built-in CSV writer |
| **JSON** | API export, webhook data | DRF serializers |
| **XML** | Tally import | Custom XML builder |
| **ZPL** | Barcode labels | ZPL template engine |

---

*End of Chapter 12: Integration Architecture & Data Flows*
