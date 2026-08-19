import { Document, Page, View, Text, StyleSheet } from "@react-pdf/renderer";
import { ensurePdfFontsRegistered } from "./pdfFonts";
import type { DailyDigestData } from "./types";

ensurePdfFontsRegistered();

const VIOLET = "#4a3aa7";
const VIOLET_INK = "#3a2c85";
const INK = "#1c2430";
const INK_SECONDARY = "#535d6b";
const BORDER = "#e3e6eb";
const WARN = "#8A5B00";
const WARN_BG = "#FFF6E0";
const CRIT = "#A3271E";

const styles = StyleSheet.create({
  page: { padding: 32, fontSize: 10, fontFamily: "NotoSans", color: INK },
  header: { backgroundColor: VIOLET, padding: 18, borderRadius: 6, marginBottom: 16 },
  headerTitle: { color: "#ffffff", fontSize: 16, fontWeight: 700, marginBottom: 4 },
  headerSub: { color: "#e3ddfa", fontSize: 9 },
  demoBanner: {
    backgroundColor: WARN_BG, borderWidth: 1, borderColor: "#f2ddab", borderRadius: 4,
    padding: 8, marginBottom: 14, fontSize: 8.5, color: WARN,
  },
  summaryBox: { backgroundColor: "#f6f7f9", borderRadius: 6, padding: 10, marginBottom: 16 },
  summaryText: { fontSize: 10.5, lineHeight: 1.55 },
  sectionTitle: { fontSize: 11, fontWeight: 700, color: VIOLET_INK, marginBottom: 8, marginTop: 10 },
  statRow: { flexDirection: "row", gap: 10, marginBottom: 6 },
  statBox: { flex: 1, borderWidth: 1, borderColor: BORDER, borderRadius: 6, padding: 10 },
  statNum: { fontSize: 16, fontWeight: 700, marginBottom: 2, color: VIOLET_INK },
  statLabel: { fontSize: 8, color: INK_SECONDARY },
  table: { borderWidth: 1, borderColor: BORDER, borderRadius: 4, marginBottom: 14 },
  tableHeaderRow: { flexDirection: "row", backgroundColor: VIOLET },
  tableRow: { flexDirection: "row", borderTopWidth: 1, borderTopColor: BORDER },
  th: { padding: 6, fontSize: 8, color: "#ffffff", fontWeight: 700 },
  td: { padding: 6, fontSize: 8.5 },
  colDeal: { width: "30%" },
  colAccount: { width: "26%" },
  colValue: { width: "16%" },
  colDate: { width: "16%" },
  colOwner: { width: "12%" },
  colAccountWide: { width: "38%" },
  colReason: { width: "34%" },
  colDealsValue: { width: "16%" },
  colDealsCount: { width: "12%" },
  critText: { color: CRIT, fontWeight: 700 },
  recItem: { flexDirection: "row", marginBottom: 5 },
  recBullet: { width: 10, fontSize: 9, color: VIOLET_INK },
  recText: { flex: 1, fontSize: 9.5, lineHeight: 1.4 },
  // Poznámka: bez fontStyle "italic" - registrovaný je len normálny (400) a tučný (700) rez
  // Noto Sans (pozri pdfFonts.ts), react-pdf by pri chýbajúcom kurzívnom reze vyhodil chybu.
  emptyNote: { fontSize: 9, color: INK_SECONDARY, marginBottom: 10 },
  footer: { marginTop: 16, paddingTop: 10, borderTopWidth: 1, borderTopColor: BORDER, fontSize: 7.5, color: INK_SECONDARY, lineHeight: 1.5 },
});

// Rovnaký princíp ako v DailyDigestView - digest zámerne nezobrazuje kompletné zoznamy
// (tie by len duplikovali dashboard appky), len krátky prioritizovaný výber s poznámkou,
// koľko ďalších záznamov appka má.
const TOP_RISK = 6;
const TOP_DEALS = 10;

export function DailyDigestPdfDocument({ digest }: { digest: DailyDigestData }) {
  const generatedDate = new Date(digest.generated_at).toLocaleString("sk-SK");
  const dealsShown = digest.deals_closing_soon.slice(0, TOP_DEALS);
  const dealsRest = digest.deals_closing_soon.length - dealsShown.length;
  const riskShown = digest.at_risk_with_open_deals.slice(0, TOP_RISK);
  const riskRest = digest.at_risk_with_open_deals.length - riskShown.length;

  return (
    <Document>
      <Page size="A4" style={styles.page}>
        <View style={styles.header}>
          <Text style={styles.headerTitle}>Account Intelligence Agent</Text>
          <Text style={styles.headerSub}>Denný digest · vygenerované {generatedDate}</Text>
        </View>

        <Text style={styles.demoBanner}>
          Demo prototyp na 100% fiktívnych dátach fiktívnej firmy Meridian Business Solutions. Nie je to reálny produkčný CRM systém.
        </Text>

        <View style={styles.summaryBox}>
          <Text style={styles.summaryText}>{digest.summary}</Text>
        </View>

        <View style={styles.statRow}>
          <View style={styles.statBox}>
            <Text style={styles.statNum}>{digest.deals_closing_soon.length}</Text>
            <Text style={styles.statLabel}>obchodov na uzavretie do 7 dní</Text>
          </View>
          <View style={styles.statBox}>
            <Text style={styles.statNum}>{digest.deals_closing_soon_value_eur.toLocaleString("sk-SK")} €</Text>
            <Text style={styles.statLabel}>spolu v hodnote</Text>
          </View>
          <View style={styles.statBox}>
            <Text style={styles.statNum}>{digest.at_risk_with_open_deals.length}</Text>
            <Text style={styles.statLabel}>rizikových účtov s otvoreným obchodom</Text>
          </View>
        </View>

        <Text style={styles.sectionTitle}>Obchody na uzavretie do 7 dní ({digest.deals_closing_soon.length})</Text>
        {digest.deals_closing_soon.length === 0 && (
          <Text style={styles.emptyNote}>V najbližších 7 dňoch sa neuzatvára žiadny otvorený obchod.</Text>
        )}
        {digest.deals_closing_soon.length > 0 && (
          <View style={styles.table}>
            <View style={styles.tableHeaderRow}>
              <Text style={[styles.th, styles.colDeal]}>Obchod</Text>
              <Text style={[styles.th, styles.colAccount]}>Účet</Text>
              <Text style={[styles.th, styles.colValue]}>Hodnota</Text>
              <Text style={[styles.th, styles.colDate]}>Uzavretie</Text>
              <Text style={[styles.th, styles.colOwner]}>Vlastník</Text>
            </View>
            {dealsShown.map((d, i) => (
              <View style={styles.tableRow} key={i}>
                <Text style={[styles.td, styles.colDeal]}>{d.deal_name}</Text>
                <Text style={[styles.td, styles.colAccount]}>{d.company_name}</Text>
                <Text style={[styles.td, styles.colValue]}>{d.value_eur.toLocaleString("sk-SK")} €</Text>
                <Text style={[styles.td, styles.colDate]}>{d.expected_close_date}</Text>
                <Text style={[styles.td, styles.colOwner]}>{d.account_owner ?? "—"}</Text>
              </View>
            ))}
          </View>
        )}
        {dealsRest > 0 && <Text style={styles.emptyNote}>+ {dealsRest} ďalších tento týždeň (pozri appku).</Text>}

        <Text style={styles.sectionTitle}>
          Top rizikové účty s otvoreným obchodom ({digest.at_risk_with_open_deals.length} spolu)
        </Text>
        {digest.at_risk_with_open_deals.length === 0 && (
          <Text style={styles.emptyNote}>Žiadny rizikový účet aktuálne nemá otvorený obchod v pipeline.</Text>
        )}
        {digest.at_risk_with_open_deals.length > 0 && (
          <View style={styles.table}>
            <View style={styles.tableHeaderRow}>
              <Text style={[styles.th, styles.colAccountWide]}>Účet</Text>
              <Text style={[styles.th, styles.colReason]}>Dôvod rizika</Text>
              <Text style={[styles.th, styles.colDealsValue]}>Otvorené obchody</Text>
              <Text style={[styles.th, styles.colDealsCount]}>Počet</Text>
            </View>
            {riskShown.map((a, i) => (
              <View style={styles.tableRow} key={i}>
                <Text style={[styles.td, styles.colAccountWide]}>{a.company_name}</Text>
                <Text style={[styles.td, styles.colReason, styles.critText]}>{a.reason}</Text>
                <Text style={[styles.td, styles.colDealsValue]}>{a.open_deal_value_eur.toLocaleString("sk-SK")} €</Text>
                <Text style={[styles.td, styles.colDealsCount]}>{a.open_deal_count}</Text>
              </View>
            ))}
          </View>
        )}
        {riskRest > 0 && (
          <Text style={styles.emptyNote}>+ {riskRest} ďalších - kompletný zoznam na stránke Rizikové účty v appke.</Text>
        )}

        {digest.recommendations.length > 0 && (
          <>
            <Text style={styles.sectionTitle}>Odporúčania</Text>
            {digest.recommendations.map((r, i) => (
              <View style={styles.recItem} key={i}>
                <Text style={styles.recBullet}>•</Text>
                <Text style={styles.recText}>{r}</Text>
              </View>
            ))}
          </>
        )}

        <Text style={styles.footer}>
          Vygenerované agentom appky Account Intelligence Agent (Next.js + Supabase + Claude tool use). Zoznam obchodov
          uzatvárajúcich sa čoskoro a rizikových účtov s otvoreným obchodom appka dopočítala priamo z databázy, nezávisle
          od modelu. Kompletný prehľad všetkých účtov a pipeline nájdeš na dashboarde appky.
        </Text>
      </Page>
    </Document>
  );
}
