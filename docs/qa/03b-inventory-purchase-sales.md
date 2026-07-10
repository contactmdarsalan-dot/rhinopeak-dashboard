# RhinoKhata Cloud ERP — Test Cases: Inventory, Purchases, Sales, Expenses

| TC ID | Module | Description | Precondition | Test Steps | Expected Result |
|--------|--------|-------------|--------------|------------|----------------|
| TC-INV-001 | Inventory | Create a new product with all required fields | User logged in with inventory.manage permission | POST /api/inventory with body: { "name": "Cement 50kg", "sku": "CEM-50", "barcode": "8901234567890", "brand": "UltraTech", "category": "Building Materials", "unit": "pcs", "stock": 500, "reorderLevel": 50, "price": 380.00, "costPrice": 320.00, "taxRate": 13, "supplier": "PTY-abc123", "location": "Warehouse A", "active": true, "maxStock": 2000, "status": "InStock" } | 201 Created with response containing id field matching pattern PRD-{hex} |
| TC-INV-002 | Inventory | Create a product with duplicate SKU | Existing product with SKU CEM-50 | POST /api/inventory with body: { "name": "Cement 50kg Premium", "sku": "CEM-50", "barcode": "8901234567891", "category": "Building Materials", "unit": "pcs", "stock": 100, "reorderLevel": 10, "price": 400.00, "costPrice": 340.00 } | 409 Conflict with error message indicating duplicate SKU |
| TC-INV-003 | Inventory | Create a product with duplicate barcode | Existing product with barcode 8901234567890 | POST /api/inventory with body: { "name": "Cement 50kg Duplicate", "sku": "CEM-51", "barcode": "8901234567890", "category": "Building Materials", "unit": "pcs", "stock": 100, "reorderLevel": 10, "price": 400.00, "costPrice": 340.00 } | 409 Conflict with error message indicating duplicate barcode |
| TC-INV-004 | Inventory | Create a product without name field | User logged in with inventory.manage permission | POST /api/inventory with body: { "sku": "CEM-52", "barcode": "8901234567892", "category": "Building Materials", "unit": "pcs", "stock": 100, "reorderLevel": 10, "price": 380.00 } | 400 Bad Request with error message indicating name is required |
| TC-INV-005 | Inventory | Create a product with negative stock | User logged in with inventory.manage permission | POST /api/inventory with body: { "name": "Test Product", "sku": "TST-001", "barcode": "8901234567893", "category": "General", "unit": "pcs", "stock": -10, "reorderLevel": 5, "price": 100.00 } | 400 Bad Request with error message indicating stock cannot be negative |
| TC-INV-006 | Inventory | Create a product with negative price | User logged in with inventory.manage permission | POST /api/inventory with body: { "name": "Test Product", "sku": "TST-002", "barcode": "8901234567894", "category": "General", "unit": "pcs", "stock": 100, "reorderLevel": 5, "price": -50.00 } | 400 Bad Request with error message indicating price must be positive |
| TC-INV-007 | Inventory | Create a product without inventory.manage permission | User logged in without inventory.manage permission | POST /api/inventory with body: { "name": "Cement 50kg", "sku": "CEM-53", "barcode": "8901234567895", "category": "Building Materials", "unit": "pcs", "stock": 100, "reorderLevel": 10, "price": 380.00 } | 403 Forbidden |
| TC-INV-008 | Inventory | Get all products with default pagination | At least 25 products exist in inventory | GET /api/inventory | 200 OK with array of products, total field, page=1, limit=20 |
| TC-INV-009 | Inventory | Get all products with custom pagination | 100 products exist in inventory | GET /api/inventory?page=2&limit=10 | 200 OK with 10 products, page=2 |
| TC-INV-010 | Inventory | Get product by valid ID | Product with id PRD-abc123 exists | GET /api/inventory/PRD-abc123 | 200 OK with full product object including all fields |
| TC-INV-011 | Inventory | Get product by non-existent ID | No product with id PRD-invalid exists | GET /api/inventory/PRD-invalid | 404 Not Found |
| TC-INV-012 | Inventory | Get product with malformed ID | No ID pattern match | GET /api/inventory/INVALID-ID-FORMAT | 400 Bad Request or 404 Not Found |
| TC-INV-013 | Inventory | Update product name and price | Product PRD-abc123 exists | PATCH /api/inventory/PRD-abc123 with body: { "name": "Cement 50kg Updated", "price": 395.00 } | 200 OK with updated name and price |
| TC-INV-014 | Inventory | Update product SKU to already existing SKU | Product PRD-abc123 exists, another product uses SKU CEM-50 | PATCH /api/inventory/PRD-abc123 with body: { "sku": "CEM-50" } | 409 Conflict with error message indicating duplicate SKU |
| TC-INV-015 | Inventory | Update product to set stock to zero | Product PRD-abc123 exists with stock 500 | PATCH /api/inventory/PRD-abc123 with body: { "stock": 0 } | 200 OK with stock set to 0 and status set to OutOfStock |
| TC-INV-016 | Inventory | Update non-existent product | No product with id PRD-invalid exists | PATCH /api/inventory/PRD-invalid with body: { "name": "Updated Name" } | 404 Not Found |
| TC-INV-017 | Inventory | Update product without permission | User logged in without inventory.manage permission | PATCH /api/inventory/PRD-abc123 with body: { "name": "Hacked Name" } | 403 Forbidden |
| TC-INV-018 | Inventory | Delete an existing product | Product PRD-abc123 exists with no linked transactions | DELETE /api/inventory/PRD-abc123 | 200 OK or 204 No Content |
| TC-INV-019 | Inventory | Delete product linked to purchase order | Product PRD-abc123 exists and is referenced in an open purchase order | DELETE /api/inventory/PRD-abc123 | 409 Conflict with error message indicating product is referenced in active purchase orders |
| TC-INV-020 | Inventory | Delete product linked to sales order | Product PRD-abc123 exists and is referenced in an open sales order | DELETE /api/inventory/PRD-abc123 | 409 Conflict with error message indicating product is referenced in active sales orders |
| TC-INV-021 | Inventory | Delete non-existent product | No product with id PRD-invalid exists | DELETE /api/inventory/PRD-invalid | 404 Not Found |
| TC-INV-022 | Inventory | Delete product without permission | User logged in without inventory.manage permission | DELETE /api/inventory/PRD-abc123 | 403 Forbidden |
| TC-INV-023 | Inventory | Search products by name | Products exist with names containing Cement | GET /api/inventory?search=Cement | 200 OK with products whose name contains Cement |
| TC-INV-024 | Inventory | Search products by SKU | Product with SKU CEM-50 exists | GET /api/inventory?search=CEM-50 | 200 OK with array containing exactly the product with SKU CEM-50 |
| TC-INV-025 | Inventory | Search products by barcode | Product with barcode 8901234567890 exists | GET /api/inventory?search=8901234567890 | 200 OK with array containing exactly the product with that barcode |
| TC-INV-026 | Inventory | Search with no matches | No product matches ZZZZNONEXISTENT | GET /api/inventory?search=ZZZZNONEXISTENT | 200 OK with empty array |
| TC-INV-027 | Inventory | Filter products by category | Products exist in category Building Materials | GET /api/inventory?category=Building+Materials | 200 OK with products only having that category |
| TC-INV-028 | Inventory | Filter products by status InStock | Products with various statuses exist | GET /api/inventory?status=InStock | 200 OK with products only having status InStock |
| TC-INV-029 | Inventory | Filter products by status LowStock | Products with stock <= reorderLevel exist | GET /api/inventory?status=LowStock | 200 OK with products only having status LowStock |
| TC-INV-030 | Inventory | Filter products by status OutOfStock | Products with stock <= 0 exist | GET /api/inventory?status=OutOfStock | 200 OK with products only having status OutOfStock |
| TC-INV-031 | Inventory | Filter products by supplier | Products exist with supplier PTY-supplier1 | GET /api/inventory?supplier=PTY-supplier1 | 200 OK with products only having that supplier |
| TC-INV-032 | Inventory | Filter products by active status | Active and inactive products exist | GET /api/inventory?active=true | 200 OK with products only having active=true |
| TC-INV-033 | Inventory | Filter products by inactive | Active and inactive products exist | GET /api/inventory?active=false | 200 OK with products only having active=false |
| TC-INV-034 | Inventory | Sort products by name ascending | Multiple products exist | GET /api/inventory?sort=name&order=asc | 200 OK with products sorted by name ascending |
| TC-INV-035 | Inventory | Sort products by price descending | Multiple products with varying prices | GET /api/inventory?sort=price&order=desc | 200 OK with products sorted by price descending |
| TC-INV-036 | Inventory | Sort products by stock ascending | Multiple products with varying stock | GET /api/inventory?sort=stock&order=asc | 200 OK with products sorted by stock ascending |
| TC-INV-037 | Inventory | Sort products by created date descending | Products created at different times | GET /api/inventory?sort=createdAt&order=desc | 200 OK with most recently created first |
| TC-INV-038 | Inventory | Product stock status set to InStock automatically | Product has stock > reorderLevel | POST /api/inventory with body: { "name": "Bricks Pack", "sku": "BRK-001", "barcode": "8901234567896", "unit": "pcs", "stock": 1000, "reorderLevel": 100, "price": 50.00 } | 201 Created with status field set to InStock |
| TC-INV-039 | Inventory | Product stock status set to LowStock automatically | Product has stock <= reorderLevel but > 0 | POST /api/inventory with body: { "name": "Nails Box", "sku": "NAIL-001", "barcode": "8901234567897", "unit": "pcs", "stock": 10, "reorderLevel": 20, "price": 5.00 } | 201 Created with status field set to LowStock |
| TC-INV-040 | Inventory | Product stock status set to OutOfStock automatically | Product has stock <= 0 | POST /api/inventory with body: { "name": "Paint Can", "sku": "PNT-001", "barcode": "8901234567898", "unit": "pcs", "stock": 0, "reorderLevel": 10, "price": 250.00 } | 201 Created with status field set to OutOfStock |
| TC-INV-041 | Inventory | Stock status changes from InStock to LowStock after stock reduction | Product PRD-abc123 has stock=50, reorderLevel=20 | PATCH /api/inventory/PRD-abc123 with body: { "stock": 15 } | 200 OK with stock=15 and status changed to LowStock |
| TC-INV-042 | Inventory | Stock status changes from LowStock to OutOfStock after stock reaches zero | Product PRD-abc123 has stock=10, reorderLevel=20 | PATCH /api/inventory/PRD-abc123 with body: { "stock": 0 } | 200 OK with stock=0 and status changed to OutOfStock |
| TC-INV-043 | Inventory | Stock status changes from OutOfStock to InStock after stock addition | Product PRD-abc123 has stock=0, reorderLevel=20 | PATCH /api/inventory/PRD-abc123 with body: { "stock": 100 } | 200 OK with stock=100 and status changed to InStock |
| TC-INV-044 | Inventory | Update product stock to exceed maxStock | Product PRD-abc123 exists with maxStock=2000, stock=1900 | PATCH /api/inventory/PRD-abc123 with body: { "stock": 2500 } | 200 OK with stock=2500 (warning may be returned) |
| TC-INV-045 | Inventory | Bulk create products | User logged in with inventory.manage permission | POST /api/inventory/bulk with 2 valid product objects | 201 Created with array of created products, each with id matching PRD-{hex} |
| TC-INV-046 | Inventory | Bulk create with duplicate SKU in same request | User logged in with inventory.manage permission | POST /api/inventory/bulk with 2 products having same SKU | 409 Conflict with error message indicating duplicate SKU |
| TC-INV-047 | Inventory | Create product with taxRate exceeding 100 | User logged in with inventory.manage permission | POST /api/inventory with taxRate=150 | 400 Bad Request with error indicating taxRate must be between 0 and 100 |
| TC-INV-048 | Inventory | Create product with taxRate 0 (zero-rated) | User logged in with inventory.manage permission | POST /api/inventory with taxRate=0 | 201 Created with taxRate set to 0 |
| TC-INV-049 | Inventory | Create product without unit | User logged in with inventory.manage permission | POST /api/inventory without unit field | 400 Bad Request with error indicating unit is required |
| TC-INV-050 | Inventory | Create product with unit kg | User logged in with inventory.manage permission | POST /api/inventory with unit=kg | 201 Created with unit set to kg |
| TC-INV-051 | Inventory | Create product with unit liter | User logged in with inventory.manage permission | POST /api/inventory with unit=liter | 201 Created with unit set to liter |
| TC-INV-052 | Inventory | Create inventory category | User logged in with inventory.manage permission | POST /api/inventory/categories with body: { "name": "Building Materials", "description": "Cement, bricks, sand, etc." } | 201 Created with id field |
| TC-INV-053 | Inventory | Create duplicate category name | Category Building Materials already exists | POST /api/inventory/categories with same name | 409 Conflict with error message |
| TC-INV-054 | Inventory | Get all categories | Multiple categories exist | GET /api/inventory/categories | 200 OK with array of all categories |
| TC-INV-055 | Inventory | Get category by ID | Category with id CAT-001 exists | GET /api/inventory/categories/CAT-001 | 200 OK with category object |
| TC-INV-056 | Inventory | Get non-existent category | No category with id CAT-invalid exists | GET /api/inventory/categories/CAT-invalid | 404 Not Found |
| TC-INV-057 | Inventory | Update category | Category CAT-001 exists | PATCH /api/inventory/categories/CAT-001 with body: { "name": "Construction Materials" } | 200 OK with updated fields |
| TC-INV-058 | Inventory | Delete unused category | Category CAT-001 exists with no linked products | DELETE /api/inventory/categories/CAT-001 | 200 OK or 204 No Content |
| TC-INV-059 | Inventory | Delete category linked to products | Category CAT-001 exists with linked products | DELETE /api/inventory/categories/CAT-001 | 409 Conflict with error |
| TC-INV-060 | Inventory | Create godown (warehouse) | User logged in with inventory.manage permission | POST /api/inventory/godowns with body: { "name": "Warehouse A", "location": "Kathmandu", "capacity": 10000 } | 201 Created with id |
| TC-INV-061 | Inventory | Create duplicate godown name | Godown Warehouse A already exists | POST /api/inventory/godowns with name Warehouse A again | 409 Conflict with error |
| TC-INV-062 | Inventory | Get all godowns | Multiple godowns exist | GET /api/inventory/godowns | 200 OK with array of all godowns |
| TC-INV-063 | Inventory | Get godown by ID | Godown GDW-001 exists | GET /api/inventory/godowns/GDW-001 | 200 OK with godown object |
| TC-INV-064 | Inventory | Get non-existent godown | No godown GDW-invalid exists | GET /api/inventory/godowns/GDW-invalid | 404 Not Found |
| TC-INV-065 | Inventory | Update godown | Godown GDW-001 exists | PATCH /api/inventory/godowns/GDW-001 with body: { "name": "Updated Warehouse", "capacity": 15000 } | 200 OK with updated fields |
| TC-INV-066 | Inventory | Delete godown with no stock | Godown GDW-001 exists and is empty | DELETE /api/inventory/godowns/GDW-001 | 200 OK or 204 No Content |
| TC-INV-067 | Inventory | Delete godown with stock | Godown GDW-001 has product stock assigned | DELETE /api/inventory/godowns/GDW-001 | 409 Conflict with error |
| TC-INV-068 | Inventory | Delete godown without permission | User without inventory.manage | DELETE /api/inventory/godowns/GDW-001 | 403 Forbidden |
| TC-INV-069 | Inventory | Create product batch | Product PRD-abc123 exists | POST /api/inventory/batches with body: { "productId": "PRD-abc123", "batchNo": "BATCH-001", "expiryDate": "2026-12-31", "quantity": 100, "costPrice": 320.00 } | 201 Created with batch id |
| TC-INV-070 | Inventory | Create batch for non-existent product | No product PRD-invalid exists | POST /api/inventory/batches with productId=PRD-invalid | 404 Not Found |
| TC-INV-071 | Inventory | Get batches by product ID | Product PRD-abc123 has 3 batches | GET /api/inventory/batches?productId=PRD-abc123 | 200 OK with 3 batches |
| TC-INV-072 | Inventory | Get batch by ID | Batch BTCH-001 exists | GET /api/inventory/batches/BTCH-001 | 200 OK with batch object |
| TC-INV-073 | Inventory | Update batch quantity | Batch BTCH-001 exists with quantity 100 | PATCH /api/inventory/batches/BTCH-001 with body: { "quantity": 150 } | 200 OK with quantity=150 |
| TC-INV-074 | Inventory | Delete batch | Batch BTCH-001 exists with no linked movements | DELETE /api/inventory/batches/BTCH-001 | 200 OK or 204 No Content |
| TC-INV-075 | Inventory | Record stock movement (inward) | Product PRD-abc123 stock=500 | POST /api/inventory/movements with body: { "productId": "PRD-abc123", "type": "inward", "quantity": 100, "reference": "PO-001", "godownId": "GDW-001" } | 201 Created and stock becomes 600 |
| TC-INV-076 | Inventory | Record stock movement (outward) | Product PRD-abc123 stock=500 | POST /api/inventory/movements with body: { "productId": "PRD-abc123", "type": "outward", "quantity": 50, "reference": "SO-001", "godownId": "GDW-001" } | 201 Created and stock becomes 450 |
| TC-INV-077 | Inventory | Outward movement with insufficient stock | Product stock=10, request 100 outward | POST /api/inventory/movements with outward quantity=100 | 400 Bad Request with insufficient stock error |
| TC-INV-078 | Inventory | Get stock movements for a product | Product PRD-abc123 has 5 movements | GET /api/inventory/movements?productId=PRD-abc123 | 200 OK with 5 movement records |
| TC-INV-079 | Inventory | Get stock movements by type | 3 inward, 2 outward movements exist | GET /api/inventory/movements?type=outward | 200 OK with 2 outward |
| TC-INV-080 | Inventory | Get stock movements within date range | Movements in June 2026 | GET /api/inventory/movements?startDate=2026-06-01&endDate=2026-06-30 | 200 OK with movements between dates |
| TC-INV-081 | Inventory | Create stock group | User logged in with inventory.manage permission | POST /api/inventory/stock-groups with body: { "name": "Raw Materials", "description": "All raw material items" } | 201 Created with id |
| TC-INV-082 | Inventory | Create duplicate stock group name | Stock group Raw Materials exists | POST /api/inventory/stock-groups with same name | 409 Conflict with error |
| TC-INV-083 | Inventory | Get all stock groups | 5 stock groups exist | GET /api/inventory/stock-groups | 200 OK with 5 groups |
| TC-INV-084 | Inventory | Assign product to stock group | Group GRP-001 and product PRD-abc123 exist | POST /api/inventory/stock-groups/GRP-001/products with body: { "productId": "PRD-abc123" } | 200 OK with confirmation |
| TC-INV-085 | Inventory | Remove product from stock group | Product assigned to GRP-001 | DELETE /api/inventory/stock-groups/GRP-001/products/PRD-abc123 | 200 OK or 204 No Content |
| TC-INV-086 | Inventory | Get stock valuation for a product | Product costPrice=320.00, stock=500 | GET /api/inventory/valuation/PRD-abc123 | 200 OK with totalValue=160000.00 |
| TC-INV-087 | Inventory | Get stock valuation for all products | Multiple products exist | GET /api/inventory/valuation | 200 OK with array of valuations |
| TC-INV-088 | Inventory | Average cost calculation on inward movement | Product costPrice=320, stock=500; inward 100 at 340 | POST /api/inventory/movements with inward 100 units at unitCost=340; then GET /api/inventory/PRD-abc123 | costPrice becomes 323.33 |
| TC-INV-089 | Inventory | Create purchase order | User logged in with inventory.manage permission | POST /api/inventory/purchase-orders with supplierId, items | 201 Created with id and status=draft |
| TC-INV-090 | Inventory | Create purchase order with empty items | User logged in with inventory.manage permission | POST /api/inventory/purchase-orders with items=[] | 400 Bad Request with error |
| TC-INV-091 | Inventory | Get all purchase orders | 10 purchase orders exist | GET /api/inventory/purchase-orders | 200 OK with paginated list |
| TC-INV-092 | Inventory | Get purchase order by ID | PO PO-001 exists | GET /api/inventory/purchase-orders/PO-001 | 200 OK with full PO including items |
| TC-INV-093 | Inventory | Update purchase order status to ordered | PO PO-001 exists with status draft | PATCH /api/inventory/purchase-orders/PO-001 with body: { "status": "ordered" } | 200 OK with status=ordered |
| TC-INV-094 | Inventory | Receive purchase order | PO PO-001 exists with status ordered | PATCH /api/inventory/purchase-orders/PO-001 with body: { "status": "received" } | 200 OK with status=received and stock increased |
| TC-INV-095 | Inventory | Cancel purchase order | PO PO-001 exists with status draft | PATCH /api/inventory/purchase-orders/PO-001 with body: { "status": "cancelled" } | 200 OK with status=cancelled |
| TC-INV-096 | Inventory | Delete draft purchase order | PO PO-001 exists with status draft | DELETE /api/inventory/purchase-orders/PO-001 | 200 OK or 204 No Content |
| TC-INV-097 | Inventory | Delete received purchase order | PO PO-001 exists with status received | DELETE /api/inventory/purchase-orders/PO-001 | 409 Conflict with error |
| TC-INV-098 | Inventory | Create sales order | User logged in with inventory.manage permission | POST /api/inventory/sales-orders with customerId, items | 201 Created with id and status=draft |
| TC-INV-099 | Inventory | Create sales order with insufficient stock | Product stock=5, order qty=10 | POST /api/inventory/sales-orders with qty exceeding stock | 400 Bad Request with insufficient stock error |
| TC-INV-100 | Inventory | Convert sales order to invoice | SO SO-001 exists with status confirmed | POST /api/inventory/sales-orders/SO-001/convert | 201 Created with invoice, stock reduced |
| TC-INV-101 | Inventory | Transfer stock between godowns | GDW-001 has 100 units, GDW-002 exists | POST /api/inventory/stock-transfers with { "productId": "PRD-abc123", "quantity": 30, "fromGodownId": "GDW-001", "toGodownId": "GDW-002" } | 201 Created, source=70, dest increased by 30 |
| TC-INV-102 | Inventory | Transfer stock exceeding source godown stock | GDW-001 has 10 units | POST /api/inventory/stock-transfers with quantity=50 from GDW-001 | 400 Bad Request with insufficient stock error |
| TC-INV-103 | Inventory | Transfer to non-existent godown | GDW-001 exists, GDW-invalid does not | POST /api/inventory/stock-transfers to GDW-invalid | 404 Not Found |
| TC-INV-104 | Inventory | Transfer from non-existent godown | GDW-invalid does not exist | POST /api/inventory/stock-transfers from GDW-invalid | 404 Not Found |
| TC-INV-105 | Inventory | Get all stock transfers | 5 transfers exist | GET /api/inventory/stock-transfers | 200 OK with 5 transfers |
| TC-INV-106 | Inventory | Get transfers by godown | 3 from GDW-001, 2 from GDW-002 | GET /api/inventory/stock-transfers?fromGodownId=GDW-001 | 200 OK with 3 |
| TC-INV-107 | Inventory | Get stock transfer by ID | Transfer TRF-001 exists | GET /api/inventory/stock-transfers/TRF-001 | 200 OK with full transfer |
| TC-INV-108 | Inventory | Create product without SKU (auto-generate) | User logged in with inventory.manage permission | POST /api/inventory without SKU | 201 Created with auto-generated SKU |
| TC-INV-109 | Inventory | Update product to set active=false | Product PRD-abc123 exists with active=true | PATCH /api/inventory/PRD-abc123 with body: { "active": false } | 200 OK with active=false |
| TC-INV-110 | Inventory | Get only active products | Active and inactive products exist | GET /api/inventory?active=true&limit=100 | 200 OK with only active products |
| TC-INV-111 | Inventory | Create product with reorderLevel higher than stock | User logged in with inventory.manage permission | POST /api/inventory with stock=5, reorderLevel=50 | 201 Created with status=LowStock |
| TC-INV-112 | Inventory | Get inventory summary/dashboard stats | Products with various stock statuses | GET /api/inventory/summary | 200 OK with totalProducts, totalStock, lowStockCount, outOfStockCount, totalValue |
| TC-INV-113 | Inventory | Export inventory to CSV | Multiple products exist | GET /api/inventory/export?format=csv | 200 OK with Content-Type text/csv |
| TC-INV-114 | Inventory | Import inventory from CSV | User logged in with inventory.manage permission | POST /api/inventory/import with multipart CSV file | 200 OK with imported count and errors array |
| TC-INV-115 | Inventory | Import CSV with invalid data (negative price) | CSV has row with negative price | POST /api/inventory/import with invalid CSV | 200 OK with imported count and errors describing issue |
| TC-INV-116 | Inventory | Get low stock products | Products with stock <= reorderLevel exist | GET /api/inventory?status=LowStock | 200 OK with LowStock products |
| TC-INV-117 | Inventory | Get out of stock products | Products with stock <= 0 exist | GET /api/inventory?status=OutOfStock | 200 OK with products having stock<=0 |
| TC-INV-118 | Inventory | Update product costPrice | Product PRD-abc123 exists with costPrice=320.00 | PATCH /api/inventory/PRD-abc123 with body: { "costPrice": 350.00 } | 200 OK with costPrice=350.00 |
| TC-INV-119 | Inventory | Get product with image field | Product has productImage URL set | GET /api/inventory/PRD-abc123 | 200 OK with productImage field |
| TC-INV-120 | Inventory | Update product image | Product PRD-abc123 exists with productImage=null | PATCH /api/inventory/PRD-abc123 with body: { "productImage": "https://cdn.example.com/img.jpg" } | 200 OK with productImage set |
| TC-INV-121 | Inventory | Create product with maxStock validation | User logged in with inventory.manage permission | POST /api/inventory with maxStock=200 | 201 Created with maxStock=200 |
| TC-INV-122 | Inventory | Create product with brand field | User logged in with inventory.manage permission | POST /api/inventory with brand=Samsung | 201 Created with brand set |
| TC-INV-123 | Inventory | Filter products by brand | Samsung and LG products exist | GET /api/inventory?brand=Samsung | 200 OK with only Samsung products |
| TC-INV-124 | Inventory | Get products with multiple filters | Various products exist | GET /api/inventory?category=Electronics&status=InStock&active=true | 200 OK with matching products |
| TC-INV-125 | Inventory | Paginate with page exceeding total | 100 products exist | GET /api/inventory?page=100&limit=20 | 200 OK with empty data, total=100 |
| TC-INV-126 | Inventory | Batch update product prices | User logged in with inventory.manage permission | POST /api/inventory/batch-update with productIds and price update | 200 OK with confirmation |
| TC-INV-127 | Inventory | Create product with invalid unit value | User logged in with inventory.manage permission | POST /api/inventory with unit=gallons | 400 Bad Request - unit must be pcs, kg, or liter |
| TC-INV-128 | Inventory | Get movements paginated | 50 movements exist | GET /api/inventory/movements?page=1&limit=10 | 200 OK with 10 movements, total=50 |
| TC-INV-129 | Inventory | Get product with taxRate field | Product exists with price=380, taxRate=13 | GET /api/inventory/PRD-abc123 | 200 OK with taxRate=13 |
| TC-INV-130 | Inventory | Create godown without name | User logged in with inventory.manage permission | POST /api/inventory/godowns without name field | 400 Bad Request |
| TC-INV-131 | Inventory | Get godown with stock summary | GDW-001 has multiple products | GET /api/inventory/godowns/GDW-001/summary | 200 OK with stockCount, capacityUsed |
| TC-INV-132 | Inventory | Update category without permission | User without inventory.manage | PATCH /api/inventory/categories/CAT-001 | 403 Forbidden |
| TC-INV-133 | Inventory | Create stock group without name | User logged in with inventory.manage permission | POST /api/inventory/stock-groups without name | 400 Bad Request |
| TC-INV-134 | Inventory | Update stock group | Group GRP-001 exists | PATCH /api/inventory/stock-groups/GRP-001 with body: { "name": "Updated Name" } | 200 OK with updated name |
| TC-INV-135 | Inventory | Delete stock group (empty) | Group GRP-001 exists, no products | DELETE /api/inventory/stock-groups/GRP-001 | 200 OK or 204 |
| TC-INV-136 | Inventory | Delete stock group with linked products | Group GRP-001 has products | DELETE /api/inventory/stock-groups/GRP-001 | 409 Conflict |
| TC-INV-137 | Inventory | Get valuation with date filter | Valuation data across months | GET /api/inventory/valuation?date=2026-06-27 | 200 OK with snapshot as of date |
| TC-INV-138 | Inventory | Record movement without productId | User logged in with inventory.manage permission | POST /api/inventory/movements without productId | 400 Bad Request |
| TC-INV-139 | Inventory | Record movement without type | User logged in with inventory.manage permission | POST /api/inventory/movements without type | 400 Bad Request |
| TC-INV-140 | Inventory | Record movement with zero quantity | User logged in with inventory.manage permission | POST /api/inventory/movements with quantity=0 | 400 Bad Request |
| TC-INV-141 | Inventory | Record movement with negative quantity | User logged in with inventory.manage permission | POST /api/inventory/movements with quantity=-10 | 400 Bad Request |
| TC-INV-142 | Inventory | Get batch movements | Batch BTCH-001 has 3 movements | GET /api/inventory/batches/BTCH-001/movements | 200 OK with 3 movements |
| TC-INV-143 | Inventory | Create purchase order without supplier | User logged in with inventory.manage permission | POST /api/inventory/purchase-orders without supplierId | 400 Bad Request |
| TC-INV-144 | Inventory | Create PO with non-existent supplier | Supplier PTY-invalid does not exist | POST /api/inventory/purchase-orders with supplierId=PTY-invalid | 404 Not Found |
| TC-INV-145 | Inventory | Get purchase orders filtered by status | 5 draft, 3 ordered, 2 received POs | GET /api/inventory/purchase-orders?status=ordered | 200 OK with 3 |
| TC-INV-146 | Inventory | Get POs filtered by supplier | 7 from PTY-1, 3 from PTY-2 | GET /api/inventory/purchase-orders?supplierId=PTY-supplier1 | 200 OK with 7 |
| TC-INV-147 | Inventory | Get POs within date range | Orders in May and June 2026 | GET /api/inventory/purchase-orders?startDate=2026-06-01&endDate=2026-06-30 | 200 OK with June POs |
| TC-INV-148 | Inventory | Update PO items (draft) | PO-001 exists with status draft | PATCH /api/inventory/purchase-orders/PO-001 with updated items | 200 OK with updated items |
| TC-INV-149 | Inventory | Update PO items after ordered | PO-001 exists with status ordered | PATCH /api/inventory/purchase-orders/PO-001 with updated items | 400 Bad Request |
| TC-INV-150 | Inventory | Create sales order without customer | User logged in with inventory.manage permission | POST /api/inventory/sales-orders without customerId | 400 Bad Request |
| TC-INV-151 | Inventory | Get sales orders by customer | Customer PTY-customer1 has 8 orders | GET /api/inventory/sales-orders?customerId=PTY-customer1 | 200 OK with 8 |
| TC-INV-152 | Inventory | Get sales orders by status | 4 draft, 3 confirmed, 2 invoiced | GET /api/inventory/sales-orders?status=confirmed | 200 OK with 3 |
| TC-INV-153 | Inventory | Cancel sales order | SO-001 exists with status draft | PATCH /api/inventory/sales-orders/SO-001 with body: { "status": "cancelled" } | 200 OK with status=cancelled |
| TC-INV-154 | Inventory | Confirm sales order | SO-001 exists with status draft | PATCH /api/inventory/sales-orders/SO-001 with body: { "status": "confirmed" } | 200 OK with status=confirmed |
| TC-INV-155 | Inventory | Confirm sales order with insufficient stock | SO-001 has 10 units, stock=5 | PATCH /api/inventory/sales-orders/SO-001 with status=confirmed | 400 Bad Request with insufficient stock |
| TC-INV-156 | Inventory | Delete draft sales order | SO-001 exists with status draft | DELETE /api/inventory/sales-orders/SO-001 | 200 OK or 204 |
| TC-INV-157 | Inventory | Delete confirmed sales order | SO-001 exists with status confirmed | DELETE /api/inventory/sales-orders/SO-001 | 409 Conflict |
| TC-INV-158 | Inventory | Get stock transfer by reference | Transfer exists with reference PO-001 | GET /api/inventory/stock-transfers?reference=PO-001 | 200 OK with matching transfer |
| TC-INV-159 | Inventory | Get product stock across all godowns | Product in GDW-001 and GDW-002 | GET /api/inventory/PRD-abc123/godown-stock | 200 OK with stock per godown |
| TC-INV-160 | Inventory | Create product with very long name | User logged in with inventory.manage | POST /api/inventory with name > 255 chars | 400 Bad Request |
| TC-INV-161 | Inventory | Create product with special characters in name | User logged in with inventory.manage | POST /api/inventory with name containing special chars like #, (), - | 201 Created with name stored as provided |
| TC-INV-162 | Inventory | Update product to set supplier | Product PRD-abc123 exists with supplier=null | PATCH /api/inventory/PRD-abc123 with body: { "supplier": "PTY-supplier1" } | 200 OK |
| TC-INV-163 | Inventory | Update product to set location | Product PRD-abc123 exists with location=null | PATCH /api/inventory/PRD-abc123 with body: { "location": "Shelf A-12, Warehouse B" } | 200 OK |
| TC-INV-164 | Inventory | Get movements for non-existent product | Product PRD-invalid does not exist | GET /api/inventory/movements?productId=PRD-invalid | 200 OK with empty array |
| TC-INV-165 | Inventory | Update batch without permission | User without inventory.manage | PATCH /api/inventory/batches/BTCH-001 | 403 Forbidden |
| TC-INV-166 | Inventory | Create batch with past expiry date | Product PRD-abc123 exists | POST /api/inventory/batches with expiryDate=2020-01-01 | 400 Bad Request if future dates enforced |
| TC-INV-167 | Inventory | Get valuation for non-existent product | No product PRD-invalid exists | GET /api/inventory/valuation/PRD-invalid | 404 Not Found |
| TC-INV-168 | Inventory | Create PO with qty exceeding maxStock | Product maxStock=200, order qty=500 | POST /api/inventory/purchase-orders with qty=500 | 400 Bad Request with warning |
| TC-INV-169 | Inventory | Get products with zero stock | Products with stock=0 and >0 exist | GET /api/inventory?stock=0 | 200 OK with products having stock=0 |
| TC-INV-170 | Inventory | Update product reorderLevel to negative | Product PRD-abc123 exists | PATCH /api/inventory/PRD-abc123 with body: { "reorderLevel": -5 } | 400 Bad Request |
| TC-INV-171 | Inventory | Batch delete products (all free) | 3 products with no linked transactions | POST /api/inventory/batch-delete with 3 productIds | 200 OK with confirmation of 3 deleted |
| TC-INV-172 | Inventory | Batch delete with mixed states | 2 free, 1 linked to PO | POST /api/inventory/batch-delete with mixed products | 207 Multi-Status with deleted and errors |
| TC-INV-173 | Inventory | Sort products by created date ascending | Products created at different times | GET /api/inventory?sort=createdAt&order=asc | 200 OK with oldest first |
| TC-INV-174 | Inventory | Sort products by name descending | Multiple products exist | GET /api/inventory?sort=name&order=desc | 200 OK with reverse alphabetical |
| TC-INV-175 | Inventory | Create product with costPrice > price | User logged in with inventory.manage | POST /api/inventory with price=100, costPrice=150 | 201 Created (system allows it) |
| TC-INV-176 | Inventory | Transfer stock from godown to itself | GDW-001 exists | POST /api/inventory/stock-transfers from GDW-001 to GDW-001 | 400 Bad Request - must differ |
| TC-INV-177 | Inventory | Get batch by batch number | Batch exists with batchNo BATCH-001 | GET /api/inventory/batches?batchNo=BATCH-001 | 200 OK with matching batch |
| TC-INV-178 | Inventory | Update PO expected date | PO-001 exists with status ordered | PATCH /api/inventory/purchase-orders/PO-001 with body: { "expectedDate": "2026-08-01" } | 200 OK |
| TC-INV-179 | Inventory | Create product with notes field | User logged in with inventory.manage | POST /api/inventory with notes=Handle with care | 201 Created with notes stored |
| TC-INV-180 | Inventory | Get recently created products | Products created at various times | GET /api/inventory?sort=createdAt&order=desc&limit=5 | 200 OK with 5 most recent |
| TC-INV-181 | Inventory | Verify status=InStock when stock > reorderLevel | Product stock=500, reorderLevel=50 | GET /api/inventory/PRD-abc123 | 200 OK with status=InStock |
| TC-INV-182 | Inventory | Verify status=LowStock at boundary (stock == reorderLevel) | Product stock=50, reorderLevel=50 | PATCH /api/inventory/PRD-abc123 with stock=50, reorderLevel=50; GET product | 200 OK with status=LowStock |
| TC-INV-183 | Inventory | Verify status=InStock at boundary (stock == reorderLevel+1) | Product stock=51, reorderLevel=50 | PATCH /api/inventory/PRD-abc123 with stock=51; GET product | 200 OK with status=InStock |
| TC-INV-184 | Inventory | Verify status=OutOfStock at stock=0 | Product has stock=0 | PATCH /api/inventory/PRD-abc123 with stock=0; GET product | 200 OK with status=OutOfStock |
| TC-INV-185 | Inventory | Get product with all optional fields as null | Product exists with only required fields | POST /api/inventory with minimal fields; GET that product | 200 OK with optional fields=null |
| TC-INV-186 | Inventory | Create product with maxStock equal to stock | User logged in with inventory.manage | POST /api/inventory with stock=100, maxStock=100 | 201 Created |
| TC-INV-187 | Inventory | Access inventory endpoint without auth | No auth token | GET /api/inventory | 401 Unauthorized |
| TC-INV-188 | Inventory | Access inventory with expired token | Expired JWT | GET /api/inventory with Bearer expiredToken | 401 Unauthorized |
| TC-INV-189 | Inventory | Get LowStock and OutOfStock counts via summary | 3 LowStock, 2 OutOfStock | GET /api/inventory/summary | 200 OK with lowStockCount=3, outOfStockCount=2 |
| TC-INV-190 | Inventory | Get valuation total across all products | 5 products with total value 500000 | GET /api/inventory/valuation | 200 OK with grandTotal=500000.00 |
| TC-INV-191 | Inventory | Create product variant (different SKU) | Product T-Shirt Red exists | POST /api/inventory with name=T-Shirt Blue, different SKU/barcode | 201 Created with distinct id |
| TC-INV-192 | Inventory | Delete category without permission | User without inventory.manage | DELETE /api/inventory/categories/CAT-001 | 403 Forbidden |
| TC-INV-193 | Inventory | Update category name to empty string | Category CAT-001 exists | PATCH /api/inventory/categories/CAT-001 with body: { "name": "" } | 400 Bad Request |
| TC-INV-194 | Inventory | Outward movement exceeding stock | Product has stock=10 | POST /api/inventory/movements with outward quantity=20 | 400 Bad Request |
| TC-INV-195 | Inventory | Get stock transfer with invalid ID | No valid ID pattern | GET /api/inventory/stock-transfers/INVALID | 400 Bad Request |
| TC-INV-196 | Inventory | Create PO with rate zero | User logged in with inventory.manage | POST /api/inventory/purchase-orders with rate=0 | 400 Bad Request |
| TC-INV-197 | Inventory | Create SO with rate zero | User logged in with inventory.manage | POST /api/inventory/sales-orders with rate=0 | 400 Bad Request |
| TC-INV-198 | Inventory | Create SO with quantity zero | User logged in with inventory.manage | POST /api/inventory/sales-orders with quantity=0 | 400 Bad Request |
| TC-INV-199 | Inventory | Get categories with pagination | 25 categories exist | GET /api/inventory/categories?page=1&limit=10 | 200 OK with 10, total=25 |
| TC-INV-200 | Inventory | Verify barcode uniqueness on update | Product A has barcode X, B has Y | PATCH /api/inventory/PRD-B with body: { "barcode": "X" } | 409 Conflict with error |
| TC-PUR-001 | Purchases | Create a purchase with all required fields | User logged in with purchases.manage permission | POST /api/purchases with invoiceNo, supplierId, items, subtotal, tax, grandTotal, status=completed | 201 Created with id matching PUR-{hex} |
| TC-PUR-002 | Purchases | Create purchase without invoiceNo | User logged in with purchases.manage permission | POST /api/purchases without invoiceNo | 400 Bad Request with error |
| TC-PUR-003 | Purchases | Create purchase with duplicate invoiceNo | Existing purchase has invoiceNo PUR-001 | POST /api/purchases with same invoiceNo | 409 Conflict |
| TC-PUR-004 | Purchases | Create purchase without supplierId | User logged in with purchases.manage | POST /api/purchases without supplierId | 400 Bad Request |
| TC-PUR-005 | Purchases | Create purchase with non-existent supplier | Supplier PTY-invalid does not exist | POST /api/purchases with supplierId=PTY-invalid | 404 Not Found |
| TC-PUR-006 | Purchases | Create purchase without items array | User logged in with purchases.manage | POST /api/purchases without items | 400 Bad Request |
| TC-PUR-007 | Purchases | Create purchase with empty items array | User logged in with purchases.manage | POST /api/purchases with items=[] | 400 Bad Request |
| TC-PUR-008 | Purchases | Create purchase with non-existent product | Product PRD-invalid does not exist | POST /api/purchases with productId=PRD-invalid | 404 Not Found |
| TC-PUR-009 | Purchases | Create purchase with multiple items | 2 products exist | POST /api/purchases with 2 items | 201 Created with 2 items in response |
| TC-PUR-010 | Purchases | Create purchase without purchases.manage permission | User without purchases.manage | POST /api/purchases | 403 Forbidden |
| TC-PUR-011 | Purchases | Get all purchases with default pagination | 25+ purchases exist | GET /api/purchases | 200 OK with paginated list |
| TC-PUR-012 | Purchases | Get all purchases with custom pagination | 100 purchases exist | GET /api/purchases?page=3&limit=10 | 200 OK with 10, page=3 |
| TC-PUR-013 | Purchases | Get purchase by ID | Purchase PUR-abc123 exists | GET /api/purchases/PUR-abc123 | 200 OK with full purchase object |
| TC-PUR-014 | Purchases | Get purchase by non-existent ID | No purchase PUR-invalid exists | GET /api/purchases/PUR-invalid | 404 Not Found |
| TC-PUR-015 | Purchases | Update purchase status to completed | Purchase PUR-abc123 exists with status draft | PATCH /api/purchases/PUR-abc123 with body: { "status": "completed" } | 200 OK with status=completed and stock increased |
| TC-PUR-016 | Purchases | Update purchase items (draft) | Purchase PUR-abc123 exists with status draft | PATCH /api/purchases/PUR-abc123 with updated items | 200 OK |
| TC-PUR-017 | Purchases | Update purchase after completion | Purchase PUR-abc123 exists with status completed | PATCH /api/purchases/PUR-abc123 with item changes | 400 Bad Request |
| TC-PUR-018 | Purchases | Update non-existent purchase | No purchase PUR-invalid exists | PATCH /api/purchases/PUR-invalid | 404 Not Found |
| TC-PUR-019 | Purchases | Update purchase without permission | User without purchases.manage | PATCH /api/purchases/PUR-abc123 | 403 Forbidden |
| TC-PUR-020 | Purchases | Delete draft purchase | Purchase PUR-abc123 exists with status draft | DELETE /api/purchases/PUR-abc123 | 200 OK or 204 |
| TC-PUR-021 | Purchases | Delete completed purchase | Purchase PUR-abc123 exists with status completed | DELETE /api/purchases/PUR-abc123 | 409 Conflict |
| TC-PUR-022 | Purchases | Delete non-existent purchase | No purchase PUR-invalid exists | DELETE /api/purchases/PUR-invalid | 404 Not Found |
| TC-PUR-023 | Purchases | Delete purchase without permission | User without purchases.manage | DELETE /api/purchases/PUR-abc123 | 403 Forbidden |
| TC-PUR-024 | Purchases | Search purchases by invoice number | Purchase with invoiceNo PUR-2026-001 exists | GET /api/purchases?search=PUR-2026-001 | 200 OK with matching purchase |
| TC-PUR-025 | Purchases | Search purchases by supplier name | Supplier Ram Traders has purchases | GET /api/purchases?search=Ram+Traders | 200 OK with matching purchases |
| TC-PUR-026 | Purchases | Filter purchases by supplier | Supplier PTY-supplier1 has 8 purchases | GET /api/purchases?supplierId=PTY-supplier1 | 200 OK with 8 |
| TC-PUR-027 | Purchases | Filter purchases by status | Completed purchases exist | GET /api/purchases?status=completed | 200 OK with only completed |
| TC-PUR-028 | Purchases | Filter purchases by date range | Purchases in June 2026 | GET /api/purchases?startDate=2026-06-01&endDate=2026-06-30 | 200 OK with June purchases |
| TC-PUR-029 | Purchases | Sort purchases by date descending | Purchases on different dates | GET /api/purchases?sort=date&order=desc | 200 OK with most recent first |
| TC-PUR-030 | Purchases | Sort purchases by grandTotal ascending | Purchases with varying totals | GET /api/purchases?sort=grandTotal&order=asc | 200 OK with smallest first |
| TC-PUR-031 | Purchases | Create completed purchase and verify stock increase | Product stock=500 | POST /api/purchases as completed with 100 units; GET /api/inventory/product | 201 Created then 200 OK with stock=600 |
| TC-PUR-032 | Purchases | Draft purchase does not increase stock | Product stock=500 | POST /api/purchases as draft with 100 units; GET /api/inventory/product | 201 Created then stock still 500 |
| TC-PUR-033 | Purchases | Cancel completed purchase restores stock | Purchase added 100 units to stock (500 to 600) | PATCH /api/purchases/PUR-xxx with status=cancelled; GET product inventory | 200 OK then stock=500 |
| TC-PUR-034 | Purchases | Create purchase with discount | User logged in with purchases.manage | POST /api/purchases with discount=1000 | 201 Created with discount applied |
| TC-PUR-035 | Purchases | Create purchase with discount exceeding subtotal | User logged in with purchases.manage | POST /api/purchases with discount > subtotal | 400 Bad Request |
| TC-PUR-036 | Purchases | Create purchase with negative discount | User logged in with purchases.manage | POST /api/purchases with discount=-100 | 400 Bad Request |
| TC-PUR-037 | Purchases | Create purchase with negative tax | User logged in with purchases.manage | POST /api/purchases with tax=-50 | 400 Bad Request |
| TC-PUR-038 | Purchases | Create purchase with negative grandTotal | User logged in with purchases.manage | POST /api/purchases resulting in negative grandTotal | 400 Bad Request |
| TC-PUR-039 | Purchases | Get purchases by supplier with date range | Supplier has purchases in June and July | GET /api/purchases?supplierId=PTY-1&startDate=2026-06-01&endDate=2026-06-30 | 200 OK with only June purchases |
| TC-PUR-040 | Purchases | Get purchase summary/aggregate | Multiple purchases exist | GET /api/purchases/summary | 200 OK with totalPurchases, totalAmount, averageAmount |
| TC-PUR-041 | Purchases | Export purchases to CSV | Purchases exist | GET /api/purchases/export?format=csv | 200 OK with Content-Type text/csv |
| TC-PUR-042 | Purchases | Create purchase with supplierName only | User logged in with purchases.manage | POST /api/purchases with supplierName instead of supplierId | 201 Created or 400 depending on config |
| TC-PUR-043 | Purchases | SupplierId and supplierName mismatch resolved | Supplier id PTY-1 has name Ram Traders | POST /api/purchases with correct supplierId but wrong supplierName | 201 Created with actual supplierName from DB |
| TC-PUR-044 | Purchases | Get purchase with item details | Purchase has 3 items | GET /api/purchases/PUR-abc123 | 200 OK with items array each having productId, quantity, rate, amount |
| TC-PUR-045 | Purchases | Update status from draft to cancelled | Purchase exists with status draft | PATCH /api/purchases/PUR-abc123 with body: { "status": "cancelled" } | 200 OK |
| TC-PUR-046 | Purchases | Update status from completed to cancelled | Purchase exists with status completed | PATCH /api/purchases/PUR-abc123 with status=cancelled; GET product inventory | 200 OK then stock restored |
| TC-PUR-047 | Purchases | Restore cancelled purchase to completed | Purchase exists with status cancelled | PATCH /api/purchases/PUR-abc123 with status=completed; GET product inventory | 200 OK then stock increased |
| TC-PUR-048 | Purchases | Search purchases with no results | No match for ZZZZ | GET /api/purchases?search=ZZZZNONEXISTENT | 200 OK with empty array |
| TC-PUR-049 | Purchases | Create purchase with negative item quantity | User logged in with purchases.manage | POST /api/purchases with quantity=-5 | 400 Bad Request |
| TC-PUR-050 | Purchases | Create purchase with negative item rate | User logged in with purchases.manage | POST /api/purchases with rate=-100 | 400 Bad Request |
| TC-PUR-051 | Purchases | Complete purchase updates average cost | Product costPrice=320, stock=500 | POST /api/purchases with 100 units at rate=340; GET product | 201 Created then costPrice becomes 323.33 |
| TC-PUR-052 | Purchases | Item amount mismatch with qty*rate | qty=10, rate=100, amount=900 | POST /api/purchases with mismatched item amount | 400 Bad Request or recalculated |
| TC-PUR-053 | Purchases | Non-numeric string in numeric field | quantity=ten | POST /api/purchases with quantity string | 400 Bad Request |
| TC-PUR-054 | Purchases | Create purchase with null items | User logged in with purchases.manage | POST /api/purchases with items=null | 400 Bad Request |
| TC-PUR-055 | Purchases | Get purchases with multi-filter and pagination | 50 purchases, 3 suppliers | GET /api/purchases?supplierId=PTY-1&status=completed&page=1&limit=5 | 200 OK with 5 from that supplier |
| TC-PUR-056 | Purchases | Verify audit fields on purchase | Purchase just created | POST /api/purchases; GET /api/purchases/PUR-id | 201 then 200 with createdBy, createdAt, updatedAt |
| TC-PUR-057 | Purchases | Create purchase with future date | User logged in with purchases.manage | POST /api/purchases with date=2030-01-01 | 201 Created |
| TC-PUR-058 | Purchases | Create purchase with historical date | User logged in with purchases.manage | POST /api/purchases with date=2020-01-01 | 201 Created |
| TC-PUR-059 | Purchases | Access purchases without authentication | No auth token | GET /api/purchases | 401 Unauthorized |
| TC-PUR-060 | Purchases | Access purchases with expired token | Expired JWT | GET /api/purchases with expired Bearer token | 401 Unauthorized |
| TC-PUR-061 | Purchases | Create purchase with per-item taxRate | User logged in with purchases.manage | POST /api/purchases with items having taxRate=13 | 201 Created with tax details |
| TC-PUR-062 | Purchases | Create purchase with zero tax | User logged in with purchases.manage | POST /api/purchases with tax=0 | 201 Created |
| TC-PUR-063 | Purchases | Sort purchases by grandTotal descending | Purchases with totals 1000, 5000, 10000 | GET /api/purchases?sort=grandTotal&order=desc | 200 OK with 10000, 5000, 1000 |
| TC-PUR-064 | Purchases | Filter purchases by multiple statuses | Draft, completed, cancelled exist | GET /api/purchases?status=draft,completed | 200 OK with both |
| TC-PUR-065 | Purchases | Duplicate product in purchase items | Same product PRD-abc123 twice in items | POST /api/purchases with duplicate product entries | 400 Bad Request or merged |
| TC-PUR-066 | Purchases | Purchase invoiceNo with special characters | User logged in with purchases.manage | POST /api/purchases with invoiceNo containing / @ etc | 201 Created |
| TC-PUR-067 | Purchases | Update purchase discount | Purchase exists with status draft, discount=0 | PATCH /api/purchases/PUR-id with body: { "discount": 500 } | 200 OK |
| TC-PUR-068 | Purchases | Create purchase with invalid date format | User logged in with purchases.manage | POST /api/purchases with date=not-a-date | 400 Bad Request |
| TC-PUR-069 | Purchases | Create purchase without date field | User logged in with purchases.manage | POST /api/purchases without date | 400 Bad Request |
| TC-PUR-070 | Purchases | Verify supplierName resolved in response | Supplier has name Ram Traders | POST /api/purchases with supplierId; check response supplierName | 201 Created with supplierName=Ram Traders |
| TC-PUR-071 | Purchases | Create purchase with very long invoiceNo | User logged in with purchases.manage | POST /api/purchases with invoiceNo exceeding max length | 400 Bad Request if enforced |
| TC-PUR-072 | Purchases | Get purchase with expanded product details | Purchase references PRD-abc123 | GET /api/purchases/PUR-id?expand=product | 200 OK with nested product details |
| TC-PUR-073 | Purchases | Batch create purchases | User logged in with purchases.manage | POST /api/purchases/bulk with 2 valid purchases | 201 Created with array of 2 |
| TC-PUR-074 | Purchases | Batch create with one invalid purchase | Second purchase invalid | POST /api/purchases/bulk with 1 valid + 1 invalid | 207 Multi-Status |
| TC-PUR-075 | Purchases | Create purchase with empty supplierId string | User logged in with purchases.manage | POST /api/purchases with supplierId="" | 400 Bad Request |
| TC-PUR-076 | Purchases | Create purchase with empty invoiceNo | User logged in with purchases.manage | POST /api/purchases with invoiceNo="" | 400 Bad Request |
| TC-PUR-077 | Purchases | Create purchase with payment mode Bank | User logged in with purchases.manage | POST /api/purchases with paymentMode=Bank | 201 Created |
| TC-PUR-078 | Purchases | Create purchase with invalid payment mode | User logged in with purchases.manage | POST /api/purchases with paymentMode=Crypto | 400 Bad Request |
| TC-PUR-079 | Purchases | Get purchase summary with supplier breakdown | Multiple suppliers | GET /api/purchases/summary | 200 OK with supplier breakdown |
| TC-PUR-080 | Purchases | Verify PTY-{hex} supplier ID accepted | Supplier with id PTY-abc123 exists | POST /api/purchases with supplierId=PTY-abc123 | 201 Created |
| TC-PUR-081 | Purchases | Non-PTY supplier ID format rejected | Supplier ID is SUPPLIER-001 | POST /api/purchases with supplierId=SUPPLIER-001 | 400 or 404 |
| TC-PUR-082 | Purchases | Non-PRD product ID format rejected | Product ID is PROD-001 | POST /api/purchases with productId=PROD-001 | 400 Bad Request |
| TC-PUR-083 | Purchases | Delete draft purchase and verify | Purchase exists as draft with items | DELETE /api/purchases/PUR-draft | 200 OK or 204 |
| TC-PUR-084 | Purchases | Create purchase with zero quantity item | User logged in with purchases.manage | POST /api/purchases with quantity=0 | 400 Bad Request |
| TC-PUR-085 | Purchases | Get purchase statistics by month | Purchases in Jan-Mar 2026 | GET /api/purchases/statistics?groupBy=month&year=2026 | 200 OK with monthly breakdown |
| TC-PUR-086 | Purchases | Get purchase statistics by supplier | Multiple suppliers have purchases | GET /api/purchases/statistics?groupBy=supplier | 200 OK with per-supplier totals |
| TC-PUR-087 | Purchases | Create purchase with notes | User logged in with purchases.manage | POST /api/purchases with notes field | 201 Created with notes stored |
| TC-PUR-088 | Purchases | Purchase creates inventory movement record | Purchase completed | POST /api/purchases as completed; GET /api/inventory/movements with reference | 201 then 200 with inward movement |
| TC-PUR-089 | Purchases | First purchase sets average cost from zero | Product stock=0, costPrice=0 | POST /api/purchases with 100 units at 350, completed; GET product | 201 then costPrice=350.00 |
| TC-PUR-090 | Purchases | Auto-calculate subtotal from items | User logged in with purchases.manage | POST /api/purchases without subtotal (only items) | 201 Created with calculated subtotal or 400 |
| TC-PUR-091 | Purchases | Auto-calculate tax from product taxRate | Product has taxRate=13, items subtotal=1000 | POST /api/purchases without tax field | 201 Created with calculated tax=130 |
| TC-PUR-092 | Purchases | GrandTotal mismatch handling | Provided grandTotal does not match subtotal+tax-discount | POST /api/purchases with incorrect grandTotal | 400 Bad Request or recalculated |
| TC-PUR-093 | Purchases | Cancel completed purchase - stock restored | Completed purchase increased stock by 100 | PATCH to cancelled; GET product inventory | 200 then stock reverted |
| TC-PUR-094 | Purchases | Cancel draft - no stock change | Draft purchase (no stock added) | PATCH to cancelled; GET product inventory | 200 then stock unchanged |
| TC-PUR-095 | Purchases | Update purchase invoice number (draft) | Purchase exists with status draft | PATCH with body: { "invoiceNo": "PUR-NEW" } | 200 OK |
| TC-PUR-096 | Purchases | Update invoiceNo to existing duplicate | Another purchase uses PUR-NEW | PATCH to duplicate invoiceNo | 409 Conflict |
| TC-PUR-097 | Purchases | Percentage discount on purchase | User logged in with purchases.manage | POST /api/purchases with discountType=percentage | 201 Created |
| TC-PUR-098 | Purchases | Purchase with pf-billing-automation enabled | Supplier has billing flag enabled | POST /api/purchases normally | 201 Created |
| TC-PUR-099 | Purchases | Purchase with expired workspace (402) | Workspace expired, pf-billing inactive | POST /api/purchases | 402 Payment Required |
| TC-PUR-100 | Purchases | Create purchase with pending_approval status | User logged in with purchases.manage | POST /api/purchases with status=pending_approval | 201 Created |
| TC-PUR-101 | Purchases | Approve a pending purchase | Purchase exists with status pending_approval | PATCH with status=approved | 200 OK |
| TC-PUR-102 | Purchases | Reject a pending purchase | Purchase exists with status pending_approval | PATCH with status=rejected and reason | 200 OK |
| TC-PUR-103 | Purchases | Approve then complete purchase | Purchase exists with status approved | PATCH with status=completed | 200 OK and stock increased |
| TC-PUR-104 | Purchases | Rejected to completed transition invalid | Purchase exists with status rejected | PATCH with status=completed | 400 Bad Request |
| TC-PUR-105 | Purchases | Filter purchases by pending_approval | 4 purchases pending approval | GET /api/purchases?status=pending_approval | 200 OK with 4 |
| TC-PUR-106 | Purchases | Different tax rates across items | Item 1 taxRate=13, Item 2 taxRate=0 | POST /api/purchases with mixed tax rates | 201 Created with correct per-item tax |
| TC-PUR-107 | Purchases | Update purchase date | Purchase exists with status draft | PATCH with body: { "date": "2026-06-15" } | 200 OK |
| TC-PUR-108 | Purchases | Create purchase with empty supplierName | User logged in with purchases.manage | POST /api/purchases with supplierName="" | 400 Bad Request |
| TC-PUR-109 | Purchases | Get purchases that contain specific product | Product PRD-abc123 in 5 purchases | GET /api/purchases?productId=PRD-abc123 | 200 OK with 5 |
| TC-PUR-110 | Purchases | Sort purchases by invoiceNo ascending | Purchases exist with invoice IDs | GET /api/purchases?sort=invoiceNo&order=asc | 200 OK alphabetical |
| TC-PUR-111 | Purchases | Partial search by supplier name | Supplier name Ram Trading Company | GET /api/purchases?search=Ram+Trading | 200 OK with matches |
| TC-PUR-112 | Purchases | Delete purchase with status cancelled | Purchase exists with status cancelled | DELETE /api/purchases/PUR-cancelled | 200 OK or 204 |
| TC-PUR-113 | Purchases | Create purchase with foreign currency | User logged in with purchases.manage | POST /api/purchases with currency=USD, exchangeRate=133.50 | 201 Created |
| TC-PUR-114 | Purchases | Create purchase with additional charges | User logged in with purchases.manage | POST /api/purchases with additionalCharges freight=2000, handling=500 | 201 Created |
| TC-PUR-115 | Purchases | Create purchase with reference number | User logged in with purchases.manage | POST /api/purchases with referenceNo=RFQ-001 | 201 Created |
| TC-PUR-116 | Purchases | Search purchases by reference number | Purchase with referenceNo RFQ-001 exists | GET /api/purchases?search=RFQ-001 | 200 OK with match |
| TC-PUR-117 | Purchases | Line-item amount = quantity * rate | Purchase has items with qty and rate | GET /api/purchases/PUR-id | 200 OK with amount field per item |
| TC-PUR-118 | Purchases | Filter purchases by payment mode | 6 Bank, 3 Cash, 1 Card | GET /api/purchases?paymentMode=Bank | 200 OK with 6 |
| TC-PUR-119 | Purchases | Create purchase with Cash payment | User logged in with purchases.manage | POST /api/purchases with paymentMode=Cash | 201 Created |
| TC-PUR-120 | Purchases | Create purchase with Card payment | User logged in with purchases.manage | POST /api/purchases with paymentMode=Card | 201 Created |
| TC-PUR-121 | Purchases | Create purchase with Mobile payment | User logged in with purchases.manage | POST /api/purchases with paymentMode=Mobile | 201 Created |
| TC-PUR-122 | Purchases | Update payment mode after creation | Purchase exists with paymentMode=Cash | PATCH with paymentMode=Bank | 200 OK |
| TC-PUR-123 | Purchases | Create purchase with due date | User logged in with purchases.manage | POST /api/purchases with dueDate=2026-07-01 | 201 Created |
| TC-PUR-124 | Purchases | Get overdue purchases | Completed purchases with dueDate before today | GET /api/purchases?status=completed&dueDateLte=2026-06-27 | 200 OK with overdue ones |
| TC-PUR-125 | Purchases | Create draft then complete later | User creates draft then completes | POST as draft; PATCH to completed | 201 then 200 with stock increased |
| TC-PUR-126 | Purchases | Change draft quantity then complete | Draft with 10 units, change to 20 | PATCH items qty=20; PATCH status=completed | 200 then 20 units to stock |
| TC-PUR-127 | Purchases | Item-level and header-level discounts | Different discounts per item | POST /api/purchases with item and header discounts | 201 Created |
| TC-PUR-128 | Purchases | Get total purchase count via HEAD | Multiple purchases | HEAD /api/purchases | 200 OK with X-Total-Count |
| TC-PUR-129 | Purchases | Purchase with inactive product | Product has active=false | POST /api/purchases with inactive product | 400 Bad Request or warning |
| TC-PUR-130 | Purchases | Field projection on GET purchase | Purchase has all fields | GET /api/purchases/PUR-id?fields=id,invoiceNo,grandTotal | 200 OK with only requested fields |
| TC-PUR-131 | Purchases | Flat discount on purchase | User logged in with purchases.manage | POST /api/purchases with discountType=flat | 201 Created |
| TC-PUR-132 | Purchases | Multiple purchases of same product accumulate stock | Product stock=500 | Complete 2 purchases of 100 each; GET product | 200 OK with stock=700 |
| TC-PUR-133 | Purchases | Expand supplier in purchase response | Purchase has supplierId | GET /api/purchases/PUR-id?expand=supplier | 200 OK with nested supplier |
| TC-PUR-134 | Purchases | InvoiceNo with whitespace handling | InvoiceNo has leading/trailing spaces | POST /api/purchases with invoiceNo=" PUR-001 " | 201 Created with trimmed value or 400 |
| TC-PUR-135 | Purchases | Valid purchase status enum values | Each valid status works | GET /api/purchases?status=draft; ?status=completed; ?status=cancelled | 200 OK for each |
| TC-PUR-136 | Purchases | Null discount field defaults to 0 | User logged in with purchases.manage | POST /api/purchases without discount field | 201 Created with discount=0 |
| TC-PUR-137 | Purchases | Sort purchases by createdAt ascending | Purchases from different times | GET /api/purchases?sort=createdAt&order=asc | 200 OK with oldest first |
| TC-PUR-138 | Purchases | Pagination with limit exceeding max | Max limit is configurable | GET /api/purchases?limit=99999 | 200 OK with max allowed or capped |
| TC-PUR-139 | Purchases | Reuse deleted purchase invoiceNo | Deleted purchase had invoiceNo X | POST /api/purchases with invoiceNo of soft-deleted purchase | 201 Created if reusable |
| TC-PUR-140 | Purchases | Multiple items stock update on purchase | 3 products with different qty | POST /api/purchases completed with 3 items; GET each product | Each product stock increased correctly |
| TC-PUR-141 | Purchases | Update completed purchase notes | Purchase completed | PATCH completed purchase with body: { "notes": "Updated" } | 200 OK or 400 depending on policy |
| TC-PUR-142 | Purchases | Delete rejected purchase | Purchase with status rejected | DELETE /api/purchases/PUR-rejected | 200 OK or 204 |
| TC-PUR-143 | Purchases | Date range across multiple months | Purchases in May and June | GET /api/purchases?startDate=2026-05-01&endDate=2026-06-30 | 200 OK with both months |
| TC-PUR-144 | Purchases | Supplier credit limit check on purchase | Supplier has credit limit | POST /api/purchases exceeding supplier credit | 403 Forbidden or warning |
| TC-PUR-145 | Purchases | Export purchases filtered by supplier | Export specific supplier | GET /api/purchases/export?format=csv&supplierId=PTY-1 | 200 OK with CSV |
| TC-PUR-146 | Purchases | Item rate zero validation | User logged in with purchases.manage | POST /api/purchases with rate=0 | 400 Bad Request |
| TC-PUR-147 | Purchases | Verify purchase ID format PUR-{hex} | Purchase just created | POST /api/purchases; examine response id | 201 Created with id matching PUR-{hex} |
| TC-PUR-148 | Purchases | Cannot change supplier after completion | Purchase completed | PATCH completed purchase with new supplierId | 400 Bad Request |
| TC-PUR-149 | Purchases | Purchase statistics by month count | Count per month | GET /api/purchases/statistics?groupBy=month&year=2026 | 200 OK |
| TC-PUR-150 | Purchases | Discount and tax calculation correctness | Subtotal=1000, discount=100, tax on 900 at 13%=117 | POST /api/purchases with body: { subtotal:1000, discount:100, tax:117, grandTotal:1017 } | 201 Created with correct values |
| TC-PUR-151 | Purchases | Batch create with duplicate invoiceNos | Same invoiceNo in batch request | POST /api/purchases/bulk with duplicate invoice | 409 or 207 |
| TC-PUR-152 | Purchases | Very large quantity handling | Quantity=9999999 | POST /api/purchases with huge quantity | 400 Bad Request or allowed |
| TC-PUR-153 | Purchases | Update purchase notes only | Purchase exists | PATCH with body: { "notes": "Additional notes" } | 200 OK |
| TC-PUR-154 | Purchases | Sort purchases by supplierName | Suppliers with different names | GET /api/purchases?sort=supplierName&order=asc | 200 OK alphabetical |
| TC-PUR-155 | Purchases | Verify createdAt and updatedAt on purchase | Timestamps on creation | POST then GET purchase | 200 OK with ISO timestamps |
| TC-PUR-156 | Purchases | Empty productId in item | ProductId missing or empty | POST /api/purchases with productId="" | 400 Bad Request |
| TC-PUR-157 | Purchases | Purchase with multiple godowns | Items to different godowns | POST /api/purchases with items referencing godowns | 201 Created |
| TC-PUR-158 | Purchases | Purchase summary with date filter | Filtered summary | GET /api/purchases/summary?startDate=2026-01-01&endDate=2026-06-30 | 200 OK |
| TC-PUR-159 | Purchases | All 4 payment modes across 4 purchases | Test all modes | POST 4 purchases each with different paymentMode | 201 Created for each |
| TC-PUR-160 | Purchases | Cancel draft updates updatedAt | Check audit timestamp changes | PATCH draft to cancelled; GET purchase | 200 OK with updatedAt > createdAt |
| TC-PUR-161 | Purchases | Percentage discount over 100 | 150% discount | POST /api/purchases with discount=150, discountType=percentage | 400 Bad Request |
| TC-PUR-162 | Purchases | Import purchases from CSV | User logged in with purchases.manage | POST /api/purchases/import with CSV file | 200 OK with import count |
| TC-PUR-163 | Purchases | Import CSV with missing invoiceNo | CSV row missing required invoiceNo | POST /api/purchases/import with invalid CSV | 200 OK with errors |
| TC-PUR-164 | Purchases | Purchase with soft-deleted product | Product was deleted after purchase | GET /api/purchases/PUR-id referencing deleted product | 200 OK with item still shown |
| TC-PUR-165 | Purchases | Rejected to draft transition | Purchase rejected | PATCH /api/purchases/PUR-rejected with status=draft | 400 or 200 if re-opening allowed |
| TC-PUR-166 | Purchases | Additional charges as percentage | Freight as 5% of subtotal | POST /api/purchases with percentage additionalCharges | 201 Created |
| TC-PUR-167 | Purchases | Purchase without items validation | No items provided | POST /api/purchases with no items | 400 Bad Request |
| TC-PUR-168 | Purchases | Email notification on purchase completion | Supplier has notification enabled | POST /api/purchases as completed | 201 Created and notification triggered |
| TC-PUR-169 | Purchases | Search by multiple terms | Multiple search terms | GET /api/purchases?search=Ram+2026 | 200 OK |
| TC-PUR-170 | Purchases | Decimal quantity in purchase | Quantity=10.5 | POST /api/purchases with decimal quantity | 201 or 400 depending on unit |
| TC-PUR-171 | Purchases | Delete purchase with status pending_approval | Purchase pending approval | DELETE /api/purchases/PUR-pending | 200 OK or 204 |
| TC-PUR-172 | Purchases | Cannot reject after approval | Purchase already approved | PATCH /api/purchases/PUR-approved with status=rejected | 400 Bad Request |
| TC-PUR-173 | Purchases | Filter by created date range | Purchases created in window | GET /api/purchases?createdAfter=2026-06-01&createdBefore=2026-06-30 | 200 OK |
| TC-PUR-174 | Purchases | Non-numeric quantity validation | quantity=abc | POST /api/purchases with string quantity | 400 Bad Request |
| TC-PUR-175 | Purchases | Empty body update | Nothing to update | PATCH /api/purchases/PUR-id with body: {} | 200 OK or 400 |
| TC-PUR-176 | Purchases | Missing items on create | Only header fields | POST /api/purchases without items | 400 Bad Request |
| TC-PUR-177 | Purchases | Purchase changes product status from LowStock to InStock | Product was LowStock, purchase adds stock | POST /api/purchases completed; GET product | 200 OK with status=InStock |
| TC-PUR-178 | Purchases | Idempotent purchase creation | X-Idempotency-Key header | POST /api/purchases with idempotency key; repeat | 201 then 200/409 |
| TC-PUR-179 | Purchases | Soft-deleted purchase hidden from list | Purchase was soft-deleted | GET /api/purchases | 200 OK without soft-deleted |
| TC-PUR-180 | Purchases | Pagination metadata in purchase list | Metadata fields present | GET /api/purchases?page=1&limit=10 | 200 OK with total, page, limit, totalPages |
| TC-SAL-001 | Sales | Create sale with all required fields | User logged in with sales.create permission | POST /api/sales with invoiceNo, customerId, items, paymentMode, status=completed | 201 Created with id matching SAL-{hex} |
| TC-SAL-002 | Sales | Create sale without invoiceNo | User logged in with sales.create | POST /api/sales without invoiceNo | 400 Bad Request |
| TC-SAL-003 | Sales | Create sale with duplicate invoiceNo | Existing sale has invoiceNo | POST /api/sales with same invoiceNo | 409 Conflict |
| TC-SAL-004 | Sales | Create sale without customerId | User logged in with sales.create | POST /api/sales without customerId | 400 Bad Request |
| TC-SAL-005 | Sales | Create sale with non-existent customer | Customer PTY-invalid does not exist | POST /api/sales with customerId=PTY-invalid | 404 Not Found |
| TC-SAL-006 | Sales | Create sale without items array | User logged in with sales.create | POST /api/sales without items | 400 Bad Request |
| TC-SAL-007 | Sales | Create sale with empty items array | User logged in with sales.create | POST /api/sales with items=[] | 400 Bad Request |
| TC-SAL-008 | Sales | Create sale with non-existent product | Product PRD-invalid does not exist | POST /api/sales with productId=PRD-invalid | 404 Not Found |
| TC-SAL-009 | Sales | Create sale with insufficient stock | Product stock=5, sale qty=100 | POST /api/sales with qty exceeding stock | 400 Bad Request with insufficient stock error |
| TC-SAL-010 | Sales | Create sale without sales.create permission | User without sales.create permission | POST /api/sales | 403 Forbidden |
| TC-SAL-011 | Sales | Get all sales with default pagination | 25+ sales exist | GET /api/sales | 200 OK with paginated list |
| TC-SAL-012 | Sales | Get all sales with custom pagination | 100 sales exist | GET /api/sales?page=3&limit=10 | 200 OK with 10, page=3 |
| TC-SAL-013 | Sales | Get sale by ID | Sale SAL-abc123 exists | GET /api/sales/SAL-abc123 | 200 OK with full sale object |
| TC-SAL-014 | Sales | Get sale by non-existent ID | No sale SAL-invalid exists | GET /api/sales/SAL-invalid | 404 Not Found |
| TC-SAL-015 | Sales | Update sale status to completed | Sale exists with status draft | PATCH /api/sales/SAL-id with body: { "status": "completed" } | 200 OK and stock deducted |
| TC-SAL-016 | Sales | Update sale items (draft) | Sale exists with status draft | PATCH /api/sales/SAL-id with updated items | 200 OK |
| TC-SAL-017 | Sales | Update sale after completion | Sale exists with status completed | PATCH completed sale with item changes | 400 Bad Request |
| TC-SAL-018 | Sales | Update non-existent sale | No sale SAL-invalid exists | PATCH /api/sales/SAL-invalid | 404 Not Found |
| TC-SAL-019 | Sales | Update sale without sales.update permission | User without sales.update | PATCH /api/sales/SAL-id | 403 Forbidden |
| TC-SAL-020 | Sales | Delete draft sale | Sale exists with status draft | DELETE /api/sales/SAL-id | 200 OK or 204 |
| TC-SAL-021 | Sales | Delete completed sale | Sale exists with status completed | DELETE /api/sales/SAL-id | 409 Conflict |
| TC-SAL-022 | Sales | Delete non-existent sale | No sale SAL-invalid | DELETE /api/sales/SAL-invalid | 404 Not Found |
| TC-SAL-023 | Sales | Delete sale without sales.delete permission | User without sales.delete | DELETE /api/sales/SAL-id | 403 Forbidden |
| TC-SAL-024 | Sales | Search sales by invoice number | Sale with invoiceNo SAL-001 exists | GET /api/sales?search=SAL-001 | 200 OK with match |
| TC-SAL-025 | Sales | Search sales by customer name | Customer Ram Sharma has 5 sales | GET /api/sales?search=Ram+Sharma | 200 OK with matches |
| TC-SAL-026 | Sales | Filter sales by customer | Customer PTY-1 has 8 sales | GET /api/sales?customerId=PTY-customer1 | 200 OK with 8 |
| TC-SAL-027 | Sales | Filter sales by status | Completed sales exist | GET /api/sales?status=completed | 200 OK with only completed |
| TC-SAL-028 | Sales | Filter sales by date range | Sales in June 2026 | GET /api/sales?startDate=2026-06-01&endDate=2026-06-30 | 200 OK with June sales |
| TC-SAL-029 | Sales | Sort sales by date descending | Sales on different dates | GET /api/sales?sort=date&order=desc | 200 OK with most recent first |
| TC-SAL-030 | Sales | Sort sales by grandTotal descending | Sales with varying totals | GET /api/sales?sort=grandTotal&order=desc | 200 OK with largest first |
| TC-SAL-031 | Sales | Create completed sale and verify stock deduction | Product stock=500 | POST /api/sales completed with 10 units; GET product | 201 then stock=490 |
| TC-SAL-032 | Sales | Draft sale does not deduct stock | Product stock=500 | POST /api/sales as draft; GET product | 201 then stock=500 |
| TC-SAL-033 | Sales | Cancel completed sale restores stock | Completed sale deducted 10 from 500 to 490 | PATCH to cancelled; GET product | 200 then stock=500 |
| TC-SAL-034 | Sales | Credit sale exceeding customer credit limit (403) | Customer credit limit=100000, sale grandTotal=429400 | POST /api/sales exceeding credit limit | 403 Forbidden |
| TC-SAL-035 | Sales | Credit sale within customer credit limit | Customer credit limit=100000, sale within limit | POST /api/sales within credit limit | 201 Created |
| TC-SAL-036 | Sales | Cash customer bypasses credit limit check | Customer with cash payment terms | POST /api/sales with cash customer, paymentMode=Cash | 201 Created |
| TC-SAL-037 | Sales | Create sale with discount | User logged in with sales.create | POST /api/sales with discount=200 | 201 Created |
| TC-SAL-038 | Sales | Create sale with discount exceeding subtotal | User logged in with sales.create | POST /api/sales with discount > subtotal | 400 Bad Request |
| TC-SAL-039 | Sales | Create sale with negative discount | User logged in with sales.create | POST /api/sales with discount=-100 | 400 Bad Request |
| TC-SAL-040 | Sales | Create sale with Cash payment | User logged in with sales.create | POST /api/sales with paymentMode=Cash | 201 Created |
| TC-SAL-041 | Sales | Create sale with Bank payment | User logged in with sales.create | POST /api/sales with paymentMode=Bank | 201 Created |
| TC-SAL-042 | Sales | Create sale with Card payment | User logged in with sales.create | POST /api/sales with paymentMode=Card | 201 Created |
| TC-SAL-043 | Sales | Create sale with Mobile payment | User logged in with sales.create | POST /api/sales with paymentMode=Mobile | 201 Created |
| TC-SAL-044 | Sales | Invalid payment mode rejected | User logged in with sales.create | POST /api/sales with paymentMode=Crypto | 400 Bad Request |
| TC-SAL-045 | Sales | Update sale payment mode | Sale exists with status draft | PATCH /api/sales/SAL-id with body: { "paymentMode": "Bank" } | 200 OK |
| TC-SAL-046 | Sales | Filter sales by payment mode | 6 Cash, 3 Bank, 1 Card | GET /api/sales?paymentMode=Cash | 200 OK with 6 |
| TC-SAL-047 | Sales | Create sale with multiple items | 2 products exist | POST /api/sales with 2 items | 201 Created with 2 items |
| TC-SAL-048 | Sales | Partial stock failure on multi-item sale | Item A has stock, Item B does not | POST /api/sales with A (qty ok) + B (qty insufficient) | 400 Bad Request indicating which item failed |
| TC-SAL-049 | Sales | Cannot update discount after completion | Sale exists with status completed | PATCH completed sale with discount change | 400 Bad Request |
| TC-SAL-050 | Sales | Get sales summary/aggregate | Multiple sales exist | GET /api/sales/summary | 200 OK with totalSales, totalAmount, averageAmount |
| TC-SAL-051 | Sales | Export sales to CSV | Sales exist | GET /api/sales/export?format=csv | 200 OK text/csv |
| TC-SAL-052 | Sales | Create sale with customerName instead of customerId | User logged in with sales.create | POST /api/sales with customerName only | 201 Created or 400 depending on config |
| TC-SAL-053 | Sales | CustomerId and customerName mismatch resolved | Customer PTY-1 name is Ram | POST /api/sales with correct customerId, wrong name | 201 Created with correct name from DB |
| TC-SAL-054 | Sales | Get sale with item details | Sale has 3 items | GET /api/sales/SAL-id | 200 OK with items array each having productId, quantity, rate, amount |
| TC-SAL-055 | Sales | Update sale from draft to cancelled | Sale exists with status draft | PATCH /api/sales/SAL-id with body: { "status": "cancelled" } | 200 OK |
| TC-SAL-056 | Sales | Cancel completed sale - stock restored | Sale completed, stock deducted | PATCH to cancelled; GET product | 200 then stock restored |
| TC-SAL-057 | Sales | Restore cancelled sale to completed | Sale cancelled, stock restored | PATCH cancelled to completed; GET product | 200 then stock deducted again |
| TC-SAL-058 | Sales | Search sales with no results | No match for ZZZZ | GET /api/sales?search=ZZZZNONEXISTENT | 200 OK with empty array |
| TC-SAL-059 | Sales | Create sale with negative item quantity | User logged in with sales.create | POST /api/sales with quantity=-5 | 400 Bad Request |
| TC-SAL-060 | Sales | Create sale with negative item rate | User logged in with sales.create | POST /api/sales with rate=-100 | 400 Bad Request |
| TC-SAL-061 | Sales | Sale updates product stock status | Product stock goes below reorderLevel after sale | POST /api/sales completed; GET product | 200 OK with status changed to LowStock |
| TC-SAL-062 | Sales | Item amount mismatch with qty*rate on sale | qty=10, rate=100, amount=900 | POST /api/sales with mismatched amount | 400 Bad Request or recalculated |
| TC-SAL-063 | Sales | Non-numeric quantity in sale | quantity=ten | POST /api/sales with string quantity | 400 Bad Request |
| TC-SAL-064 | Sales | Create sale with null items | User logged in with sales.create | POST /api/sales with items=null | 400 Bad Request |
| TC-SAL-065 | Sales | Get sales with multi-filter and pagination | 50 sales, 2 customers | GET /api/sales?customerId=PTY-1&status=completed&page=1&limit=5 | 200 OK |
| TC-SAL-066 | Sales | Verify audit fields on sale | Sale just created | POST /api/sales; GET /api/sales/SAL-id | 201 then 200 with createdBy, createdAt, updatedAt |
| TC-SAL-067 | Sales | Create sale with future date | User logged in with sales.create | POST /api/sales with date=2030-01-01 | 201 Created |
| TC-SAL-068 | Sales | Create sale with historical date | User logged in with sales.create | POST /api/sales with date=2020-01-01 | 201 Created |
| TC-SAL-069 | Sales | Access sales without authentication | No auth token | GET /api/sales | 401 Unauthorized |
| TC-SAL-070 | Sales | Access sales with expired token | Expired JWT | GET /api/sales with expired token | 401 Unauthorized |
| TC-SAL-071 | Sales | Per-item taxRate on sale | Items with different tax rates | POST /api/sales with items having taxRate=13 and 0 | 201 Created |
| TC-SAL-072 | Sales | Zero tax on sale | User logged in with sales.create | POST /api/sales with tax=0 | 201 Created |
| TC-SAL-073 | Sales | Sort sales by grandTotal ascending | Various sale totals | GET /api/sales?sort=grandTotal&order=asc | 200 OK smallest first |
| TC-SAL-074 | Sales | Filter sales by multiple statuses | Draft, completed, cancelled | GET /api/sales?status=draft,completed | 200 OK with both |
| TC-SAL-075 | Sales | Duplicate product in sale items | Same product twice in items | POST /api/sales with duplicate product entries | 400 Bad Request or merged |
| TC-SAL-076 | Sales | Sale invoiceNo with special characters | InvoiceNo with / @ etc | POST /api/sales with special chars in invoiceNo | 201 Created |
| TC-SAL-077 | Sales | Update sale discount (draft) | Sale exists as draft | PATCH /api/sales/SAL-id with body: { "discount": 200 } | 200 OK |
| TC-SAL-078 | Sales | Invalid date format on sale | User logged in with sales.create | POST /api/sales with date=not-a-date | 400 Bad Request |
| TC-SAL-079 | Sales | Create sale without date | User logged in with sales.create | POST /api/sales without date field | 400 Bad Request |
| TC-SAL-080 | Sales | Verify customerName resolved in sale response | Customer name is Ram Sharma | POST /api/sales with customerId; check response customerName | 201 Created with customerName resolved |
| TC-SAL-081 | Sales | Very long invoiceNo on sale | User logged in with sales.create | POST /api/sales with invoiceNo exceeding max length | 400 Bad Request if enforced |
| TC-SAL-082 | Sales | Expand product details on sale items | Sale references PRD-abc123 | GET /api/sales/SAL-id?expand=product | 200 OK with nested product |
| TC-SAL-083 | Sales | Batch create sales | User logged in with sales.create | POST /api/sales/bulk with 2 valid sales | 201 Created with array |
| TC-SAL-084 | Sales | Batch create with invalid sale | Second sale invalid | POST /api/sales/bulk with 1 valid + 1 invalid | 207 Multi-Status |
| TC-SAL-085 | Sales | Empty customerId string | User logged in with sales.create | POST /api/sales with customerId="" | 400 Bad Request |
| TC-SAL-086 | Sales | Empty invoiceNo on sale | User logged in with sales.create | POST /api/sales with invoiceNo="" | 400 Bad Request |
| TC-SAL-087 | Sales | All 4 payment modes on sales | Test all valid payment modes | POST 4 sales each with different valid paymentMode | 201 Created each |
| TC-SAL-088 | Sales | Get sales summary with date filter | Filtered sale stats | GET /api/sales/summary?startDate=2026-01-01&endDate=2026-06-30 | 200 OK |
| TC-SAL-089 | Sales | Verify sale ID format SAL-{hex} | Sale just created | POST /api/sales; examine id | 201 Created with id matching SAL-{hex} |
| TC-SAL-090 | Sales | Non-PTY customer ID rejected | Customer ID not PTY-{hex} | POST /api/sales with customerId=INVALID | 400 or 404 |
| TC-SAL-091 | Sales | Non-PRD product ID rejected | Product ID not PRD-{hex} | POST /api/sales with productId=INVALID | 400 Bad Request |
| TC-SAL-092 | Sales | Delete draft sale and verify | Sale exists as draft | DELETE /api/sales/SAL-draft | 200 OK or 204 |
| TC-SAL-093 | Sales | Zero quantity on sale item | User logged in with sales.create | POST /api/sales with quantity=0 | 400 Bad Request |
| TC-SAL-094 | Sales | Get sales statistics by month | Sales in Jan-Mar 2026 | GET /api/sales/statistics?groupBy=month&year=2026 | 200 OK with monthly breakdown |
| TC-SAL-095 | Sales | Get sales statistics by customer | Customers with sales | GET /api/sales/statistics?groupBy=customer | 200 OK per customer |
| TC-SAL-096 | Sales | Create sale with notes | User logged in with sales.create | POST /api/sales with notes field | 201 Created |
| TC-SAL-097 | Sales | Sale creates inventory movement record | Sale completed with product | POST /api/sales completed; GET /api/inventory/movements with reference | 201 then 200 with outward movement |
| TC-SAL-098 | Sales | Auto-calculate subtotal from items | Items qty and rate provided | POST /api/sales without subtotal | 201 with calculated or 400 |
| TC-SAL-099 | Sales | Auto-calculate tax from product taxRate on sale | Product has taxRate=13 | POST /api/sales without tax field | 201 with tax calculated |
| TC-SAL-100 | Sales | GrandTotal mismatch on sale | Incorrect grandTotal provided | POST /api/sales with wrong grandTotal | 400 Bad Request or recalculated |
| TC-SAL-101 | Sales | Cancel completed sale - verify stock restoration | Completed sale reduced stock | PATCH to cancelled; GET product | 200 then stock restored |
| TC-SAL-102 | Sales | Cancel draft sale - no stock change | Draft sale did not deduct | PATCH draft to cancelled; GET product | 200 then stock unchanged |
| TC-SAL-103 | Sales | Update sale invoice number (draft) | Sale exists as draft | PATCH /api/sales/SAL-id with body: { "invoiceNo": "SAL-NEW" } | 200 OK |
| TC-SAL-104 | Sales | Update invoiceNo to duplicate on sale | Another sale has same invoiceNo | PATCH sale to duplicate invoiceNo | 409 Conflict |
| TC-SAL-105 | Sales | Percentage discount on sale | User logged in with sales.create | POST /api/sales with discountType=percentage | 201 Created |
| TC-SAL-106 | Sales | Create sale with pending status | Sale as pending | POST /api/sales with status=pending | 201 Created |
| TC-SAL-107 | Sales | Complete pending sale | Sale exists with status pending | PATCH with status=completed | 200 OK and stock deducted |
| TC-SAL-108 | Sales | Access sales with sales.create but no sales.update | User has create but not update | PATCH /api/sales/SAL-id | 403 Forbidden |
| TC-SAL-109 | Sales | Access sales with sales.delete but no sales.create | User has delete but not create | POST /api/sales | 403 Forbidden |
| TC-SAL-110 | Sales | Get sales by product ID | Product PRD-abc123 sold in 5 sales | GET /api/sales?productId=PRD-abc123 | 200 OK with 5 |
| TC-SAL-111 | Sales | Sort sales by invoiceNo ascending | Various invoice numbers | GET /api/sales?sort=invoiceNo&order=asc | 200 OK alphabetical |
| TC-SAL-112 | Sales | Partial customer search | Customer name Ram Sharma | GET /api/sales?search=Ram | 200 OK with matches |
| TC-SAL-113 | Sales | Delete cancelled sale | Sale exists with status cancelled | DELETE /api/sales/SAL-cancelled | 200 OK or 204 |
| TC-SAL-114 | Sales | Sale with foreign currency | User logged in with sales.create | POST /api/sales with currency=USD | 201 Created |
| TC-SAL-115 | Sales | Sale with reference number | User logged in with sales.create | POST /api/sales with referenceNo=RFQ-001 | 201 Created |
| TC-SAL-116 | Sales | Search sales by reference number | Sale with referenceNo RFQ-001 | GET /api/sales?search=RFQ-001 | 200 OK |
| TC-SAL-117 | Sales | Line-item amount = qty * rate on sale | Each item has qty and rate | GET /api/sales/SAL-id | 200 OK with amount calculated |
| TC-SAL-118 | Sales | Sale with additional charges | User logged in with sales.create | POST /api/sales with additionalCharges | 201 Created |
| TC-SAL-119 | Sales | Create sale with due date | User logged in with sales.create | POST /api/sales with dueDate | 201 Created |
| TC-SAL-120 | Sales | Get overdue sales | Sales with dueDate before today | GET /api/sales?status=completed&dueDateLte=today | 200 OK |
| TC-SAL-121 | Sales | Create draft then complete sale later | Start as draft, complete later | POST as draft; PATCH to completed | 201 then 200 with stock deducted |
| TC-SAL-122 | Sales | Change draft sale qty then complete | Draft qty=5, change to 10 | PATCH items; PATCH status=completed | 200 then 10 deducted from stock |
| TC-SAL-123 | Sales | Item-level and header-level discounts on sale | Both item and header discounts | POST /api/sales with item and header discounts | 201 Created |
| TC-SAL-124 | Sales | Get total sale count via HEAD | Multiple sales | HEAD /api/sales | 200 OK with X-Total-Count |
| TC-SAL-125 | Sales | Sale with inactive product | Product has active=false | POST /api/sales with inactive product | 400 Bad Request or warning |
| TC-SAL-126 | Sales | Field projection on GET sale | Only specific fields requested | GET /api/sales/SAL-id?fields=id,invoiceNo,grandTotal | 200 OK with requested fields |
| TC-SAL-127 | Sales | Flat discount on sale | User logged in with sales.create | POST /api/sales with discountType=flat | 201 Created |
| TC-SAL-128 | Sales | Multiple sales of same product accumulate deduction | Product stock=500 | Complete 2 sales of 10 each; GET product | 200 OK with stock=480 |
| TC-SAL-129 | Sales | Expand customer in sale response | Sale has customerId | GET /api/sales/SAL-id?expand=customer | 200 OK with nested customer |
| TC-SAL-130 | Sales | InvoiceNo whitespace trimmed on sale | Leading/trailing spaces | POST /api/sales with invoiceNo=" SAL-001 " | 201 with trimmed or 400 |
| TC-SAL-131 | Sales | Valid sale status enum values | draft, completed, cancelled | GET /api/sales?status=draft; ?status=completed; ?status=cancelled | 200 OK for each |
| TC-SAL-132 | Sales | Null discount defaults to 0 on sale | No discount field | POST /api/sales without discount | 201 Created with discount=0 |
| TC-SAL-133 | Sales | Sort sales by createdAt ascending | Sales from different times | GET /api/sales?sort=createdAt&order=asc | 200 OK oldest first |
| TC-SAL-134 | Sales | Pagination limit cap on sales | Very large limit | GET /api/sales?limit=99999 | 200 OK with cap |
| TC-SAL-135 | Sales | Reuse deleted sale invoiceNo | Deleted sale had invoiceNo X | POST /api/sales with X after soft delete | 201 Created if reusable |
| TC-SAL-136 | Sales | Multiple items stock deduction on sale | 3 products, different qty | POST /api/sales completed with 3 items; GET each product | Each stock reduced correctly |
| TC-SAL-137 | Sales | Update completed sale notes | Sale completed | PATCH completed sale with body: { "notes": "Updated" } | 200 OK or 400 |
| TC-SAL-138 | Sales | Delete sale with status pending | Sale pending | DELETE /api/sales/SAL-pending | 200 OK or 204 |
| TC-SAL-139 | Sales | Date range across months for sales | Sales in May and June | GET /api/sales?startDate=2026-05-01&endDate=2026-06-30 | 200 OK |
| TC-SAL-140 | Sales | Discount and tax calculation on sale | Subtotal=3800, discount=200, tax on 3600 at 13%=468, grandTotal=4068 | POST /api/sales with body: { subtotal:3800, discount:200, tax:468, grandTotal:4068 } | 201 Created |
| TC-SAL-141 | Sales | Customer credit limit check with existing balance | Customer already has outstanding balance | POST /api/sales where existing+new exceeds limit | 403 Forbidden |
| TC-SAL-142 | Sales | Batch create sales with duplicate invoiceNo | Same invoiceNo in batch | POST /api/sales/bulk with duplicate invoice | 409 or 207 |
| TC-SAL-143 | Sales | Very large quantity on sale | Quantity=99999 | POST /api/sales with huge quantity | 400 if insufficient stock |
| TC-SAL-144 | Sales | Update sale notes only | Sale exists | PATCH /api/sales/SAL-id with body: { "notes": "Add note" } | 200 OK |
| TC-SAL-145 | Sales | Sort sales by customerName ascending | Different customers | GET /api/sales?sort=customerName&order=asc | 200 OK alphabetical |
| TC-SAL-146 | Sales | Verify createdAt and updatedAt on sale | Timestamps on creation | POST then GET sale | 200 OK with ISO timestamps |
| TC-SAL-147 | Sales | Empty productId on sale item | productId empty string | POST /api/sales with productId="" | 400 Bad Request |
| TC-SAL-148 | Sales | Sale with multiple godowns | Items from different godowns | POST /api/sales with items referencing godowns | 201 Created |
| TC-SAL-149 | Sales | Sales summary with date filter | Filtered summary | GET /api/sales/summary?startDate=2026-01-01&endDate=2026-06-30 | 200 OK |
| TC-SAL-150 | Sales | Test all payment modes on separate sales | All 4 valid modes | POST 4 sales with Cash, Bank, Card, Mobile | 201 Created for each |
| TC-SAL-151 | Sales | Cancel draft updates updatedAt on sale | Check audit timestamp | PATCH draft to cancelled; GET sale | 200 OK with updatedAt > createdAt |
| TC-SAL-152 | Sales | Percentage discount over 100 on sale | 150% discount | POST /api/sales with discount=150, discountType=percentage | 400 Bad Request |
| TC-SAL-153 | Sales | Import sales from CSV | User logged in with sales.create | POST /api/sales/import with CSV | 200 OK with imported count |
| TC-SAL-154 | Sales | Import CSV with missing invoiceNo on sale | CSV missing invoiceNo | POST /api/sales/import with invalid CSV | 200 OK with errors |
| TC-SAL-155 | Sales | Sale with soft-deleted product | Product deleted after sale | GET /api/sales/SAL-id with deleted product | 200 OK item still shown |
| TC-SAL-156 | Sales | Email notification on sale completion | Customer has notification enabled | POST /api/sales completed | 201 Created and notification triggered |
| TC-SAL-157 | Sales | Search sales by multiple terms | customer + invoiceNo | GET /api/sales?search=Ram+2026 | 200 OK |
| TC-SAL-158 | Sales | Decimal quantity on sale | Quantity=10.5 | POST /api/sales with decimal qty | 201 or 400 depending on unit |
| TC-SAL-159 | Sales | Delete sale with status pending | Sale pending | DELETE /api/sales/SAL-pending | 200 OK or 204 |
| TC-SAL-160 | Sales | Filter sales by created date range | Created in window | GET /api/sales?createdAfter=2026-06-01&createdBefore=2026-06-30 | 200 OK |
| TC-SAL-161 | Sales | Non-numeric quantity validation on sale | quantity=abc | POST /api/sales with string quantity | 400 Bad Request |
| TC-SAL-162 | Sales | Empty body update on sale | Nothing to change | PATCH /api/sales/SAL-id with body: {} | 200 OK or 400 |
| TC-SAL-163 | Sales | Missing items validation on sale | Only header fields | POST /api/sales without items | 400 Bad Request |
| TC-SAL-164 | Sales | Sale changes product from InStock to OutOfStock | Product has stock=5, sale qty=5, stock becomes 0 | POST /api/sales completed; GET product | 200 OK with status=OutOfStock |
| TC-SAL-165 | Sales | Idempotent sale creation | X-Idempotency-Key header | POST /api/sales with key; repeat | 201 then 200/409 |
| TC-SAL-166 | Sales | Soft-deleted sale hidden from list | Sale was soft-deleted | GET /api/sales | 200 OK without deleted |
| TC-SAL-167 | Sales | Pagination metadata in sale list response | Metadata fields | GET /api/sales?page=1&limit=10 | 200 OK with total, page, limit, totalPages |
| TC-SAL-168 | Sales | Sale with multiple items different stock statuses | Items with InStock and LowStock products | POST /api/sales with mixed stock status products | 201 Created with sufficient stock check per item |
| TC-SAL-169 | Sales | Net quantity deduction from multiple sales of same product | 5 sales of 2 units each = 10 deducted | POST 5 sales of same product, 2 qty each; GET product | 200 OK with stock reduced by 10 |
| TC-SAL-170 | Sales | Verify invoiceNo uniqueness across sales and purchases | Same invoiceNo in both modules | POST /api/sales with invoiceNo same as existing purchase invoiceNo | 201 Created (sales and purchases have separate sequences) |
| TC-SAL-171 | Sales | Credit sale with zero credit limit customer | Customer has credit limit=0 | POST /api/sales for credit customer with limit=0 | 403 Forbidden |
| TC-SAL-172 | Sales | Cash sale with zero credit limit customer | Customer has credit limit=0, pays cash | POST /api/sales with paymentMode=Cash | 201 Created |
| TC-SAL-173 | Sales | Create sale and verify invoice PDF generation | Sale completed with all details | POST /api/sales completed; GET /api/sales/SAL-id/invoice-pdf | 201 then 200 OK with PDF content-type |
| TC-SAL-174 | Sales | Cancel sale with multiple items | Completed sale with 3 items | PATCH to cancelled; GET product for each item | 200 OK each product stock restored |
| TC-SAL-175 | Sales | Create sale with tax inclusive pricing | price includes tax | POST /api/sales with taxInclusive=true | 201 Created with tax breakdown |
| TC-SAL-176 | Sales | Complete sale where customerId changed from draft | Draft has customer A, change to B | PATCH draft with different customerId; PATCH to completed | 200 OK, stock deducted for customer B |
| TC-SAL-177 | Sales | Verify sale status InStock check before completion | Stock check during status change | PATCH /api/sales/SAL-id with status=completed when stock < qty | 400 Bad Request |
| TC-SAL-178 | Sales | Get sale with customer credit utilization info | Customer with existing balance | GET /api/sales/SAL-id?include=creditInfo | 200 OK with customer creditUsed, creditLimit |
| TC-SAL-179 | Sales | Daily sales summary aggregation | Sales on specific date | GET /api/sales/summary?groupBy=day&date=2026-06-27 | 200 OK with daily total |
| TC-SAL-180 | Sales | Periodic sales report | Sales for a week | GET /api/sales/report?startDate=2026-06-21&endDate=2026-06-27 | 200 OK with report data |
| TC-SAL-181 | Sales | Create sale and update items after partial stock availability | Stock has 10, sale has 15 - fail, then stock becomes 20 | POST sale fails; after restock, POST sale with 15 | 400 then 201 after restock |
| TC-SAL-182 | Sales | Create sale with gift/wrap charges | Additional charge for gift wrap | POST /api/sales with giftWrapCharge=50 | 201 Created |
| TC-SAL-183 | Sales | Update sale customer for draft with same credit limit check | New customer has lower credit limit | PATCH /api/sales/SAL-draft with new customerId exceeding limit | 403 Forbidden |
| TC-SAL-184 | Sales | Bulk delete sales | Multiple draft sales exist | POST /api/sales/batch-delete with saleIds | 200 OK |
| TC-SAL-185 | Sales | Search sales by date range and customer | Combined filter | GET /api/sales?customerId=PTY-1&startDate=2026-06-01&endDate=2026-06-30 | 200 OK |
| TC-SAL-186 | Sales | Sale with item serial numbers | Products tracked by serial | POST /api/sales with serialNumbers per item | 201 Created |
| TC-SAL-187 | Sales | Verify sale amount calculations with rounding | Fractional amounts | POST /api/sales with qty=3, rate=133.33, subtotal=399.99 | 201 Created with proper decimal handling |
| TC-SAL-188 | Sales | Create sale with promo code | Promo code for discount | POST /api/sales with promoCode=SAVE10 | 201 Created with additional discount |
| TC-SAL-189 | Sales | Sale with return/exchange reference | References original sale | POST /api/sales with originalSaleId=SAL-original, type=return | 201 Created |
| TC-SAL-190 | Sales | Return sale increases stock back | Original sale of 10 units returned | POST /api/sales as return; GET product | 201 then stock increased by 10 |
| TC-SAL-191 | Sales | Verify sale cannot be returned twice | Return already processed for this sale | POST /api/sales as return for already-returned sale | 400 Bad Request |
| TC-SAL-192 | Sales | Round-off handling in grandTotal | GrandTotal has fractional cents | POST /api/sales with fractional calculations | 201 Created with rounded grandTotal |
| TC-SAL-193 | Sales | Get sales with minimal fields for dropdown | Only id and invoiceNo | GET /api/sales?fields=id,invoiceNo,customerName,grandTotal&limit=50 | 200 OK with minimal fields |
| TC-SAL-194 | Sales | Create sale then undo/void | Void a completed sale | PATCH /api/sales/SAL-id with body: { "status": "voided" } | 200 OK and stock restored |
| TC-SAL-195 | Sales | Access control: user can only view own sales | User A and User B exist with sales | User A requests GET /api/sales | 200 OK with only User A's sales |
| TC-SAL-196 | Sales | Verify sale product stock check at item level | Each item validated independently | POST /api/sales with items: A(ok), B(insufficient), C(ok) | 400 Bad Request with specific item failure |
| TC-SAL-197 | Sales | Create sale and verify audit log entry | Audit trail for sale | POST /api/sales completed; GET /api/audit-logs?resource=sales&action=create | 201 then 200 with audit entry |
| TC-SAL-198 | Sales | Sort sales by total items count | Sales with different item counts | GET /api/sales?sort=itemsCount&order=desc | 200 OK |
| TC-SAL-199 | Sales | Create sale with split payment modes | Partial Cash, partial Card | POST /api/sales with payments array: [{mode:Cash,amount:2000},{mode:Card,amount:2294}] | 201 Created with split payments |
| TC-SAL-200 | Sales | Sale with discount on specific items only | Item 1 has discount, Item 2 full price | POST /api/sales with per-item discounts | 201 Created |
| TC-EXP-001 | Expenses | Create expense with all required fields | User logged in with expenses.manage permission | POST /api/expenses with body: { "description": "Office Rent", "amount": 50000.00, "date": "2026-06-01", "category": "Rent", "paymentMode": "Bank" } | 201 Created with expense id |
| TC-EXP-002 | Expenses | Create expense without description | User logged in with expenses.manage | POST /api/expenses without description | 400 Bad Request |
| TC-EXP-003 | Expenses | Create expense with zero amount | User logged in with expenses.manage | POST /api/expenses with amount=0 | 400 Bad Request |
| TC-EXP-004 | Expenses | Create expense with negative amount | User logged in with expenses.manage | POST /api/expenses with amount=-100 | 400 Bad Request |
| TC-EXP-005 | Expenses | Create expense without expenses.manage permission | User without expenses.manage | POST /api/expenses | 403 Forbidden |
| TC-EXP-006 | Expenses | Get all expenses with default pagination | 25+ expenses exist | GET /api/expenses | 200 OK with paginated list |
| TC-EXP-007 | Expenses | Get expenses with custom pagination | 100 expenses exist | GET /api/expenses?page=3&limit=10 | 200 OK with 10, page=3 |
| TC-EXP-008 | Expenses | Get expense by ID | Expense EXP-abc123 exists | GET /api/expenses/EXP-abc123 | 200 OK with expense object |
| TC-EXP-009 | Expenses | Get expense by non-existent ID | No expense EXP-invalid exists | GET /api/expenses/EXP-invalid | 404 Not Found |
| TC-EXP-010 | Expenses | Update expense description | Expense EXP-abc123 exists | PATCH /api/expenses/EXP-abc123 with body: { "description": "Updated Rent" } | 200 OK |
| TC-EXP-011 | Expenses | Update expense amount | Expense EXP-abc123 exists with amount=50000 | PATCH /api/expenses/EXP-abc123 with body: { "amount": 55000.00 } | 200 OK |
| TC-EXP-012 | Expenses | Update non-existent expense | No expense EXP-invalid exists | PATCH /api/expenses/EXP-invalid | 404 Not Found |
| TC-EXP-013 | Expenses | Update expense without permission | User without expenses.manage | PATCH /api/expenses/EXP-abc123 | 403 Forbidden |
| TC-EXP-014 | Expenses | Delete expense | Expense EXP-abc123 exists | DELETE /api/expenses/EXP-abc123 | 200 OK or 204 |
| TC-EXP-015 | Expenses | Delete non-existent expense | No expense EXP-invalid | DELETE /api/expenses/EXP-invalid | 404 Not Found |
| TC-EXP-016 | Expenses | Delete expense without permission | User without expenses.manage | DELETE /api/expenses/EXP-abc123 | 403 Forbidden |
| TC-EXP-017 | Expenses | Filter expenses by category | Multiple category expenses exist | GET /api/expenses?category=Rent | 200 OK with only Rent expenses |
| TC-EXP-018 | Expenses | Filter expenses by date range | Expenses in June 2026 | GET /api/expenses?startDate=2026-06-01&endDate=2026-06-30 | 200 OK with June expenses |
| TC-EXP-019 | Expenses | Filter expenses by payment mode | 6 Bank, 3 Cash expenses | GET /api/expenses?paymentMode=Bank | 200 OK with 6 |
| TC-EXP-020 | Expenses | Search expenses by description | Expense with Office Rent in description | GET /api/expenses?search=Office+Rent | 200 OK with matches |
| TC-EXP-021 | Expenses | Sort expenses by amount descending | Expenses with varying amounts | GET /api/expenses?sort=amount&order=desc | 200 OK largest first |
| TC-EXP-022 | Expenses | Sort expenses by date descending | Expenses on different dates | GET /api/expenses?sort=date&order=desc | 200 OK most recent first |
| TC-EXP-023 | Expenses | Create expense category | User logged in with expenses.manage | POST /api/expenses/categories with body: { "name": "Utilities", "description": "Electricity, water, internet" } | 201 Created with category id |
| TC-EXP-024 | Expenses | Create duplicate expense category | Category Utilities already exists | POST /api/expenses/categories with same name | 409 Conflict |
| TC-EXP-025 | Expenses | Get all expense categories | Multiple categories exist | GET /api/expenses/categories | 200 OK with all categories |
| TC-EXP-026 | Expenses | Update expense category | Category CAT-001 exists | PATCH /api/expenses/categories/CAT-001 with body: { "name": "Updated Name" } | 200 OK |
| TC-EXP-027 | Expenses | Delete expense category (unused) | Category CAT-001 exists with no linked expenses | DELETE /api/expenses/categories/CAT-001 | 200 OK or 204 |
| TC-EXP-028 | Expenses | Delete expense category with linked expenses | Category has expenses assigned | DELETE /api/expenses/categories/CAT-001 | 409 Conflict |
| TC-EXP-029 | Expenses | Create expense with all payment modes | Test each valid mode | POST /api/expenses with paymentMode=Cash, Bank, Card, Mobile | 201 Created for each |
| TC-EXP-030 | Expenses | Create expense with invalid payment mode | User logged in with expenses.manage | POST /api/expenses with paymentMode=Crypto | 400 Bad Request |
| TC-EXP-031 | Expenses | Get expense summary/total | Multiple expenses exist | GET /api/expenses/summary | 200 OK with totalAmount, count, categoryBreakdown |
| TC-EXP-032 | Expenses | Get expense summary by category | Categorized breakdown | GET /api/expenses/summary?groupBy=category | 200 OK with per-category totals |
| TC-EXP-033 | Expenses | Get expense summary by month | Monthly breakdown | GET /api/expenses/summary?groupBy=month&year=2026 | 200 OK with monthly totals |
| TC-EXP-034 | Expenses | Export expenses to CSV | Expenses exist | GET /api/expenses/export?format=csv | 200 OK text/csv |
| TC-EXP-035 | Expenses | Create expense with tax/vat field | User logged in with expenses.manage | POST /api/expenses with taxAmount=6500.00 | 201 Created |
| TC-EXP-036 | Expenses | Create expense with reference number | User logged in with expenses.manage | POST /api/expenses with reference=BIL-001 | 201 Created |
| TC-EXP-037 | Expenses | Create expense with notes | User logged in with expenses.manage | POST /api/expenses with notes=Paid via online banking | 201 Created |
| TC-EXP-038 | Expenses | Access expenses without authentication | No auth token | GET /api/expenses | 401 Unauthorized |
| TC-EXP-039 | Expenses | Access expenses with expired token | Expired JWT | GET /api/expenses with expired token | 401 Unauthorized |
| TC-EXP-040 | Expenses | Create expense with future date | User logged in with expenses.manage | POST /api/expenses with date=2030-01-01 | 201 Created or 400 |
| TC-EXP-041 | Expenses | Create expense with bill attachment reference | User logged in with expenses.manage | POST /api/expenses with attachmentUrl=https://cdn.example.com/bill.jpg | 201 Created |
| TC-EXP-042 | Expenses | Batch create expenses | User logged in with expenses.manage | POST /api/expenses/bulk with 3 valid expenses | 201 Created with array |
| TC-EXP-043 | Expenses | Batch create with invalid expense in list | Second expense invalid | POST /api/expenses/bulk with 1 valid + 1 invalid | 207 Multi-Status |
| TC-EXP-044 | Expenses | Update expense category | Expense exists | PATCH /api/expenses/EXP-id with body: { "category": "Travel" } | 200 OK |
| TC-EXP-045 | Expenses | Create expense with vendor name | User logged in with expenses.manage | POST /api/expenses with vendor=Nepal Electricity Authority | 201 Created |
| TC-EXP-046 | Expenses | Filter expenses by vendor | Expenses for specific vendor | GET /api/expenses?vendor=Nepal+Electricity+Authority | 200 OK |
| TC-EXP-047 | Expenses | Get recurring expense detection | Expense every month same amount | POST 12 monthly expenses; GET /api/expenses/suggest-recurring | 200 OK with recurring suggestion |
| TC-EXP-048 | Expenses | Sort expenses by category name | Alphabetical by category | GET /api/expenses?sort=category&order=asc | 200 OK |
| TC-EXP-049 | Expenses | Update expense date | Expense exists | PATCH /api/expenses/EXP-id with body: { "date": "2026-06-15" } | 200 OK |
| TC-EXP-050 | Expenses | Delete expense category - verify expenses not deleted | Category deleted but expenses remain | DELETE /api/expenses/categories/CAT-001; GET /api/expenses with old category | 200 OK, category set to null or Uncategorized on expenses |
