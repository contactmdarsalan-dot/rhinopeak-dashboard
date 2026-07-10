# Chapter 09: Mobile Architecture (Flutter)

> **Volume 3:** System Architecture & Microservices  
> **Chapter:** 09 of 13  
> **Est. Pages:** 35  
> **Status:** ✅ Complete  
> **Last updated:** 2026-07-03

---

## 1. Application Overview

The RhinoKhata mobile app is built with Flutter, providing field-ready access to core ERP functions: sales, POS, inventory, attendance, approvals, and notifications — all with full offline capability.

## 2. Architecture

### 2.1 Clean Architecture Layers

```
┌─────────────────────────────────────────────────────────────┐
│                    PRESENTATION LAYER                         │
│  ┌──────────────┐  ┌──────────────┐  ┌───────────────────┐  │
│  │  Screens      │  │  Widgets     │  │  State (Riverpod)  │  │
│  │  (Pages)      │  │  (Reusable)  │  │  Providers         │  │
│  └──────┬───────┘  └──────┬───────┘  └────────┬──────────┘  │
│         │                 │                    │              │
├─────────┼─────────────────┼────────────────────┼──────────────┤
│         └─────────────────┼────────────────────┘              │
│                           │                                   │
│                    DOMAIN LAYER                                │
│  ┌──────────────┐  ┌──────────────┐  ┌───────────────────┐  │
│  │  Entities     │  │  Use Cases   │  │  Repository       │  │
│  │  (Models)     │  │  (Business)  │  │  Interfaces       │  │
│  └──────────────┘  └──────────────┘  └────────┬──────────┘  │
│                                                │              │
├────────────────────────────────────────────────┼──────────────┤
│                                                 │              │
│                    DATA LAYER                                    │
│  ┌──────────────┐  ┌──────────────┐  ┌───────────────────┐  │
│  │  Remote       │  │  Local       │  │  Repository       │  │
│  │  Data Source  │  │  Data Source │  │  Implementation   │  │
│  │  (API/Dio)    │  │  (Hive/Isar) │  │                    │  │
│  └──────────────┘  └──────────────┘  └───────────────────┘  │
└─────────────────────────────────────────────────────────────┘
```

### 2.2 Directory Structure

```
flutter_app/
├── lib/
│   ├── main.dart
│   ├── app.dart                  # App shell, routing
│   ├── core/
│   │   ├── constants/            # API URLs, app config
│   │   ├── theme/                # Light/dark themes
│   │   ├── network/              # Dio client, interceptors
│   │   ├── storage/              # Hive local storage
│   │   ├── sync/                 # Offline sync engine
│   │   └── utils/                # Helpers, formatters
│   ├── features/
│   │   ├── auth/                 # Auth feature
│   │   │   ├── data/
│   │   │   ├── domain/
│   │   │   └── presentation/
│   │   ├── sales/                # Sales feature
│   │   ├── pos/                  # POS feature
│   │   ├── inventory/            # Inventory feature
│   │   ├── attendance/           # Attendance feature
│   │   ├── approvals/            # Approvals feature
│   │   ├── notifications/        # Notifications feature
│   │   └── settings/             # Settings feature
│   └── shared/
│       ├── widgets/              # Shared UI components
│       └── extensions/           # Dart extensions
└── test/
    ├── unit/
    ├── widget/
    └── integration/
```

## 3. State Management (Riverpod)

### 3.1 Provider Types

```dart
// Repository provider (singleton)
final salesRepositoryProvider = Provider<SalesRepository>((ref) {
  return SalesRepositoryImpl(
    remote: ref.watch(apiClientProvider),
    local: ref.watch(localStorageProvider),
  );
});

// Future provider (data fetching)
final ordersProvider = FutureProvider.family<List<Order>, OrderFilter>((ref, filter) {
  return ref.watch(salesRepositoryProvider).getOrders(filter);
});

// State notifier (mutable state)
final cartProvider = StateNotifierProvider<CartNotifier, Cart>((ref) {
  return CartNotifier(ref.watch(salesRepositoryProvider));
});

// Stream provider (real-time)
final unreadCountProvider = StreamProvider<int>((ref) {
  return ref.watch(notificationServiceProvider).unreadCountStream();
});
```

## 4. Offline-First Architecture

### 4.1 Sync Engine

```
User Action (offline)
    │
    ▼
1. Save to local DB (Hive) — optimistic UI update
    │
    ▼
2. Add to Sync Queue (ordered queue in Hive)
    │   Queue Entry: { id, action, model, payload, createdAt }
    │
    ▼
3. When online → Sync Engine processes queue FIFO:
    ├── Send API request
    ├── Success → Update local DB with server ID, remove from queue
    └── Failure → Retry with exponential backoff (max 3 times)
                    → Conflict? Resolve (server wins or merge)
```

### 4.2 Sync Queue Model

```dart
class SyncQueueEntry {
  final String id;
  final SyncAction action;     // create, update, delete
  final String modelType;      // 'sales_order', 'attendance'
  final Map<String, dynamic> payload;
  final DateTime createdAt;
  final int retryCount;
  final SyncStatus status;     // pending, syncing, synced, failed
}
```

### 4.3 Conflict Resolution

```dart
enum ConflictStrategy {
  serverWins,    // Server version replaces local
  clientWins,    // Local version overwrites server
  merge,         // Selective field merge (non-conflicting fields kept)
  manual,        // Show conflict resolution UI
}
```

## 5. Key Features

### 5.1 POS Terminal

The mobile POS is designed for touch-based retail environments:

- **Product Grid**: Category-filtered product grid with images
- **Cart**: Swipe-to-delete, quantity stepper, discount input
- **Barcode**: Continuous scan mode for fast checkout
- **Payment**: Cash (change calculation), Card, QR
- **Receipt**: Bluetooth thermal printer support (ESC/POS)
- **Offline**: Full transaction processing without internet

### 5.2 Barcode Scanning

```dart
// Continuous scanning for warehouse operations
class BarcodeScanner extends StatefulWidget {
  // Uses camera plugin with auto-focus and flash
  // Supported formats: Code128, EAN-13, UPC-A, QR
  // Callback: onScan(String barcode)
  // Vibration + sound feedback on successful scan
}
```

### 5.3 Attendance (GPS)

```dart
// Clock-in flow
Future<Attendance> clockIn() async {
  final position = await Geolocator.getCurrentPosition();
  final inRange = _isWithinGeofence(position, officeLocation);
  if (!inRange) throw GeoFenceException('Outside office area');
  
  return attendanceRepository.clockIn(
    employeeId: userId,
    latitude: position.latitude,
    longitude: position.longitude,
    timestamp: DateTime.now(),
  );
}
```

## 6. Performance

### 6.1 Bundle Size Optimization

| Strategy | Impact |
|----------|--------|
| Deferred loading (features loaded on demand) | Reduced initial APK size by 40% |
| Code obfuscation (--obfuscate flag) | Reduced binary size by 15% |
| Asset optimization (WebP images, font subsetting) | Reduced asset bundle by 60% |
| Tree-shaking unused packages | Variable per feature |

### 6.2 Image Caching

```dart
// CachedNetworkImage for remote images
CachedNetworkImage(
  imageUrl: product.imageUrl,
  cacheKey: product.id,
  placeholder: (ctx, url) => Shimmer(...),
  errorWidget: (ctx, url, err) => Icon(Icons.image_not_supported),
);
```

## 7. Navigation

### 7.1 Route Structure

```
/                     → Splash → Auth check → Dashboard or Login
/login                → Login form
/dashboard            → Main dashboard with KPI cards
/sales/orders         → Order list
/sales/orders/new     → Create order
/sales/orders/:id     → Order detail
/pos                  → POS terminal
/pos/:registerId      → POS session
/inventory            → Stock search
/inventory/scan       → Barcode scan
/attendance           → Clock in/out
/approvals            → Pending approvals
/notifications        → Notification list
/settings             → App settings
```

### 7.2 Bottom Navigation

```
[Dashboard] [Sales] [POS] [Attendance] [More]

More → Drawer:
├── Inventory
├── Approvals
├── Notifications
├── Settings
└── Logout
```

## 8. Push Notifications

### 8.1 Setup

```dart
// Firebase Cloud Messaging (Android) + APNs (iOS)
Future<void> setupPushNotifications() async {
  final messaging = FirebaseMessaging.instance;
  await messaging.requestPermission();
  final fcmToken = await messaging.getToken();
  
  // Register token with Notification Service
  await api.post('/notifications/register-device', {
    'token': fcmToken,
    'platform': Platform.operatingSystem,
  });
  
  // Handle foreground messages
  FirebaseMessaging.onMessage.listen(_handleForegroundMessage);
  
  // Handle background tap
  FirebaseMessaging.onMessageOpenedApp.listen(_navigateToNotification);
}
```

---

*End of Chapter 09: Mobile Architecture*
