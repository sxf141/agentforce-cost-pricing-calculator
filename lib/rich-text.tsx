// Inline copy links: approved copy carries [label](href) inside sentences
// (a rate's source, a policy section). Render them as real anchors.
import React, { type ReactNode } from "react";

const LINK = /(\[[^\]]+\]\([^)]+\))/g;

export function richText(text: string): ReactNode {
  return text.split(LINK).map((part, i) => {
    const m = /^\[([^\]]+)\]\(([^)]+)\)$/.exec(part);
    if (!m) return <React.Fragment key={i}>{part}</React.Fragment>;
    const [, label, href] = m;
    const external = /^https?:\/\//.test(href);
    if (external) {
      return (
        <a key={i} href={href} target="_blank" rel="noopener noreferrer">
          {label}
        </a>
      );
    }
    return <a key={i} href={href}>{label}</a>;
    });
}
