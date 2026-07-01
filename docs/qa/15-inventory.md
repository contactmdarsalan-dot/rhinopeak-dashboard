# RhinoKhata — Inventory Validation Checklist

**Module:** 15 — Inventory
**Platform:** RhinoKhata Cloud ERP
**Total Items:** 100+

---

## Product Master — 15+ Items

- [ ] TC-INV-001 | Create a new product with all required fields | Product created, 201 OK
- [ ] TC-INV-002 | Create product with duplicate SKU | 400 error "SKU already exists"
- [ ] TC-INV-003 | Create product with duplicate barcode | 400 error "Barcode already exists"
- [ ] TC-INV-004 | Create product without SKU (auto-generate) | SKU auto-generated based on naming convention
- [ ] TC-INV-005 | Edit product name, description, price | Fields updated successfully
- [ ] TC-INV-006 | Delete product with no stock transactions | Product soft-deleted or deactivated
- [ ] TC-INV-007 | Delete product with existing stock transactions | 400 error "Cannot delete product with transaction history"
- [ ] TC-INV-008 | Assign product to a category | Category relationship saved
- [ ] TC-INV-009 | Configure unit conversion (e.g., 1 box = 12 pcs) | Conversion factors saved and used in transactions
- [ ] TC-INV-010 | Upload product image | Image saved and displayed in product detail
- [ ] TC-INV-011 | Toggle product active/inactive | Inactive product hidden from transaction entry
- [ ] TC-INV-012 | Create product with multiple variants (size/color) | Variants created under parent product
- [ ] TC-INV-013 | Search products by SKU, name, barcode | Correct results returned
- [ ] TC-INV-014 | Import products via CSV/Excel bulk upload | All rows imported, errors reported for invalid rows
- [ ] TC-INV-015 | Export product master to CSV | File with all products exported
- [ ] TC-INV-016 | Set minimum stock level and reorder point | Thresholds saved, alerts trigger when breached
- [ ] TC-INV-017 | Set HSN/SAC code for tax calculation | HSN/SAC code saved and used in invoice tax computation

## Stock Movements — 15+ Items

- [ ] TC-INV-020 | Stock-in (purchase receipt) increases quantity | Product quantity increases by receipt amount
- [ ] TC-INV-021 | Stock-out (sales issue) decreases quantity | Product quantity decreases by issue amount
- [ ] TC-INV-022 | Stock adjustment — positive adjustment | Quantity increased with adjustment reason
- [ ] TC-INV-023 | Stock adjustment — negative adjustment | Quantity decreased with adjustment reason
- [ ] TC-INV-024 | Transfer stock between godowns/warehouses | Source godown decreases, destination godown increases
- [ ] TC-INV-025 | Stock movement with batch/lot tracking | Batch number recorded in movement
- [ ] TC-INV-026 | Stock movement with serial number tracking | Serial numbers recorded individually
- [ ] TC-INV-027 | Stock movement with expiry date | Expiry date recorded, near-expiry alerts trigger
- [ ] TC-INV-028 | Stock-out with insufficient quantity | 400 error "Insufficient stock available"
- [ ] TC-INV-029 | Stock-out with batch selection (FEFO/FIFO) | Correct batch selected based on expiry/date
- [ ] TC-INV-030 | Reverse a stock movement (undo stock-out) | Stock restored, audit trail created
- [ ] TC-INV-031 | View stock movement history for a product | Complete transaction log displayed
- [ ] TC-INV-032 | Filter stock movements by date range / godown / type | Results filtered correctly
- [ ] TC-INV-033 | Stock movement with reference document (PO/SO/GRN) | Reference linked in movement record
- [ ] TC-INV-034 | Bulk stock adjustment via CSV upload | Multiple products adjusted in one operation

## Stock Valuation — 10+ Items

- [ ] TC-INV-040 | Average cost valuation after stock-in | New avg cost = (old value + new value) / (old qty + new qty)
- [ ] TC-INV-041 | Average cost valuation after stock-out | Avg cost remains unchanged, total value decreases
- [ ] TC-INV-042 | FIFO valuation — earliest cost used for stock-out | Cost of goods sold matches earliest purchase cost
- [ ] TC-INV-043 | LIFO valuation — latest cost used for stock-out | Cost of goods sold matches latest purchase cost
- [ ] TC-INV-044 | Stock valuation report | Products listed with qty, rate, total value
- [ ] TC-INV-045 | Cost price update — revaluation | Existing stock value adjusted, revaluation journal created
- [ ] TC-INV-046 | Valuation method change — migration | Stock recalculated using new method consistently
- [ ] TC-INV-047 | Negative stock valuation with avg cost | Avg cost maintained even with negative qty
- [ ] TC-INV-048 | Valuation report filtered by godown | Godown-specific valuation totals
- [ ] TC-INV-049 | Valuation report with zero stock products | Zero-qty products shown with zero value

## Reordering — 8+ Items

- [ ] TC-INV-055 | Reorder level triggers alert when stock drops below threshold | Notification / dashboard alert generated
- [ ] TC-INV-056 | Auto-generate purchase order suggestion from reorder list | Suggested PO created with calculated quantities
- [ ] TC-INV-057 | Low stock report | Products below reorder level listed
- [ ] TC-INV-058 | Out-of-stock detection | Products with zero stock flagged
- [ ] TC-INV-059 | Overstock alert — stock exceeds maximum level | Alert generated for excess stock
- [ ] TC-INV-060 | Configure reorder levels per godown | Different thresholds for same product across godowns
- [ ] TC-INV-061 | Reorder quantity based on lead time + consumption | Recommended qty = avg daily consumption * lead time
- [ ] TC-INV-062 | Reorder report export to PDF/CSV | Report exported with formatting

## Inventory Categories — 8+ Items

- [ ] TC-INV-065 | Create inventory category | Category created with name, code, description
- [ ] TC-INV-066 | Edit inventory category | Category name and details updated
- [ ] TC-INV-067 | Delete empty category (no products) | Category deleted
- [ ] TC-INV-068 | Delete category with assigned products | 400 error "Category has products assigned" or reassign prompt
- [ ] TC-INV-069 | Create hierarchical category structure (parent-child) | Tree structure maintained
- [ ] TC-INV-070 | Reassign all products from one category to another | Products moved, old category empty
- [ ] TC-INV-071 | Category-wise stock report | Stock grouped and summarized by category
- [ ] TC-INV-072 | Category with image/icon | Image displayed in category list

## Godowns / Warehouses — 8+ Items

- [ ] TC-INV-075 | Create a godown/warehouse | Godown created with name, address, capacity
- [ ] TC-INV-076 | Edit godown details | Fields updated successfully
- [ ] TC-INV-077 | Delete godown with no stock | Godown deleted
- [ ] TC-INV-078 | Delete godown with existing stock | 400 error "Godown has stock, transfer before deleting"
- [ ] TC-INV-079 | Transfer stock between godowns | Source and destination stock updated
- [ ] TC-INV-080 | Godown-wise stock report | Stock broken down by godown
- [ ] TC-INV-081 | Godown capacity tracking — percentage utilization | Utilization % displayed
- [ ] TC-INV-082 | Create nested godown structure (zone/rack/shelf) | Location hierarchy maintained

## Batches — 8+ Items

- [ ] TC-INV-085 | Create batch for a product | Batch created with number, expiry date, mfg date
- [ ] TC-INV-086 | Auto-generate batch number based on format | Number follows configured pattern (e.g., BATCH-YYYYMM-001)
- [ ] TC-INV-087 | Track batch expiry date — near-expiry alert | Alert X days before expiry
- [ ] TC-INV-088 | Batch-wise stock valuation | Valuation report grouped by batch
- [ ] TC-INV-089 | Batch recall — mark batch as recalled | Recalled batch blocked from sale
- [ ] TC-INV-090 | Stock-out from specific batch | Quantity deducted from chosen batch
- [ ] TC-INV-091 | Batch expiry report | All batches listed with expiry status
- [ ] TC-INV-092 | Merge two batches of same product | Quantities combined, old batch closed

## Stock Groups — 8+ Items

- [ ] TC-INV-095 | Create stock group | Group created with name and description
- [ ] TC-INV-096 | Assign products to stock group | Products linked to group
- [ ] TC-INV-097 | Stock group inventory valuation | Total valuation across all products in group
- [ ] TC-INV-098 | Group-wise stock report | Stock summarized by group
- [ ] TC-INV-099 | Edit stock group members (add/remove products) | Membership updated
- [ ] TC-INV-100 | Delete stock group | Group removed, products unlinked
- [ ] TC-INV-101 | Nested stock groups (parent-child) | Hierarchy maintained
- [ ] TC-INV-102 | Stock group with discount/pricing rules | Pricing rules applied to group members

## Purchase Orders — 10+ Items

- [ ] TC-INV-105 | Create purchase order (PO) | PO created with item lines, quantities, rates
- [ ] TC-INV-106 | Edit pending PO | Lines and quantities updated
- [ ] TC-INV-107 | Delete draft PO | PO deleted
- [ ] TC-INV-108 | Receive goods against PO (GRN) | GRN created, stock increased, PO qty received updated
- [ ] TC-INV-109 | Partial receive against PO | Only received quantity marked, balance remains open
- [ ] TC-INV-110 | Over-receive beyond PO quantity | Warning or 400 depending on config
- [ ] TC-INV-111 | Close a PO after full receipt | Status changes to "Closed"
- [ ] TC-INV-112 | PO vs GRN matching report | Discrepancies between ordered and received quantities
- [ ] TC-INV-113 | PO with tax and discount calculations | Tax and discount applied to line totals
- [ ] TC-INV-114 | PO approval workflow | PO in "Pending Approval" until approved
- [ ] TC-INV-115 | Print / export PO to PDF | PO generated with company letterhead

## Sales Orders — 10+ Items

- [ ] TC-INV-120 | Create sales order (SO) | SO created with item lines, quantities, rates
- [ ] TC-INV-121 | Edit pending SO | Lines and quantities updated
- [ ] TC-INV-122 | Cancel a sales order | Status changes to "Cancelled"
- [ ] TC-INV-123 | Fulfill SO — deliver items | Delivery note / invoice created, stock reduced
- [ ] TC-INV-124 | Partial fulfill against SO | Only fulfilled quantity delivered, balance remains
- [ ] TC-INV-125 | Over-fulfill beyond SO quantity | Warning or blocked based on config
- [ ] TC-INV-126 | SO vs invoice matching report | Ordered vs invoiced comparison
- [ ] TC-INV-127 | SO with item-wise discount | Discount applied per line item
- [ ] TC-INV-128 | SO with shipping address and delivery date | Address and date saved
- [ ] TC-INV-129 | Hold/release SO workflow | SO moved to "On Hold" and back to "Open"
- [ ] TC-INV-130 | Reserve stock at SO creation | Stock blocked from other orders until fulfillment/cancellation

## Stock Transfers — 8+ Items

- [ ] TC-INV-135 | Create stock transfer request | Transfer created with source, destination, items
- [ ] TC-INV-136 | Approve stock transfer | Transfer status changes to "Approved"
- [ ] TC-INV-137 | Reject stock transfer | Transfer cancelled, items remain in source
- [ ] TC-INV-138 | Transfer in transit — stock locked | Items removed from available stock in source, not yet in destination
- [ ] TC-INV-139 | Complete stock transfer — receive at destination | Destination stock increased, transfer completed
- [ ] TC-INV-140 | Transfer discrepancy — received qty differs from sent qty | Discrepancy recorded, adjustment needed
- [ ] TC-INV-141 | View transfer history | All transfers listed with status and dates
- [ ] TC-INV-142 | Transfer note with reason and reference | Notes saved and displayed

## Physical Stock — 8+ Items

- [ ] TC-INV-145 | Initiate stock take / physical count | Count session created, inventory frozen during count
- [ ] TC-INV-146 | Enter physical count for a product | Count recorded against system quantity
- [ ] TC-INV-147 | System vs physical count comparison | Variance report generated
- [ ] TC-INV-148 | Post adjustment from count discrepancy | Stock adjusted to match physical count, journal created
- [ ] TC-INV-149 | Freeze transactions during active stock count | 400 error "Stock count in progress, try later"
- [ ] TC-INV-150 | Approve count adjustments (workflow) | Adjustments posted only after approval
- [ ] TC-INV-151 | Partial area stock count (zone/godown specific) | Only specified area frozen
- [ ] TC-INV-152 | Stock count history and audit trail | All counts and adjustments logged

## Barcode / RFID — 8+ Items

- [ ] TC-INV-155 | Generate barcode for a product | Barcode image generated in standard format (EAN-13 / Code128)
- [ ] TC-INV-156 | Scan barcode for stock-in | Product identified, stock-in processed
- [ ] TC-INV-157 | Scan barcode for stock-out | Product identified, stock-out processed
- [ ] TC-INV-158 | Bulk barcode printing (multiple products) | PDF with multiple barcodes generated
- [ ] TC-INV-159 | Barcode scan with invalid/unknown code | 400 error "Product not found for this barcode"
- [ ] TC-INV-160 | Assign RFID tag to product | RFID tag ID linked to product
- [ ] TC-INV-161 | RFID bulk scan for inventory count | Multiple products scanned and logged simultaneously
- [ ] TC-INV-162 | Barcode reprint for existing product | Same barcode regenerated and printed
