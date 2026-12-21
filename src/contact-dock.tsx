import type { ReactNode } from "react";
import { cn } from "./cn";

// A public site's bottom bar: the ways to reach the business (WhatsApp, a
// call, the socials) one thumb away on every page, on frosted glass over the
// page. Server-safe: plain links, no state. The words come in from the page
// (its own language), so the kit holds none.
//
// The page keeps its last lines clear of the bar: the handbook (02, Phone and
// site pieces) has the CSS (`--dock-h`), which matches the heights here.

export type DockItem = {
  href: string;
  /** What the button does, read out by a screen reader ("WhatsApp us"). */
  label: string;
  icon: ReactNode;
  /** The one lit button, the way the business most wants to be reached. */
  primary?: boolean;
  /** Opens in a new tab (a social profile). */
  external?: boolean;
  /** Draws a thin line before this button, to group the ones after it. */
  gapBefore?: boolean;
};

export function ContactDock({
  label,
  items,
  start,
  end,
  className,
}: {
  /** The bar's name for a screen reader ("Contact us"). */
  label: string;
  items: DockItem[];
  /** Shown at the start from the tablet up (the copyright line). */
  start?: ReactNode;
  /** At the end (a language switch). */
  end?: ReactNode;
  className?: string;
}) {
  return (
    <div
      className={cn(
        "fixed inset-x-0 bottom-0 z-40 text-on-rail",
        "h-[calc(3.25rem+env(safe-area-inset-bottom))] pb-[env(safe-area-inset-bottom)] md:h-[calc(3.5rem+env(safe-area-inset-bottom))]",
        "bg-rail/60 backdrop-blur-xl backdrop-saturate-150 border-t border-on-rail/10",
        className,
      )}
    >
      <div className="mx-auto flex h-full max-w-7xl items-center gap-3 px-3 sm:px-6 lg:px-8">
        {start ? <div className="hidden min-w-0 text-xs text-on-rail/60 md:block">{start}</div> : null}
        <nav aria-label={label} className="flex items-center gap-0.5 sm:gap-1 md:mx-auto">
          {items.map((item) => (
            <span key={item.href} className="flex items-center gap-0.5 sm:gap-1">
              {item.gapBefore ? <span aria-hidden="true" className="mx-1 h-5 w-px bg-on-rail/20" /> : null}
              <a
                href={item.href}
                aria-label={item.label}
                title={item.label}
                {...(item.external ? { target: "_blank", rel: "noopener noreferrer" } : {})}
                className={cn(
                  "relative grid size-8 place-items-center rounded-full min-[25rem]:size-9 [&_svg]:size-[1.125rem] [&_svg]:shrink-0",
                  "outline-none focus-visible:ring-2 focus-visible:ring-on-rail/70",
                  "transition-[scale,background-color] duration-150 ease-out motion-safe:active:scale-[0.92]",
                  "pointer-coarse:after:absolute pointer-coarse:after:-inset-1 pointer-coarse:after:content-['']",
                  item.primary ? "bg-rail-accent text-brand-ink fine:hover:bg-on-rail" : "fine:hover:bg-on-rail/15",
                )}
              >
                {item.icon}
              </a>
            </span>
          ))}
        </nav>
        {end ? <div className="ms-auto md:ms-0">{end}</div> : null}
      </div>
    </div>
  );
}
