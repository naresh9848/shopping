import { beforeEach, describe, expect, it, vi } from 'vitest';
import { fireEvent, screen, waitFor, within } from '@testing-library/react';
import CartPage from '@/pages/CartPage';
import { cartApi } from '@/api/endpoints';
import {
  LocationProbe,
  makeCart,
  makeCartItem,
  makeUser,
  renderWithProviders,
} from '@/test/utils';

vi.mock('@/api/endpoints', async (importOriginal) => {
  const actual = await importOriginal<typeof import('@/api/endpoints')>();
  return {
    ...actual,
    cartApi: {
      ...actual.cartApi,
      get: vi.fn(),
      update: vi.fn(),
      remove: vi.fn(),
      clear: vi.fn(),
    },
  };
});

const EMPTY_CART = makeCart({
  items: [],
  totalItems: 0,
  productTotal: 0,
  productDiscount: 0,
  subtotal: 0,
  taxAmount: 0,
  estimatedShipping: 0,
  estimatedTotal: 0,
});

function renderCart(user = null as ReturnType<typeof makeUser> | null) {
  return renderWithProviders(
    <>
      <CartPage />
      <LocationProbe />
    </>,
    { route: '/cart', user },
  );
}

describe('CartPage', () => {
  it('shows the empty state and lets shoppers browse products', async () => {
    vi.mocked(cartApi.get).mockResolvedValue(EMPTY_CART);
    renderCart();

    expect(await screen.findByText('Your cart is empty')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Start shopping' }));
    expect(screen.getByTestId('location')).toHaveTextContent('/products');
  });

  it('renders cart items, guest notice and the price breakdown', async () => {
    vi.mocked(cartApi.get).mockResolvedValue(makeCart());
    renderCart(null);

    expect(await screen.findByText('Shopping cart')).toBeInTheDocument();
    expect(screen.getByText('(2 items)')).toBeInTheDocument();
    expect(screen.getByText('Printed Cotton Kurti')).toBeInTheDocument();
    expect(screen.getByText(/You are shopping as a guest/)).toBeInTheDocument();
    expect(screen.getByText('Price details')).toBeInTheDocument();
    expect(screen.getByText('Estimated total')).toBeInTheDocument();
    // line total, subtotal and estimated total are all ₹1,098.00 for this fixture
    expect(screen.getAllByText(/₹\s?1,098\.00/).length).toBeGreaterThanOrEqual(3);
    expect(screen.getByRole('button', { name: /Proceed to checkout/ })).toBeEnabled();
  });

  it('increments item quantity through the cart API', async () => {
    vi.mocked(cartApi.get).mockResolvedValue(makeCart());
    const updated = makeCart({
      items: [makeCartItem({ quantity: 3, lineTotal: 1647 })],
      totalItems: 3,
      subtotal: 1647,
      estimatedTotal: 1647,
    });
    vi.mocked(cartApi.update).mockResolvedValue(updated);
    renderCart(makeUser());

    const group = await screen.findByRole('group', { name: 'Quantity for Printed Cotton Kurti' });
    fireEvent.click(within(group).getByRole('button', { name: 'Increase quantity' }));

    await waitFor(() => {
      expect(cartApi.update).toHaveBeenCalledWith(101, 3);
    });
    expect(await screen.findByText('(3 items)')).toBeInTheDocument();
    expect(screen.queryByText(/You are shopping as a guest/)).not.toBeInTheDocument();
  });

  it('removes an item and shows a confirmation toast', async () => {
    vi.mocked(cartApi.get).mockResolvedValue(makeCart());
    vi.mocked(cartApi.remove).mockResolvedValue(EMPTY_CART);
    renderCart(makeUser());

    fireEvent.click(await screen.findByRole('button', { name: 'Remove' }));

    await waitFor(() => {
      expect(cartApi.remove).toHaveBeenCalledWith(101);
    });
    expect(await screen.findByText('Item removed from cart')).toBeInTheDocument();
    expect(await screen.findByText('Your cart is empty')).toBeInTheDocument();
  });

  it('clears the cart after confirming in the dialog', async () => {
    vi.mocked(cartApi.get).mockResolvedValue(makeCart());
    vi.mocked(cartApi.clear).mockResolvedValue(EMPTY_CART);
    renderCart(makeUser());

    fireEvent.click(await screen.findByRole('button', { name: 'Clear cart' }));
    const dialog = await screen.findByRole('dialog');
    expect(within(dialog).getByText('Clear your cart?')).toBeInTheDocument();
    fireEvent.click(within(dialog).getByRole('button', { name: 'Clear cart' }));

    await waitFor(() => {
      expect(cartApi.clear).toHaveBeenCalledTimes(1);
    });
    expect(await screen.findByText('Your cart is empty')).toBeInTheDocument();
  });

  it('warns about unavailable items and blocks checkout', async () => {
    vi.mocked(cartApi.get).mockResolvedValue(
      makeCart({
        items: [
          makeCartItem({
            available: false,
            inStock: false,
            availableStock: 0,
            availabilityMessage: 'Only 0 left in stock',
          }),
        ],
        hasUnavailableItems: true,
      }),
    );
    renderCart(makeUser());

    expect(await screen.findByText(/Some items in your cart are no longer available/)).toBeInTheDocument();
    expect(screen.getByText('Only 0 left in stock')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /Proceed to checkout/ })).toBeDisabled();
  });
});
