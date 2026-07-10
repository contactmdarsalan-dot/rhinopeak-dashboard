# Chapter 12: eCommerce Storefront Designs

> **Volume 6:** UI/UX Design Specification  
> **Chapter:** 12 of 12  
> **Est. Pages:** 30  
> **Status:** ✅ Complete  
> **Last updated:** 2026-07-04

---

## 1. Storefront Home (Landing)

```
┌────────────────────────────────────────────────────────────────────────────┐
│  RhinoKhata Shop                                         [Search] [Cart]  │
├────────────────────────────────────────────────────────────────────────────┤
│  Hero: “Order supplies for your business”                         [Shop Now]│
│  Categories: [Fast movers] [Manufacturing] [Accounting] [Wholesale]     │
├────────────────────────────────────────────────────────────────────────────┤
│  Featured Products (cards)
│  • Steel Pipe 2"  ₹850  [Add to Cart]                                   │
│  • Chair Foam      ₹1,200 [Add to Cart]                                 │
│  • Paint Black     ₹500  [Add to Cart]                                  │
├────────────────────────────────────────────────────────────────────────────┤
│  Trust badges: Secure checkout • Nepal delivery • Easy returns           │
└────────────────────────────────────────────────────────────────────────────┘
```

---

## 2. Product Listing (Category Page)

```
┌────────────────────────────────────────────────────────────────────────────┐
│  Category: Manufacturing Supplies                     [Sort ▼] [Filters]    │
├────────────────────────────────────────────────────────────────────────────┤
│  [Sort: Recommended ▼]  [Price: low-high ▼]                                 │
│  Filters sidebar (sticky on desktop):                                       │
│  • Brand: All ▼                                                            │
│  • Availability: In Stock ▼                                               │
│  • Price Range: [ ... ]                                                   │
│  • Tax Included: [Yes ▼/No ▼]                                              │
├────────────────────────────────────────────────────────────────────────────┤
│  Products grid                                                             │
│  [Steel Pipe] [Chair Foam] [Welding] [Bolt] ...                           │
│  Pagination / infinite scroll with skeletons                            │
└────────────────────────────────────────────────────────────────────────────┘
```

---

## 3. Product Detail Page

```
┌────────────────────────────────────────────────────────────────────────────┐
│  Steel Pipe 2"                                [Wishlist] [Share] [Report]│
├────────────────────────────────────────────────────────────────────────────┤
│  Images: [ 1 ] [ 2 ] [ 3 ]                                                │
│  Price: ₹850 | Tax: Included (13%)                                        │
│  Stock: ● 450 available   Unit: per piece                                 │
├────────────────────────────────────────────────────────────────────────────┤
│  Select options: Qty [ 1  + / - ]  Location: [Main WH ▼]                 │
│  Add to Cart: [Add] [Buy Now]                                             │
│                                                                            │
│  Description: short specs + compatibility                                 │
└────────────────────────────────────────────────────────────────────────────┘
```

---

## 4. Checkout Flow

```
┌────────────────────────────────────────────────────────────────────────────┐
│  Checkout (Step 2/3)                                   [Back] [Next]     │
├────────────────────────────────────────────────────────────────────────────┤
│  Cart Summary (right):                                                   │
│  Steel Pipe 2" x2  ₹1,700                                               │
│  Tax (13%)          ₹221                                                 │
│  Total              ₹3,121                                               │
├────────────────────────────────────────────────────────────────────────────┤
│  Shipping Address                                                        │
│  • Name: [Ram Sharma]                                                    │
│  • Phone: [98xxxxxxxx]                                                   │
│  • Address: [Kathmandu...]                                              │
│                                                                            │
│  Payment Method: [Cash ▼] [Card ▼] [QR/eSewa ▼]                          │
│                                                                            │
│  Order Notes: [Deliver before 5pm...]                                   │
└────────────────────────────────────────────────────────────────────────────┘
```

---

## 5. Order Confirmation + Tracking

```
┌────────────────────────────────────────────────────────────────────────────┐
│  Order Confirmed ✅ INV-2026-0042                      [View Orders]     │
├────────────────────────────────────────────────────────────────────────────┤
│  Estimated delivery: 2–3 days                                            │
│  Tracking Timeline:                                                       │
│   ● Placed → ○ Packed → ○ Shipped → ○ Delivered                         │
├────────────────────────────────────────────────────────────────────────────┤
│  Download invoice: [PDF] [Email]                                         │
│  Support: [Chat] [Create Ticket]                                         │
└────────────────────────────────────────────────────────────────────────────┘
```

---

## 6. Empty/Error States

| State | Message | Action |
|-------|---------|--------|
| Out of stock | “This item is temporarily out of stock.” | [Notify me] |
| Cart empty | “Your cart is empty.” | [Browse products] |
| Payment failed | “Payment failed. Try another method.” | [Retry] |
| Address invalid | “Please enter a valid address/phone.” | [Edit address] |
| Session expired | “Checkout session expired—please start again.” | [Restart checkout] |

---

*End of Chapter 12: eCommerce Storefront Designs*

