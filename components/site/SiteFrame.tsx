"use client";

import type { ReactNode } from "react";
import { SkipLink, SiteFooter, SiteHeader, type ChromeConfig } from "./SiteChrome";
import { uiStringsFor } from "../../lib/ui-strings";

// The page shell every route renders: skip link, header, the page, footer.
export function SiteFrame({
  config,
  children,
}: {
  config: {
    brandName: string;
    brandLogo?: unknown;
    nav: { label: string; href: string }[];
    footerGroups?: { title: string; links: { label: string; href: string }[] }[];
    footerNote?: string | null;
  };
  children: ReactNode;
}) {
  const t = uiStringsFor("en");
  const chrome = { ...config, footerGroups: config.footerGroups ?? [] } as ChromeConfig;
  return (
    <>
      <SkipLink label={t.skipToContent} />
      <SiteHeader config={chrome} />
      {children}
      <SiteFooter config={chrome} />
    </>
  );
}
