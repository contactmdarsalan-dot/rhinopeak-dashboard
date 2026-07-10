# Inventory Plugin

Product catalog, stock management, batch tracking, and inventory valuation.

## Features

- Product master with SKU, barcode, category, pricing
- Real-time stock tracking across warehouses
- Stock movements (receipt, dispatch, adjustment, transfer)
- Batch/lot tracking with expiry dates
- Low stock alerts and reorder point management
- FIFO/weighted average valuation
- Barcode scanning support
- AI-powered stock insights

## Dependencies

- `core.users` — User identity and permissions
- `core.reports` — Report generation engine

## Optional Dependencies

- `purchasing` — Stock updates on GRN
- `sales` — Stock deduction on invoice
- `manufacturing` — Material consumption tracking

## Permissions

| Code | Description |
|---|---|
| `inventory.product.view` | View products |
| `inventory.product.create` | Create products |
| `inventory.product.edit` | Edit products |
| `inventory.product.delete` | Delete products |
| `inventory.stock.view` | View stock levels |
| `inventory.stock.adjust` | Adjust stock quantities |
| `inventory.stock.transfer` | Transfer between warehouses |
| `inventory.batch.view` | View batch tracking |
| `inventory.report.view` | View inventory reports |

## Events

**Publishes:**
- `inventory.stock.updated` — Stock level changed
- `inventory.product.created` — New product added
- `inventory.low_stock` — Product below minimum level

**Subscribes to:**
- `purchasing.grn.confirmed` — Stock received from PO
- `sales.invoice.confirmed` — Stock deducted from sale
- `manufacturing.wo.completed` — Finished goods received

## API Endpoints

| Method | Path | Permission |
|---|---|---|
| GET | /products | inventory.product.view |
| GET | /products/{id} | inventory.product.view |
| POST | /products | inventory.product.create |
| PUT | /products/{id} | inventory.product.edit |
| DELETE | /products/{id} | inventory.product.delete |
| GET | /stock | inventory.stock.view |
| GET | /stock/movements | inventory.stock.view |
| POST | /stock/adjust | inventory.stock.adjust |
| GET | /stock/low-stock | inventory.stock.view |
