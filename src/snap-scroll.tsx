"use client";

import { useEffect } from "react";

// One wheel turn, one screen, on a page built as full-height screens (a
// homepage). CSS scroll snap does this by itself on a phone; on a desk a
// trackpad sends dozens of wheel events per swipe, so the page would jump
// two or three screens. This listens to the wheel on a fine pointer only,
// moves one screen, and ignores the rest of that swipe for `lockMs`.
//
// It leaves the wheel alone when:
// - Ctrl is held (the browser's zoom) or the wheel moves mostly sideways;
// - the pointer is inside `skip` (an open dialog, a menu);
// - the pointer is inside a sideways scroller (`sideways`) that can scroll;
// - there is no screen before or after the current one (the page's end).
//
// The page's CSS gives each screen its height and snap point; the handbook
// (02, Phone and site pieces) has the lines.

/**
 * Which screen one wheel turn should go to, from each screen's bottom edge in
 * the viewport (getBoundingClientRect().bottom, in page order). The current
 * screen is the first one still showing more than a few pixels; null means
 * "let the browser scroll" (no current screen, or nothing beyond it).
 */
export function snapTarget(bottoms: readonly number[], deltaY: number): number | null {
  if (deltaY === 0) return null;
  const current = bottoms.findIndex((bottom) => bottom > 8);
  if (current < 0) return null;
  const next = current + (deltaY > 0 ? 1 : -1);
  return next >= 0 && next < bottoms.length ? next : null;
}

export function SnapScroll({
  screens = ".snap-section, .site-footer",
  lockMs = 700,
  skip = "dialog, [role=dialog], [role=menu]",
  sideways = ".slider-track",
}: {
  /** The CSS selector for the screens, in page order. */
  screens?: string;
  /** How long the rest of one swipe is ignored, in milliseconds. */
  lockMs?: number;
  /** Inside these, the wheel scrolls as normal. */
  skip?: string;
  /** Sideways scrollers: left alone while they have more to show. */
  sideways?: string;
}) {
  useEffect(() => {
    if (!window.matchMedia("(pointer: fine)").matches) return;
    const still = window.matchMedia("(prefers-reduced-motion: reduce)");
    let until = 0;

    const onWheel = (event: WheelEvent) => {
      if (event.ctrlKey || Math.abs(event.deltaY) <= Math.abs(event.deltaX)) return;
      const target = event.target instanceof Element ? event.target : null;
      if (target?.closest(skip)) return;
      const track = target?.closest(sideways);
      if (track && track.scrollWidth > track.clientWidth + 4) return;

      const now = performance.now();
      if (now < until) {
        event.preventDefault();
        return;
      }
      const list = Array.from(document.querySelectorAll<HTMLElement>(screens));
      const index = snapTarget(
        list.map((screen) => screen.getBoundingClientRect().bottom),
        event.deltaY,
      );
      if (index === null) return;
      event.preventDefault();
      until = now + lockMs;
      list[index].scrollIntoView({ behavior: still.matches ? "auto" : "smooth", block: "start" });
    };

    window.addEventListener("wheel", onWheel, { passive: false });
    return () => window.removeEventListener("wheel", onWheel);
  }, [screens, lockMs, skip, sideways]);

  return null;
}
