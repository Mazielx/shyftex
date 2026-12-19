jest.mock('expo-secure-store', () => ({
  getItemAsync: jest.fn(async () => 'test-token'),
  setItemAsync: jest.fn(async () => undefined),
  deleteItemAsync: jest.fn(async () => undefined),
}));

import { useAuthStore, useListStore, useOptimizationStore } from '../../stores/AppStore';
import { ShoppingItem } from '../../domain/entities/ShoppingItem';

describe('real optimization flow', () => {
  beforeEach(() => {
    useAuthStore.setState({ user: { id: 'user-1', email: 'user@example.com', name: 'User', location: { latitude: 1, longitude: 2 } } });
    useListStore.setState({ items: [new ShoppingItem({
      id: 'item-1', listId: 'list-1', rawInput: 'leche', normalizedName: 'leche', category: null,
      brand: null, presentation: null, quantity: 1, unit: 'pieza', size: null, barcode: null,
      exactProductId: null, allowsSubstitution: true, brandRestrictions: [], substituteProductIds: [],
      priority: 'PREFERRED' as never, isRequired: true, notes: '', matchedProductId: null,
      matchLevel: 'INCOMPATIBLE' as never, createdAt: new Date(), updatedAt: new Date(),
    })] });
    useOptimizationStore.setState({ plans: [], selectedPlan: null, isOptimizing: false, optimizationError: null });
    globalThis.fetch = jest.fn();
  });

  afterEach(() => { delete (globalThis as { fetch?: unknown }).fetch; });

  it('does not invent a local plan when the backend is unavailable', async () => {
    (globalThis.fetch as jest.Mock).mockRejectedValue(new Error('network offline'));
    await useOptimizationStore.getState().generatePlans('list-1');
    expect(useOptimizationStore.getState().plans).toHaveLength(0);
    expect(useOptimizationStore.getState().selectedPlan).toBeNull();
    expect(useOptimizationStore.getState().isOptimizing).toBe(false);
    expect(useOptimizationStore.getState().optimizationError).toBe('No se pudo conectar al servidor');
  });

  it('rejects a mock plan payload instead of exposing prices or savings', async () => {
    (globalThis.fetch as jest.Mock).mockResolvedValue({
      ok: true,
      status: 200,
      json: async () => ({ success: true, data: { isMock: true } }),
    });
    await useOptimizationStore.getState().generatePlans('list-1');
    expect(useOptimizationStore.getState().plans).toHaveLength(0);
    expect(useOptimizationStore.getState().selectedPlan).toBeNull();
    expect(useOptimizationStore.getState().optimizationError).toMatch(/datos de demostración/);
  });
});
