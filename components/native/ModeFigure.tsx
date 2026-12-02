import { estimate, MODES, money, type ToolInput } from "../../lib/agentforce-cost";

// A figure drawn from the engine's own estimate for one workload: the same
// usage priced under each of the three buying models, the cheapest ticked.
export default function ModeFigure({ input, caption }: { input: ToolInput; caption: string }) {
  const est = estimate(input);
  const rows = est.modes.map((m) => ({ id: m.id, label: MODES.find((x) => x.id === m.id)?.label ?? m.id, monthly: m.monthly }));
  const max = Math.max(...rows.map((r) => r.monthly), 1);
  const W = 640;
  const rowH = 56;
  const H = rows.length * rowH + 8;
  const labelW = 170;
  const valueW = 96;
  const barW = W - labelW - valueW - 16;
  return (
    <figure className="mode-figure">
      <svg viewBox={`0 0 ${W} ${H}`} width="100%" role="img" aria-label={caption}>
        {rows.map((r, i) => {
          const y = i * rowH + 12;
          const w = Math.max(6, (r.monthly / max) * barW);
          const cheapest = r.id === est.cheapest;
          return (
            <g key={r.id}>
              <text x={0} y={y + 22} className="mf-label">{r.label}</text>
              <rect x={labelW} y={y} width={w} height={32} rx={6} className={cheapest ? "mf-bar mf-bar-best" : "mf-bar"} />
              <text x={labelW + w + 10} y={y + 22} className="mf-value">{money(r.monthly, "USD")}</text>
              {cheapest && <rect x={labelW + 6} y={y + 8} width={14} height={16} rx={3} className="mf-mark" />}
            </g>
          );
        })}
      </svg>
      <figcaption>{caption}</figcaption>
    </figure>
  );
}
