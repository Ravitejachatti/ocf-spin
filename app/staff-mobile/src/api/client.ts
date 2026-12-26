import Constants from 'expo-constants';

export const API_BASE_URL =
  process.env.EXPO_PUBLIC_API_URL ??
  (Constants.expoConfig?.extra?.apiUrl as string | undefined) ??
  'http://10.0.2.2:7000/api/v1';

export const WEB_PORTAL_URL =
  process.env.EXPO_PUBLIC_WEB_URL ?? 'https://carbon-xi-sepia.vercel.app';

export class ApiError extends Error {
  constructor(message: string, public status: number, public code?: string) {
    super(message);
  }
}

let accessToken: string | null = null;
let refreshTokenFn: (() => Promise<string | null>) | null = null;

export function configureApi(options: { accessToken: string | null; refreshToken?: () => Promise<string | null> }) {
  accessToken = options.accessToken;
  refreshTokenFn = options.refreshToken ?? null;
}

function normalizedMessage(payload: unknown, status: number): string {
  const message = (payload as { message?: unknown } | undefined)?.message;
  if (Array.isArray(message)) return message.join(', ');
  if (typeof message === 'string') return message;
  if (message && typeof message === 'object') {
    const bi = message as { en?: unknown; te?: unknown };
    if (typeof bi.en === 'string' && bi.en.trim()) return bi.en;
    if (typeof bi.te === 'string' && bi.te.trim()) return bi.te;
  }
  return `Request failed (${status})`;
}

export async function apiRequest<T>(
  path: string,
  options: { method?: 'GET' | 'POST' | 'PATCH' | 'DELETE'; body?: unknown; token?: string | null } = {},
): Promise<T> {
  const execute = async (token: string | null) => {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 20_000);
    try {
      const resolvedToken = options.token === undefined ? token : options.token;
      const response = await fetch(`${API_BASE_URL}${path}`, {
        method: options.method ?? 'GET',
        headers: {
          'Content-Type': 'application/json',
          ...(resolvedToken ? { Authorization: `Bearer ${resolvedToken}` } : {}),
        },
        body: options.body === undefined ? undefined : JSON.stringify(options.body),
        signal: controller.signal,
      });
      const payload = response.headers.get('content-type')?.includes('application/json')
        ? await response.json()
        : undefined;
      if (!response.ok) {
        const code = (payload as { code?: string } | undefined)?.code;
        throw new ApiError(normalizedMessage(payload, response.status), response.status, code);
      }
      return payload as T;
    } finally {
      clearTimeout(timeout);
    }
  };

  try {
    return await execute(options.token === undefined ? accessToken : options.token);
  } catch (error) {
    if (error instanceof ApiError && error.status === 401 && refreshTokenFn && options.token === undefined) {
      const newToken = await refreshTokenFn();
      if (newToken) return execute(newToken);
    }
    if (error instanceof Error && error.name === 'AbortError') {
      throw new ApiError('The network request timed out. Check your connection and try again.', 0);
    }
    throw error;
  }
}

// Uses XMLHttpRequest instead of fetch() because React Native 0.88's fetch throws
// "Unsupported FormDataPart implementation" for { uri, name, type } FormData parts.
// XHR streams file:// and content:// URIs natively on Android & iOS without buffering files in JS RAM.
export async function apiUpload<T>(path: string, assetUri: string, fileName: string, mimeType: string): Promise<T> {
  const form = new FormData();
  form.append('file', { uri: assetUri, name: fileName, type: mimeType } as unknown as Blob);
  return new Promise<T>((resolve, reject) => {
    const xhr = new XMLHttpRequest();
    xhr.open('POST', `${API_BASE_URL}${path}`);
    xhr.timeout = 120_000;
    if (accessToken) {
      xhr.setRequestHeader('Authorization', `Bearer ${accessToken}`);
    }
    xhr.onload = () => {
      let payload: unknown;
      try {
        payload = xhr.responseText ? JSON.parse(xhr.responseText) : undefined;
      } catch {
        payload = undefined;
      }
      if (xhr.status >= 200 && xhr.status < 300) {
        resolve(payload as T);
      } else {
        const code = (payload as { code?: string } | undefined)?.code;
        reject(new ApiError(normalizedMessage(payload, xhr.status), xhr.status, code));
      }
    };
    xhr.onerror = () => reject(new ApiError('Upload failed. Check your connection and try again.', 0));
    xhr.ontimeout = () => reject(new ApiError('The upload timed out. Check your connection and try again.', 0));
    xhr.send(form);
  });
}
