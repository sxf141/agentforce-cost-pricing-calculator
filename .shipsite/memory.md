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
- 2026-12-03 · Maker chose draw: Redesign the estimator's controls on the tool/home page so they can never collapse to a zero hit area: build the pack selection, currency and buffer controls fr — why: The tool's interactivity has been "fixed" by build three times (runs 442a0163, 1ee5154b, 08145a62) and the same controls fail again in a fresh-page replay on the latest version, 8 findings across Chromium and WebKit. The evidence shows the (from run_d3765682-4c2)
- 2026-12-03 · Maker chose build: On /, the flat-price-wins acceptance sample passes all three contains assertions: (1) output includes $3,000 (already true); (2) the recommendation line and win — why: QA blocked 2/2 on the flat-price-wins sample expecting "$3,000", "Cheaper at this volume: Conversations" and "$30,000"; live check shows the first is present, so the blocker is the label string and the absent $150 add-on pricing path, both (from run_08145a62-101)
- 2026-12-02 · Maker chose build: On /, the flat-price-wins acceptance sample ranks the per-conversation flat price as the winner and prints its $3,000 result (the sample's conversations/actions — why: The prior repairs fixed the real-use controls and the fold; what still blocks is a real acceptance failure (flat-price-wins sample outputs the wrong verdict, reproduced 2/2 visits), the jtbd-e2e session-staleness repeat (fixed once, one new (from run_1ee907ed-1ca-infra-qa)
- 2026-12-02 · Maker chose build: On / at 1440x900 the whole tool loop fits one screen: compress the hero/header and modes stack so inputs, result, adjust controls and Download CSV / Copy summar — why: The prior build fixed the real-use controls (dead inputs, timeout, CSV all pass now under real events), so the calculator works. What still blocks is built-page layout and facts, both owned by the frontend: the hero/modes stack pushes the r (from run_1ee5154b-e01-infra-qa)
- 2026-12-02 · Maker chose build: On / the calculator works in a real browser in Chromium and WebKit: each control keeps its DOM node across updates (no full re-render), checkboxes/currency/pres — why: QA blocked on real-use failures on /: every input change re-renders the form (checkboxes/select/preset buttons dead in Chromium and WebKit), runs never return (~278s), CSV export empty. These are built-page defects; the math itself passes ( (from run_442a0163-f3e-infra-qa)

## Open issues
- 2026-12-06 · QA keeps finding: route-1:jtbd-e2e-failed:tool-spec:agentforce-cost-estimator:sample:flat-price-wins:acceptance_failed:agentforce-cost-estimator:flat-price-wins: contains: expected output to include $3,000; saw: Cheaper  — why: it blocked 4 QA rounds; fix its cause, and check an earlier fix did not bring it back [seen 4×] (from run_f61d5f9a-6b3-infra-qa)
- 2026-12-03 · QA keeps finding: jtbd-e2e:no-tool-route-completed-a-real-browser-action — why: it blocked 4 QA rounds; fix its cause, and check an earlier fix did not bring it back [seen 4×] (from run_d3765682-4c2)
- 2026-12-03 · QA keeps finding [page.home.job]: /: The home page fails its job: the visitor cannot reliably use the calculator's controls or take the result away, because the form re-renders on every change and the CSV export yields a — why: it blocked 2 QA rounds; fix its cause, and check an earlier fix did not bring it back [seen 2×] (from run_d3765682-4c2)
- 2026-12-03 · QA keeps finding: real-use-control:agentforce-cost-estimator:salesforce-pricing-page-flex-credits: clicking it left it false (the page answered 0 s after the change), in Chromium — why: it blocked 3 QA rounds; fix its cause, and check an earlier fix did not bring it back [seen 4×] (from run_d3765682-4c2)
- 2026-12-03 · QA keeps finding: real-use-control:agentforce-cost-estimator:currency: choosing "EUR" left it at "USD" (the page answered 0 s after the change), in Chromium — why: it blocked 3 QA rounds; fix its cause, and check an earlier fix did not bring it back [seen 3×] (from run_d3765682-4c2)
- 2026-12-03 · flat-price-wins acceptance sample: ranking math is NOT the cause — the tool ranks correctly (1000×30 → per-conversation $2,000 cheapest, Flex $3,000 printed). Real failures: (1) mode named "Per conversation" where the sp — why: Live reproduction on the preview ver with hash c=1000&a=30&u=200 confirmed the label and missing $30,000; two QA rounds were spent chasing ranking order that was correct. [replaces m2u5l2] (from run_08145a62-101)
- 2026-12-02 · QA's synthetic-event probe reports false "control dead / no effect" findings on /; the buffer checkbox and currency select work under real trusted events. Trust real-browser retests (click/type) over dispatched events be — why: Two QA rounds chased re-render/timeout and buffer findings that did not reproduce with real clicks (recompute 24,000→27,600 credits, $120→$138); the platform probe ignores them. (from run_1ee5154b-e01-infra-qa)

## Lessons
- 2026-12-07 · 下拉框的箭头不接管点击；真正的选择框填满可见字段，保留至少44像素命中高度。 — why: 点包、货币、缓冲控制曾在重新打开页面时出现零面积，单看选中样式无法证明可操作。 (from run_8743a811-3ee-design)
- 2026-12-06 · For the flat-price-wins replay, carry the published input values in type.text as strings and check the fields before checking the prices. — why: An earlier replay entered empty strings and got zero; fresh-page QA confirmed 1000 conversations, 30 actions and 200 users without calculator changes. (from run_957e1850-67f)
- 2026-12-06 · Keep each estimator input’s native default separate from its live scenario value. — why: When live edits redefined the defaults, flat-price-wins inherited four voice actions from voice-only. Restoring stable defaults made QA’s consecutive scenarios pass without changing prices. (from run_d8017e86-b6f)
- 2026-12-03 · The estimator's pack chips, currency select and buffer checkbox kept failing real clicks (0×0 bounding boxes, "element is not visible") across four QA rounds even after three build repairs — build patches do not hold. De — why: DOM .click() worked (handlers fine) but real clicks failed in Chromium and WebKit; the custom control markup/CSS was the cause, so the fix moved from build to draw (run_d3765682-4c2 decision, 2026-12-03). (from run_d3765682-4c2)
- 2026-12-02 · The / tool must keep inputs, result, adjust controls and export/share buttons within one 1440x900 screen: the hero/modes stack above the tool must stay compact and download/share sit beside or under the result, never a s — why: Blocked QA twice (tool loop 768px starting at 358px puts Download CSV / Copy link / Assumptions below the fold); check the fold again after any hero or modes change. (from run_1ee5154b-e01-infra-qa)
