import api from './api';

/** Shared variant library row — defined once, reused by every product. */
export interface Variant {
  id: number;
  name: string;
  pcs: number | null;
  sort_order: number;
  /** How many products currently sell this variant. */
  product_count?: number;
}

/** A product x variant link: price and stock belong to the pairing. */
export interface ProductVariant {
  /** product_variants link-row id. */
  id?: number;
  /** variants library id — the value the API expects when saving. */
  variant_id?: number;
  label: string;
  pcs: string | number | null;
  price: number;
  cost_price?: number;
  /** Stock on hand, counted in pieces. */
  stock?: number;
  /** Pieces one sold unit consumes (1 = per-serving item). */
  stock_per_sale?: number;
}

export interface ProductAddon {
  id: number;
  name: string;
  price: number;
  cost_price?: number;
}

export interface Product {
  id: number;
  name: string;
  photo_url: string | null;
  category_id: number;
  category_name: string;
  category_slug?: string;
  subcategory_id: number | null;
  subcategory_name: string | null;
  subcategory_slug?: string | null;
  description: string | null;
  is_active: number;
  variants: ProductVariant[];
  addons: ProductAddon[];
}

export interface Category {
  id: number;
  name: string;
  slug: string;
  sort_order: number;
  is_active: number;
  product_count?: number;
  subcategories?: Subcategory[];
}

export interface Subcategory {
  id: number;
  category_id: number;
  category_name?: string;
  name: string;
  slug: string;
  sort_order: number;
  is_active: number;
  product_count?: number;
}

export interface Addon {
  id: number;
  name: string;
  price: number;
  cost_price: number;
  is_active: number;
  sort_order: number;
  products?: Array<{ id: number; name: string }>;
}

/** A component line inside a package: a real product variant + quantity. */
export interface PackageItem {
  id: number;
  package_id: number;
  product_variant_id: number;
  quantity: number;
  price: number;
  stock: number;
  product_id: number;
  product_name: string;
  variant_name: string;
  category_name: string | null;
}

export interface Package {
  id: number;
  name: string;
  photo_url: string | null;
  description: string | null;
  price: number;
  cost_price: number;
  is_active: number;
  sort_order: number;
  items: PackageItem[];
  /** How many packages the current component stock can actually make. */
  available?: number;
}

export const productApi = {
  list: (params?: Record<string, string>) => api.get<Product[]>('/api/products', { params }),
  get: (id: number) => api.get<Product>(`/api/products/${id}`),
  create: (formData: FormData) => api.post<{ id: number }>('/api/products', formData),
  update: (id: number, formData: FormData) => api.put<{ id: number }>(`/api/products/${id}`, formData),
  delete: (id: number) => api.delete(`/api/products/${id}`),
  updateInventory: (id: number, variants: Array<{ variant_id: number; stock: number; change_qty?: number; reason?: string }>) =>
    api.patch(`/api/products/${id}/inventory`, { variants }),
};

export const categoryApi = {
  list: () => api.get<Category[]>('/api/categories'),
  create: (data: { name: string; slug?: string; sort_order?: number; is_active?: number }) =>
    api.post('/api/categories', data),
  update: (id: number, data: { name: string; slug?: string; sort_order?: number; is_active?: number }) =>
    api.put(`/api/categories/${id}`, data),
  delete: (id: number) => api.delete(`/api/categories/${id}`),
};

export const subcategoryApi = {
  list: (params?: { category_id?: number | string }) =>
    api.get<Subcategory[]>('/api/subcategories', { params }),
  create: (data: { category_id: number | string; name: string; slug?: string; sort_order?: number; is_active?: number }) =>
    api.post('/api/subcategories', data),
  update: (id: number, data: { category_id: number | string; name: string; slug?: string; sort_order?: number; is_active?: number }) =>
    api.put(`/api/subcategories/${id}`, data),
  delete: (id: number) => api.delete(`/api/subcategories/${id}`),
};

export const variantApi = {
  list: () => api.get<Variant[]>('/api/variants'),
  create: (data: { name: string; pcs?: number | null; sort_order?: number }) =>
    api.post('/api/variants', data),
  update: (id: number, data: { name: string; pcs?: number | null; sort_order?: number }) =>
    api.put(`/api/variants/${id}`, data),
  delete: (id: number) => api.delete(`/api/variants/${id}`),
};

export const addonApi = {
  list: () => api.get<Addon[]>('/api/addons'),
  create: (data: { name: string; price: number; cost_price?: number; sort_order?: number; is_active?: number }) =>
    api.post('/api/addons', data),
  update: (id: number, data: { name: string; price: number; cost_price?: number; sort_order?: number; is_active?: number }) =>
    api.put(`/api/addons/${id}`, data),
  delete: (id: number) => api.delete(`/api/addons/${id}`),
};

export const packageApi = {
  list: (params?: Record<string, string>) => api.get<Package[]>('/api/packages', { params }),
  get: (id: number) => api.get<Package>(`/api/packages/${id}`),
  create: (formData: FormData) => api.post<{ id: number }>('/api/packages', formData),
  update: (id: number, formData: FormData) => api.put<{ id: number }>(`/api/packages/${id}`, formData),
  delete: (id: number) => api.delete(`/api/packages/${id}`),
};

