"use client";

import { useAgentStream } from "@/lib/useAgentStream";
import { ActivityLog } from "./ActivityLog";
import { DailyDigestView } from "./DailyDigestView";
import type { DailyDigestData } from "@/lib/types";

export function DailyDigestButton() {
  const { steps, running, structured, run } = useAgentStream("/api/agent/daily-digest");
  const digest = structured["submit_daily_digest"] as DailyDigestData | undefined;

  return (
    <div className="card">
      <div className="card-header-row">
        <h3>Denný digest</h3>
        <button className="btn btn-gold" disabled={running} onClick={() => run({})}>
          {running ? "Generujem..." : "Vygeneruj denný digest"}
        </button>
      </div>
      <p className="muted" style={{ marginTop: 0 }}>
        Agent zhrnie stav a navrhne odporúčania. Obchody uzatvárajúce sa do 7 dní a rizikové účty s otvoreným obchodom
        appka vždy dopočíta priamo z databázy - digest zámerne neopakuje to, čo už vidíš na dashboarde.
      </p>
      <ActivityLog steps={steps} running={running} />
      {digest && <DailyDigestView digest={digest} />}
    </div>
  );
}
