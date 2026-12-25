import { beforeEach, describe, expect, it, vi } from 'vitest';
import { fireEvent, screen, waitFor } from '@testing-library/react';
import { Route, Routes } from 'react-router-dom';
import ProductCard from '@/components/product/ProductCard';
import { cartApi, wishlistApi } from '@/api/endpoints';
import { LocationProbe, makeCart, makeProduct, makeUser, renderWithProviders } from '@/test/utils';
import type { UserResponse } from '@/types/api';

vi.mock('@/api/endpoints', async (importOriginal) => {
  const actual = await importOriginal<typeof import('@/api/endpoints')>();
  return {
    ...actual,
    cartApi: { ...actual.cartApi, add: vi.fn() },
    wishlistApi: { ...actual.wishlistApi, get: vi.fn(), add: vi.fn(), remove: vi.fn() },
  };
});

function renderCard(product = makeProduct(), user?: UserResponse | null) {
  return renderWithProviders(
    <>
      <Routes>
        <Route path="/" element={<ProductCard product={product} />} />
        <Route path="/products/:slug" element={<div>Product detail page</div>} />
        <Route path="/login" element={<div>Login page</div>} />
      </Routes>
      <LocationProbe />
    </>,
    { route: '/', user },
  );
}

describe('ProductCard', () => {
  beforeEach(() => {
    vi.mocked(cartApi.add).mockResolvedValue(makeCart());
    vi.mocked(wishlistApi.get).mockResolvedValue({ items: [], totalItems: 0 });
    vi.mocked(wishlistApi.add).mockResolvedValue({
      items: [
        {
          id: 1,
          product: makeProduct(),
          addedAt: '2026-12-24T10:00:00Z',
        },
      ],
      totalItems: 1,
    });
  });

  it('renders product details, price, discount and link', () => {
    renderCard();
    expect(screen.getByTestId('product-card')).toBeInTheDocument();
    expect(screen.getAllByText('Printed Cotton Kurti').length).toBeGreaterThan(0);
    expect(screen.getByText('Aadhya Ethnics')).toBeInTheDocument();
    expect(screen.getByText('31% OFF')).toBeInTheDocument();
    expect(screen.getByText(/₹\s?549/)).toBeInTheDocument();
    const links = screen.getAllByRole('link', { name: 'Printed Cotton Kurti' });
    expect(links.length).toBeGreaterThan(0);
    for (const link of links) {
      expect(link).toHaveAttribute('href', '/products/printed-cotton-kurti');
    }
  });

  it('adds the product to the cart via quick add and shows a toast', async () => {
    renderCard();
    fireEvent.click(screen.getByRole('button', { name: /add to cart/i }));

    await waitFor(() => {
      expect(cartApi.add).toHaveBeenCalledWith({ productId: 11, quantity: 1 });
    });
    expect(await screen.findByText('Printed Cotton Kurti added to cart')).toBeInTheDocument();
  });

  it('sends guests to the login page when they try to wishlist', async () => {
    renderCard(makeProduct(), null);
    fireEvent.click(screen.getByRole('button', { name: 'Add Printed Cotton Kurti to wishlist' }));

    await waitFor(() => {
      expect(screen.getByTestId('location')).toHaveTextContent('/login');
    });
    expect(wishlistApi.add).not.toHaveBeenCalled();
  });

  it('lets a signed-in user add the product to their wishlist', async () => {
    renderCard(makeProduct(), makeUser());
    await waitFor(() => expect(wishlistApi.get).toHaveBeenCalled());

    fireEvent.click(screen.getByRole('button', { name: 'Add Printed Cotton Kurti to wishlist' }));

    await waitFor(() => {
      expect(wishlistApi.add).toHaveBeenCalledWith(11);
    });
    expect(await screen.findByText('Added to wishlist')).toBeInTheDocument();
  });

  it('shows an out-of-stock overlay and hides quick add when unavailable', () => {
    renderCard(makeProduct({ inStock: false, availableStock: 0 }));
    expect(screen.getByText('OUT OF STOCK')).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /add to cart/i })).not.toBeInTheDocument();
  });
});
