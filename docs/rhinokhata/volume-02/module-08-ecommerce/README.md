# Module 08: eCommerce

> **Volume 2:** Complete SRS  
> **Module:** 8 of 35  
> **Est. Pages:** 25  
> **Status:** ✅ Complete  
> **Last updated:** 2026-07-03  
> **Dependencies:** Module 06 (Sales), Module 10 (Inventory)

---

## 1. Description & Purpose

The eCommerce module provides a configurable online storefront with product catalog, shopping cart, checkout, payment gateway integration, order management, and SEO. It supports multiple sales channels and marketplace integration.

## 2. Functional Requirements

### 2.1 Storefront

| ID | Requirement | Priority |
|----|-------------|----------|
| RK-REQ-ECO-001 | Public product catalog with categories and filters | P1 |
| RK-REQ-ECO-002 | Product detail page with images, variants, specs | P1 |
| RK-REQ-ECO-003 | Search with autocomplete and facets | P1 |
| RK-REQ-ECO-004 | Shopping cart (guest and registered) | P1 |
| RK-REQ-ECO-005 | Checkout flow: cart → address → payment → confirmation | P1 |
| RK-REQ-ECO-006 | Order history for registered customers | P1 |
| RK-REQ-ECO-007 | Wishlist / save for later | P2 |

### 2.2 Product Catalog

| ID | Requirement | Priority |
|----|-------------|----------|
| RK-REQ-ECO-010 | Product sync from Inventory module | P1 |
| RK-REQ-ECO-011 | Variant management (size, color, etc.) | P1 |
| RK-REQ-ECO-012 | Multiple product images with zoom | P1 |
| RK-REQ-ECO-013 | SEO fields: meta title, description, URL slug | P1 |
| RK-REQ-ECO-014 | Published/draft product status | P1 |
| RK-REQ-ECO-015 | Category tree with parent-child | P1 |
| RK-REQ-ECO-016 | Tags and attributes for filtering | P2 |

### 2.3 Payments

| ID | Requirement | Priority |
|----|-------------|----------|
| RK-REQ-ECO-020 | Payment gateway integration (Stripe, esewa, Khalti) | P1 |
| RK-REQ-ECO-021 | COD (Cash on Delivery) support | P1 |
| RK-REQ-ECO-022 | Payment status tracking | P1 |
| RK-REQ-ECO-023 | Refund processing from admin | P2 |

### 2.4 Shipping

| ID | Requirement | Priority |
|----|-------------|----------|
| RK-REQ-ECO-030 | Shipping method configuration (flat rate, free, per weight) | P1 |
| RK-REQ-ECO-031 | Shipping zone by location | P1 |
| RK-REQ-ECO-032 | Real-time courier integration (optional) | P2 |
| RK-REQ-ECO-033 | Tracking number assignment | P2 |

### 2.5 Order Management

| ID | Requirement | Priority |
|----|-------------|----------|
| RK-REQ-ECO-040 | Order auto-creation in Sales module | P1 |
| RK-REQ-ECO-041 | Order status: Pending, Confirmed, Processing, Shipped, Delivered, Cancelled | P1 |
| RK-REQ-ECO-042 | Admin order management interface | P1 |
| RK-REQ-ECO-043 | Customer notification on status change | P1 |
| RK-REQ-ECO-044 | Invoice generation and download | P1 |

### 2.6 Channel Integration

| ID | Requirement | Priority |
|----|-------------|----------|
| RK-REQ-ECO-050 | Multi-store support (separate storefronts) | P2 |
| RK-REQ-ECO-051 | Marketplace integration (Daraz, Amazon, etc.) | P2 |
| RK-REQ-ECO-052 | Social commerce (Facebook/Instagram shop) | P2 |

## 3. Business Rules

| ID | Rule |
|----|------|
| RK-BR-ECO-001 | Product visibility controlled by published status and stock availability |
| RK-BR-ECO-002 | Inventory reserved on checkout, released on cancellation |
| RK-BR-ECO-003 | Prices from active price list in Sales module |
| RK-BR-ECO-004 | Customer email required for order placement |
| RK-BR-ECO-005 | Payment captured at order confirmation (except COD) |
| RK-BR-ECO-006 | Refund creates credit note in Sales module |

## 4. Data Requirements

### Store Entity

| Field | Type |
|-------|------|
| id | string |
| name | string |
| domain | string (optional) |
| currency | string |
| isActive | boolean |
| themeConfig | JSON |

### eCommerce Order

| Field | Type |
|-------|------|
| id | string |
| storeId | string |
| salesOrderId | string (link to Sales order) |
| customerId | string |
| customerEmail | string |
| shippingAddress | Address |
| paymentMethod | string |
| paymentStatus | enum |
| orderStatus | enum |
| channel | enum (storefront, marketplace, social) |
| items | LineItem[] |

## 5. UI Requirements

### Pages

| Page | Route |
|------|-------|
| Store Dashboard | /ecommerce |
| Product Listing | /ecommerce/products |
| Product Edit | /ecommerce/products/:id |
| Categories | /ecommerce/categories |
| Orders | /ecommerce/orders |
| Order Detail | /ecommerce/orders/:id |
| Payment Gateways | /ecommerce/payments |
| Shipping Config | /ecommerce/shipping |
| Store Settings | /ecommerce/settings |
| Channels | /ecommerce/channels |

## 6. Reports

| Report | Description |
|--------|-------------|
| Sales by Channel | Revenue per sales channel |
| Top Products | Best-selling products online |
| Abandoned Cart | Users who added to cart but didn't checkout |
| Payment Summary | Revenue by payment method |
| Order Fulfillment | Orders by status and fulfillment time |

## 7. Integration Points

| Module | Integration |
|--------|-------------|
| Sales | Orders sync as sales orders |
| Inventory | Stock availability check, reservation |
| CRM | Customer registration and loyalty |
| Accounting | Revenue and fee journal entries |
| Marketing | Promotions, coupons, segmentation |
| Reports | Cross-channel analytics |

---

## Related Documentation
- **API**: [eCommerce APIs](../../volume-05/13-pos-ecommerce-apis.md)
- **UI**: [Screen Designs](../../volume-06/12-ecommerce-storefront-designs.md)
- **SRS**: [Module eCommerce](./README.md) (this document)

---

---

## Related Documentation
- **API**: [eCommerce APIs](../../volume-05/13-pos-ecommerce-apis.md)
- **UI**: [Screen Designs](../../volume-06/12-ecommerce-storefront-designs.md)
- **SRS**: [Module eCommerce](./README.md) (this document)

---

*End of Module 08: eCommerce*
