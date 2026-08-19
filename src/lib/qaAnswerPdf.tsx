import { Document, Page, View, Text, StyleSheet } from "@react-pdf/renderer";
import { ensurePdfFontsRegistered } from "./pdfFonts";
import type { ChartData } from "./types";

ensurePdfFontsRegistered();

const VIOLET = "#4a3aa7";
const VIOLET_INK = "#3a2c85";
const INK = "#1c2430";
const INK_SECONDARY = "#535d6b";
const BORDER = "#e3e6eb";
const WARN = "#8A5B00";
const WARN_BG = "#FFF6E0";
const GOLD = "#b8860b";

const styles = StyleSheet.create({
  page: { padding: 32, fontSize: 10, fontFamily: "NotoSans", color: INK },
  header: { backgroundColor: VIOLET, padding: 18, borderRadius: 6, marginBottom: 16 },
  headerTitle: { color: "#ffffff", fontSize: 16, fontWeight: 700, marginBottom: 4 },
  headerSub: { color: "#e3ddfa", fontSize: 9 },
  demoBanner: {
    backgroundColor: WARN_BG, borderWidth: 1, borderColor: "#f2ddab", borderRadius: 4,
    padding: 8, marginBottom: 14, fontSize: 8.5, color: WARN,
  },
  questionBox: { backgroundColor: "#f6f7f9", borderRadius: 6, padding: 10, marginBottom: 14 },
  questionLabel: { fontSize: 8, color: INK_SECONDARY, textTransform: "uppercase", marginBottom: 3 },
  questionText: { fontSize: 11, fontWeight: 700, color: INK },
  sectionTitle: { fontSize: 11, fontWeight: 700, color: VIOLET_INK, marginBottom: 8, marginTop: 6 },
  para: { fontSize: 10, lineHeight: 1.5, marginBottom: 8 },
  bulletRow: { flexDirection: "row", marginBottom: 5 },
  bulletMark: { width: 10, fontSize: 10, color: VIOLET_INK },
  bulletText: { flex: 1, fontSize: 10, lineHeight: 1.5 },
  headingText: { fontSize: 12, fontWeight: 700, color: VIOLET_INK, marginTop: 8, marginBottom: 6 },
  barRow: { flexDirection: "row", alignItems: "center", marginBottom: 6 },
  barLabel: { width: 150, fontSize: 9, color: INK_SECONDARY },
  barTrack: { flex: 1, height: 10, backgroundColor: "#eef1f5", borderRadius: 5, marginRight: 8 },
  barFill: { height: 10, backgroundColor: GOLD, borderRadius: 5 },
  barValue: { width: 50, fontSize: 9, fontWeight: 700, textAlign: "right" },
  footer: { marginTop: 20, paddingTop: 10, borderTopWidth: 1, borderTopColor: BORDER, fontSize: 7.5, color: INK_SECONDARY, lineHeight: 1.5 },
});

// Odpoveď agenta príde ako ľahký Markdown (nadpisy #, tučné **, odrážky -/*) - react-pdf
// nevie Markdown renderovať priamo, preto text rozparsujeme na jednoduché riadky
// (nadpis/odrážka/odsek) a vykreslíme ako čistý text bez markdown značiek.
function parseLiteMarkdown(text: string): { type: "heading" | "bullet" | "para"; text: string }[] {
  const lines = text.split("\n").map((l) => l.trim()).filter((l) => l.length > 0);
  return lines.map((line) => {
    if (/^#{1,3}\s+/.test(line)) {
      return { type: "heading" as const, text: line.replace(/^#{1,3}\s+/, "").replace(/\*\*/g, "") };
    }
    if (/^[-*]\s+/.test(line)) {
      return { type: "bullet" as const, text: line.replace(/^[-*]\s+/, "").replace(/\*\*/g, "") };
    }
    return { type: "para" as const, text: line.replace(/\*\*/g, "") };
  });
}

export function QaAnswerPdfDocument({
  question,
  answer,
  chart,
  generatedAt,
}: {
  question: string;
  answer: string;
  chart?: ChartData | null;
  generatedAt: string;
}) {
  const blocks = parseLiteMarkdown(answer);
  const maxVal = chart && chart.data.length > 0 ? Math.max(...chart.data.map((d) => d.value), 1) : 1;
  const generatedDate = new Date(generatedAt).toLocaleString("sk-SK");

  return (
    <Document>
      <Page size="A4" style={styles.page}>
        <View style={styles.header}>
          <Text style={styles.headerTitle}>Account Intelligence Agent</Text>
          <Text style={styles.headerSub}>Odpoveď agenta na otázku · vygenerované {generatedDate}</Text>
        </View>

        <Text style={styles.demoBanner}>
          Demo prototyp na 100% fiktívnych dátach fiktívnej firmy Meridian Business Solutions. Nie je to reálny produkčný CRM systém.
        </Text>

        <View style={styles.questionBox}>
          <Text style={styles.questionLabel}>Otázka</Text>
          <Text style={styles.questionText}>{question}</Text>
        </View>

        <Text style={styles.sectionTitle}>Odpoveď</Text>
        {blocks.map((b, i) => {
          if (b.type === "heading") return <Text key={i} style={styles.headingText}>{b.text}</Text>;
          if (b.type === "bullet")
            return (
              <View style={styles.bulletRow} key={i}>
                <Text style={styles.bulletMark}>•</Text>
                <Text style={styles.bulletText}>{b.text}</Text>
              </View>
            );
          return <Text key={i} style={styles.para}>{b.text}</Text>;
        })}

        {chart && chart.data.length > 0 && (
          <>
            <Text style={styles.sectionTitle}>{chart.title}</Text>
            {chart.data.map((d, i) => (
              <View style={styles.barRow} key={i}>
                <Text style={styles.barLabel}>{d.label}</Text>
                <View style={styles.barTrack}>
                  <View style={[styles.barFill, { width: `${Math.max(4, (d.value / maxVal) * 100)}%` }]} />
                </View>
                <Text style={styles.barValue}>{d.value.toLocaleString("sk-SK")}</Text>
              </View>
            ))}
          </>
        )}

        <Text style={styles.footer}>
          Vygenerované agentom appky Account Intelligence Agent (Next.js + Supabase + Claude tool use) priamo z reálnych
          dát v CRM databáze - odpoveď nie je odhad ani všeobecná znalosť, agent si dáta overil cez nástroje pred odpoveďou.
        </Text>
      </Page>
    </Document>
  );
}
