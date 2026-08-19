"use client";

import Link from "next/link";
import type { Deal, Account } from "@/lib/types";

const STAGES = ["Prospecting", "Qualification", "Proposal", "Negotiation", "Closed Won", "Closed Lost"];

const fmtEur = (n: number) =>
  n.toLocaleString("sk-SK", { maximumFractionDigits: 0 }) + " €";

/**
 * Interaktívny kanban pohľad na pipeline - obchody (deals) zoskupené podľa štádia,
 * s menom účtu a hodnotou. Zámerne iná grafika než tabuľkový/stĺpcový štýl Farma projektu.
 */
export function PipelineKanban({ deals, accounts }: { deals: Deal[]; accounts: Account[] }) {
  const accountName = new Map(accounts.map((a) => [a.account_id, a.company_name]));

  const byStage = new Map<string, Deal[]>();
  for (const s of STAGES) byStage.set(s, []);
  for (const d of deals) {
    if (!byStage.has(d.stage)) byStage.set(d.stage, []);
    byStage.get(d.stage)!.push(d);
  }

  return (
    <div className="kanban-board">
      {STAGES.filter((s) => byStage.has(s)).map((stage) => {
        const list = byStage.get(stage) ?? [];
        const isWon = stage === "Closed Won";
        const isLost = stage === "Closed Lost";
        return (
          <div key={stage} className={`kanban-col${isWon ? " won" : ""}${isLost ? " lost" : ""}`}>
            <div className="kanban-col-head">
              <span className="kanban-col-title">{stage}</span>
              <span className="kanban-col-count">{list.length}</span>
            </div>
            {list.map((d) => (
              <Link key={d.deal_id} href={`/accounts/${d.account_id}`} style={{ textDecoration: "none", color: "inherit" }}>
                <div className="deal-card">
                  <div className="deal-name">{d.deal_name}</div>
                  <div className="muted" style={{ fontSize: 11, marginBottom: 4 }}>{accountName.get(d.account_id) ?? d.account_id}</div>
                  <div className="deal-meta">
                    <span className="deal-value">{fmtEur(Number(d.value_eur))}</span>
                    <span>{d.expected_close_date ?? "—"}</span>
                  </div>
                </div>
              </Link>
            ))}
            {list.length === 0 && <div className="muted" style={{ fontSize: 11.5, padding: "4px 4px" }}>—</div>}
          </div>
        );
      })}
    </div>
  );
}
