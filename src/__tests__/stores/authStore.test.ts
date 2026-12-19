const mockSecureStore = new Map<string, string>();
jest.mock('expo-secure-store', () => ({
  getItemAsync: jest.fn(async (key: string) => mockSecureStore.get(key) ?? null),
  setItemAsync: jest.fn(async (key: string, value: string) => { mockSecureStore.set(key, value); }),
  deleteItemAsync: jest.fn(async (key: string) => { mockSecureStore.delete(key); }),
}));

import { useAuthStore } from '../../stores/AppStore';
import { tokenStore } from '../../infrastructure/api/apiClient';

describe('required backend authentication', () => {
  beforeEach(async () => {
    mockSecureStore.clear();
    useAuthStore.setState({ user: null, token: null, isAuthenticated: false, isLoading: false, isRestoring: false, error: null });
    globalThis.fetch = jest.fn() as unknown as typeof fetch;
  });

  afterEach(() => { delete (globalThis as { fetch?: unknown }).fetch; });

  it('rejects login visibly without creating a local session when the API fails', async () => {
    (globalThis.fetch as jest.Mock).mockResolvedValue({ ok: false, status: 503, json: async () => ({ success: false, error: { code: 'UNAVAILABLE', message: 'Service unavailable' } }) });
    await useAuthStore.getState().login('person@example.com', 'password123');
    expect(useAuthStore.getState().isAuthenticated).toBe(false);
    expect(useAuthStore.getState().token).toBeNull();
    expect(useAuthStore.getState().error).toBe('Service unavailable');
    expect(mockSecureStore.size).toBe(0);
  });

  it('clears an invalid persisted session when /me cannot validate it', async () => {
    await tokenStore.setToken('expired-token');
    await tokenStore.setRefreshToken('expired-refresh');
    await tokenStore.setUser({ id: 'user-1', email: 'person@example.com', name: 'Person' });
    (globalThis.fetch as jest.Mock).mockResolvedValue({ ok: false, status: 401, json: async () => ({ success: false, error: { code: 'UNAUTHORIZED', message: 'Unauthorized' } }) });
    await useAuthStore.getState().restoreSession();
    expect(useAuthStore.getState().isAuthenticated).toBe(false);
    expect(useAuthStore.getState().isRestoring).toBe(false);
    expect(useAuthStore.getState().user).toBeNull();
    expect(mockSecureStore.size).toBe(0);
  });
});
