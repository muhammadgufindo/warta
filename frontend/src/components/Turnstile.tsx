'use client';

import { useEffect, useRef, useState } from 'react';

type TurnstileApi = {
  render: (element: HTMLElement, options: Record<string, unknown>) => string;
  reset: (widgetId: string) => void;
  remove: (widgetId: string) => void;
};

declare global {
  interface Window {
    turnstile?: TurnstileApi;
  }
}

const SCRIPT_SRC = 'https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit';
let scriptPromise: Promise<void> | null = null;

function loadScript(): Promise<void> {
  if (window.turnstile) return Promise.resolve();
  scriptPromise ??= new Promise<void>((resolve, reject) => {
    const script = document.createElement('script');
    script.src = SCRIPT_SRC;
    script.async = true;
    script.onload = () => resolve();
    script.onerror = () => {
      scriptPromise = null;
      reject(new Error('Turnstile failed to load.'));
    };
    document.head.appendChild(script);
  });
  return scriptPromise;
}

type Props = {
  siteKey: string;
  action: 'login' | 'register' | 'forgot';
  // Changes after each submission; tokens are single-use, so the widget is reset.
  resetKey: unknown;
  onToken: (token: string | null) => void;
};

/**
 * Cloudflare Turnstile widget. Its token goes into the form as `turnstile_token`
 * and is verified by the Laravel API.
 */
export function Turnstile({ siteKey, action, resetKey, onToken }: Props) {
  const container = useRef<HTMLDivElement>(null);
  const widgetId = useRef<string | null>(null);
  const onTokenRef = useRef(onToken);
  onTokenRef.current = onToken;
  // Most visitors pass without seeing anything; the box only takes space while Cloudflare shows
  // something. The height follows the widget's real size, so it never overlaps nearby text.
  const [height, setHeight] = useState(0);

  useEffect(() => {
    const element = container.current;
    if (!element) return;
    const observer = new ResizeObserver(() => {
      const child = element.firstElementChild as HTMLElement | null;
      setHeight(child ? child.getBoundingClientRect().height : 0);
    });
    const watch = () => {
      observer.disconnect();
      observer.observe(element);
      if (element.firstElementChild) observer.observe(element.firstElementChild);
    };
    const mutations = new MutationObserver(watch);
    mutations.observe(element, { childList: true, subtree: true, attributes: true, attributeFilter: ['style'] });
    watch();
    return () => {
      observer.disconnect();
      mutations.disconnect();
    };
  }, []);

  useEffect(() => {
    let cancelled = false;
    loadScript()
      .then(() => {
        if (cancelled || !container.current || !window.turnstile) return;
        widgetId.current = window.turnstile.render(container.current, {
          sitekey: siteKey,
          action,
          theme: 'light',
          size: 'flexible',
          appearance: 'interaction-only',
          language: 'id',
          'response-field-name': 'turnstile_token',
          callback: (token: string) => onTokenRef.current(token),
          'expired-callback': () => onTokenRef.current(null),
          'error-callback': () => onTokenRef.current(null),
        });
      })
      .catch(() => onTokenRef.current(null));

    return () => {
      cancelled = true;
      if (widgetId.current && window.turnstile) window.turnstile.remove(widgetId.current);
      widgetId.current = null;
    };
  }, [siteKey, action]);

  useEffect(() => {
    if (widgetId.current && window.turnstile) {
      window.turnstile.reset(widgetId.current);
      onTokenRef.current(null);
    }
  }, [resetKey]);

  return (
    <div
      ref={container}
      style={{ height }}
      className="w-full overflow-hidden rounded-field transition-[height] duration-200 focus-within:outline-2 focus-within:outline-offset-2 focus-within:outline-primary"
    />
  );
}
