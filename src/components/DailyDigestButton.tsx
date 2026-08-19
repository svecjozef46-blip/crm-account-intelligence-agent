"use client";

import { useState } from "react";
import { useAgentStream } from "@/lib/useAgentStream";
import { ActivityLog } from "./ActivityLog";
import { DailyDigestView } from "./DailyDigestView";
import type { DailyDigestData } from "@/lib/types";

export function DailyDigestButton() {
  const [dismissed, setDismissed] = useState(false);
  const { steps, running, structured, run } = useAgentStream("/api/agent/daily-digest");
  const digest = structured["submit_daily_digest"] as DailyDigestData | undefined;
  const hasOutput = !dismissed && (steps.length > 0 || running);

  return (
    <div className="card">
      <div className="card-header-row">
        <h3>Denný digest</h3>
        <button
          className="btn btn-gold"
          disabled={running}
          onClick={() => {
            setDismissed(false);
            run({});
          }}
        >
          {running ? "Generujem..." : "Vygeneruj denný digest"}
        </button>
      </div>
      <p className="muted" style={{ marginTop: 0 }}>
        Agent zhrnie stav a navrhne odporúčania. Obchody uzatvárajúce sa do 7 dní a rizikové účty s otvoreným obchodom
        appka vždy dopočíta priamo z databázy - digest zámerne neopakuje to, čo už vidíš na dashboarde.
      </p>

      {hasOutput && (
        <>
          <div className="output-close-row">
            <button
              type="button"
              className="btn btn-secondary btn-close-output"
              onClick={() => setDismissed(true)}
            >
              ✕ Zavrieť výstup
            </button>
          </div>

          <ActivityLog steps={steps} running={running} />
          {digest && <DailyDigestView digest={digest} />}
        </>
      )}
    </div>
  );
}
