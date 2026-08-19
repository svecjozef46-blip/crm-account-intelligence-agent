"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { AskAgent } from "@/components/AskAgent";
import { DailyDigestButton } from "@/components/DailyDigestButton";
import { PipelineKanban } from "@/components/PipelineKanban";
import { RadialGauge } from "@/components/RadialGauge";
import { DonutChart } from "@/components/DonutChart";
import { CountUp } from "@/components/CountUp";
import type { Account, Deal, DashboardMetrics } from "@/lib/types";

const fmtEur = (n: number) => n.toLocaleString("sk-SK", { maximumFractionDigits: 0 }) + " €";

const RECENCY_COLOR: Record<string, string> = {
  "0-30": "#1baf7a",
  "31-60": "#fab219",
  "61-90": "#b8860b",
  "90+": "#d03b3b",
  none: "#8d8fa3",
};

export default function DashboardPage() {
  const [metrics, setMetrics] = useState<DashboardMetrics | null>(null);
  const [accounts, setAccounts] = useState<Account[] | null>(null);
  const [deals, setDeals] = useState<Deal[] | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    Promise.all([
      fetch("/api/dashboard-metrics").then((r) => r.json()),
      fetch("/api/accounts").then((r) => r.json()),
      fetch("/api/deals").then((r) => r.json()),
    ])
      .then(([m, a, d]) => {
        if (m?.error) return setError(m.error);
        if (a?.error) return setError(a.error);
        if (d?.error) return setError(d.error);
        setMetrics(m);
        setAccounts(a);
        setDeals(d);
      })
      .catch((e) => setError(String(e)));
  }, []);

  return (
    <div>
      <div className="hero-panel">
        <div className="hero-title">Account Intelligence Dashboard</div>
        <p className="hero-sub">
          Živý prehľad obchodnej pipeline a rizikových účtov nad CRM dátami fiktívnej firmy Meridian Business Solutions.
        </p>

        {metrics && (
          <div className="kpi-grid">
            <div className="kpi-card">
              <div className="kpi-num"><CountUp value={metrics.total_accounts} /></div>
              <div className="kpi-label">účtov spolu</div>
            </div>
            <div className="kpi-card">
              <div className="kpi-num"><CountUp value={metrics.active_accounts} /></div>
              <div className="kpi-label">aktívnych</div>
            </div>
            <div className="kpi-card accent">
              <div className="kpi-num"><CountUp value={metrics.at_risk_count} /></div>
              <div className="kpi-label">rizikových účtov</div>
            </div>
            <div className="kpi-card">
              <div className="kpi-num">{fmtEur(metrics.open_pipeline_value_eur)}</div>
              <div className="kpi-label">otvorená pipeline</div>
            </div>
            <div className="kpi-card">
              <div className="kpi-num">{fmtEur(metrics.closing_this_month_value_eur)}</div>
              <div className="kpi-label">uzatvára sa tento mesiac</div>
            </div>
          </div>
        )}
      </div>

      {error && (
        <div className="card" style={{ borderColor: "var(--crit-line)" }}>
          <strong style={{ color: "var(--crit-ink)" }}>Chyba pri načítaní dát:</strong> {error}
          <div className="muted" style={{ marginTop: 6 }}>
            Skontroluj .env súbor (SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY) a že tabuľky accounts/deals/notes existujú a majú dáta.
          </div>
        </div>
      )}

      {!error && metrics && (
        <div className="card">
          <div className="card-header-row">
            <h3 style={{ marginBottom: 0 }}>Win rate</h3>
          </div>
          <RadialGauge
            pct={metrics.win_rate_pct}
            color="#4a3aa7"
            caption={<><b>{metrics.win_rate_pct}%</b> uzavretých obchodov skončilo výhrou (Closed Won vs. Closed Lost).</>}
          />
        </div>
      )}

      {!error && (
        <div className="card">
          <div className="card-header-row">
            <h3 style={{ marginBottom: 0 }}>Pipeline podľa štádia (kanban)</h3>
          </div>
          {!deals && <p className="muted">Načítavam...</p>}
          {deals && accounts && <PipelineKanban deals={deals} accounts={accounts} />}
        </div>
      )}

      {!error && metrics && (
        <div className="card">
          <div className="card-header-row">
            <h3 style={{ marginBottom: 0 }}>Zapojenosť účtov podľa posledného kontaktu</h3>
          </div>
          <p className="muted" style={{ marginTop: 0 }}>
            Rozdelenie všetkých {metrics.total_accounts} účtov podľa toho, ako dávno bol posledný kontakt.
          </p>
          <DonutChart
            centerLabel={`${metrics.at_risk_count} rizikových`}
            segments={metrics.contact_recency.map((b) => ({
              label: b.label,
              value: b.count,
              color: RECENCY_COLOR[b.bucket] ?? "#8d8fa3",
            }))}
          />

          {metrics.at_risk_accounts.length > 0 && (
            <>
              <div className="card-header-row" style={{ marginTop: 20 }}>
                <h3 style={{ marginBottom: 0 }}>Najrizikovejšie účty</h3>
                <Link href="/risk-accounts" className="row-link" style={{ fontSize: 12.5 }}>
                  Zobraziť všetky rizikové účty ({metrics.at_risk_accounts.length}) &rarr;
                </Link>
              </div>
              <div>
                {metrics.at_risk_accounts.slice(0, 5).map((a) => (
                  <Link key={a.account_id} href={`/accounts/${a.account_id}`} style={{ textDecoration: "none", color: "inherit" }}>
                    <div className="risk-preview-row">
                      <div>
                        <span style={{ fontWeight: 600 }}>{a.company_name}</span>
                        <span className="muted" style={{ marginLeft: 8 }}>{a.reason}</span>
                      </div>
                      <span className="badge badge-crit">{a.account_owner ?? "—"}</span>
                    </div>
                  </Link>
                ))}
              </div>
            </>
          )}
        </div>
      )}

      <DailyDigestButton />

      <AskAgent />
    </div>
  );
}
