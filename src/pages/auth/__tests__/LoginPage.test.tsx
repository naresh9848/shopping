import { beforeEach, describe, expect, it, vi } from 'vitest';
import { fireEvent, screen, waitFor } from '@testing-library/react';
import { Route, Routes } from 'react-router-dom';
import LoginPage from '@/pages/auth/LoginPage';
import { authApi, catalogApi } from '@/api/endpoints';
import { useAuthStore } from '@/stores/authStore';
import { LocationProbe, makeAdmin, makeApiError, makeAuthResponse, makeUser, renderWithProviders } from '@/test/utils';

vi.mock('@/api/endpoints', async (importOriginal) => {
  const actual = await importOriginal<typeof import('@/api/endpoints')>();
  return {
    ...actual,
    authApi: { ...actual.authApi, login: vi.fn() },
    catalogApi: { ...actual.catalogApi, storeSettings: vi.fn() },
  };
});

const SETTINGS = {
  storeName: 'VV Boutique',
  storeTagline: 'Everything you love, delivered.',
  announcement: null,
  supportEmail: 'support@vvboutique.local',
  supportPhone: '+91 90000 00000',
  storeAddress: null,
  returnWindowDays: 7,
};

function renderLogin(route = '/login', routeState?: unknown) {
  return renderWithProviders(
    <>
      <Routes>
        <Route path="/login" element={<LoginPage />} />
        <Route path="/" element={<div>Storefront home</div>} />
        <Route path="/admin" element={<div>Admin dashboard</div>} />
        <Route path="/delivery" element={<div>Delivery dashboard</div>} />
        <Route path="/account/profile" element={<div>Profile</div>} />
      </Routes>
      <LocationProbe />
    </>,
    { route, user: null, routeState },
  );
}

describe('LoginPage', () => {
  beforeEach(() => {
    vi.mocked(catalogApi.storeSettings).mockResolvedValue(SETTINGS);
  });

  it('shows validation messages when submitted empty', async () => {
    renderLogin();
    fireEvent.click(screen.getByRole('button', { name: 'Sign in' }));

    expect(await screen.findByText('Email is required')).toBeInTheDocument();
    expect(screen.getByText('Password is required')).toBeInTheDocument();
    expect(authApi.login).not.toHaveBeenCalled();
  });

  it('signs in a customer and redirects to the storefront', async () => {
    const auth = makeAuthResponse(makeUser());
    vi.mocked(authApi.login).mockResolvedValue(auth);
    renderLogin();

    fireEvent.change(screen.getByLabelText(/Email address/), { target: { value: 'customer@vvboutique.local' } });
    fireEvent.change(screen.getByLabelText(/^Password/), { target: { value: 'Customer@12345' } });
    fireEvent.click(screen.getByRole('button', { name: 'Sign in' }));

    await waitFor(() => {
      expect(authApi.login).toHaveBeenCalledWith({
        email: 'customer@vvboutique.local',
        password: 'Customer@12345',
      });
    });
    await waitFor(() => expect(useAuthStore.getState().user?.email).toBe('customer@vvboutique.local'));
    expect(await screen.findByText('Storefront home')).toBeInTheDocument();
    expect(screen.getByTestId('location')).toHaveTextContent('/');
    expect(screen.getByText('Welcome back, Aarav!')).toBeInTheDocument();
  });

  it('redirects admins to the admin dashboard after login', async () => {
    vi.mocked(authApi.login).mockResolvedValue(makeAuthResponse(makeAdmin()));
    renderLogin();

    fireEvent.change(screen.getByLabelText(/Email address/), { target: { value: 'admin@vvboutique.local' } });
    fireEvent.change(screen.getByLabelText(/^Password/), { target: { value: 'Admin@12345' } });
    fireEvent.click(screen.getByRole('button', { name: 'Sign in' }));

    expect(await screen.findByText('Admin dashboard')).toBeInTheDocument();
    expect(screen.getByTestId('location')).toHaveTextContent('/admin');
  });

  it('returns users to the page they were trying to visit', async () => {
    vi.mocked(authApi.login).mockResolvedValue(makeAuthResponse(makeUser()));
    renderLogin('/login', { from: '/account/profile' });

    fireEvent.change(screen.getByLabelText(/Email address/), { target: { value: 'customer@vvboutique.local' } });
    fireEvent.change(screen.getByLabelText(/^Password/), { target: { value: 'Customer@12345' } });
    fireEvent.click(screen.getByRole('button', { name: 'Sign in' }));

    expect(await screen.findByText('Profile')).toBeInTheDocument();
    expect(screen.getByTestId('location')).toHaveTextContent('/account/profile');
  });

  it('shows the API error message when credentials are rejected', async () => {
    vi.mocked(authApi.login).mockRejectedValue(makeApiError(401, 'Invalid email or password', 'INVALID_CREDENTIALS'));
    renderLogin();

    fireEvent.change(screen.getByLabelText(/Email address/), { target: { value: 'customer@vvboutique.local' } });
    fireEvent.change(screen.getByLabelText(/^Password/), { target: { value: 'WrongPass1!' } });
    fireEvent.click(screen.getByRole('button', { name: 'Sign in' }));

    expect(await screen.findByText('Invalid email or password')).toBeInTheDocument();
    expect(useAuthStore.getState().user).toBeNull();
    expect(screen.getByTestId('location')).toHaveTextContent('/login');
  });

  it('fills the form when a demo account chip is clicked', () => {
    renderLogin();
    fireEvent.click(screen.getByText('Admin'));

    expect(screen.getByLabelText(/Email address/)).toHaveValue('admin@vvboutique.local');
    expect(screen.getByLabelText(/^Password/)).toHaveValue('Admin@12345');
  });
});
