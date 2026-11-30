// Payments Service: start a payment for an order, and ask whether it landed.
//
// POST /payments/initialize { order_id } returns { authorization_url, reference }.
// Open authorization_url; the gateway's page does the paying. The return urls
// default to https pages that deep-link back into the app, so none are sent
// (a custom scheme such as wami:// is rejected by the gateway).
// POST /payments/verify { order_id, reference } is the fallback for when the
// gateway's webhook has not arrived yet; the webhook is the source of truth.

import { apiClient } from './client';
import { API_ENDPOINTS } from './config';
import { ApiResponse } from './types';

export interface InitializePaymentPayload {
  order_id: string | number;
}

export interface VerifyPaymentPayload {
  order_id: string | number;
  reference: string;
  /** Required by the server (422 "The gateway field is required", confirmed 2026-11-15). The order carries it as payment_gateway. */
  gateway?: string;
}

export const initializePayment = async (
  payload: InitializePaymentPayload
): Promise<ApiResponse<any>> => {
  return apiClient.post(API_ENDPOINTS.PAYMENTS.INITIALIZE, payload);
};

/* Asks the server whether a booking's payment has landed. The order version takes
   order_id; a booking takes booking_id (the same reference and gateway). */
export const verifyBookingPayment = async (payload: {
  booking_id: string | number;
  reference: string;
  gateway?: string;
}): Promise<ApiResponse<any>> => {
  return apiClient.post(API_ENDPOINTS.PAYMENTS.VERIFY, { gateway: 'paystack', ...payload });
};

export type PaymentState = 'paid' | 'pending' | 'failed';

/* Verify always answers 200 with status paid, pending or failed. While it says
   pending, ask again every few seconds, up to `tries` times; stop early when the
   screen has gone (`live` returns false). A refused call counts as pending. */
export async function settlePayment(
  ask: () => Promise<ApiResponse<any>>,
  { tries = 8, every = 5000, live = () => true }: { tries?: number; every?: number; live?: () => boolean } = {}
): Promise<PaymentState> {
  for (let i = 0; i < tries && live(); i++) {
    if (i > 0) await new Promise((r) => setTimeout(r, every));
    if (!live()) break;
    try {
      const res = await ask();
      const status = String((res.data as any)?.status ?? (res.data as any)?.payment_status ?? '').toLowerCase();
      if (status === 'paid' || status === 'success' || status === 'successful') return 'paid';
      if (status === 'failed' || status === 'abandoned') return 'failed';
    } catch {
      // not yet
    }
  }
  return 'pending';
}

export const verifyPayment = async (
  payload: VerifyPaymentPayload
): Promise<ApiResponse<any>> => {
  return apiClient.post(API_ENDPOINTS.PAYMENTS.VERIFY, { gateway: 'paystack', ...payload });
};
