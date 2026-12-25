import { useEffect, useRef } from 'react';
import { useLocation } from 'react-router-dom';
import { analyticsApi } from '@/api/endpoints';
import { getSessionId, getVisitorId } from '@/lib/visitor';

const IGNORED_PREFIXES = ['/admin', '/delivery', '/api', '/q', '/uploads'];

function isIgnored(pathname: string): boolean {
  return IGNORED_PREFIXES.some(
    (prefix) => pathname === prefix || pathname.startsWith(`${prefix}/`),
  );
}

/**
 * Sends one anonymous page-view event per storefront route change.
 * Staff workspaces (/admin, /delivery) are excluded from visitor analytics.
 */
export default function VisitTracker() {
  const location = useLocation();
  const lastPath = useRef<string | null>(null);
  const pathname = location.pathname || '/';

  useEffect(() => {
    if (isIgnored(pathname)) {
      lastPath.current = pathname;
      return;
    }
    if (lastPath.current === pathname) {
      return;
    }
    lastPath.current = pathname;
    void analyticsApi
      .visit({
        visitorId: getVisitorId(),
        sessionId: getSessionId(),
        path: pathname,
        referrer: document.referrer || undefined,
      })
      .catch(() => undefined);
  }, [pathname]);

  return null;
}
