import axios from 'axios';

export const API_BASE = import.meta.env.VITE_API_URL || 'http://localhost:3000';

/** Public (no auth) API client for the storefront */
const publicApi = axios.create({ baseURL: API_BASE });

export interface PublicProduct {
  id: number;
  name: string;
  photo_url: string | null;
  category_id: number;
  category_name: string;
  category_slug?: string;
  subcategory_id: number | null;
  subcategory_name: string | null;
  description: string | null;
  is_active: number;
  variants: Array<{
    /** product_variants link-row id (used by orders / inventory). */
    id: number;
    /** variants library id. */
    variant_id: number;
    label: string;
    pcs: string | number | null;
    price: number;
    cost_price?: number;
    /** Stock on hand, counted in pieces. */
    stock: number;
    /** Pieces one sold unit consumes (1 = per-serving item). */
    stock_per_sale?: number;
  }>;
  addons?: Array<{
    id: number;
    name: string;
    price: number;
    cost_price?: number;
  }>;
}

export interface PublicCategory {
  id: number;
  name: string;
  slug: string;
  sort_order?: number;
  is_active?: number;
  product_count?: number;
  subcategories?: Array<{
    id: number;
    category_id: number;
    name: string;
    slug: string;
    sort_order: number;
    is_active: number;
    product_count?: number;
  }>;
}

export interface PublicShippingZone {
  id: number;
  zone_name: string;
  shipping_cost: number;
}

export interface CreateOrderPayload {
  customer_name: string;
  customer_phone?: string;
  customer_address?: string;
  delivery_method: string;
  payment_method: string;
  notes?: string;
  items: Array<{
    product_variant_id?: number;
    product_name: string;
    variant_label: string;
    quantity: number;
    unit_price: number;
  }>;
}

export interface PublicPromotion {
  id: number;
  name: string;
  discount_type: 'percent' | 'fixed';
  discount_value: number;
  product_ids: number[];
  variant_ids: number[];
}

export const storefrontApi = {
  /** Get active products with variants */
  getProducts: () =>
    publicApi.get<PublicProduct[]>('/api/products', { params: { is_active: '1' } }),

  /** Get all categories */
  getCategories: () =>
    publicApi.get<PublicCategory[]>('/api/categories'),

  /** Get shipping zones */
  getShippingZones: () =>
    publicApi.get<PublicShippingZone[]>('/api/shipping-zones'),

  /** Get active promotions */
  getActivePromotions: () =>
    publicApi.get<PublicPromotion[]>('/api/promotions/active'),

  /** Check maintenance mode */
  getMaintenanceMode: () =>
    publicApi.get<{ maintenance_mode: boolean }>('/api/settings/maintenance'),

  /** Check store closure status */
  getStoreClosure: () =>
    publicApi.get<{ enabled: boolean; message: string; reopen_at: string | null }>('/api/settings/store-closure'),

  /** Get out-of-stock settings for all variants */
  getOutOfStockSettings: () =>
    publicApi.get<Array<{ variant_id: number; product_id: number; message: string | null; restock_at: string | null }>>('/api/settings/out-of-stock'),

  /** Place an order */
  createOrder: (data: CreateOrderPayload) =>
    publicApi.post<{ id: number; order_number: string; total_price: number }>('/api/orders', data),
};
