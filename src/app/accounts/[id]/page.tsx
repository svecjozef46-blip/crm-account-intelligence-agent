"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { AccountStatusBadge, StageBadge, SentimentBadge } from "@/components/Badges";
import { ActivityLog } from "@/components/ActivityLog";
import { AgentAnswer } from "@/components/AgentAnswer";
import { useAgentStream } from "@/lib/useAgentStream";
import type { Account, AiInsight, Contact, Deal, Note } from "@/lib/types";

type AccountDetailData = {
  account: Account;
  contacts: Contact[];
  deals: Deal[];
  notes: Note[];
  insights: AiInsight[];
};

const fmtEur = (n: number) => Number(n).toLocaleString("sk-SK", { maximumFractionDigits: 0 }) + " €";

export default function AccountDetailPage({ params }: { params: { id: string } }) {
  const [data, setData] = useState<AccountDetailData | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [briefDismissed, setBriefDismissed] = useState(false);
  const [emailDismissed, setEmailDismissed] = useState(false);

  const brief = useAgentStream("/api/agent/ai-brief");
  const email = useAgentStream("/api/agent/followup-email");
  const briefHasOutput = !briefDismissed && (brief.steps.length > 0 || brief.running);
  const emailHasOutput = !emailDismissed && (email.steps.length > 0 || email.running);

  useEffect(() => {
    fetch(`/api/accounts/${params.id}`)
      .then((r) => r.json())
      .then((d) => {
        if (d?.error) setError(d.error);
        else setData(d);
      })
      .catch((e) => setError(String(e)));
  }, [params.id]);

  if (error) {
    return (
      <div className="card" style={{ borderColor: "var(--crit-line)" }}>
        <strong style={{ color: "var(--crit-ink)" }}>Chyba:</strong> {error}
      </div>
    );
  }

  if (!data) return <p className="muted">Načítavam...</p>;

  const { account, contacts, deals, notes, insights } = data;
  const openPipeline = deals
    .filter((d) => !["Closed Won", "Closed Lost"].includes(d.stage))
    .reduce((sum, d) => sum + Number(d.value_eur), 0);

  return (
    <div>
      <Link href="/accounts" className="muted" style={{ textDecoration: "none" }}>&larr; Späť na účty</Link>

      <div className="card" style={{ marginTop: 12 }}>
        <div className="card-header-row">
          <h1 style={{ margin: 0 }}>{account.company_name}</h1>
          <div className="btn-row">
            <button
              className="btn btn-primary"
              disabled={brief.running}
              onClick={() => {
                setBriefDismissed(false);
                brief.run({ account_id: account.account_id });
              }}
            >
              {brief.running ? "Pripravujem..." : "AI Brief"}
            </button>
            <button
              className="btn btn-gold"
              disabled={email.running}
              onClick={() => {
                setEmailDismissed(false);
                email.run({ account_id: account.account_id });
              }}
            >
              {email.running ? "Navrhujem..." : "Navrhni follow-up e-mail"}
            </button>
          </div>
        </div>

        <div className="detail-grid" style={{ marginTop: 12 }}>
          <div className="detail-item"><div className="label">Odvetvie</div><div className="value">{account.industry}</div></div>
          <div className="detail-item"><div className="label">Vlastník účtu</div><div className="value">{account.account_owner}</div></div>
          <div className="detail-item"><div className="label">Región</div><div className="value">{account.region}</div></div>
          <div className="detail-item"><div className="label">Status</div><div className="value"><AccountStatusBadge status={account.account_status} /></div></div>
          <div className="detail-item"><div className="label">Posledný kontakt</div><div className="value">{account.last_contact_date}</div></div>
          <div className="detail-item"><div className="label">Otvorená pipeline</div><div className="value">{fmtEur(openPipeline)}</div></div>
        </div>

        {briefHasOutput && (
          <>
            <div className="output-close-row">
              <button type="button" className="btn btn-secondary btn-close-output" onClick={() => setBriefDismissed(true)}>
                ✕ Zavrieť výstup
              </button>
            </div>
            <ActivityLog steps={brief.steps} running={brief.running} />
            {brief.finalText && <AgentAnswer label="AI Brief" text={brief.finalText} />}
          </>
        )}
        {emailHasOutput && (
          <>
            <div className="output-close-row">
              <button type="button" className="btn btn-secondary btn-close-output" onClick={() => setEmailDismissed(true)}>
                ✕ Zavrieť výstup
              </button>
            </div>
            <ActivityLog steps={email.steps} running={email.running} />
            {email.finalText && <AgentAnswer label="Návrh follow-up e-mailu" text={email.finalText} />}
          </>
        )}
      </div>

      <div className="card">
        <h3>Kontakty ({contacts.length})</h3>
        {contacts.length === 0 && <div className="empty-note">Pre tento účet zatiaľ nie sú žiadne kontakty.</div>}
        {contacts.length > 0 && (
          <table>
            <thead>
              <tr><th>Meno</th><th>Pozícia</th><th>E-mail</th><th>Telefón</th></tr>
            </thead>
            <tbody>
              {contacts.map((c) => (
                <tr key={c.contact_id}>
                  <td>{c.full_name}</td>
                  <td>{c.job_title}</td>
                  <td>{c.email}</td>
                  <td>{c.phone}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>

      <div className="card">
        <h3>Obchody ({deals.length})</h3>
        {deals.length === 0 && <div className="empty-note">Pre tento účet zatiaľ nie sú žiadne obchody.</div>}
        {deals.length > 0 && (
          <table>
            <thead>
              <tr><th>Obchod</th><th>Štádium</th><th>Hodnota</th><th>Očakávané uzavretie</th><th>Pravdepodobnosť</th></tr>
            </thead>
            <tbody>
              {deals.map((d) => (
                <tr key={d.deal_id}>
                  <td>{d.deal_name}</td>
                  <td><StageBadge stage={d.stage} /></td>
                  <td>{fmtEur(d.value_eur)}</td>
                  <td>{d.expected_close_date}</td>
                  <td>{d.probability_pct}%</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>

      <div className="card">
        <h3>Poznámky ({notes.length})</h3>
        {notes.length === 0 && <div className="empty-note">Pre tento účet zatiaľ nie sú žiadne poznámky.</div>}
        {notes.length > 0 && (
          <table>
            <thead>
              <tr><th>Dátum</th><th>Autor</th><th>Poznámka</th><th>Tón</th></tr>
            </thead>
            <tbody>
              {notes.map((n) => (
                <tr key={n.note_id}>
                  <td>{n.note_date}</td>
                  <td>{n.author}</td>
                  <td style={{ maxWidth: 340 }}>{n.note_text}</td>
                  <td><SentimentBadge sentiment={n.sentiment} /></td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>

      {insights.length > 0 && (
        <div className="card">
          <h3>História AI analýz</h3>
          {insights.map((ins) => (
            <div key={ins.id} style={{ marginBottom: 10 }}>
              <AgentAnswer
                label={`${ins.insight_type} · ${new Date(ins.created_at).toLocaleString("sk-SK")}`}
                text={ins.content}
              />
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
