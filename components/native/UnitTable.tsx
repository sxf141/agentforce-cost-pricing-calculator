import { estimate, money, type ToolInput } from "../../lib/agentforce-cost";

// What one conversation and one resolution cost under each buying model,
// worked from the engine at a stated example workload (the official
// order-status-bot shape: 2 standard actions a conversation).
const EXAMPLE: ToolInput = {
  conversations: 1000, actions: 2, voice: 0, users: 0,
  includedCredits: 0, currency: "USD", buffer: false, discount: 0, contractRate: 500,
};

const ROWS = [
  { id: "flex", label: "Flex Credits", convNote: "at 2 standard actions" },
  { id: "conversation", label: "Per conversation", convNote: "flat" },
  { id: "resolution", label: "Per resolution", convNote: "billed on resolutions" },
  { id: "user", label: "Per user license", convNote: "depends on usage" },
] as const;

export default function UnitTable() {
  const e = estimate(EXAMPLE);
  const per = (id: string) => {
    const m = e.modes.find((r) => r.id === id);
    return m ? `$${(m.monthly / EXAMPLE.conversations).toFixed(2)}` : "—";
  };
  return (
    <div className="table-scroll unit-table">
      <table className="data">
        <thead>
          <tr>
            <th scope="col">Buying model</th>
            <th scope="col">Cost per conversation</th>
            <th scope="col">Cost per resolution</th>
          </tr>
        </thead>
        <tbody>
          {ROWS.map((r) => (
            <tr key={r.id}>
              <th scope="row">{r.label}</th>
              <td>
                {per(r.id)}
                {r.convNote ? <span className="unit-note"> {r.convNote}</span> : null}
              </td>
              <td>
                {r.id === "resolution"
                  ? "$2.00 flat"
                  : r.id === "conversation"
                    ? "1 conversation ≈ 1 resolution"
                    : r.id === "flex"
                      ? `${per("flex")} at the same actions`
                      : "depends on usage"}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
      <p className="small unit-caption">
        One conversation of the example workload (2 standard actions), divided out of each model&apos;s monthly figure at list rates.
      </p>
    </div>
  );
}
