import { beforeEach, describe, expect, it, vi } from 'vitest';
import { fireEvent, screen, waitFor } from '@testing-library/react';
import AdminAnalyticsPage from '@/pages/admin/AdminAnalyticsPage';
import { adminApi } from '@/api/endpoints';
import { makeAdmin, renderWithProviders } from '@/test/utils';
import type { AnalyticsOverviewResponse } from '@/types/api';

vi.mock('@/api/endpoints', async (importOriginal) => {
  const actual = await importOriginal<typeof import('@/api/endpoints')>();
  return {
    ...actual,
    adminApi: { ...actual.adminApi, analytics: vi.fn() },
  };
});

function makeAnalytics(days = 30): AnalyticsOverviewResponse {
  return {
    from: '2026-12-01T00:00:00Z',
    to: '2026-12-26T00:00:00Z',
    days,
    generatedAt: '2026-12-25T12:00:00Z',
    totalVisitors: 120,
    totalPageViews: 480,
    totalSessions: 150,
    visitorsInRange: 42,
    pageViewsInRange: 160,
    sessionsInRange: 50,
    todayVisitors: 8,
    todayPageViews: 30,
    shoppersAddedToCart: 24,
    shoppersAddedToCartInRange: 9,
    addToCartEvents: 60,
    addToCartEventsInRange: 20,
    customersAddedToCart: 18,
    guestsAddedToCart: 6,
    customersAddedToCartInRange: 7,
    guestsAddedToCartInRange: 2,
    customersOrdered: 10,
    customersOrderedInRange: 5,
    totalOrders: 17,
    ordersInRange: 8,
    repeatCustomers: 3,
    visitorToCartRate: 21.4,
    cartToOrderRate: 55.6,
    visitorToOrderRate: 11.9,
    funnel: [
      { key: 'visitors', label: 'Visitors', count: 42, conversionFromVisitors: 100, conversionFromPrevious: 100 },
      { key: 'added_to_cart', label: 'Added to cart', count: 9, conversionFromVisitors: 21.4, conversionFromPrevious: 21.4 },
      { key: 'ordered', label: 'Ordered', count: 5, conversionFromVisitors: 11.9, conversionFromPrevious: 55.6 },
    ],
    daily: [
      {
        date: '2026-12-24',
        visitors: 12,
        pageViews: 40,
        sessions: 15,
        addToCartActions: 5,
        shoppersAddedToCart: 3,
        orders: 2,
        customersOrdered: 2,
      },
      {
        date: '2026-12-25',
        visitors: 8,
        pageViews: 30,
        sessions: 10,
        addToCartActions: 4,
        shoppersAddedToCart: 2,
        orders: 1,
        customersOrdered: 1,
      },
    ],
    topPages: [
      { path: '/', views: 80, uniqueVisitors: 40 },
      { path: '/products/bloom-midi-dress', views: 25, uniqueVisitors: 18 },
    ],
    topAddedProducts: [
      { productId: 42, productName: 'Bloom Midi Dress', addToCartActions: 12, units: 14, uniqueShoppers: 7 },
    ],
  };
}

describe('AdminAnalyticsPage', () => {
  beforeEach(() => {
    vi.mocked(adminApi.analytics).mockReset();
    vi.mocked(adminApi.analytics).mockImplementation(async (params) => makeAnalytics(params?.days ?? 30));
  });

  it('shows visitors, add-to-cart shoppers and ordering customers', async () => {
    renderWithProviders(<AdminAnalyticsPage />, { user: makeAdmin(), route: '/admin/analytics' });

    expect(await screen.findByRole('heading', { name: 'Website analytics' })).toBeInTheDocument();
    expect(await screen.findByText('Total visitors')).toBeInTheDocument();
    expect(screen.getByText('120')).toBeInTheDocument();
    expect(screen.getByText('Added product to cart')).toBeInTheDocument();
    expect(screen.getByText('24')).toBeInTheDocument();
    expect(screen.getByText('Customers who ordered')).toBeInTheDocument();
    expect(screen.getByText('10')).toBeInTheDocument();
    expect(screen.getByText('Visitor funnel')).toBeInTheDocument();
    expect(screen.getAllByText('Most visited pages').length).toBeGreaterThan(0);
    expect(screen.getByText('/products/bloom-midi-dress')).toBeInTheDocument();
    expect(screen.getByText('Most added-to-cart products')).toBeInTheDocument();
    expect(screen.getByText('Bloom Midi Dress')).toBeInTheDocument();
    expect(screen.getByText('Daily breakdown')).toBeInTheDocument();
    expect(adminApi.analytics).toHaveBeenCalledWith({ days: 30 });
  });

  it('re-queries when the date range changes', async () => {
    renderWithProviders(<AdminAnalyticsPage />, { user: makeAdmin(), route: '/admin/analytics' });

    await screen.findByText('Total visitors');
    fireEvent.click(screen.getByRole('button', { name: '7 days' }));

    await waitFor(() => expect(adminApi.analytics).toHaveBeenCalledWith({ days: 7 }));
  });
});
