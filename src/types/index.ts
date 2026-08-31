export interface ApiResponse<T> {
  success: boolean;
  message?: string | null;
  data: T;
  errors?: string[] | null;
}

export interface AuthResult {
  accessToken: string;
  refreshToken: string;
  accessTokenExpiresAt: string;
  mustResetPassword: boolean;
  userId: number;
  userType: string;
  roles: string[];
  isNewUser: boolean;
}

export interface CurrentUser {
  userId: number;
  userType: string;
  roles: string[];
  communityId?: number | null;
  storeId?: number | null;
  residentId?: number | null;
}

export type StoreType = 'grocery' | 'food_stall' | 'bakery' | 'pharmacy' | 'other';
export type StoreStatus = 'active' | 'inactive' | 'locked';

export interface Store {
  id: number;
  communityId: number;
  userId: number;
  categoryId: number;
  name: string;
  description?: string | null;
  storeType: StoreType | string;
  logoUrl?: string | null;
  bannerUrl?: string | null;
  storeContact?: string | null;
  storeEmail?: string | null;
  gstNumber?: string | null;
  fssaiNumber?: string | null;
  address?: string | null;
  operatingHours?: string | null; // JSON string
  weeklyHolidays?: string | null; // JSON string
  preparationTimeMin: number;
  deliveryTimeMin: number;
  deliveryRadiusM?: number | null;
  isOpen: boolean;
  isPaused: boolean;
  status: StoreStatus | string;
}

export interface Product {
  id: number;
  storeId: number;
  categoryId?: number | null;
  name: string;
  description?: string | null;
  sku?: string | null;
  barcode?: string | null;
  brand?: string | null;
  manufacturer?: string | null;
  unit?: string | null;
  weight?: string | null;
  size?: string | null;
  mrp: number;
  sellingPrice: number;
  taxPercent: number;
  expiryDate?: string | null;
  lowStockThreshold: number;
  imageUrl?: string | null;
  isActive: boolean;
  // Derived client-side (from inventory join if backend provides it in future)
  stockQty?: number;
  reservedQty?: number;
  sellableQty?: number;
}

export type VegFlag = 'veg' | 'non_veg' | 'jain';

export interface MenuItem {
  id: number;
  storeId: number;
  comboId?: number | null;
  name: string;
  description?: string | null;
  price: number;
  vegFlag?: VegFlag | string | null;
  preparationTimeMin: number;
  isDailySpecial: boolean;
  isAvailable: boolean;
  imageUrl?: string | null;
}

export type OrderStatus =
  | 'New'
  | 'Accepted'
  | 'Rejected'
  | 'Preparing'
  | 'Packed'
  | 'Out for Delivery'
  | 'Delivered'
  | 'Cancelled';

export interface StoreOrderQueueRow {
  orderId: number;
  orderNumber: string;
  storeId: number;
  status: OrderStatus | string;
  paymentMode: 'upi' | 'card' | 'netbanking' | 'wallet' | 'cod' | string;
  totalAmount: number;
  placedAt?: string | null;
  flatNumber?: string | null;
  blockName?: string | null;
  residentName?: string | null;
  residentMobile?: string | null;
  minutesSincePlaced: number;
}

export interface LowStockRow {
  communityId: number;
  storeId: number;
  storeName: string;
  productId: number;
  productName: string;
  stockQty: number;
  reservedQty: number;
  sellableQty: number;
  lowStockThreshold: number;
}

export interface DailySalesRow {
  storeId: number;
  saleDate: string;
  ordersDelivered: number;
  grossSales: number;
  totalDiscounts: number;
}

export interface BestSellerRow {
  storeId: number;
  productId: number;
  productName: string;
  totalQtySold: number;
  totalRevenue: number;
}

export interface SettlementSummaryRow {
  settlementId: number;
  storeId: number;
  storeName: string;
  periodStart: string;
  periodEnd: string;
  grossAmount: number;
  commissionAmount: number;
  netPayable: number;
  status: 'pending' | 'paid' | string;
  paidAt?: string | null;
}
