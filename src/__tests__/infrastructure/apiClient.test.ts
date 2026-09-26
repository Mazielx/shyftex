/**
 * Wire-level contract for `apiClient`.
 *
 * DEF-2 regression: the client used to send `Content-Type: application/json` on
 * *every* request while only serialising a body when one was given. Fastify
 * answers `Content-Type: application/json` + empty payload with
 * FST_ERR_CTP_EMPTY_JSON_BODY (400), so four production actions were dead:
 *   POST /lists/:id/parse, DELETE /lists/:id, DELETE /vehicles/:id,
 *   POST /missions/:id/complete.
 *
 * These tests assert the actual `fetch` invocation (URL, method, headers, body),
 * which is the only contract Fastify sees.
 */

const secureStoreMock = {
  getItemAsync: jest.fn<Promise<string | null>, [string]>(),
  setItemAsync: jest.fn<Promise<void>, [string, string]>(),
  deleteItemAsync: jest.fn<Promise<void>, [string]>(),
};

// The real module is a native Expo binding; the factory keeps it out of the
// Node test environment.
jest.mock('expo-secure-store', () => secureStoreMock);

import { apiClient, authedApi, tokenStore, ApiError } from '../../infrastructure/api/apiClient';

/** Case-insensitive header lookup — HTTP header names are not case sensitive. */
function headerValue(init: RequestInit | undefined, name: string): string | undefined {
  const headers = init?.headers as Record<string, string> | undefined;
  if (!headers) return undefined;
  const match = Object.keys(headers).find((key) => key.toLowerCase() === name.toLowerCase());
  return match === undefined ? undefined : headers[match];
}

function mockJsonResponse(status: number, payload: unknown): void {
  (globalThis.fetch as unknown as jest.Mock).mockResolvedValue({
    ok: status >= 200 && status < 300,
    status,
    json: async () => payload,
  } as unknown as Response);
}

let fetchMock: jest.Mock;

beforeEach(async () => {
  jest.clearAllMocks();

  // In-memory stand-in for expo-secure-store so the token flow behaves as it
  // does on device (setToken really replaces what getToken returns).
  const store = new Map<string, string>();
  secureStoreMock.getItemAsync.mockImplementation(async (key) => store.get(key) ?? null);
  secureStoreMock.setItemAsync.mockImplementation(async (key, value) => {
    store.set(key, value);
  });
  secureStoreMock.deleteItemAsync.mockImplementation(async (key) => {
    store.delete(key);
  });

  fetchMock = jest.fn();
  globalThis.fetch = fetchMock as unknown as typeof fetch;
  mockJsonResponse(200, { success: true, data: { ok: true } });
});

afterEach(() => {
  delete (globalThis as { fetch?: unknown }).fetch;
});

describe('apiClient body/Content-Type contract', () => {
  it('omits Content-Type and the body for a POST without a body', async () => {
    await apiClient('/api/v1/lists/list_1/parse', { method: 'POST' });

    expect(fetchMock).toHaveBeenCalledTimes(1);
    const [url, init] = fetchMock.mock.calls[0] as [string, RequestInit];

    expect(url).toContain('/api/v1/lists/list_1/parse');
    expect(init.method).toBe('POST');
    expect(headerValue(init, 'content-type')).toBeUndefined();
    expect(init.body).toBeUndefined();
    expect(Object.keys(init.headers as Record<string, string>)).not.toContain('Content-Type');
  });

  it('omits Content-Type for a DELETE without a body', async () => {
    await apiClient('/api/v1/lists/list_1', { method: 'DELETE' });

    const [, init] = fetchMock.mock.calls[0] as [string, RequestInit];
    expect(headerValue(init, 'content-type')).toBeUndefined();
    expect(init.body).toBeUndefined();
  });

  it('treats an explicit null body as no body', async () => {
    await apiClient('/api/v1/vehicles/veh_1', { method: 'DELETE', body: null });

    const [, init] = fetchMock.mock.calls[0] as [string, RequestInit];
    expect(headerValue(init, 'content-type')).toBeUndefined();
    expect(init.body).toBeUndefined();
  });

  it('sends Content-Type and the serialised JSON when a body is present', async () => {
    await apiClient('/api/v1/lists', {
      method: 'POST',
      body: { title: 'Supermercado', rawInput: 'leche' },
    });

    const [, init] = fetchMock.mock.calls[0] as [string, RequestInit];
    expect(headerValue(init, 'content-type')).toBe('application/json');
    expect(init.body).toBe(JSON.stringify({ title: 'Supermercado', rawInput: 'leche' }));
  });

  it('serialises falsy bodies instead of dropping them', async () => {
    await apiClient('/api/v1/anything', { method: 'POST', body: 0 });

    const [, init] = fetchMock.mock.calls[0] as [string, RequestInit];
    expect(init.body).toBe('0');
  });

  it('never sends a body for a body-less GET', async () => {
    await apiClient('/api/v1/lists');

    const [, init] = fetchMock.mock.calls[0] as [string, RequestInit];
    expect(headerValue(init, 'content-type')).toBeUndefined();
    expect(init.body).toBeUndefined();
  });
});

describe('apiClient auth header', () => {
  it('attaches the stored bearer token when one exists', async () => {
    await tokenStore.setToken('jwt-token-123');

    await apiClient('/api/v1/lists');

    const [, init] = fetchMock.mock.calls[0] as [string, RequestInit];
    expect(headerValue(init, 'authorization')).toBe('Bearer jwt-token-123');
  });

  it('omits Authorization when skipAuth is set', async () => {
    await tokenStore.setToken('jwt-token-123');

    await apiClient('/api/v1/auth/login', { method: 'POST', body: {}, skipAuth: true });

    const [, init] = fetchMock.mock.calls[0] as [string, RequestInit];
    expect(headerValue(init, 'authorization')).toBeUndefined();
  });

  it('preserves caller-supplied headers', async () => {
    await apiClient('/api/v1/anything', {
      method: 'POST',
      headers: { 'X-Request-Id': 'req_1' },
      body: { a: 1 },
    });

    const [, init] = fetchMock.mock.calls[0] as [string, RequestInit];
    expect(headerValue(init, 'x-request-id')).toBe('req_1');
    expect(headerValue(init, 'content-type')).toBe('application/json');
  });
});

describe('apiClient response handling', () => {
  it('unwraps the data envelope', async () => {
    mockJsonResponse(200, { success: true, data: { id: 'list_1' } });

    await expect(apiClient<{ id: string }>('/api/v1/lists/list_1')).resolves.toEqual({
      id: 'list_1',
    });
  });

  it('throws ApiError with the backend error code', async () => {
    mockJsonResponse(401, {
      success: false,
      error: { code: 'UNAUTHORIZED', message: 'Authentication required' },
    });

    const pending = apiClient('/api/v1/lists');
    await expect(pending).rejects.toBeInstanceOf(ApiError);
    await expect(pending).rejects.toMatchObject({
      name: 'ApiError',
      statusCode: 401,
      code: 'UNAUTHORIZED',
    });
  });

  it('wraps transport failures as NETWORK_ERROR', async () => {
    fetchMock.mockRejectedValue(new TypeError('Network request failed'));

    await expect(apiClient('/api/v1/lists')).rejects.toMatchObject({
      code: 'NETWORK_ERROR',
      statusCode: 0,
    });
  });

  it('retries once through authedApi after a body-less 401', async () => {
    await tokenStore.setToken('expired-token');
    await tokenStore.setRefreshToken('refresh-token');
    // 1st call: 401. 2nd: token refresh. 3rd: the retried body-less POST.
    fetchMock.mockResolvedValueOnce({
      ok: false,
      status: 401,
      json: async () => ({ success: false, error: { code: 'UNAUTHORIZED', message: 'nope' } }),
    } as unknown as Response);
    mockJsonResponse(200, {
      success: true,
      data: { token: 'fresh-token', refreshToken: 'fresh-refresh', mission: { id: 'm_1' } },
    });

    await expect(
      authedApi('/api/v1/missions/m_1/complete', { method: 'POST' }),
    ).resolves.toMatchObject({ mission: { id: 'm_1' } });

    expect(fetchMock).toHaveBeenCalledTimes(3);
    const [retryUrl, retriedInit] = fetchMock.mock.calls[2] as [string, RequestInit];
    expect(retryUrl).toContain('/api/v1/missions/m_1/complete');
    expect(retriedInit.method).toBe('POST');
    expect(headerValue(retriedInit, 'content-type')).toBeUndefined();
    expect(retriedInit.body).toBeUndefined();
    expect(headerValue(retriedInit, 'authorization')).toBe('Bearer fresh-token');
  });
});
