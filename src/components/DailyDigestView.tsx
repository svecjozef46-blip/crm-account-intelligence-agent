"use client";

import Link from "next/link";
import { ShareBar } from "./ShareBar";
import type { DailyDigestData } from "@/lib/types";

const fmtEur = (n: number) => n.toLocaleString("sk-SK", { maximumFractionDigits: 0 }) + " €";

// Koľko riadkov digest reálne vypíše, kým odkáže na plný zoznam - inak by pri väčšom počte
// rizikových účtov s otvoreným obchodom (v tomto demo datasete pokojne 20+) digest opäť
// skĺzol do dlhého, neprehľadného zoznamu presne toho typu, čo mal nahradiť.
const TOP_RISK = 6;
const TOP_DEALS = 10;

// Digest zámerne NEDUPLIKUJE dashboard (ten už má KPI dlaždice, win-rate gauge, kanban
// pipeline aj kompletný zoznam rizikových účtov). Namiesto toho prináša dve konkrétnejšie,
// akčné informácie, ktoré na dashboarde nie sú: obchody uzatvárajúce sa v najbližšom
// týždni a rizikové účty, ktoré majú aj reálny obchodný dopad (otvorený obchod) - a aj tieto
// dva zoznamy zobrazuje len ako krátky, prioritizovaný výber (najvyššia hodnota/najbližší
// termín prvé), nie ako ďalší dlhý zoznam.
export function DailyDigestView({ digest }: { digest: DailyDigestData }) {
  const dealsShown = digest.deals_closing_soon.slice(0, TOP_DEALS);
  const dealsRest = digest.deals_closing_soon.length - dealsShown.length;
  const riskShown = digest.at_risk_with_open_deals.slice(0, TOP_RISK);
  const riskRest = digest.at_risk_with_open_deals.length - riskShown.length;

  const shareText = [
    `Denný digest - Account Intelligence Agent`,
    ``,
    digest.summary,
    ``,
    `Obchody na uzavretie do 7 dní (${digest.deals_closing_soon.length}, spolu ${fmtEur(digest.deals_closing_soon_value_eur)}):`,
    ...dealsShown.map(
      (d) => `- ${d.deal_name} (${d.company_name}) - ${fmtEur(d.value_eur)} - uzavretie ${d.expected_close_date}`
    ),
    dealsRest > 0 ? `... a ${dealsRest} ďalších (pozri appku)` : "",
    ``,
    `Top rizikové účty s otvoreným obchodom (${digest.at_risk_with_open_deals.length} spolu):`,
    ...riskShown.map(
      (a) => `- ${a.company_name} - ${a.reason} - otvorené obchody ${fmtEur(a.open_deal_value_eur)}`
    ),
    riskRest > 0 ? `... a ${riskRest} ďalších - kompletný zoznam na stránke Rizikové účty` : "",
    ``,
    digest.recommendations.length > 0 ? `Odporúčania:` : "",
    ...digest.recommendations.map((r) => `- ${r}`),
  ]
    .filter((l) => l !== "")
    .join("\n");

  return (
    <div className="agent-answer" style={{ marginTop: 14 }}>
      <div className="card-header-row" style={{ marginBottom: 4 }}>
        <div className="agent-answer-label" style={{ marginBottom: 0 }}>Denný digest</div>
      </div>
      <p style={{ fontSize: 13.5, lineHeight: 1.6, marginTop: 0 }}>{digest.summary}</p>
      <p className="muted" style={{ fontSize: 12, marginTop: -4 }}>
        Kompletný pipeline kanban a zoznam všetkých rizikových účtov nájdeš na{" "}
        <Link href="/" className="row-link">Dashboarde</Link> a stránke{" "}
        <Link href="/risk-accounts" className="row-link">Rizikové účty</Link> - digest ukazuje len to, čo treba riešiť najbližšie.
      </p>

      <div className="agent-answer-label" style={{ marginTop: 10 }}>
        Obchody na uzavretie do 7 dní ({digest.deals_closing_soon.length}
        {digest.deals_closing_soon.length > 0 ? `, spolu ${fmtEur(digest.deals_closing_soon_value_eur)}` : ""})
      </div>
      {digest.deals_closing_soon.length === 0 && (
        <div className="empty-note" style={{ marginBottom: 10 }}>
          V najbližších 7 dňoch sa neuzatvára žiadny otvorený obchod.
        </div>
      )}
      {digest.deals_closing_soon.length > 0 && (
        <>
          <table style={{ marginBottom: dealsRest > 0 ? 6 : 14 }}>
            <thead>
              <tr>
                <th>Obchod</th>
                <th>Účet</th>
                <th>Hodnota</th>
                <th>Uzavretie</th>
                <th>Vlastník</th>
              </tr>
            </thead>
            <tbody>
              {dealsShown.map((d) => (
                <tr key={d.deal_id}>
                  <td>{d.deal_name}</td>
                  <td><Link className="row-link" href={`/accounts/${d.account_id}`}>{d.company_name}</Link></td>
                  <td>{fmtEur(d.value_eur)}</td>
                  <td>{d.expected_close_date}</td>
                  <td>{d.account_owner ?? "—"}</td>
                </tr>
              ))}
            </tbody>
          </table>
          {dealsRest > 0 && (
            <p className="muted" style={{ fontSize: 12, marginTop: 0, marginBottom: 14 }}>+ {dealsRest} ďalších tento týždeň.</p>
          )}
        </>
      )}

      <div className="agent-answer-label">
        Top rizikové účty s otvoreným obchodom ({digest.at_risk_with_open_deals.length} spolu)
      </div>
      {digest.at_risk_with_open_deals.length === 0 && (
        <div className="empty-note" style={{ marginBottom: 10 }}>
          Žiadny rizikový účet aktuálne nemá otvorený obchod v pipeline.
        </div>
      )}
      {digest.at_risk_with_open_deals.length > 0 && (
        <div className="risk-list" style={{ marginBottom: 6 }}>
          {riskShown.map((a) => (
            <Link key={a.account_id} href={`/accounts/${a.account_id}`} style={{ textDecoration: "none", color: "inherit" }}>
              <div className="risk-row">
                <div>
                  <div className="risk-company">{a.company_name}</div>
                  <div className="risk-reason">{a.reason}</div>
                </div>
                <span className="badge badge-crit">{fmtEur(a.open_deal_value_eur)}</span>
              </div>
            </Link>
          ))}
        </div>
      )}
      {riskRest > 0 && (
        <p className="muted" style={{ fontSize: 12, marginTop: 0, marginBottom: 14 }}>
          + {riskRest} ďalších - kompletný zoznam na stránke{" "}
          <Link href="/risk-accounts" className="row-link">Rizikové účty</Link>.
        </p>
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

      <ShareBar
        subject="Account Intelligence Agent - denný digest"
        shareText={shareText}
        pdfEndpoint="/api/agent/daily-digest/pdf"
        pdfPayload={digest}
        pdfFilename="denny-digest.pdf"
      />
    </div>
  );
}
