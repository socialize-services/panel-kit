import { afterEach, describe, expect, it, vi } from "vitest";
import { isTurnstileAction, TOKEN_LIFE_MS, tokenBox } from "../src/human-token";

describe("the token box", () => {
  afterEach(() => vi.useRealTimers());

  it("gives the newest token while it is young", () => {
    let now = 1_000;
    const box = tokenBox(() => now);
    box.put("first");
    box.put("second");
    now += TOKEN_LIFE_MS - 1;
    expect(box.current()).toBe("second");
  });

  it("drops a token once it is too old to send", () => {
    let now = 1_000;
    const box = tokenBox(() => now);
    box.put("old");
    now += TOKEN_LIFE_MS;
    expect(box.current()).toBeNull();
  });

  it("drops the token when the widget says it expired or failed", () => {
    const box = tokenBox();
    box.put("token");
    box.put(null);
    expect(box.current()).toBeNull();
  });

  it("hands a waiting form the next fresh token", async () => {
    const box = tokenBox();
    const waiting = box.next(15_000);
    box.put(null);
    box.put("fresh");
    await expect(waiting).resolves.toBe("fresh");
  });

  it("hands a token out once, so two sends never share it", () => {
    const box = tokenBox();
    box.put("once");
    expect(box.take()).toBe("once");
    expect(box.take()).toBeNull();
    expect(box.current()).toBeNull();
    box.put("next");
    expect(box.take()).toBe("next");
  });

  it("takes nothing once the token is too old", () => {
    let now = 1_000;
    const box = tokenBox(() => now);
    box.put("old");
    now += TOKEN_LIFE_MS;
    expect(box.take()).toBeNull();
  });

  it("gives up after the wait, and a later token still lands", async () => {
    vi.useFakeTimers();
    const box = tokenBox();
    const waiting = box.next(15_000);
    vi.advanceTimersByTime(15_000);
    await expect(waiting).resolves.toBeNull();
    box.put("late");
    expect(box.current()).toBe("late");
  });
});

describe("a Turnstile action name", () => {
  it("takes up to 32 letters, digits, dashes and underscores", () => {
    expect(isTurnstileAction("booking")).toBe(true);
    expect(isTurnstileAction("staff_login-2")).toBe(true);
    expect(isTurnstileAction("a".repeat(32))).toBe(true);
  });

  it("refuses an empty, long or spaced name", () => {
    expect(isTurnstileAction("")).toBe(false);
    expect(isTurnstileAction("a".repeat(33))).toBe(false);
    expect(isTurnstileAction("sign in")).toBe(false);
    expect(isTurnstileAction("book.now")).toBe(false);
  });
});
