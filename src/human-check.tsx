"use client";

import Script from "next/script";
import { useCallback, useEffect, useRef, useState } from "react";
import { cn } from "./cn";
import { TURNSTILE_SCRIPT, tokenBox } from "./human-token";

// Cloudflare Turnstile on a public form: the check that a person, not a
// script, is sending it. The server proves the token with team-kit's
// `human.verifyHuman`. Without a site key the widget renders nothing and the
// form works as it did, so a local copy with no key stays usable.
//
// Two ways to read the token:
// - inside a <form>, the widget writes it into a hidden `cf-turnstile-response`
//   field by itself, so a plain form post carries it (a sign-in page);
// - with `onToken` (or `useHumanToken`), the page holds it and sends it with a
//   fetch or a server action (a booking sheet, a chat).

type TurnstileOptions = {
  sitekey: string;
  action?: string;
  theme?: "light" | "dark" | "auto";
  appearance?: "always" | "interaction-only";
  language?: string;
  size?: "normal" | "flexible" | "compact";
  "refresh-expired"?: "auto" | "manual" | "never";
  callback?: (token: string) => void;
  "expired-callback"?: () => void;
  "error-callback"?: () => void;
  "timeout-callback"?: () => void;
};

type Turnstile = {
  render(box: HTMLElement, options: TurnstileOptions): string;
  reset(id: string): void;
  remove(id: string): void;
};

declare global {
  interface Window {
    turnstile?: Turnstile;
  }
}

/**
 * Holds the newest token for a page that sends it by hand. `fresh()` hands out
 * a young token once and asks the widget for the next one straight away, or,
 * with none held, asks and waits up to 15 seconds; null when the check is off
 * (no site key) or none came. A token is good for one check, so two sends
 * never carry the same one.
 */
export function useHumanToken(siteKey?: string | null) {
  const box = useRef(tokenBox());
  const [resetKey, setResetKey] = useState(0);
  const onToken = useCallback((token: string | null) => box.current.put(token), []);
  const renew = useCallback(() => setResetKey((n) => n + 1), []);
  const fresh = useCallback(async (): Promise<string | null> => {
    if (!siteKey) return null;
    const held = box.current.take();
    if (held) {
      renew();
      return held;
    }
    const next = box.current.next(15_000);
    renew();
    return next;
  }, [siteKey, renew]);
  return { onToken, resetKey, renew, fresh };
}

export function HumanCheck({
  siteKey,
  action,
  onToken,
  language,
  theme = "auto",
  appearance = "always",
  resetKey = 0,
  className,
}: {
  /** The public site key; without one nothing renders. */
  siteKey?: string | null;
  /** The form's name, checked again on the server (see isTurnstileAction). */
  action?: string;
  onToken?: (token: string | null) => void;
  /** The page's language, e.g. "en" or "ar"; Cloudflare picks one when left out. */
  language?: string;
  theme?: "light" | "dark" | "auto";
  appearance?: "always" | "interaction-only";
  /** Raise it to ask the widget for a new token (useHumanToken's renew). */
  resetKey?: number;
  className?: string;
}) {
  const box = useRef<HTMLDivElement>(null);
  const widget = useRef<string | null>(null);
  const tokenTo = useRef(onToken);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    tokenTo.current = onToken;
  }, [onToken]);

  // A script already on the page from an earlier screen fires no load again.
  useEffect(() => {
    if (window.turnstile) setReady(true);
  }, []);

  useEffect(() => {
    const turnstile = window.turnstile;
    if (!siteKey || !ready || !turnstile || !box.current) return;
    const tell = (token: string | null) => tokenTo.current?.(token);
    const id = turnstile.render(box.current, {
      sitekey: siteKey,
      action,
      theme,
      appearance,
      language,
      size: "flexible",
      "refresh-expired": "auto",
      callback: (token) => tell(token),
      "expired-callback": () => tell(null),
      "error-callback": () => tell(null),
      "timeout-callback": () => tell(null),
    });
    widget.current = id;
    return () => {
      widget.current = null;
      turnstile.remove(id);
    };
  }, [siteKey, ready, action, theme, appearance, language]);

  useEffect(() => {
    if (resetKey === 0 || !widget.current) return;
    tokenTo.current?.(null);
    window.turnstile?.reset(widget.current);
  }, [resetKey]);

  if (!siteKey) return null;
  return (
    <>
      <Script src={TURNSTILE_SCRIPT} strategy="afterInteractive" onReady={() => setReady(true)} />
      {/* The always-shown widget is 65px tall: holding the room stops the form jumping. */}
      <div ref={box} data-human-check className={cn(appearance === "always" && "min-h-[4.0625rem]", className)} />
    </>
  );
}
