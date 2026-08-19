"use client";

import { PipelineFunnel } from "./PipelineFunnel";
import { RadialGauge } from "./RadialGauge";
import type { PipelineStageSummary, RiskAccountRow } from "@/lib/types";

type DigestData = {
  generated_at: string;
  at_risk_accounts: RiskAccountRow[];
  pipeline_by_stage: PipelineStageSummary[];
  open_pipeline_value_eur: number;
  win_rate_pct: number;
  summary: string;
  recommendations: string[];
};

const fmtEur = (n: number) => n.toLocaleString("sk-SK", { maximumFractionDigits: 0 }) + " €";

export function DailyDigestView({ digest }: { digest: DigestData }) {
  return (
    <div className="agent-answer" style={{ marginTop: 14 }}>
      <div className="agent-answer-label">Denný digest</div>
      <p style={{ fontSize: 13.5, lineHeight: 1.6, marginTop: 0 }}>{digest.summary}</p>

      <div style={{ display: "flex", gap: 24, flexWrap: "wrap", alignItems: "center", margin: "10px 0 16px" }}>
        <RadialGauge
          pct={digest.win_rate_pct}
          color="#4a3aa7"
          caption={<><b>Win rate</b><br />pomer uzavretých vyhraných obchodov</>}
        />
        <div>
          <div className="stat-num" style={{ fontSize: 22, color: "var(--violet-ink)" }}>{fmtEur(digest.open_pipeline_value_eur)}</div>
          <div className="stat-label">otvorená pipeline</div>
        </div>
      </div>

      <div className="agent-answer-label" style={{ marginTop: 4 }}>Pipeline podľa štádia</div>
      <PipelineFunnel stages={digest.pipeline_by_stage} />

      <div className="agent-answer-label" style={{ marginTop: 10 }}>
        Rizikové účty ({digest.at_risk_accounts.length})
      </div>
      {digest.at_risk_accounts.length === 0 && (
        <div className="empty-note" style={{ marginBottom: 10 }}>Žiadny účet aktuálne nie je vyhodnotený ako rizikový.</div>
      )}
      {digest.at_risk_accounts.length > 0 && (
        <div className="risk-list" style={{ marginBottom: 14 }}>
          {digest.at_risk_accounts.map((a) => (
            <div className="risk-row" key={a.account_id}>
              <div>
                <div className="risk-company">{a.company_name}</div>
                <div className="risk-reason">{a.reason}</div>
              </div>
              <span className="badge badge-crit">{a.account_owner ?? "—"}</span>
            </div>
          ))}
        </div>
      )}

      {digest.recommendations.length > 0 && (
        <>
          <div className="agent-answer-label">Odporúčania</div>
          <ul style={{ margin: "0 0 4px", paddingLeft: 20 }}>
            {digest.recommendations.map((r, i) => (
              <li key={i} style={{ fontSize: 13.5, marginBottom: 4 }}>{r}</li>
            ))}
          </ul>
        </>
      )}
    </div>
  );
}
