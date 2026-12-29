export interface MenuVariant {
  /** product_variants link-row id — what orders and inventory reference. */
  id?: number;
  /** Shared-library `variants.id`, so the same "6 pcs" is one row everywhere. */
  variantId?: number;
  label: string;
  pcs: string;
  price: number;
  costPrice?: number;
  originalPrice?: number;
  promoName?: string;
  /** Stock on hand, counted in pieces. */
  stock?: number;
  /** Pieces one sold unit consumes (1 = per-serving item). */
  stockPerSale?: number;
  oosMessage?: string;
  restockAt?: string;
}

/** Add-ons a product may offer, e.g. Extra Cheese. */
export interface MenuAddon {
  id: number;
  name: string;
  price: number;
  cost_price?: number;
}

/**
 * Categories are data, not a fixed list — the dashboard can add new ones
 * without a code change, so this is a plain string rather than a union.
 */
export type MenuCategory = string;

export interface MenuItem {
  id: string;
  name: string;
  category: MenuCategory;
  /** Optional second level, e.g. "Original" / "Mentai" under Dimsum. */
  subcategory?: string | null;
  description: string;
  variants: MenuVariant[];
  addons?: MenuAddon[];
  image: string;
}

export interface CartItem {
  id: string;
  menuItemId: string;
  name: string;
  category: MenuCategory;
  variant: MenuVariant;
  quantity: number;
  image: string;
}

export type DeliveryMethod = 'Pickup' | 'Delivery';
export type PaymentMethod = 'Cash' | 'Transfer' | 'QRIS';

export interface CustomerInfo {
  name: string;
  phone: string;
  address?: string;
  notes?: string;
  deliveryMethod: DeliveryMethod;
  deliveryArea?: string;
  paymentMethod: PaymentMethod;
}

export interface Order {
  orderNumber: string;
  items: CartItem[];
  customerInfo: CustomerInfo;
  totalPrice: number;
  createdAt: Date;
}
