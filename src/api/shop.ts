// Every customer server call, same endpoints and fields as the Android app (shared/Shop.kt + Auth.kt).
import { api, normalizePhone } from './client';
import type {
  Banner, Category, CreateOrderRequest, OrderItem, OrderSummary, PaymentStatus, Product, Question, Quote, Referral, Review,
  Subscription, User,
} from './types';

const PAGE = 20;

export const shop = {
  // Catalog (open to guests; userId 0 = guest)
  categories: () => api.get<Category[]>('product/getProductCategoryList', false),
  banners: () => api.get<Banner[]>('banner/getBannerList'),
  products: (userId: number, categoryId: number | null, offset: number, pageSize = PAGE) =>
    api.post<Product[]>('product/getProductList', { user_id: userId, category_id: categoryId ?? undefined, include_subcategories: true, offset, pageSize }),
  search: (userId: number, keyword: string, offset: number, opts: { minPrice?: number; maxPrice?: number; sort?: string } = {}, pageSize = PAGE) =>
    api.post<Product[]>('product/searchProductList', {
      user_id: userId, keyword, minPrice: opts.minPrice, maxPrice: opts.maxPrice, sortType: opts.sort ?? '', offset, pageSize,
    }),
  product: (userId: number, productId: number) => api.post<Product>('product/getProductDetail', { user_id: userId, product_id: productId }),
  similar: (userId: number, productId: number) =>
    api.post<Product[]>('product/getSimilarProductList', { user_id: userId, product_id: productId, offset: 0, pageSize: 10 }),

  // Favorites
  favorites: (userId: number, offset: number, pageSize = PAGE) => api.post<Product[]>('favorite/getFavoriteList', { user_id: userId, offset, pageSize }),
  addFavorite: (userId: number, productId: number) => api.post('favorite/addFavorite', { user_id: userId, product_id: productId }),
  removeFavorite: (userId: number, productId: number) => api.del('favorite/deleteFavorite', { user_id: userId, product_id: productId }),

  // Cart (adding the same product again adds to its quantity on the server)
  cart: (userId: number) => api.post<Product[]>('cart/getCartList', { user_id: userId, offset: 0, pageSize: 200 }),
  addToCart: (userId: number, productId: number, quantity: number) => api.post('cart/addCart', { user_id: userId, product_id: productId, quantity }),
  removeFromCart: (userId: number, cartId: number) => api.post('cart/deleteCart', { cart_id: cartId, user_id: userId }),

  // Reviews and questions (read)
  reviews: (productId: number, offset = 0, pageSize = PAGE) => api.post<Review[]>('review/getReviewList', { product_id: productId, offset, pageSize }),
  questions: (productId: number, offset = 0, pageSize = PAGE) =>
    api.post<Question[]>('product-question/getQuestionList', { product_id: productId, offset, pageSize }),
  askQuestion: (productId: number, kind: 'QUESTION' | 'COMPLAINT', text: string) =>
    api.post('product-question/addQuestion', { kind, product_id: productId, question: text }),

  // Orders
  quote: (req: CreateOrderRequest) => api.post<Quote>('order/quote', req),
  createOrder: (req: CreateOrderRequest) => api.post<number>('order/createOrder', req),
  /** "web": Payme sends the customer back to https://ninimum.uz/payment/order/<id>. */
  paymeCheckout: (orderId: number) => api.post<{ payment_url?: string }>('payment/payme/createCheckoutUrl', { order_id: orderId, return_to: 'web' }),
  paymentStatus: (userId: number, orderId: number) => api.post<PaymentStatus>('order/getOrderPaymentStatus', { orderId, userId }),
  orders: (userId: number) => api.post<OrderSummary[]>('order/getOrderList', { userId }),
  orderItems: (userId: number, orderId: number) => api.post<OrderItem[]>('order/getOrderDetail', { orderId, userId }),
  orderProcess: (userId: number, orderId: number) => api.post<OrderSummary>('order/getOrderProcess', { orderId, userId }),
  cancelOrder: (userId: number, orderId: number, reason: string) => api.put('order/cancelOrder', { orderId, userId, reason }),
  cancelUnpaidOrder: (userId: number, orderId: number, reason: string) => api.put('order/cancelUnpaidOrder', { orderId, userId, reason }),
  deleteOrderHistory: (userId: number, orderId: number) => api.put('order/deleteOrderHistory', { orderId, userId }),
  deliveryReceived: (orderId: number, taxi: boolean) => api.post(taxi ? 'order/taxi/received' : 'order/delivery/received', { orderId }),
  deliveryProblem: (orderId: number, taxi: boolean, reason: string) =>
    api.post(taxi ? 'order/taxi/problem' : 'order/delivery/problem', { orderId, reason }),

  // Tariffs and promo
  activeSubscription: (userId: number) => api.post<Subscription>('subscription/getActiveSubscription', { userId }),
  referralSettings: () => api.get<Referral>('referral/settings', false),
  referral: () => api.get<Referral>('referral/me'),

  // Account
  userInfo: () => api.get<User>('user/getUserInfo'),
  logout: () => api.post('user/logout', {}),
  changePassword: (userId: number, current: string, next: string) =>
    api.put('user/changePassword', { userId, currentPassword: current, newPassword: next }),
  sendTemporaryPassword: (phone: string) => api.post('message/sendTemporaryPassword', { phone_number: normalizePhone(phone) }, false),
};

/** Sign-in and registration (SMS security of 2026-11-04). */
export const auth = {
  /** Correct password + this browser's device key → signed in; otherwise the server sends an SMS code (SMS_CODE_SENT). */
  login: (phone: string, password: string, smsCode?: string, deviceToken?: string) =>
    api.post<User>('user/login', {
      phone_number: normalizePhone(phone), password, sms_code: smsCode || undefined, device_token: deviceToken || undefined,
    }, false),
  /** Registration code to a number without an account (the code stays on the server). */
  sendCode: (phone: string) => api.post('message/verifyPhoneNumber', { phone_number: normalizePhone(phone) }, false),
  checkCode: (phone: string, code: string) => api.post('message/checkCode', { phone_number: normalizePhone(phone), code: code.trim() }, false),
  register: (r: {
    first_name: string; last_name: string; location_latitude: number; location_longitude: number; address: string;
    phone_number: string; password: string; referral_code?: string; sms_code: string;
  }) => api.post<User>('user/register', { region_id: 1, ...r, phone_number: normalizePhone(r.phone_number) }, false),
};
