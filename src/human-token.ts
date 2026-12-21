// The browser side of Cloudflare Turnstile, with no React in it: where the
// widget's script lives, what an action may be called, and a small box that
// keeps the newest token for a form to send.
//
// Cloudflare's rules (developers.cloudflare.com/turnstile): a token lasts 300
// seconds and is intended for one validation, and an action is at most 32 of
// A-Z, a-z, 0-9, "-" and "_". The server checks it with team-kit's
// `human.verifyHuman`.

/** The widget's script, loaded for explicit rendering. */
export const TURNSTILE_SCRIPT = "https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit";

/** A token older than this is dropped: it dies at 300s and the trip to the server takes a few. */
export const TOKEN_LIFE_MS = 270_000;

/** Whether Cloudflare accepts this as a widget's action name. */
export function isTurnstileAction(action: string): boolean {
  return /^[A-Za-z0-9_-]{1,32}$/.test(action);
}

export type TokenBox = {
  /** Keep a new token; null when the widget says the old one expired or failed. */
  put(token: string | null): void;
  /** The newest token while it is still young enough to send, else null. */
  current(): string | null;
  /** Hand out the newest young token and forget it: a token is good for one check. */
  take(): string | null;
  /** Wait up to `waitMs` for the next token; null if none comes. */
  next(waitMs: number): Promise<string | null>;
};

export function tokenBox(now: () => number = Date.now): TokenBox {
  let held: { token: string; at: number } | null = null;
  const waiting = new Set<(token: string | null) => void>();

  return {
    put(token) {
      held = token ? { token, at: now() } : null;
      if (!token) return;
      for (const done of waiting) done(token);
      waiting.clear();
    },
    current() {
      if (!held || now() - held.at >= TOKEN_LIFE_MS) return null;
      return held.token;
    },
    take() {
      const token = held && now() - held.at < TOKEN_LIFE_MS ? held.token : null;
      held = null;
      return token;
    },
    next(waitMs) {
      return new Promise((resolve) => {
        const done = (token: string | null) => {
          clearTimeout(timer);
          waiting.delete(done);
          resolve(token);
        };
        const timer = setTimeout(() => done(null), waitMs);
        waiting.add(done);
      });
    },
  };
}
