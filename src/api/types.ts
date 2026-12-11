// Same shapes as the server sends to the apps (products/cart: snake_case; orders/tariffs: camelCase).

export type Flag = boolean | number | string | null | undefined;
export const flag = (v: Flag) => v === true || v === 1 || (typeof v === 'string' && ['true', '1', 'y', 'yes'].includes(v.toLowerCase()));

export interface ProductImage { id?: number; image_url?: string; sort_order?: number }

export interface Product {
  id: number;
  category_id?: number;
  name?: string;
  short_description?: string;
  storage_temperature?: string;
  ingredients?: string;
  age_range?: string;
  shelf_life_days?: number;
  description?: string;
  sku?: string;
  barcode?: string;
  brand?: string;
  liked?: Flag;
  average_rating?: number;
  review_count?: number;
  price?: number;
  subscription_price?: number;
  stock_quantity?: number;
  weight_gram?: number;
  images?: ProductImage[];
  cart_id?: number;
  quantity?: number;
  image_url?: string;
  /** Colour / size variants: shared group, this one's name, and (product page) all variants of the group. */
  variant_group_id?: number;
  variant_label?: string;
  variants?: Variant[];
}

export interface Variant {
  id: number;
  variant_label?: string;
  stock_quantity?: number;
  price?: number;
  subscription_price?: number;
  image_url?: string;
}

export const firstImage = (p: Product) =>
  [...(p.images ?? [])].sort((a, b) => (a.sort_order ?? 0) - (b.sort_order ?? 0))[0]?.image_url ?? p.image_url;
export const priceOf = (p: Product) => Math.trunc(p.price ?? 0);
export const tariffPriceOf = (p: Product) => Math.trunc(p.subscription_price ?? 0);

export interface Category {
  categoryId: number;
  parentId?: number | null;
  categoryName?: string;
  categoryNameUz?: string;
  categoryNameRu?: string;
  categoryImageUrl?: string;
}

export interface Banner {
  id?: number;
  product_id?: number;
  name?: string;
  short_description?: string;
  price?: number;
  subscription_price?: number;
  image_url?: string;
  /** Designed banner picture uploaded in the web admin (shown full width, like Coupang). */
  banner_image?: string | null;
}

export interface Review {
  id?: number;
  rating?: number;
  comment?: string;
  created_at?: string;
  images?: { id?: number; image_url?: string }[];
  customer_name?: string;
  verified_purchase?: boolean;
}

export interface Question {
  id?: number;
  customer_name?: string;
  kind?: string;
  question?: string;
  answer?: string;
  created_at?: string;
  answered_at?: string;
}

export interface OrderLine { orderId?: number; productId: number; price: number; quantity: number }

export interface CreateOrderRequest {
  userId: number;
  deliveryAddress: string;
  deliveryLatitude?: number;
  deliveryLongitude?: number;
  totalPrice: number;
  quotedTotal?: number;
  tariffSubscriptionId?: number;
  deliveryMethod: 'COURIER';
  products: OrderLine[];
}

export interface Quote {
  subtotal: number;
  discount: number;
  total: number;
  delivery_price?: number;
  products: OrderLine[];
}

export interface OrderSummary {
  orderId: number;
  orderNumber?: string;
  status?: string;
  paymentStatus?: string;
  totalPrice: number;
  productCount: number;
  orderedAt?: string;
  deliveredAt?: string;
  partialReturnStatus?: string;
  partialRefundAmount?: number;
  deliveryMethod?: string;
  taxiCompany?: string;
  taxiDriverName?: string;
  taxiDriverPhone?: string;
  taxiCarNumber?: string;
  taxiFare?: number;
  deliveryConfirm?: string;
}

export const isTaxi = (o: OrderSummary) => (o.deliveryMethod ?? '').toUpperCase() === 'TAXI';
export const isCompleted = (o: OrderSummary) => ['DELIVERED', 'CANCELLED', 'RETURNED'].includes(o.status ?? '');
export const canCancel = (o: OrderSummary) => o.status === 'PENDING' || o.status === 'CONFIRMED';
export const canConfirm = (o: OrderSummary) =>
  isTaxi(o) ? o.status === 'ON_THE_WAY' : (o.deliveryConfirm ?? '').toUpperCase() === 'ASK';

export interface OrderItem {
  orderItemId?: number;
  orderId?: number;
  productId: number;
  productName?: string;
  productImageUrl?: string;
  unitPrice: number;
  quantity: number;
  totalPrice: number;
}

export interface PaymentStatus { orderId?: number; orderNumber?: string; paymentStatus?: string; paymentReason?: number }

export interface Subscription {
  subscriptionId: number;
  tariffId?: number;
  tariffName?: string;
  price: number;
  startDate?: string;
  endDate?: string;
  subscriptionStatus?: string;
  cancelled?: Flag;
}

export interface Referral {
  promo_mode?: Flag;
  friends_needed?: number;
  code?: string;
  friends_count?: number;
  rewarded?: Flag;
}

export interface User {
  id: number;
  first_name?: string;
  last_name?: string;
  phone_number?: string;
  location_latitude?: number;
  location_longitude?: number;
  address?: string;
  device_token?: string;
  status?: string;
}
