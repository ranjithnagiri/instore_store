import apiClient from './client';
import {
  ApiResponse,
  AuthResult,
  CurrentUser,
  Store,
  Product,
  MenuItem,
  StoreOrderQueueRow,
  LowStockRow,
  DailySalesRow,
  BestSellerRow,
  SettlementSummaryRow,
} from '../types';

/* ---------------------------------- Auth --------------------------------- */
// POST /api/auth/login
export const login = (mobile: string, password: string) =>
  apiClient.post<ApiResponse<AuthResult>>('/api/auth/login', { mobile, password });

// POST /api/auth/otp/request
export const requestOtp = (mobile: string) =>
  apiClient.post<ApiResponse<unknown>>('/api/auth/otp/request', { mobile });

// POST /api/auth/otp/verify
export const verifyOtp = (mobile: string, otp: string) =>
  apiClient.post<ApiResponse<AuthResult>>('/api/auth/otp/verify', { mobile, otp });

// POST /api/auth/refresh
export const refreshToken = (refreshToken: string) =>
  apiClient.post<ApiResponse<AuthResult>>('/api/auth/refresh', { refreshToken });

// POST /api/auth/logout
export const logout = (refreshToken: string) =>
  apiClient.post<ApiResponse<unknown>>('/api/auth/logout', { refreshToken });

// POST /api/auth/change-password
export const changePassword = (currentPassword: string, newPassword: string) =>
  apiClient.post<ApiResponse<unknown>>('/api/auth/change-password', {
    currentPassword,
    newPassword,
  });

// GET /api/auth/me
export const getCurrentUser = () => apiClient.get<ApiResponse<CurrentUser>>('/api/auth/me');

/* -------------------------------- Dashboard ------------------------------- */
// GET /api/admin/low-stock  (used for the Store App's "Low Stock Products" dashboard tile,
// filtered client-side to the logged-in store since the endpoint accepts communityId)
export const getLowStock = (communityId?: number) =>
  apiClient.get<ApiResponse<LowStockRow[]>>('/api/admin/low-stock', {
    params: communityId ? { communityId } : undefined,
  });

/* --------------------------------- Orders --------------------------------- */
// GET /api/store/orders/queue
export const getOrderQueue = () =>
  apiClient.get<ApiResponse<StoreOrderQueueRow[]>>('/api/store/orders/queue');

// POST /api/store/orders/{orderId}/accept
export const acceptOrder = (orderId: number) =>
  apiClient.post<ApiResponse<unknown>>(`/api/store/orders/${orderId}/accept`);

// POST /api/store/orders/{orderId}/reject
export const rejectOrder = (orderId: number, reason?: string) =>
  apiClient.post<ApiResponse<unknown>>(`/api/store/orders/${orderId}/reject`, { reason });

// POST /api/store/orders/substitution/propose
export const proposeSubstitution = (orderItemId: number, note: string) =>
  apiClient.post<ApiResponse<unknown>>('/api/store/orders/substitution/propose', {
    orderItemId,
    note,
  });

// POST /api/store/orders/{orderId}/pack
export const packOrder = (orderId: number) =>
  apiClient.post<ApiResponse<unknown>>(`/api/store/orders/${orderId}/pack`);

// POST /api/store/orders/{orderId}/dispatch
export const dispatchOrder = (orderId: number) =>
  apiClient.post<ApiResponse<unknown>>(`/api/store/orders/${orderId}/dispatch`);

// POST /api/store/orders/{orderId}/deliver
export const markDelivered = (orderId: number, otpVerified: boolean, collectedAmount?: number) =>
  apiClient.post<ApiResponse<unknown>>(`/api/store/orders/${orderId}/deliver`, {
    otpVerified,
    collectedAmount,
  });

/* -------------------------------- Products -------------------------------- */
// GET /api/store/products
export const getProducts = () => apiClient.get<ApiResponse<Product[]>>('/api/store/products');

// POST /api/store/products  (create when productId omitted, update when present)
export interface UpsertProductPayload {
  productId?: number | null;
  categoryId?: number | null;
  name: string;
  sku?: string | null;
  barcode?: string | null;
  mrp: number;
  sellingPrice: number;
  taxPercent: number;
  unit?: string | null;
  lowStockThreshold: number;
  initialStockQty?: number;
}
export const upsertProduct = (payload: UpsertProductPayload) =>
  apiClient.post<ApiResponse<number>>('/api/store/products', payload);

// PATCH /api/store/products/stock
export const updateStock = (productId: number, newStockQty: number) =>
  apiClient.patch<ApiResponse<unknown>>('/api/store/products/stock', {
    productId,
    newStockQty,
  });

/* ---------------------------------- Menu ----------------------------------- */
// GET /api/store/menu/items
export const getMenuItems = () => apiClient.get<ApiResponse<MenuItem[]>>('/api/store/menu/items');

// POST /api/store/menu/items
export interface CreateMenuItemPayload {
  name: string;
  description?: string | null;
  price: number;
  vegFlag?: string | null;
  preparationTimeMin: number;
  comboId?: number | null;
}
export const createMenuItem = (payload: CreateMenuItemPayload) =>
  apiClient.post<ApiResponse<number>>('/api/store/menu/items', payload);

// POST /api/store/menu/addons
export const createAddon = (menuItemId: number, name: string, price: number) =>
  apiClient.post<ApiResponse<number>>('/api/store/menu/addons', { menuItemId, name, price });

/* -------------------------------- Settings --------------------------------- */
// GET /api/store/settings/me
export const getMyStoreSettings = () => apiClient.get<ApiResponse<Store>>('/api/store/settings/me');

// PATCH /api/store/settings/open-close
export const setOpenClose = (isOpen: boolean, isPaused: boolean) =>
  apiClient.patch<ApiResponse<unknown>>('/api/store/settings/open-close', { isOpen, isPaused });

/* --------------------------------- Reports ---------------------------------- */
// GET /api/store/reports/daily-sales
export const getDailySales = (from?: string, to?: string) =>
  apiClient.get<ApiResponse<DailySalesRow[]>>('/api/store/reports/daily-sales', {
    params: { from, to },
  });

// GET /api/store/reports/best-sellers
export const getBestSellers = (top: number = 10) =>
  apiClient.get<ApiResponse<BestSellerRow[]>>('/api/store/reports/best-sellers', {
    params: { top },
  });

/* ------------------------------- Settlements --------------------------------- */
// GET /api/admin/settlements (Store App uses its own storeId, read-only view)
export const getSettlements = (storeId?: number) =>
  apiClient.get<ApiResponse<SettlementSummaryRow[]>>('/api/admin/settlements', {
    params: storeId ? { storeId } : undefined,
  });
