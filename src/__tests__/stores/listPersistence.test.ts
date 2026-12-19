jest.mock('expo-secure-store', () => ({
  getItemAsync: jest.fn(async () => 'test-token'),
  setItemAsync: jest.fn(async () => undefined),
  deleteItemAsync: jest.fn(async () => undefined),
}));

import { useListStore } from '../../stores/AppStore';
import { ShoppingList, ShoppingListStatus } from '../../domain/entities/ShoppingList';

describe('server-backed list persistence', () => {
  beforeEach(() => {
    useListStore.setState({ lists: [], currentList: null, items: [], isProcessing: false, isLoading: false, listError: null });
    globalThis.fetch = jest.fn();
  });

  afterEach(() => { delete (globalThis as { fetch?: unknown }).fetch; });

  it('keeps a server draft and surfaces a parse failure without creating local items', async () => {
    (globalThis.fetch as jest.Mock)
      .mockResolvedValueOnce({ ok: true, status: 201, json: async () => ({ success: true, data: {
        id: 'server-list', userId: 'user-1', title: 'milk', rawInput: 'milk', status: 'DRAFT', itemCount: 0,
        parsedItemCount: 0, isRecurring: false, recurringInterval: null, createdAt: new Date().toISOString(), updatedAt: new Date().toISOString(),
      } }) })
      .mockResolvedValueOnce({ ok: false, status: 500, json: async () => ({ success: false, error: { message: 'Parse unavailable' } }) });

    await useListStore.getState().parseList('milk');

    expect(useListStore.getState().currentList?.id).toBe('server-list');
    expect(useListStore.getState().currentList?.status).toBe(ShoppingListStatus.DRAFT);
    expect(useListStore.getState().items).toHaveLength(0);
    expect(useListStore.getState().listError).toBe('Parse unavailable');
    expect(useListStore.getState().isProcessing).toBe(false);
  });

  it('does not add an item locally when the server rejects it', async () => {
    (globalThis.fetch as jest.Mock).mockRejectedValue(new Error('offline'));
    useListStore.setState({ currentList: new ShoppingList({ id: 'list-1', userId: 'user-1', title: 'Lista', rawInput: '',
      status: ShoppingListStatus.DRAFT, itemCount: 0, parsedItemCount: 0, lastOptimizedAt: null,
      isRecurring: false, recurringInterval: null, createdAt: new Date(), updatedAt: new Date() }) });
    await useListStore.getState().addItem({ rawInput: 'leche' });
    expect(useListStore.getState().items).toHaveLength(0);
    expect(useListStore.getState().listError).toBe('No se pudo conectar al servidor');
  });

  it('adds a manual item only after a server acknowledgement and never infers a catalog match', async () => {
    useListStore.setState({ currentList: new ShoppingList({ id: 'list-1', userId: 'user-1', title: 'Lista', rawInput: '',
      status: ShoppingListStatus.DRAFT, itemCount: 0, parsedItemCount: 0, lastOptimizedAt: null,
      isRecurring: false, recurringInterval: null, createdAt: new Date(), updatedAt: new Date() }) });
    (globalThis.fetch as jest.Mock).mockResolvedValue({ ok: true, status: 201, json: async () => ({ success: true, data: {
      id: 'server-item', listId: 'list-1', rawInput: 'leche', normalizedName: 'leche', quantity: 1, unit: 'pieza',
      brand: null, category: null, presentation: null, size: null, barcode: null, exactProductId: null,
      allowsSubstitution: true, brandRestrictions: [], substituteProductIds: [], priority: 'PREFERRED', isRequired: false,
      notes: '', matchedProductId: null, matchLevel: 'INCOMPATIBLE', createdAt: new Date().toISOString(), updatedAt: new Date().toISOString(),
    } }) });

    await useListStore.getState().addItem({ rawInput: 'leche' });

    expect(useListStore.getState().items.map(({ id }) => id)).toEqual(['server-item']);
    expect(useListStore.getState().items[0]?.matchedProductId).toBeNull();
  });
});
