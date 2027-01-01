"use client";

import Script from "next/script";
import { useEffect, useRef, useState } from "react";

declare global {
  interface Window {
    turnstile?: {
      render: (container: HTMLElement, options: {
        sitekey: string;
        action: string;
        theme?: "light" | "dark" | "auto";
        callback: (token: string) => void;
        "expired-callback"?: () => void;
        "error-callback"?: () => void;
      }) => string;
      remove: (widgetId: string) => void;
    };
  }
}

export function TurnstileChallenge({
  onToken,
  resetKey = 0,
}: {
  onToken: (token: string | null) => void;
  resetKey?: number;
}) {
  const containerRef = useRef<HTMLDivElement>(null);
  const [siteKey, setSiteKey] = useState("");
  const [scriptReady, setScriptReady] = useState(false);

  useEffect(() => {
    let active = true;
    fetch("/api/security/turnstile-config", { cache: "no-store" })
      .then((response) => response.json())
      .then((data: { enabled?: boolean; siteKey?: string }) => {
        if (active && data.enabled && data.siteKey) setSiteKey(data.siteKey);
      })
      .catch(() => undefined);
    return () => { active = false; };
  }, []);

  useEffect(() => {
    if (!siteKey || !scriptReady || !window.turnstile || !containerRef.current) return;
    const widgetId = window.turnstile.render(containerRef.current, {
      sitekey: siteKey,
      action: "sms_send",
      theme: "dark",
      callback: (token) => onToken(token),
      "expired-callback": () => onToken(null),
      "error-callback": () => onToken(null),
    });
    return () => { window.turnstile?.remove(widgetId); };
  }, [siteKey, scriptReady, onToken, resetKey]);

  return (
    <div className="mt-4 flex min-h-[66px] justify-center">
      {siteKey ? (
        <>
          <Script
            src="https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit"
            strategy="afterInteractive"
            onReady={() => setScriptReady(true)}
          />
          <div ref={containerRef} />
        </>
      ) : (
        <p className="text-center text-[11px] text-white/40">
          تأیید امنیتی ارسال پیامک در این محیط پیکربندی نشده است.
        </p>
      )}
    </div>
  );
}
