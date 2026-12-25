import type { ReactNode } from 'react';
import { Navigate, useLocation, useNavigate } from 'react-router-dom';
import { Box, Button, CircularProgress, Typography } from '@mui/material';
import { homeRouteFor, hasRole, useAuthStore } from '@/stores/authStore';
import type { Role } from '@/types/api';

export function RouteSplash({ label = 'Loading VV Boutique…' }: { label?: string }) {
  return (
    <Box
      sx={{
        minHeight: '60vh',
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        gap: 2,
      }}
      role="status"
    >
      <CircularProgress />
      <Typography variant="body2" color="text.secondary">
        {label}
      </Typography>
    </Box>
  );
}

/** Requires any signed-in user; sends guests to /login and returns them afterwards. */
export function RequireAuth({ children }: { children: ReactNode }) {
  const user = useAuthStore((s) => s.user);
  const initialized = useAuthStore((s) => s.initialized);
  const location = useLocation();

  if (!initialized) return <RouteSplash />;
  if (!user) {
    return (
      <Navigate
        to="/login"
        replace
        state={{ from: `${location.pathname}${location.search}` }}
      />
    );
  }
  return <>{children}</>;
}

interface RequireRoleProps {
  roles: Role[];
  children: ReactNode;
}

/** Requires one of the given roles; unauthorized users are sent to their own home area. */
export function RequireRole({ roles, children }: RequireRoleProps) {
  const user = useAuthStore((s) => s.user);
  const initialized = useAuthStore((s) => s.initialized);
  const location = useLocation();

  if (!initialized) return <RouteSplash />;
  if (!user) {
    return (
      <Navigate
        to="/login"
        replace
        state={{ from: `${location.pathname}${location.search}` }}
      />
    );
  }
  if (!hasRole(user, ...roles)) {
    return <Navigate to={homeRouteFor(user)} replace />;
  }
  return <>{children}</>;
}

/** Inline 403 panel for areas a signed-in user cannot access. */
export function ForbiddenPanel() {
  const navigate = useNavigate();
  const user = useAuthStore((s) => s.user);
  return (
    <Box sx={{ py: 10, textAlign: 'center' }}>
      <Typography variant="h4" gutterBottom>
        403 · Access denied
      </Typography>
      <Typography color="text.secondary" sx={{ mb: 3 }}>
        You do not have permission to view this page.
      </Typography>
      <Button variant="contained" onClick={() => navigate(homeRouteFor(user))}>
        Go to my home page
      </Button>
    </Box>
  );
}
