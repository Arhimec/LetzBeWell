export class ApiClientError extends Error {
  constructor(
    public readonly status: number,
    public readonly code: string,
    message: string
  ) {
    super(message);
    this.name = 'ApiClientError';
  }
}

interface ApiErrorPayload {
  error?: {
    code?: string;
    message?: string;
  };
}

export async function apiRequest<T>(
  url: string,
  options: {
    method?: 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE';
    body?: unknown;
    formData?: FormData;
  } = {}
): Promise<T> {
  const { method = 'GET', body, formData } = options;

  const headers: HeadersInit = formData
    ? {}
    : body !== undefined
      ? { 'Content-Type': 'application/json' }
      : {};

  const response = await fetch(url, {
    method,
    credentials: 'same-origin',
    headers,
    body: formData ?? (body !== undefined ? JSON.stringify(body) : undefined),
  });

  if (response.status === 204) {
    return undefined as T;
  }

  let data: unknown = null;
  const contentType = response.headers.get('content-type') ?? '';
  if (contentType.includes('application/json')) {
    data = await response.json();
  }

  if (!response.ok) {
    const errPayload = data as ApiErrorPayload | null;
    const code = errPayload?.error?.code ?? 'REQUEST_FAILED';
    const message =
      errPayload?.error?.message ??
      (response.status === 401
        ? 'Your editor session has expired. Please sign in again.'
        : 'Something went wrong. Please try again.');
    throw new ApiClientError(response.status, code, message);
  }

  return data as T;
}
