'use client';

import React, { useEffect, useMemo, useRef } from 'react';
import { bootAsateelRuntime } from '../lib/asateelRuntime';

interface ScreenClientHydratorProps {
  screenName: string;
  bodyHtml: string;
  inlineScripts: string[];
}

export default function ScreenClientHydrator({
  screenName,
  bodyHtml,
  inlineScripts,
}: ScreenClientHydratorProps) {
  const shellRef = useRef<HTMLDivElement>(null);
  const loaderRef = useRef<HTMLDivElement>(null);
  const htmlMarkup = useMemo(() => ({ __html: bodyHtml }), [bodyHtml]);

  useEffect(() => {
    let cancelled = false;
    const shell = shellRef.current;
    const loader = loaderRef.current;

    const setRevealed = (isReady: boolean) => {
      if (shell) {
        shell.setAttribute('data-asateel-hydrated', isReady ? 'true' : 'false');
      }
      if (loader) {
        loader.style.display = isReady ? 'none' : 'flex';
      }
    };

    // Hide <main> immediately before hydration starts (no React re-render -> never resets DOM)
    setRevealed(false);

    // Intercept document.addEventListener for DOMContentLoaded if document is already ready
    const origAddEventListener = document.addEventListener.bind(document);
    const patchedAddEventListener = (
      type: string,
      listener: EventListenerOrEventListenerObject,
      options?: boolean | AddEventListenerOptions,
    ) => {
      if (type === 'DOMContentLoaded' && document.readyState !== 'loading') {
        if (typeof listener === 'function') {
          setTimeout(listener, 0);
          return;
        } else if (
          listener &&
          typeof (listener as EventListenerObject).handleEvent === 'function'
        ) {
          setTimeout(
            () =>
              (listener as EventListenerObject).handleEvent(
                new Event('DOMContentLoaded'),
              ),
            0,
          );
          return;
        }
      }
      return origAddEventListener(type, listener, options);
    };

    document.addEventListener = patchedAddEventListener as typeof document.addEventListener;

    // 1. Execute screen-specific controller logic in global window scope
    const injectedScripts: HTMLScriptElement[] = [];
    inlineScripts.forEach((code) => {
      const s = document.createElement('script');
      s.text = code;
      document.body.appendChild(s);
      injectedScripts.push(s);
    });

    // Fail-safe reveal timer so UI can never stay hidden
    const failsafe = setTimeout(() => {
      if (!cancelled) setRevealed(true);
    }, 3000);

    // 2. Boot runtime immediately and reveal <main> ONLY after real tenant data is hydrated
    bootAsateelRuntime(() => {
      clearTimeout(failsafe);
      if (!cancelled) setRevealed(true);
    });

    return () => {
      cancelled = true;
      clearTimeout(failsafe);
      document.addEventListener = origAddEventListener;
      injectedScripts.forEach((s) => s.remove());
    };
  }, [screenName, bodyHtml, inlineScripts]);

  return (
    <div
      ref={shellRef}
      data-asateel-hydrated="false"
      className="asateel-screen-shell relative"
    >
      <style>{`
        .asateel-screen-shell[data-asateel-hydrated="false"] main {
          opacity: 0 !important;
          pointer-events: none !important;
        }
        .asateel-screen-shell[data-asateel-hydrated="true"] main {
          opacity: 1 !important;
        }
      `}</style>

      <div
        ref={loaderRef}
        dir="rtl"
        className="fixed inset-0 z-40 pointer-events-none flex items-center justify-center md:pr-64 pt-14"
      >
        <div className="bg-white/95 backdrop-blur-md border border-[#F1F0F5] rounded-2xl px-6 py-4 shadow-[0_8px_30px_-4px_rgba(139,92,246,0.16)] flex items-center gap-3">
          <span className="w-5 h-5 rounded-full border-2 border-[#8B5CF6] border-t-transparent animate-spin" />
          <span className="text-xs font-extrabold text-[#111827]">
            جاري مزامنة بيانات شركتك...
          </span>
        </div>
      </div>

      <div
        suppressHydrationWarning
        dangerouslySetInnerHTML={htmlMarkup}
      />
    </div>
  );
}
