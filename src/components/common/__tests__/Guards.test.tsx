import { describe, expect, it } from 'vitest';
import { screen } from '@testing-library/react';
import { Route, Routes } from 'react-router-dom';
import { RequireAuth, RequireRole } from '@/components/common/Guards';
import { LocationProbe, makeAdmin, makeUser, renderWithProviders } from '@/test/utils';

function renderGuarded(route: string, options: Parameters<typeof renderWithProviders>[1] = {}) {
  return renderWithProviders(
    <>
      <Routes>
        <Route
          path="/account/profile"
          element={
            <RequireAuth>
              <div>Secret profile</div>
            </RequireAuth>
          }
        />
        <Route path="/login" element={<div>Login page</div>} />
        <Route path="/" element={<div>Storefront home</div>} />
        <Route path="/admin" element={<div>Admin home</div>} />
        <Route path="/delivery" element={<div>Delivery home</div>} />
        <Route
          path="/admin-only"
          element={
            <RequireRole roles={['ADMIN', 'MANAGER']}>
              <div>Admin workspace</div>
            </RequireRole>
          }
        />
        <Route
          path="/delivery-only"
          element={
            <RequireRole roles={['DELIVERY_PARTNER']}>
              <div>Delivery workspace</div>
            </RequireRole>
          }
        />
      </Routes>
      <LocationProbe />
    </>,
    { route, ...options },
  );
}

describe('route guards', () => {
  it('redirects unauthenticated users to login', () => {
    renderGuarded('/account/profile', { user: null, route: '/account/profile' });
    expect(screen.queryByText('Secret profile')).not.toBeInTheDocument();
    expect(screen.getByText('Login page')).toBeInTheDocument();
    expect(screen.getByTestId('location')).toHaveTextContent(/^\/login$/);
  });

  it('renders children for signed-in users', () => {
    renderGuarded('/account/profile', { user: makeUser(), route: '/account/profile' });
    expect(screen.getByText('Secret profile')).toBeInTheDocument();
  });

  it('shows a loading splash until the session is initialized', () => {
    renderGuarded('/account/profile', { user: undefined, authenticated: false, route: '/account/profile' });
    expect(screen.getByRole('status')).toHaveTextContent(/Loading VV Boutique/i);
    expect(screen.queryByText('Secret profile')).not.toBeInTheDocument();
  });

  it('allows admins into role-restricted routes', () => {
    renderGuarded('/admin-only', { user: makeAdmin(), route: '/admin-only' });
    expect(screen.getByText('Admin workspace')).toBeInTheDocument();
  });

  it('redirects customers away from admin routes to the storefront', () => {
    renderGuarded('/admin-only', { user: makeUser(), route: '/admin-only' });
    expect(screen.queryByText('Admin workspace')).not.toBeInTheDocument();
    expect(screen.getByText('Storefront home')).toBeInTheDocument();
    expect(screen.getByTestId('location')).toHaveTextContent(/^\/$/);
  });

  it('redirects delivery partners away from admin routes to their dashboard', () => {
    renderGuarded('/admin-only', {
      user: makeUser({ id: 9, roles: ['DELIVERY_PARTNER'] }),
      route: '/admin-only',
    });
    expect(screen.getByText('Delivery home')).toBeInTheDocument();
    expect(screen.getByTestId('location')).toHaveTextContent(/^\/delivery$/);
  });

  it('keeps customers out of the delivery workspace', () => {
    renderGuarded('/delivery-only', { user: makeUser(), route: '/delivery-only' });
    expect(screen.queryByText('Delivery workspace')).not.toBeInTheDocument();
    expect(screen.getByText('Storefront home')).toBeInTheDocument();
    expect(screen.getByTestId('location')).toHaveTextContent(/^\/$/);
  });
});
