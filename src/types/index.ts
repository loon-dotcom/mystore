// ─── Telegram ────────────────────────────────────────────────────────────────

export interface TelegramUser {
  id: number;
  first_name: string;
  last_name?: string;
  username?: string;
  language_code?: string;
  is_premium?: boolean;
  photo_url?: string;
}

declare global {
  interface Window {
    Telegram: {
      WebApp: TelegramWebApp;
    };
  }
}

export interface TelegramWebApp {
  ready: () => void;
  expand: () => void;
  close: () => void;
  sendData: (data: string) => void;
  initData: string;
  initDataUnsafe: {
    user?: TelegramUser;
    start_param?: string;
    hash?: string;
    auth_date?: number;
  };
  colorScheme: 'dark' | 'light';
  viewportHeight: number;
  viewportStableHeight: number;
  isExpanded: boolean;
  BackButton: {
    show: () => void;
    hide: () => void;
    onClick: (fn: () => void) => void;
    offClick: (fn: () => void) => void;
  };
  MainButton: {
    text: string;
    color: string;
    textColor: string;
    isVisible: boolean;
    isActive: boolean;
    show: () => void;
    hide: () => void;
    enable: () => void;
    disable: () => void;
    showProgress: (leaveActive?: boolean) => void;
    hideProgress: () => void;
    onClick: (fn: () => void) => void;
    offClick: (fn: () => void) => void;
    setText: (text: string) => void;
    setParams: (params: object) => void;
  };
  HapticFeedback: {
    impactOccurred: (style: 'light' | 'medium' | 'heavy' | 'rigid' | 'soft') => void;
    notificationOccurred: (type: 'error' | 'success' | 'warning') => void;
    selectionChanged: () => void;
  };
  openLink: (url: string) => void;
  showAlert: (message: string, callback?: () => void) => void;
  showConfirm: (message: string, callback: (confirmed: boolean) => void) => void;
}

// ─── Products ─────────────────────────────────────────────────────────────────

export type ProductBadge =
  | 'New Drop'
  | 'Best Seller'
  | 'Private Batch'
  | 'Ready to Ship'
  | 'Sourced on Request'
  | 'QC Available';

export type ProductStatus =
  | 'Stock limited'
  | 'Batch available'
  | 'Restock not guaranteed'
  | 'Ready to ship'
  | 'Quote required';

export type ProductCategory =
  | 'Bags'
  | 'Accessories'
  | 'Leather Goods'
  | 'Digital'
  | 'Vintage'
  | 'Apparel'
  | 'Other';

export interface ProductOption {
  name: string;
  values: string[];
}

export interface Product {
  id: string;
  name: string;
  slug: string;
  category: ProductCategory;
  price: number | null;
  old_price: number | null;
  currency: string;
  badge: ProductBadge | null;
  status: ProductStatus | null;
  short_description: string;
  description: string;
  bullet_points: string[];
  included_items: string[];
  shipping_estimate: string;
  qc_available: boolean;
  image_urls: string[];
  video_url: string | null;
  options: ProductOption[];
  is_featured: boolean;
  is_visible: boolean;
  created_at: string;
  updated_at: string;
}

// ─── Orders ───────────────────────────────────────────────────────────────────

export type OrderStatus =
  | 'Pending Quote'
  | 'Quote Sent'
  | 'Pending Payment'
  | 'Paid'
  | 'QC Pending'
  | 'QC Uploaded'
  | 'QC Approved'
  | 'Processing'
  | 'Shipped'
  | 'Delivered'
  | 'Cancelled'
  | 'Refunded';

export type PaymentStatus = 'Pending' | 'Screenshot Uploaded' | 'Paid' | 'Refunded';

export type PaymentMethod =
  | 'USDT TRC20'
  | 'USDT ERC20'
  | 'TON'
  | 'Wise'
  | 'Bank Transfer'
  | 'Revolut';

export interface Order {
  id: string;
  order_number: string;
  user_id: string | null;
  telegram_id: string;
  product_id: string;
  product_snapshot: Product;
  selected_options: Record<string, string>;
  customer_name: string;
  country: string;
  address: string;
  phone: string;
  telegram_username: string;
  price: number;
  currency: string;
  payment_method: PaymentMethod | null;
  payment_status: PaymentStatus;
  order_status: OrderStatus;
  payment_screenshot_url: string | null;
  tracking_number: string | null;
  admin_notes: string | null;
  created_at: string;
  updated_at: string;
  qc_images?: QcImage[];
}

export interface QcImage {
  id: string;
  order_id: string;
  image_url: string;
  caption: string | null;
  created_at: string;
}

// ─── Sourcing Requests ────────────────────────────────────────────────────────

export type SourcingStatus =
  | 'New'
  | 'Reviewing'
  | 'Quote Sent'
  | 'Accepted'
  | 'Declined'
  | 'Unavailable'
  | 'Converted to Order';

export interface SourcingRequest {
  id: string;
  user_id: string | null;
  telegram_id: string;
  product_reference: string;
  image_url: string | null;
  uploaded_image_url: string | null;
  target_budget: number | null;
  currency: string;
  preferred_quality_level: string | null;
  country: string;
  notes: string | null;
  status: SourcingStatus;
  quoted_price: number | null;
  admin_notes: string | null;
  created_at: string;
  updated_at: string;
}

// ─── FAQ ──────────────────────────────────────────────────────────────────────

export interface FaqItem {
  id: string;
  category: string;
  question: string;
  answer: string;
  sort_order: number;
  is_visible: boolean;
  created_at: string;
  updated_at: string;
}

// ─── Payment Methods ──────────────────────────────────────────────────────────

export interface PaymentMethodConfig {
  id: string;
  name: PaymentMethod;
  type: 'crypto' | 'bank' | 'transfer';
  instructions: string;
  wallet_address: string | null;
  network: string | null;
  is_enabled: boolean;
}

// ─── Admin ────────────────────────────────────────────────────────────────────

export interface AdminLog {
  id: string;
  admin_telegram_id: string;
  action: string;
  entity_type: string;
  entity_id: string | null;
  metadata: Record<string, unknown>;
  created_at: string;
}

// ─── Shipping ─────────────────────────────────────────────────────────────────

export interface ShippingZone {
  id: string;
  country: string;
  is_enabled: boolean;
  estimated_days_min: number;
  estimated_days_max: number;
  notes: string | null;
}

// ─── UI ───────────────────────────────────────────────────────────────────────

export interface Toast {
  id: string;
  type: 'success' | 'error' | 'info';
  message: string;
}

export interface SelectOption {
  value: string;
  label: string;
}
