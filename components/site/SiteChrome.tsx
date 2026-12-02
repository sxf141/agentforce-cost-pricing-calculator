"use client";

import { useEffect, useRef, useState } from "react";
import { usePathname } from "next/navigation";
import Link from "next/link";
import type { SiteConfig } from "../../lib/site-config";
import { uiStringsFor } from "../../lib/ui-strings";

// The shared header and footer. Each page renders them; the skip link and the
// phone menu are the site's own code. The skip link belongs before the header
// in the page, so it is exported separately.
export function SkipLink({ label }: { label: string }) {
  return (
    <a className="skip-link" href="#main">
      {label}
    </a>
  );
}

type Logo = { src: string; alt?: string };
type FooterGroup = { title?: string; links: { label: string; href: string }[] };
type ChromeConfig = {
  brandName: string;
  brandLogo?: Logo | string | null;
  nav: { label: string; href: string }[];
  footerGroups: FooterGroup[];
  footerNote?: string;
};

export function SiteHeader({ config, currentPath }: { config: ChromeConfig; currentPath?: string }) {
  const nav: { label: string; href: string }[] = config.nav;
  const pathname = usePathname();
  const ui = uiStringsFor("en");
  const [open, setOpen] = useState(false);
  const btn = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setOpen(false);
        btn.current?.focus();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open]);

  const logoSrc = typeof config.brandLogo === "string" ? config.brandLogo : config.brandLogo?.src;
  return (
    <header className="site-header">
      <div className="container site-header__row">
        <Link className="brand" href="/" aria-label={config.brandName}>
          {logoSrc ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={logoSrc} alt="" width="28" height="28" />
          ) : (
            <span className="brand__mark" aria-hidden="true" />
          )}
          <span>{config.brandName}</span>
        </Link>
        <nav className="site-nav" id="site-nav" aria-label="Main">
          <ul>
            {nav.map((item) => {
              const path = (currentPath ?? pathname ?? "").replace(/\/+$/, "") || "/";
              const current = path === item.href.replace(/\/+$/, "") || "/" ? "page" : undefined;
              return (
                <li key={item.href}>
                  <Link href={item.href} aria-current={current}>
                    {item.label}
                  </Link>
                </li>
              );
            })}
          </ul>
        </nav>
        <button
          ref={btn}
          type="button"
          className="menu-toggle"
          aria-expanded={open}
          aria-controls="site-nav"
          onClick={() => setOpen((v) => !v)}
        >
          <span className="menu-toggle__bars" aria-hidden="true" />
          <span className="menu-toggle__label">{open ? ui.closeMenu : ui.menu}</span>
        </button>
      </div>
    </header>
  );
}

export function SiteFooter({ config }: { config: ChromeConfig }) {
  const groups = (config.footerGroups ?? []).filter((g) => g.links?.length);
  return (
    <footer className="site-footer">
      <div className="container">
        {groups.length ? (
          <div className="site-footer__groups">
            {groups.map((g, i) => (
              <div className="site-footer__group" key={g.title ?? i}>
                {g.title ? <h2>{g.title}</h2> : null}
                <ul>
                  {g.links.map((l) => (
                    <li key={l.href + l.label}>
                      {/^https?:\/\//.test(l.href) ? (
                        <a href={l.href} rel="noopener noreferrer">
                          {l.label}
                        </a>
                      ) : (
                        <Link href={l.href}>{l.label}</Link>
                      )}
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        ) : null}
        {config.footerNote ? <p className="site-footer__note">{config.footerNote}</p> : null}
      </div>
    </footer>
  );
}

export type { ChromeConfig };
