import { API_BASE_URL } from './config';
import { ApiErrorResponse } from './types/common';
import { normalizeErrorMessage } from '@/lib/errorMapping';

export class ApiError extends Error {
  status: number;
  data?: ApiErrorResponse;
  originalMessage: string;

  constructor(status: number, message: string, data?: ApiErrorResponse, originalMessage?: string) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.data = data;
    this.originalMessage = originalMessage || message;
  }
}

export interface RequestOptions extends Omit<RequestInit, 'body'> {
  params?: Record<string, string | number | boolean | (string | number)[] | undefined | null>;
  body?: unknown;
  token?: string;
  /** Nội bộ: đánh dấu request đã được thử lại sau khi làm mới token. */
  _retried?: boolean;
}

/** Sự kiện phát ra khi phiên đăng nhập hết hạn và không làm mới được (AuthContext lắng nghe để mở hộp đăng nhập). */
export const AUTH_EXPIRED_EVENT = 'auth:expired';

const REFRESH_TOKEN_KEY = 'refresh_token';
/** Khóa cũ từng lưu access token trong localStorage; chỉ còn dùng để dọn dẹp. */
const LEGACY_ACCESS_TOKEN_KEY = 'auth_token';

let inMemoryToken: string | null = null;
let refreshInFlight: Promise<string | null> | null = null;

export const setRefreshToken = (token: string | null) => {
  if (typeof window === 'undefined') return;
  if (token) {
    localStorage.setItem(REFRESH_TOKEN_KEY, token);
  } else {
    localStorage.removeItem(REFRESH_TOKEN_KEY);
  }
};

export const getRefreshToken = (): string | null =>
  typeof window !== 'undefined' ? localStorage.getItem(REFRESH_TOKEN_KEY) : null;

/**
 * Access token chỉ được giữ trong bộ nhớ (không ghi localStorage) để mã độc chèn qua XSS
 * khó đọc được. Sau khi tải lại trang, phiên được khôi phục bằng refresh token.
 */
// [Thuyết trình slide 5, 14, 15] Access token chỉ giữ trong bộ nhớ, không ghi localStorage (giảm rủi ro XSS)
export const setAuthToken = (token: string | null) => {
  inMemoryToken = token;
  if (typeof window !== 'undefined') {
    localStorage.removeItem(LEGACY_ACCESS_TOKEN_KEY);
  }
};

export const getAuthToken = (): string | null => inMemoryToken;

/**
 * Đổi refresh token lấy access token mới. Các request 401 đồng thời dùng chung một lần gọi.
 */
export async function refreshAccessToken(): Promise<string | null> {
  const refreshToken = getRefreshToken();
  if (!refreshToken) return null;

  refreshInFlight ??= (async () => {
    try {
      const res = await fetch(`${API_BASE_URL}/auth/refresh-token`, {
        method: 'POST',
        headers: { Accept: 'application/json', 'Content-Type': 'application/json' },
        body: JSON.stringify({ refreshToken }),
      });
      if (!res.ok) return null;
      const data = (await res.json()) as { access_token?: string; refresh_token?: string };
      if (!data.access_token) return null;
      // Server xoay vòng refresh token: lưu token mới, token cũ chỉ còn hiệu lực trong thời gian ân hạn ngắn.
      if (data.refresh_token) setRefreshToken(data.refresh_token);
      setAuthToken(data.access_token);
      return data.access_token;
    } catch {
      return null;
    } finally {
      refreshInFlight = null;
    }
  })();

  return refreshInFlight;
}

// [Thuyết trình slide 5, 15] Mọi lời gọi API gắn Bearer JWT; frontend không truy cập CSDL
export async function apiClient<T>(
  endpoint: string,
  options: RequestOptions = {}
): Promise<T> {
  const { params, body, token, headers, _retried, ...restOptions } = options;

  // Build query string
  let url = `${API_BASE_URL}${endpoint.startsWith('/') ? endpoint : `/${endpoint}`}`;
  if (params) {
    const searchParams = new URLSearchParams();
    for (const [key, value] of Object.entries(params)) {
      if (value !== undefined && value !== null && value !== '') {
        if (Array.isArray(value)) {
          searchParams.append(key, value.join(','));
        } else {
          searchParams.append(key, String(value));
        }
      }
    }
    const queryString = searchParams.toString();
    if (queryString) {
      url += (url.includes('?') ? '&' : '?') + queryString;
    }
  }

  const reqHeaders: Record<string, string> = {
    Accept: 'application/json',
    ...(headers as Record<string, string>),
  };

  const authToken = token || getAuthToken();
  if (authToken) {
    reqHeaders['Authorization'] = `Bearer ${authToken}`;
  }

  let requestBody: BodyInit | undefined;
  if (body !== undefined) {
    if (body instanceof FormData) {
      requestBody = body;
    } else {
      reqHeaders['Content-Type'] = 'application/json';
      requestBody = JSON.stringify(body);
    }
  }

  let response: Response;
  try {
    response = await fetch(url, {
      ...restOptions,
      headers: reqHeaders,
      body: requestBody,
    });
  } catch (err: unknown) {
    console.error(`[Network Error] ${url}:`, err);
    throw new ApiError(
      0,
      normalizeErrorMessage('Network error'),
      undefined,
      err instanceof Error ? err.message : String(err)
    );
  }

  const contentType = response.headers.get('content-type') || '';
  const isJson = contentType.includes('application/json');

  // Access token hết hạn: làm mới một lần rồi gửi lại; thất bại thì báo phiên hết hạn.
  if (response.status === 401 && authToken && !_retried && !endpoint.includes('/auth/')) {
    const newToken = await refreshAccessToken();
    if (newToken) {
      return apiClient<T>(endpoint, { ...options, token: newToken, _retried: true });
    }
    setAuthToken(null);
    setRefreshToken(null);
    if (typeof window !== 'undefined') {
      window.dispatchEvent(new CustomEvent(AUTH_EXPIRED_EVENT));
    }
  }

  if (!response.ok) {
    let errorData: ApiErrorResponse | undefined;
    let rawErrorMessage = `HTTP Error ${response.status}: ${response.statusText}`;

    try {
      if (isJson) {
        errorData = await response.json();
        if (errorData?.errors && typeof errorData.errors === 'object') {
          const firstKey = Object.keys(errorData.errors)[0];
          const errList = firstKey ? errorData.errors[firstKey] : null;
          if (Array.isArray(errList) && errList.length > 0) {
            rawErrorMessage = String(errList[0]);
          } else if (errorData?.message) {
            rawErrorMessage = errorData.message;
          }
        } else if (errorData?.message) {
          rawErrorMessage = errorData.message;
        }
      } else {
        const text = await response.text();
        if (text) rawErrorMessage = text;
      }
    } catch {
      // Failed to parse response body
    }

    // Requirement: Lỗi thật sự thì xuất ra console log
    console.error(`[API Error] ${response.status} ${url}:`, {
      status: response.status,
      statusText: response.statusText,
      url,
      rawErrorMessage,
      errorData,
    });

    // Requirement: Chuẩn hóa các thông báo phổ biến nhất sang tiếng Việt, không được chuẩn hóa thì "Đã có lỗi xảy ra!"
    const normalizedMessage = normalizeErrorMessage(rawErrorMessage);

    throw new ApiError(response.status, normalizedMessage, errorData, rawErrorMessage);
  }

  if (response.status === 204) {
    return {} as T;
  }

  if (isJson) {
    return (await response.json()) as T;
  }

  return (await response.text()) as unknown as T;
}
