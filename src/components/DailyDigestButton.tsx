"use client";

import { useAgentStream } from "@/lib/useAgentStream";
import { ActivityLog } from "./ActivityLog";
import { DailyDigestView } from "./DailyDigestView";

export function DailyDigestButton() {
  const { steps, running, structured, run } = useAgentStream("/api/agent/daily-digest");
  const digest = structured["submit_daily_digest"] as any | undefined;

  return (
    <div className="card">
      <div className="card-header-row">
        <h3>Denný digest</h3>
        <button className="btn btn-gold" disabled={running} onClick={() => run({})}>
          {running ? "Generujem..." : "Vygeneruj denný digest"}
        </button>
      </div>
      <p className="muted" style={{ marginTop: 0 }}>
        Agent prejde všetky účty a obchody, zhrnie stav a navrhne odporúčania. Zoznam rizikových účtov a pipeline čísla appka vždy dopočíta priamo z databázy.
      </p>
      <ActivityLog steps={steps} running={running} />
      {digest && <DailyDigestView digest={digest} />}
    </div>
  );
}
