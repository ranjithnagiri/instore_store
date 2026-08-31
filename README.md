# Store App (React Native / Expo)

Cross-platform (Android + iOS) implementation of the **Store App** described in the
Functional & Technical Requirements Document, built against the `testapi.godpixels.com`
OpenAPI spec.

## Getting started

```bash
npm install
npx expo start
```

- Press `a` to open in an Android emulator, `i` for iOS simulator, or scan the QR code
  with Expo Go on a physical device.
- The API base URL is set in `src/api/client.ts` (`API_BASE_URL`). Point it at your
  environment (defaults to `https://testapi.godpixels.com`).

## What's implemented

| Requirement (spec §) | Screen(s) | API calls used |
|---|---|---|
| 2.1 Authentication | `LoginScreen`, `ChangePasswordScreen` | `/api/auth/login`, `/otp/request`, `/otp/verify`, `/refresh`, `/logout`, `/change-password`, `/me` |
| 2.2 Dashboard | `DashboardScreen` | `/api/store/orders/queue`, `/api/admin/low-stock` |
| 2.3 Inventory (Grocery) | `ProductsScreen`, `ProductFormScreen`, `BarcodeScanScreen` | `/api/store/products` (GET/POST), `/api/store/products/stock` (PATCH) |
| 2.4 Menu Management (Food Stall) | `MenuScreen`, `MenuItemFormScreen` | `/api/store/menu/items` (GET/POST), `/api/store/menu/addons` (POST) |
| 2.5–2.6 Order Management & Processing | `OrdersQueueScreen`, `OrderDetailScreen` | `/api/store/orders/queue`, `/accept`, `/reject`, `/pack`, `/api/store/orders/substitution/propose` |
| 2.7 Delivery | `OrderDetailScreen` (Out for Delivery state) | `/api/store/orders/{id}/dispatch`, `/api/store/orders/{id}/deliver` |
| 2.8 Store Settings | `SettingsScreen` | `/api/store/settings/me`, `/api/store/settings/open-close` |
| 2.9 Reports | `ReportsScreen` | `/api/store/reports/daily-sales`, `/api/store/reports/best-sellers` |
| Settlement visibility (Additional Reqs) | `SettlementsScreen` | `/api/admin/settlements?storeId=` |

## Notable design decisions

- **Store type drives the tab bar.** `MainTabs.tsx` swaps the "Catalog" tab between
  `ProductsScreen` (grocery/bakery/pharmacy) and `MenuScreen` (food stall) based on
  `store.storeType` returned by `/api/store/settings/me`.
- **Stock reservation.** `LowStockRow.sellableQty` (`stock_qty − reserved_qty`) is shown
  directly wherever stock is surfaced, per the "stock reservation handling" requirement —
  staff never see raw `stock_qty` without the reserved offset.
- **Substitution workflow.** `OrderDetailScreen` lets staff propose a substitution/refund
  by order-item ID + note during picking. The spec doesn't currently expose a
  "get order line items" endpoint for the Store App, so the item ID is entered manually;
  once that endpoint exists, wire it in to replace the free-text field with a picker.
- **Order cut-off enforcement.** `SettingsScreen` parses `store.operatingHours` (JSON) and
  blocks toggling "Open" outside configured hours, showing "Paused" vs "Closed" distinctly.
- **COD reconciliation.** The delivery confirmation step compares collected amount to
  order total and prompts staff before submitting a mismatch (flagged server-side for
  admin review via `MarkDeliveredRequest.collectedAmount`).
- **Push notifications.** `src/notifications.ts` registers the device for Expo push and
  should be wired to your Notification service so new-order / substitution-response
  events arrive in near real time. `OrdersQueueScreen` also polls every 15s as a fallback.
- **Auth.** Axios interceptors in `src/api/client.ts` attach the bearer token and
  transparently refresh it via `/api/auth/refresh` on a 401, queuing concurrent requests
  during the refresh.

## Known gaps / follow-ups

- Product & menu item **image upload** is prepared client-side (`expo-image-picker`) but
  the OpenAPI spec doesn't yet expose a binary media-upload endpoint — wire the returned
  URI into your media service's upload call once available.
- **Print Invoice** (§2.5) has no corresponding endpoint in the spec; add a
  `react-native-print`/share-sheet integration once a PDF/invoice endpoint exists.
- **Kitchen Display Mode** (§2.4) is out of scope for a phone-sized layout; if needed,
  build a tablet-optimized queue view reusing `OrdersQueueScreen`'s data layer.
- Working hours / holiday **editing** isn't included since those are Admin-managed per
  the requirements doc — the Store App only displays and enforces them.
