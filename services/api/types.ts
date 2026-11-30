// Common API Types and Interfaces

// Standard API Response wrapper
export interface ApiResponse<T> {
  success: boolean;
  data: T;
  message?: string;
  error?: ApiError;
}

// Paginated response
export interface PaginatedResponse<T> {
  items: T[];
  pagination: {
    page: number;
    pageSize: number;
    total: number;
    totalPages: number;
    hasNext: boolean;
    hasPrev: boolean;
  };
}

// Error response
export interface ApiError {
  code: string;
  /** Written for the person using the app. Safe to show as is. */
  message: string;
  /** The backend's own wording, for logs and debugging only. */
  serverMessage?: string;
  /** Field-level validation messages, when the backend sent them. */
  details?: any;
  /** Extra facts the backend attaches to a refusal (meta), such as counts or next steps. */
  meta?: any;
  statusCode?: number;
}

// Common query parameters
export interface PaginationParams {
  page?: number;
  limit?: number;
  sortBy?: string;
  sortOrder?: 'asc' | 'desc';
}

export interface FilterParams {
  [key: string]: any;
}

// HTTP Methods
export type HttpMethod = 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE';

// Request configuration
export interface RequestConfig {
  headers?: Record<string, string>;
  params?: Record<string, any>;
  body?: any;
  timeout?: number;
  // Return the response body untouched instead of unwrapping it to
  // `data.user ?? data.data ?? data`. Needed by endpoints whose useful fields sit
  // alongside `user` at the top level — e.g. auth returns `{ user, access_token }`,
  // and the default unwrap would discard the token.
  raw?: boolean;
  // The caller already knows the backend doesn't implement this endpoint yet
  // (404/405) and handles it. Skip the loud error log and the dev-only red
  // box for exactly those statuses; every other failure is still reported.
  expectUnsupported?: boolean;
}

// API Client response
export interface ApiClientResponse<T = any> {
  data: T;
  status: number;
  statusText: string;
  headers: Record<string, string>;
}

// Common status codes
export enum HttpStatusCode {
  OK = 200,
  CREATED = 201,
  NO_CONTENT = 204,
  BAD_REQUEST = 400,
  UNAUTHORIZED = 401,
  FORBIDDEN = 403,
  NOT_FOUND = 404,
  CONFLICT = 409,
  UNPROCESSABLE_ENTITY = 422,
  INTERNAL_SERVER_ERROR = 500,
  SERVICE_UNAVAILABLE = 503,
}
