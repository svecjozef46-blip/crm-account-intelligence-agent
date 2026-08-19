"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import type { DashboardMetrics, RiskAccountRow } from "@/lib/types";

type SortKey = "days" | "company" | "owner";

export default function RiskAccountsPage() {
  const [metrics, setMetrics] = useState<DashboardMetrics | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [ownerFilter, setOwnerFilter] = useState("");
  const [sortKey, setSortKey] = useState<SortKey>("days");

  useEffect(() => {
    fetch("/api/dashboard-metrics")
      .then((r) => r.json())
      .then((m) => {
        if (m?.error) setError(m.error);
        else setMetrics(m);
      })
      .catch((e) => setError(String(e)));
  }, []);

  const owners = useMemo(
    () => Array.from(new Set((metrics?.at_risk_accounts ?? []).map((a) => a.account_owner).filter(Boolean))) as string[],
    [metrics]
  );

  const rows = useMemo(() => {
    let list = metrics?.at_risk_accounts ?? [];
    if (ownerFilter) list = list.filter((a) => a.account_owner === ownerFilter);
    const sorted = [...list];
    if (sortKey === "days") sorted.sort((a, b) => (b.days_since_contact ?? 0) - (a.days_since_contact ?? 0));
    if (sortKey === "company") sorted.sort((a, b) => a.company_name.localeCompare(b.company_name));
    if (sortKey === "owner") sorted.sort((a, b) => (a.account_owner ?? "").localeCompare(b.account_owner ?? ""));
    return sorted;
  }, [metrics, ownerFilter, sortKey]);

  return (
    <div className="risk-table-page">
      <Link href="/" className="muted" style={{ textDecoration: "none" }}>&larr; Späť na dashboard</Link>

      <h1 style={{ marginTop: 12 }}>Rizikové účty</h1>
      <p className="muted" style={{ marginBottom: 18 }}>
        Účty s posledným kontaktom viac ako 30 dní dozadu, alebo s negatívnym tónom najnovšej poznámky. Zoznam appka
        dopočítava priamo z databázy, nezávisle od AI modelu.
      </p>

      {error && (
        <div className="card" style={{ borderColor: "var(--crit-line)" }}>
          <strong style={{ color: "var(--crit-ink)" }}>Chyba pri načítaní dát:</strong> {error}
        </div>
      )}

      {!error && (
        <div className="card">
          <div className="filters">
            <select value={ownerFilter} onChange={(e) => setOwnerFilter(e.target.value)}>
              <option value="">Všetci vlastníci účtu</option>
              {owners.map((o) => (
                <option key={o} value={o}>{o}</option>
              ))}
            </select>
            <select value={sortKey} onChange={(e) => setSortKey(e.target.value as SortKey)}>
              <option value="days">Zoradiť: najdlhšie bez kontaktu</option>
              <option value="company">Zoradiť: podľa názvu firmy</option>
              <option value="owner">Zoradiť: podľa vlastníka účtu</option>
            </select>
          </div>

          {!metrics && <p className="muted">Načítavam...</p>}

          {metrics && rows.length === 0 && <div className="empty-note">Žiadny účet nezodpovedá filtru.</div>}

          {metrics && rows.length > 0 && (
            <table>
              <thead>
                <tr>
                  <th>Firma</th>
                  <th>Vlastník účtu</th>
                  <th>Dní od kontaktu</th>
                  <th>Negatívnych poznámok</th>
                  <th>Dôvod</th>
                </tr>
              </thead>
              <tbody>
                {rows.map((a: RiskAccountRow) => (
                  <tr key={a.account_id}>
                    <td><Link className="row-link" href={`/accounts/${a.account_id}`}>{a.company_name}</Link></td>
                    <td>{a.account_owner ?? "—"}</td>
                    <td>{a.days_since_contact ?? "—"}</td>
                    <td>{a.negative_notes}</td>
                    <td className="reason-cell">{a.reason}</td>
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
