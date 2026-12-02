# Site memory

<!-- site-memory/1 -->

What this site's agents (the engineer, its repairs, the designer and the maker) decided and learned, so a mistake fixed once stays fixed.
Every build, repair and design run reads it first. It is your file: edit, add or delete any line, and add sections of your own.
One line per entry: `- date · what — why: reason (from where)`.
An owner decision that relays your words reads `- date · intent — owner's words: "…" — examples, not rules: … — why: …`: your words kept verbatim, the intent in one sentence, and what you named only as an example.

## Owner decisions
_(none yet)_

## Never do
_(none yet)_

## Product decisions
- 2026-12-02 · Maker chose build: On / at 1440x900 the whole tool loop fits one screen: compress the hero/header and modes stack so inputs, result, adjust controls and Download CSV / Copy summar — why: The prior build fixed the real-use controls (dead inputs, timeout, CSV all pass now under real events), so the calculator works. What still blocks is built-page layout and facts, both owned by the frontend: the hero/modes stack pushes the r (from run_1ee5154b-e01-infra-qa)
- 2026-12-02 · Maker chose build: On / the calculator works in a real browser in Chromium and WebKit: each control keeps its DOM node across updates (no full re-render), checkboxes/currency/pres — why: QA blocked on real-use failures on /: every input change re-renders the form (checkboxes/select/preset buttons dead in Chromium and WebKit), runs never return (~278s), CSV export empty. These are built-page defects; the math itself passes ( (from run_442a0163-f3e-infra-qa)

## Open issues
- 2026-12-02 · QA's synthetic-event probe reports false "control dead / no effect" findings on /; the buffer checkbox and currency select work under real trusted events. Trust real-browser retests (click/type) over dispatched events be — why: Two QA rounds chased re-render/timeout and buffer findings that did not reproduce with real clicks (recompute 24,000→27,600 credits, $120→$138); the platform probe ignores them. (from run_1ee5154b-e01-infra-qa)

## Lessons
- 2026-12-02 · The / tool must keep inputs, result, adjust controls and export/share buttons within one 1440x900 screen: the hero/modes stack above the tool must stay compact and download/share sit beside or under the result, never a s — why: Blocked QA twice (tool loop 768px starting at 358px puts Download CSV / Copy link / Assumptions below the fold); check the fold again after any hero or modes change. (from run_1ee5154b-e01-infra-qa)
