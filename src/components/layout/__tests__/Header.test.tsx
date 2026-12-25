import { beforeEach, describe, expect, it, vi } from 'vitest';
import { fireEvent, screen, waitFor } from '@testing-library/react';
import { catalogApi, cartApi, notificationApi, wishlistApi } from '@/api/endpoints';
import Header from '@/components/layout/Header';
import { LocationProbe, makeCart, makeCategory, makeUser, renderWithProviders } from '@/test/utils';

vi.mock('@/api/endpoints', async (importOriginal) => {
  const actual = await importOriginal<typeof import('@/api/endpoints')>();
  return {
    ...actual,
    catalogApi: { ...actual.catalogApi, storeSettings: vi.fn(), categories: vi.fn() },
    cartApi: { ...actual.cartApi, get: vi.fn() },
    wishlistApi: { ...actual.wishlistApi, get: vi.fn() },
    notificationApi: { ...actual.notificationApi, unreadCount: vi.fn() },
  };
});

const SETTINGS = {
  storeName: 'VV Boutique',
  storeTagline: 'Everything you love, delivered.',
  announcement: 'Wedding Season Edit — up to 40% off!',
  supportEmail: 'support@vvboutique.local',
  supportPhone: '+91 90000 00000',
  storeAddress: null,
  returnWindowDays: 7,
};

describe('Header', () => {
  beforeEach(() => {
    vi.mocked(catalogApi.storeSettings).mockResolvedValue(SETTINGS);
    vi.mocked(catalogApi.categories).mockResolvedValue([
      makeCategory(),
      makeCategory({ id: 2, name: 'Lehengas', slug: 'lehengas' }),
    ]);
    vi.mocked(cartApi.get).mockResolvedValue(makeCart());
    vi.mocked(wishlistApi.get).mockResolvedValue({ items: [], totalItems: 0 });
    vi.mocked(notificationApi.unreadCount).mockResolvedValue({ unread: 0 });
  });

  it('shows the announcement bar, categories, cart count and sign-in link for guests', async () => {
    renderWithProviders(
      <>
        <Header />
        <LocationProbe />
      </>,
      { user: null },
    );

    expect(await screen.findByTestId('announcement-bar')).toHaveTextContent('Wedding Season Edit — up to 40% off!');
    expect(screen.getByRole('link', { name: 'Sign in' })).toHaveAttribute('href', '/login');
    await waitFor(() => expect(screen.getByRole('link', { name: /Cart \(2 items\)/ })).toBeInTheDocument());
    expect(screen.getByText('Lehengas')).toBeInTheDocument();
  });

  it('submits the search form and navigates to the search results page', async () => {
    renderWithProviders(
      <>
        <Header />
        <LocationProbe />
      </>,
      { user: null },
    );

    const input = screen.getByLabelText('Search products');
    fireEvent.change(input, { target: { value: 'cotton tee' } });
    fireEvent.submit(input.closest('form') as HTMLFormElement);

    await waitFor(() => {
      expect(screen.getByTestId('location')).toHaveTextContent('/products?q=cotton%20tee');
    });
  });

  it('shows account and notification controls for signed-in users', async () => {
    renderWithProviders(
      <>
        <Header />
        <LocationProbe />
      </>,
      { user: makeUser({ fullName: 'Aarav Sharma' }) },
    );

    expect(await screen.findByRole('button', { name: 'Account menu' })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Notifications' })).toHaveAttribute('href', '/account/notifications');
    expect(screen.queryByRole('link', { name: 'Sign in' })).not.toBeInTheDocument();
  });
});
