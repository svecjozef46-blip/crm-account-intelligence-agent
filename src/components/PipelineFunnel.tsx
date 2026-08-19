"use client";

import type { PipelineStageSummary } from "@/lib/types";

// Poradie štádií je "ordinálne" (postupuje k uzavretiu) - preto sekvenčná modrá rampa
// (svetlejšia -> tmavšia so zvyšujúcou sa blízkosťou k uzavretiu), nie náhodné farby.
// Uzavreté obchody (Won/Lost) sú kategorický výsledok, nie súčasť postupnosti - preto
// dostávajú vyhradené stavové farby (zelená/červená), rovnako ako v celej appke.
const STAGE_COLOR: Record<string, string> = {
  Prospecting: "var(--seq-250)",
  Qualification: "var(--seq-400)",
  Proposal: "var(--seq-500)",
  Negotiation: "var(--seq-600)",
};

const fmtEur = (n: number) => n.toLocaleString("sk-SK", { maximumFractionDigits: 0 }) + " €";

export function PipelineFunnel({ stages }: { stages: PipelineStageSummary[] }) {
  if (!stages || stages.length === 0) return null;
  const max = Math.max(...stages.map((s) => s.value_eur), 1);

  return (
    <div className="funnel">
      {stages.map((s) => {
        const isWon = s.stage === "Closed Won";
        const isLost = s.stage === "Closed Lost";
        const width = Math.max(4, (s.value_eur / max) * 100);
        return (
          <div key={s.stage} className={`funnel-row${isWon ? " won" : ""}${isLost ? " lost" : ""}`}>
            <div className="funnel-label">{s.stage}</div>
            <div className="funnel-track">
              <div
                className="funnel-fill"
                style={{ width: `${width}%`, background: STAGE_COLOR[s.stage] }}
              />
            </div>
            <div className="funnel-count">
              {s.count} · {fmtEur(s.value_eur)}
            </div>
          </div>
        );
      })}
    </div>
  );
}
