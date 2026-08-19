"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { AccountStatusBadge, RiskBadge } from "@/components/Badges";
import type { Account, RiskAccountRow } from "@/lib/types";

export default function AccountsPage() {
  const [accounts, setAccounts] = useState<Account[] | null>(null);
  const [riskIds, setRiskIds] = useState<Set<string>>(new Set());
  const [error, setError] = useState<string | null>(null);
  const [industryFilter, setIndustryFilter] = useState("");
  const [statusFilter, setStatusFilter] = useState("");

  useEffect(() => {
    Promise.all([
      fetch("/api/accounts").then((r) => r.json()),
      fetch("/api/dashboard-metrics").then((r) => r.json()),
    ])
      .then(([a, m]) => {
        if (a?.error) return setError(a.error);
        setAccounts(a);
        if (!m?.error) {
          setRiskIds(new Set((m.at_risk_accounts as RiskAccountRow[]).map((r) => r.account_id)));
        }
      })
      .catch((e) => setError(String(e)));
  }, []);

  const industries = useMemo(
    () => Array.from(new Set((accounts ?? []).map((a) => a.industry).filter(Boolean))) as string[],
    [accounts]
  );
  const statuses = useMemo(
    () => Array.from(new Set((accounts ?? []).map((a) => a.account_status).filter(Boolean))) as string[],
    [accounts]
  );

  const filtered = (accounts ?? []).filter(
    (a) =>
      (!industryFilter || a.industry === industryFilter) &&
      (!statusFilter || a.account_status === statusFilter)
  );

  return (
    <div>
      <h1>Účty</h1>
      <p className="muted" style={{ marginBottom: 18 }}>
        Zoznam všetkých účtov (accounts) v CRM databáze, s rizikovým príznakom vypočítaným nezávisle appkou.
      </p>

      {error && (
        <div className="card" style={{ borderColor: "var(--crit-line)" }}>
          <strong style={{ color: "var(--crit-ink)" }}>Chyba pri načítaní dát:</strong> {error}
        </div>
      )}

      {!error && (
        <div className="card">
          <div className="filters">
            <select value={industryFilter} onChange={(e) => setIndustryFilter(e.target.value)}>
              <option value="">Všetky odvetvia</option>
              {industries.map((i) => (
                <option key={i} value={i}>{i}</option>
              ))}
            </select>
            <select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)}>
              <option value="">Všetky statusy</option>
              {statuses.map((s) => (
                <option key={s} value={s}>{s}</option>
              ))}
            </select>
          </div>

          {!accounts && <p className="muted">Načítavam...</p>}

          {accounts && (
            <table>
              <thead>
                <tr>
                  <th>Firma</th>
                  <th>Odvetvie</th>
                  <th>Vlastník účtu</th>
                  <th>Región</th>
                  <th>Posledný kontakt</th>
                  <th>Status</th>
                  <th></th>
                </tr>
              </thead>
              <tbody>
                {filtered.map((a) => (
                  <tr key={a.account_id}>
                    <td>
                      <Link className="row-link" href={`/accounts/${a.account_id}`}>{a.company_name}</Link>
                    </td>
                    <td>{a.industry}</td>
                    <td>{a.account_owner}</td>
                    <td>{a.region}</td>
                    <td>{a.last_contact_date}</td>
                    <td>
                      <AccountStatusBadge status={a.account_status} /> <RiskBadge atRisk={riskIds.has(a.account_id)} />
                    </td>
                    <td></td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      )}
    </div>
  );
}
