"use client";

import { useState, type FormEvent } from "react";
import type { PageContent } from "../../lib/content";
import { uiStringsFor, type UiStrings } from "../../lib/ui-strings";
import { richText } from "../../lib/rich-text";
import type { SiteConfig } from "../../lib/site-config";
import { SiteFrame } from "../site/SiteFrame";

export default function ContactPage({ content, config }: { content: PageContent; config: SiteConfig }) {
  const strings = uiStringsFor("en");
  const t = strings as unknown as Record<string, string>;
  const [status, setStatus] = useState("");
  const [busy, setBusy] = useState(false);
  const submit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const data = new FormData(e.currentTarget);
    setBusy(true);
    setStatus(t.contactSending);
    try {
      const res = await fetch("/api/_site/contact", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ email: data.get("email"), message: data.get("message"), page: "/contact/" }) });
      const j = await res.json().catch(() => ({}));
      if (res.ok) { setStatus(t.contactSaved); (e.target as HTMLFormElement).reset(); }
      else setStatus(j?.error === "rate_limited" ? t.contactLimited : t.contactFailed);
    } catch { setStatus(t.contactFailed); }
    setBusy(false);
  };
  return (
    <SiteFrame config={config}>
    <main id="main" className="wrap contact">
      <header className="page-head">
        <h1>{content.h1}</h1>
        <p className="lede">{content.description}</p>
      </header>
      <div className="contact-grid">
        <form data-shipsite-contact onSubmit={submit}>
          <div className="field">
            <label htmlFor="contact-name">{t.contactName}</label>
            <input id="contact-name" name="name" autoComplete="name" />
          </div>
          <div className="field">
            <label htmlFor="contact-email">{t.contactEmail}</label>
            <input id="contact-email" type="email" name="email" required autoComplete="email" />
          </div>
          <div className="field">
            <label htmlFor="contact-message">{t.contactMessage}</label>
            <textarea id="contact-message" name="message" rows={7} required />
          </div>
          <button className="btn btn-primary" type="submit" aria-busy={busy}>{busy ? t.contactSending : t.contactSend}</button>
          <p data-shipsite-status role="status" aria-live="polite">{status}</p>
        </form>
        <aside className="contact-aside">
          {content.sections?.map((s) => (
            <section key={s.id} id={s.id} aria-labelledby={"c-" + s.id}>
              <h2 id={"c-" + s.id}>{s.title}</h2>
              <p>{richText(s.body)}</p>
              {s.items && <ul>{s.items.map((it) => <li key={it.title}><strong className="contact-item-title">{it.title}</strong> {richText(it.body)}</li>)}</ul>}
            </section>
          ))}
        </aside>
      </div>
    </main>
    </SiteFrame>
  );
}
