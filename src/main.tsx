import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { BrowserRouter } from 'react-router-dom';
import { QueryClientProvider } from '@tanstack/react-query';
import App from './App';
import AppThemeProvider from './theme/AppThemeProvider';
import { queryClient } from './lib/queryClient';
import { ToastProvider } from './components/common/ToastProvider';
import { useAuthStore } from './stores/authStore';

// Restore the session from the persisted refresh token before the app renders protected routes.
void useAuthStore
  .getState()
  .bootstrap()
  .then(() => {
    void queryClient.invalidateQueries();
  });

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <AppThemeProvider>
      <QueryClientProvider client={queryClient}>
        <ToastProvider>
          <BrowserRouter>
            <App />
          </BrowserRouter>
        </ToastProvider>
      </QueryClientProvider>
    </AppThemeProvider>
  </StrictMode>,
);
