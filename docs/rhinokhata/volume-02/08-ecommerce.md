# Module 8: eCommerce

## Document Control

| Metadata | Value |
|---|---|
| **Module ID** | RHD-V2-M08 |
| **Status** | Draft v1.0 |
| **Priority** | P2 — Medium |
| **Dependencies** | [Module 10 — Inventory], [Module 6 — Sales], [Module 5 — CRM] |
| **Last Updated** | 2026-07-03 |

---

## 1. Overview

The eCommerce module provides an online storefront for businesses to sell products directly to customers. Includes product catalog, shopping cart, checkout, order management, and integration with inventory and accounting.

---

## 2. Functional Requirements

### FR-01: Storefront
- Product catalog with categories
- Product search and filtering
- Product detail pages (images, description, price, stock)
- Shopping cart
- Checkout flow

### FR-02: Product Listings
- Sync with Inventory module products
- Product images (multiple)
- Price, sale price, variants (size, color)
- Stock availability display
- SEO-friendly URLs

### FR-03: Shopping Cart & Checkout
- Add/remove items, update quantities
- Apply coupon codes (future)
- Customer registration or guest checkout
- Shipping address collection
- Payment integration (eSewa, Khalti, COD)
- Order confirmation page

### FR-04: Order Management
- Orders created as sales invoices
- Order status: pending → confirmed → processing → shipped → delivered
- Cancellation and returns
- Customer notifications

### FR-05: Inventory Sync
- Real-time stock display on storefront
- Auto-hide out-of-stock products
- Low stock alerts

---

## 3. Business Rules

| BR-ID | Rule |
|---|---|
| BR-01 | Storefront products are a subset of Inventory products with `ecommerceEnabled = true`. |
| BR-02 | Guest checkout creates a customer record with `guest: true` flag. |
| BR-03 | eCommerce orders use a separate invoice numbering prefix (ECOMM-). |
| BR-04 | Inventory is reserved when order is confirmed, deducted when shipped. |

---

## 4. Data Model

### `ecommerce_products` Collection

| Field | Type | Description |
|---|---|---|
| `workspaceId` | ObjectId | |
| `productId` | ObjectId | Reference to inventory product |
| `slug` | String (unique) | URL-friendly identifier |
| `images` | Array<String> | Product image URLs |
| `salePrice` | Number | Discounted price |
| `seoTitle` | String | |
| `seoDescription` | String | |
| `published` | Boolean | Visible on storefront |

---

## 5. User Interface Requirements

### UI-01: Storefront Settings
- Store name, description, logo
- Domain/subdomain configuration
- Payment gateway selection
- Shipping configuration
- Email notification templates

### UI-02: Product Management
- Select products for eCommerce
- Upload images, set prices
- SEO fields
- Publish/unpublish toggle

---

*End of Module 8 — eCommerce*
