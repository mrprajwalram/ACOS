'use client';

import { useEffect, useRef, useState } from 'react';

// Avoid flicker on near-instant calls — only show the bar once a request has
// genuinely been in flight for a bit.
const SHOW_DELAY_MS = 150;
const FINISH_DURATION_MS = 200;

type Phase = 'hidden' | 'loading' | 'finishing';

/**
 * Patches window.fetch to track in-flight calls to this app's own /api/* routes
 * and renders a top progress bar while any are pending. No existing fetch() call
 * site needs to change — this is the only hook point since the app has no shared
 * HTTP client wrapper and no query library.
 */
export function GlobalLoadingBar() {
  const [activeCount, setActiveCount] = useState(0);
  const [phase, setPhase] = useState<Phase>('hidden');
  const showTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const finishTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    const originalFetch = window.fetch;

    window.fetch = async (input: RequestInfo | URL, init?: RequestInit) => {
      const url = typeof input === 'string' ? input : input instanceof URL ? input.toString() : input.url;
      let isApiCall = false;
      try {
        isApiCall = new URL(url, window.location.origin).pathname.startsWith('/api/');
      } catch {
        isApiCall = false;
      }

      if (!isApiCall) return originalFetch(input, init);

      setActiveCount((c) => c + 1);
      try {
        return await originalFetch(input, init);
      } finally {
        setActiveCount((c) => Math.max(0, c - 1));
      }
    };

    return () => {
      window.fetch = originalFetch;
    };
  }, []);

  useEffect(() => {
    if (activeCount > 0) {
      if (finishTimer.current) clearTimeout(finishTimer.current);
      if (phase === 'hidden') {
        showTimer.current = setTimeout(() => setPhase('loading'), SHOW_DELAY_MS);
      } else if (phase === 'finishing') {
        setPhase('loading');
      }
    } else {
      if (showTimer.current) clearTimeout(showTimer.current);
      if (phase === 'loading') {
        setPhase('finishing');
        finishTimer.current = setTimeout(() => setPhase('hidden'), FINISH_DURATION_MS);
      }
    }
    return () => {
      if (showTimer.current) clearTimeout(showTimer.current);
      if (finishTimer.current) clearTimeout(finishTimer.current);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeCount]);

  if (phase === 'hidden') return null;

  return (
    <div role="status" aria-label="Loading" className="fixed inset-x-0 top-0 z-[100] h-1 bg-transparent">
      <div
        className={
          phase === 'finishing'
            ? 'h-full w-full origin-left scale-x-100 bg-brand opacity-0 transition-[opacity] duration-200'
            : 'h-full w-full origin-left animate-loading-bar bg-brand'
        }
      />
    </div>
  );
}
