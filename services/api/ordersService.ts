// Orders Service - API calls for the cart and order-placement flow.
// See "Marketplace - Cart & Orders" folder in the WAMI Postman collection.
//
// The collection only documents GET /cart and POST /orders — no
// add/remove/update-cart-item endpoint appears anywhere in it. POST /orders
// on an empty cart 400s with "Cart is empty.", so an item has to be added
// first. POST /cart/items {product_id, quantity} isn't documented but is
// real and works — confirmed live 2026-09-29. There's still no documented
// way to remove/update a cart item or cancel a placed order.

import { apiClient } from './client';
import { API_ENDPOINTS } from './config';
import { extractList } from '@/utils/extractList';
import { ApiResponse } from './types';
import { absoluteUrl } from '@/utils/mediaUrl';

export interface ApiCart {
  items: any[];
  [key: string]: any;
}

export interface AddCartItemPayload {
  /** The listing (offering) id. The cart no longer takes the old product id. */
  listing_id: string | number;
  quantity: number;
}

export interface ShippingAddress {
  line1: string;
  city: string;
  [key: string]: any;
}

export interface PlaceOrderPayload {
  shipping_address: ShippingAddress;
  /** A saved address on the account. The order keeps its own copy of it, so editing or deleting the saved one later does not change this order. */
  address_id?: string | number;
}

export interface ApiOrder {
  id: string | number;
  status?: string;
  [key: string]: any;
}

// GET /cart
export const getCart = async (): Promise<ApiResponse<ApiCart>> => {
  return apiClient.get(API_ENDPOINTS.CART.GET);
};

// POST /cart/items  { listing_id, quantity }. Adding the same listing again sets its
// quantity. Refusals: 422 not_available, 422 own_listing, 409 different_seller (a cart
// holds one seller; meta.cart_seller_id says whose).
export const addCartItem = async (
  payload: AddCartItemPayload
): Promise<ApiResponse<any>> => {
  return apiClient.post(API_ENDPOINTS.CART.ADD_ITEM, payload);
};

// DELETE /cart  empties the cart (used for "Start a new cart?").
export const clearCart = async (): Promise<ApiResponse<any>> => {
  return apiClient.delete(API_ENDPOINTS.CART.GET);
};

// PUT /cart/items/:id  { quantity }
export const updateCartItem = async (
  id: string | number,
  quantity: number
): Promise<ApiResponse<any>> => {
  return apiClient.put(API_ENDPOINTS.CART.ITEM(id), { quantity });
};

// DELETE /cart/items/:id
export const removeCartItem = async (id: string | number): Promise<ApiResponse<any>> => {
  return apiClient.delete(API_ENDPOINTS.CART.ITEM(id));
};

/** What the cart will cost, worked out by the server before an order exists. */
export interface CartQuote {
  subtotal: number;
  /** One delivery fee per seller in the cart, added up. 0 when it is all free or pickup. */
  shipping: number;
  tax: number;
  total: number;
}

const money = (value: unknown): number => {
  const n = Number(String(value ?? '').replace(/,/g, ''));
  return Number.isFinite(n) ? n : 0;
};

/* GET /cart/quote returns subtotal, shipping, tax and total (per seller, per the
   backend brief). The exact envelope is not pinned down, so this reads a single
   block or adds up a list of per-seller blocks, and gives null when nothing
   usable comes back so the screens fall back to the item prices. */
export const getCartQuote = async (): Promise<CartQuote | null> => {
  try {
    const res = await apiClient.get<any>(API_ENDPOINTS.CART.QUOTE, { expectUnsupported: true });
    const body: any = res.data?.quote ?? res.data;
    if (!body) return null;
    const groups: any[] = Array.isArray(body) ? body : body.sellers ?? body.groups ?? body.quotes ?? [];
    const sources = groups.length ? groups : [body];
    const sum = (key: string) => sources.reduce((acc, g) => acc + money(g?.[key]), 0);
    const quote = { subtotal: sum('subtotal'), shipping: sum('shipping'), tax: sum('tax'), total: sum('total') };
    if (!quote.total && !quote.subtotal) return null;
    if (!quote.total) quote.total = quote.subtotal + quote.shipping + quote.tax;
    return quote;
  } catch {
    return null;
  }
};

/** One row of the cart, read loosely because the cart shape is not pinned down. */
export interface CartLine {
  /** The cart line's own id, for changing or removing it. */
  id: string;
  /** The product this line is for. */
  productId: string;
  /** The listing this line is for (what the cart is keyed on now). */
  listingId?: string;
  name: string;
  price: number;
  /** The listed price when an accepted offer has lowered it; otherwise undefined. */
  listedPrice?: number;
  quantity: number;
  image?: string;
}

const toLine = (raw: any, index: number): CartLine => {
  const product = raw.product ?? raw.listing ?? {};
  const quantity = Number(raw.quantity ?? raw.qty ?? 1) || 1;
  const listed = Number(raw.unit_price ?? raw.price ?? product.price ?? 0) || 0;
  // An accepted offer prices the line: the server sends it as offer.unit_price
  // (and in line_total) while unit_price stays the listed price.
  const offerUnit = Number(raw.offer?.unit_price);
  const unit = Number.isFinite(offerUnit) && offerUnit > 0 ? offerUnit : listed;
  return {
    id: String(raw.id ?? raw.cart_item_id ?? index),
    productId: String(raw.product_id ?? product.id ?? raw.id ?? ''),
    listingId: raw.listing_id !== undefined ? String(raw.listing_id) : product.offering_id !== undefined ? String(product.offering_id) : undefined,
    name: product.title || product.name || raw.title || raw.name || 'Item',
    price: unit,
    listedPrice: unit < listed ? listed : undefined,
    quantity,
    image: absoluteUrl(product.thumbnail_url || product.media_url || raw.thumbnail_url || raw.media_url),
  };
};

// GET /cart, as rows ready to show.
export const getCartLines = async (): Promise<CartLine[]> => {
  const res = await getCart();
  const body: any = res.data;
  return extractList<any>(body?.items ?? body?.cart_items ?? body).map(toLine);
};

// POST /orders  { shipping_address }
export const placeOrder = async (
  payload: PlaceOrderPayload
): Promise<ApiResponse<ApiOrder>> => {
  return apiClient.post(API_ENDPOINTS.ORDERS.CREATE, payload);
};

/* ── Order history (verified live 2026-10-14) ───────────────────────────────
   GET /orders       -> Laravel paginator of orders (no items)
   GET /orders/:id   -> one order including items[] with the product embedded
   Money fields arrive as strings ("50000.00"). The only status seen so far is
   "placed" with payment_status "pending". */

export interface ApiOrderItem {
  id: number;
  product_id: number;
  quantity: number;
  unit_price: string;
  total_price: string;
  currency?: string;
  product?: {
    id: number;
    title?: string;
    media_url?: string | null;
    thumbnail_url?: string | null;
    category?: string | null;
  };
}

export interface ApiOrderRecord {
  id: number;
  user_id: number;
  seller_id: number;
  status: string;
  payment_status: string;
  payment_method?: string | null;
  payment_gateway?: string | null;
  payment_reference?: string | null;
  subtotal: string;
  tax: string;
  shipping: string;
  total: string;
  currency: string;
  shipping_address?: { line1?: string; city?: string; country?: string; [key: string]: any } | null;
  created_at: string;
  items?: ApiOrderItem[];
  /** The steps this person can take now, from the server (meta.next): packing,
      dispatched, delivered, complete, cancelled. Undefined on older answers. */
  next?: string[];
}

// GET /orders
export const getOrders = async (page = 1): Promise<ApiOrderRecord[]> => {
  const res = await apiClient.get<any>(API_ENDPOINTS.ORDERS.LIST, { params: { page } });
  return extractList<ApiOrderRecord>(res.data);
};

// GET /orders/:id
export const getOrderById = async (id: string | number): Promise<ApiOrderRecord> => {
  const res = await apiClient.get<any>(API_ENDPOINTS.ORDERS.BY_ID(id), { raw: true });
  const body: any = res.data ?? {};
  const order = (body.data ?? body) as ApiOrderRecord;
  const next = body.meta?.next;
  return Array.isArray(next) ? { ...order, next: next.map((s: unknown) => String(s).toLowerCase()) } : order;
};

/** placed, packing, dispatched, delivered, complete, cancelled. */
export type OrderStatusValue = 'placed' | 'packing' | 'dispatched' | 'delivered' | 'complete' | 'cancelled';

// PUT /orders/:id/status  { status }. The server decides who may make which move.
export const updateOrderStatus = async (
  id: string | number,
  status: OrderStatusValue
): Promise<ApiResponse<ApiOrderRecord>> => {
  return apiClient.put(API_ENDPOINTS.ORDERS.STATUS(id), { status });
};

// POST /orders/:id/cancel  { reason? }. A buyer can cancel a paid order until it is
// dispatched; the server refuses later steps and says why.
export const cancelOrder = async (id: string | number, reason?: string): Promise<ApiResponse<ApiOrderRecord>> => {
  return apiClient.post(API_ENDPOINTS.ORDERS.CANCEL(id), reason ? { reason } : {});
};

/** Which side of an order the signed-in person is on. */
export const orderRole = (order: ApiOrderRecord, myId?: string | number): 'seller' | 'buyer' =>
  myId !== undefined && String(order.seller_id) === String(myId) ? 'seller' : 'buyer';

/* ── presentation helpers ────────────────────────────────────────────────── */

const humanize = (value: string) =>
  value
    .replace(/[_-]+/g, ' ')
    .replace(/\b\w/g, (c) => c.toUpperCase())
    .trim();

/** Colour keys: screens map these onto their own theme. */
export type OrderTone = 'warn' | 'good' | 'info' | 'bad' | 'muted';

export const describeOrderStatus = (status: string): { label: string; tone: OrderTone } => {
  switch ((status || '').toLowerCase()) {
    case 'placed':
    case 'pending':
      return { label: 'Order placed', tone: 'warn' };
    case 'packing':
    case 'packed':
    case 'confirmed':
    case 'processing':
      return { label: 'Being packed', tone: 'info' };
    case 'dispatched':
    case 'shipped':
    case 'out_for_delivery':
      return { label: 'On its way', tone: 'info' };
    case 'delivered':
      return { label: 'Delivered', tone: 'good' };
    case 'complete':
    case 'completed':
      return { label: 'Complete', tone: 'good' };
    case 'cancelled':
    case 'canceled':
    case 'failed':
      return { label: humanize(status), tone: 'bad' };
    default:
      return { label: status ? humanize(status) : 'Unknown', tone: 'muted' };
  }
};

export const describePaymentStatus = (status: string): { label: string; tone: OrderTone } => {
  switch ((status || '').toLowerCase()) {
    case 'paid':
    case 'success':
    case 'successful':
      return { label: 'Paid', tone: 'good' };
    case 'pending':
    case 'initialized':
      return { label: 'Awaiting payment', tone: 'warn' };
    case 'failed':
      return { label: 'Payment failed', tone: 'bad' };
    case 'refunded':
      return { label: 'Refunded', tone: 'muted' };
    default:
      return { label: status ? humanize(status) : 'Unknown', tone: 'muted' };
  }
};

export const toAmount = (value: string | number | null | undefined): number => Number(value) || 0;
