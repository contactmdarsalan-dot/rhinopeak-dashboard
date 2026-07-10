# Mobile Responsive Checklist — RhinoKhata Cloud ERP

## Device Breakpoints

| Width  | Device |
|--------|--------|
| 320px  | Galaxy S20 FE |
| 360px  | Samsung Galaxy S21 |
| 375px  | iPhone 13 / 14 |
| 390px  | iPhone 15 Pro |
| 414px  | iPhone 14 Plus |
| 430px  | iPhone 15 Plus / Pro Max |
| 768px  | iPad Mini |
| 834px  | iPad Air |
| 1024px | iPad Pro |
| 1280px | Surface Pro |

---

## Core Responsive Layout

### 320px (Galaxy S20 FE)
- [ ] All UI renders without horizontal overflow
- [ ] No horizontal scrollbar appears
- [ ] Content width fits viewport
- [ ] Text does not overflow containers
- [ ] Sidebar is hidden behind hamburger menu
- [ ] Hamburger menu opens/closes correctly
- [ ] Data tables collapse to card layout

### 360px (Samsung S21)
- [ ] All UI renders without horizontal overflow
- [ ] No horizontal scrollbar appears
- [ ] Content width fits viewport
- [ ] Forms are full-width
- [ ] Sidebar is hidden behind hamburger menu
- [ ] Modals are full-screen

### 375px (iPhone 13 / 14)
- [ ] All UI renders without horizontal overflow
- [ ] No horizontal scrollbar appears
- [ ] Content width fits viewport
- [ ] Forms are full-width
- [ ] Sidebar is hidden behind hamburger menu
- [ ] Modals are full-screen

### 390px (iPhone 15 Pro)
- [ ] All UI renders without horizontal overflow
- [ ] No horizontal scrollbar appears
- [ ] Content width fits viewport
- [ ] Forms are full-width
- [ ] Tables collapse to card layout
- [ ] Modals are full-screen with close button visible

### 414px (iPhone 14 Plus)
- [ ] All UI renders without horizontal overflow
- [ ] No horizontal scrollbar appears
- [ ] Content width fits viewport
- [ ] Forms are full-width
- [ ] Tables collapse to card layout

### 430px (iPhone 15 Plus / Pro Max)
- [ ] All UI renders without horizontal overflow
- [ ] No horizontal scrollbar appears
- [ ] Content width fits viewport
- [ ] Forms are full-width
- [ ] Tables collapse to card layout

### 768px (iPad Mini)
- [ ] All UI renders without horizontal overflow
- [ ] Sidebar is collapsible (hamburger or toggle)
- [ ] Multi-column layout renders correctly
- [ ] Tables show standard row format (not cards)
- [ ] Modals display as overlay (not full-screen)

### 834px (iPad Air)
- [ ] All UI renders without horizontal overflow
- [ ] Sidebar is visible or toggleable
- [ ] Multi-column layout renders correctly
- [ ] Tables show standard row format
- [ ] Dashboard widgets arrange in 2-column grid

### 1024px (iPad Pro)
- [ ] All UI renders without horizontal overflow
- [ ] Sidebar is visible
- [ ] Dashboard widgets arrange in 2-3 column grid
- [ ] Tables show full column set
- [ ] Desktop layout activates

### 1280px (Surface Pro)
- [ ] All UI renders without horizontal overflow
- [ ] Desktop layout active with sidebar
- [ ] Dashboard widgets arrange in 3-4 column grid
- [ ] Tables show full column set with advanced filters visible

## Touch & Interaction

### All Breakpoints
- [ ] All touch targets are ≥44×44px (minimum tap area)
- [ ] All touch targets are ≥44×44px on 320px viewport
- [ ] All touch targets are ≥44×44px on 375px viewport
- [ ] No touch targets overlap or conflict
- [ ] Swipe gesture works on list items
- [ ] Pull-to-refresh triggers data sync
- [ ] Pull-to-refresh shows loading indicator
- [ ] Long-press context menu works (if applicable)
- [ ] Tap feedback (visual highlight) on all interactive elements
- [ ] Double-tap does not zoom unintended areas (viewport `user-scalable=no` where appropriate)
- [ ] Scrollable areas are scrollable via touch (overflow:scroll/auto)
- [ ] Horizontal scroll within tables works (swipe)

## Virtual Keyboard Handling

### iOS
- [ ] Inputs are not hidden when virtual keyboard opens
- [ ] Viewport resizes correctly on keyboard open
- [ ] Form remains scrolled to active input
- [ ] Submit button is visible above keyboard
- [ ] Keyboard "Done" button dismisses keyboard
- [ ] Keyboard "Next" navigates to next field

### Android
- [ ] Inputs are not hidden when virtual keyboard opens
- [ ] Viewport resizes correctly on keyboard open
- [ ] Form remains scrolled to active input
- [ ] Submit button is visible above keyboard
- [ ] Keyboard "Done" button dismisses keyboard
- [ ] Keyboard "Next" navigates to next field

## Navigation & UI Components

### Mobile Navigation
- [ ] Bottom navigation bar displays correctly
- [ ] Bottom navigation bar icons are visible and labeled
- [ ] Active tab highlights correctly
- [ ] Navigation bar stays fixed at bottom on scroll
- [ ] Navigation bar does not overlap content
- [ ] Floating action button (FAB) renders correctly
- [ ] FAB position does not overlap nav bar
- [ ] FAB is tappable (≥44px)
- [ ] Back navigation (browser/Android hardware) works
- [ ] Breadcrumbs collapse to single level on mobile

### Mobile Forms
- [ ] Dropdown/select is touch-friendly (full-width options)
- [ ] Date picker is mobile-optimized (native picker)
- [ ] Date picker respects device locale format
- [ ] Checkboxes/radio buttons are large enough to tap
- [ ] Toggle switches are ≥44px wide
- [ ] Search bar is full-width with clear button
- [ ] Multi-select shows chips/tags on mobile

### Mobile Tables
- [ ] Tables collapse to card layout on screens < 640px
- [ ] Cards show key fields prominently
- [ ] Responsive table has horizontal scroll option
- [ ] Sort/filter controls are accessible on mobile
- [ ] Row actions (edit/delete) are accessible via swipe or icon tap

### Mobile Modals
- [ ] Modals are full-screen on screens < 768px
- [ ] Modal has visible close/top bar
- [ ] Modal content is scrollable
- [ ] Modal backdrop dismisses on tap (if configured)
- [ ] Bottom sheet pattern used for actions (if applicable)

## iOS-Specific

- [ ] Safe area insets applied (top notch, bottom home indicator)
- [ ] Safe area top padding accounts for notch/dynamic island
- [ ] Safe area bottom padding accounts for home indicator
- [ ] Content does not render under the notch
- [ ] Safari bottom toolbar does not overlap fixed elements
- [ ] Safari bottom toolbar accounted for in `100vh` calculations
- [ ] iOS date picker renders native picker
- [ ] iOS keyboard "Done" button dismisses keyboard
- [ ] iOS file upload offers camera/library options
- [ ] iOS `-webkit-overflow-scrolling: touch` applied for smooth scroll
- [ ] iOS tap highlight color styled consistently
- [ ] iOS hover states do not stick after tap
- [ ] `100vh` fallback for Safari (dvh / svh)

## Android-Specific

- [ ] Android hardware back button navigates correctly
- [ ] Android hardware back button closes modals/drawers first
- [ ] Android menu button (if present) handled
- [ ] Android date picker renders native Material-style picker
- [ ] Chrome bottom toolbar does not overlap fixed elements
- [ ] Notification permission dialog renders correctly
- [ ] Android Chrome `100vh` behavior matches viewport
- [ ] Input `autocomplete` attributes work on Android Chrome

## Mobile-Specific Features

### Camera & Barcode
- [ ] Camera integration for receipt capture works
- [ ] Camera captures image within app (not just file picker)
- [ ] Captured image previews correctly before upload
- [ ] Barcode scanning launches device camera
- [ ] Barcode scanner decodes standard formats (UPC, EAN, QR)
- [ ] Barcode result populates search field
- [ ] Receipt OCR (if applicable) processes image

### Offline & Sync
- [ ] Offline indicator shows when network is disconnected
- [ ] Offline indicator hides when network reconnects
- [ ] Cached data is viewable offline
- [ ] Data mutations queued offline
- [ ] Queued mutations sync when online
- [ ] Sync conflict resolution works
- [ ] Pull-to-refresh triggers data sync manually
- [ ] "Last synced" timestamp displayed
- [ ] Retry mechanism on sync failure

### Push Notifications
- [ ] Push notification permission requested at appropriate time
- [ ] Push notification registration succeeds
- [ ] Push notifications display correctly on iOS
- [ ] Push notifications display correctly on Android
- [ ] Notification tap navigates to relevant screen
- [ ] Notification badge count updates
- [ ] Notification preferences saved per device

### Mobile App (Flutter) — If Applicable

#### Build & Deploy
- [ ] Android APK builds successfully
- [ ] Android AAB builds successfully (Play Store)
- [ ] iOS IPA builds successfully
- [ ] iOS archive/distribution succeeds
- [ ] App icon displays correctly on home screen
- [ ] Splash screen renders

#### Deep Linking
- [ ] Deep link opens specific screen in app
- [ ] Deep link with parameters resolves correctly
- [ ] Universal link (iOS) opens app
- [ ] App link (Android) opens app
- [ ] Fallback URL loads when app not installed

#### Data & Background Sync
- [ ] Offline data stored in local database (SQLite/Hive)
- [ ] Offline data stored in local database survives app restart
- [ ] Background sync runs when app is in background
- [ ] Background sync runs after app is killed
- [ ] Periodic background sync respects battery/data settings
- [ ] Data encryption at rest on device

#### Performance
- [ ] App cold start under 3 seconds
- [ ] App cold start under 3 seconds on mid-range device
- [ ] App cold start under 5 seconds on low-end device
- [ ] Scroll performance maintains 60fps on long lists
- [ ] Memory usage under 200MB during normal operation
- [ ] Memory usage under 400MB during image-heavy operations
- [ ] Battery drain negligible during background sync
- [ ] App does not crash on low-memory warning
