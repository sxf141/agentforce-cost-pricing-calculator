import React from "react";
import { richText } from "../../lib/rich-text";
import Link from "next/link";
import type { ReactNode } from "react";
import { RATE_CHECKED_AT } from "../../lib/agentforce-cost";
import type { PageContent } from "../../lib/content";
import type { SiteConfig } from "../../lib/site-config";
import { SiteFrame } from "../site/SiteFrame";
import { uiStringsFor, type UiStrings } from "../../lib/ui-strings";

export function LegalBody({ content, intro }: { content: PageContent; intro?: ReactNode }) {
  const strings = uiStringsFor("en");
  const t = strings as unknown as Record<string, string>;
  return (
    <article id="main" className="wrap legal">
      <header className="page-head">
        <h1>{content.h1}</h1>
        <p className="lede">{content.description}</p>
      </header>
      <div className="legal-grid">
        {content.sections && content.sections.length > 4 && (
          <nav className="toc" aria-label={t.legalToc}>
            <p>{t.legalToc}</p>
            <ol>
              {content.sections.map((s) => <li key={s.id}><a href={"#" + s.id}>{s.title}</a></li>)}
            </ol>
          </nav>
        )}
        <div className="legal-body">
          {intro}
          {content.sections?.map((s) => (
            <section key={s.id} id={s.id} aria-labelledby={"h-" + s.id}>
              <h2 id={"h-" + s.id}>{s.title}</h2>
              <p>{richText(s.body)}</p>
              {s.items && <ul>{s.items.map((it) => <li key={it.title}><strong>{it.title}.</strong> {richText(it.body)}</li>)}</ul>}
              {s.table && <div className="table-scroll"><table className="data">{s.table.columns?.[0] && <thead><tr>{s.table.columns.map((c) => <th key={c}>{c}</th>)}</tr></thead>}<tbody>{s.table.rows.map((r, ri) => <tr key={ri}>{r.cells.map((c) => <td key={c}>{c}</td>)}</tr>)}</tbody></table></div>}
            </section>
          ))}
          {content.faq?.map((f) => (
            <details key={f.question} className="faq-item"><summary>{f.question}</summary><p>{richText(f.answer)}</p></details>
          ))}
        </div>
      </div>
      <p className="legal-updated small"><time dateTime={RATE_CHECKED_AT}>{t.legalUpdated.replace("{date}", RATE_CHECKED_AT)}</time></p>
      <p className="legal-foot"><Link href="/">{content.ctas?.[0]?.label ?? "Back to the calculator"}</Link></p>
    </article>
  );
}

export default function DisclaimerPage({ content }: { content: PageContent }) {
  return <LegalBody content={content} />;
}
