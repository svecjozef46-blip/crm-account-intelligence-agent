import { getSupabaseAdmin } from "./supabase";
import type { Note, RiskAccountRow, PipelineStageSummary } from "./types";

export const TOOL_DEFINITIONS = [
  {
    name: "get_accounts",
    description: "Vráti zoznam účtov (accounts), voliteľne filtrovaný podľa statusu alebo odvetvia.",
    input_schema: {
      type: "object" as const,
      properties: {
        account_status: { type: "string", description: "napr. Active, At Risk, Churned, Prospect" },
        industry: { type: "string" },
        limit: { type: "integer" },
      },
    },
  },
  {
    name: "get_account",
    description: "Vráti detail jedného účtu podľa account_id.",
    input_schema: {
      type: "object" as const,
      properties: { account_id: { type: "string" } },
      required: ["account_id"],
    },
  },
  {
    name: "get_deals_for_account",
    description: "Vráti všetky obchody (deals) pre daný účet.",
    input_schema: {
      type: "object" as const,
      properties: { account_id: { type: "string" } },
      required: ["account_id"],
    },
  },
  {
    name: "get_notes_for_account",
    description: "Vráti všetky poznámky (notes) pre daný účet, zoradené od najnovšej.",
    input_schema: {
      type: "object" as const,
      properties: { account_id: { type: "string" } },
      required: ["account_id"],
    },
  },
  {
    name: "get_deals",
    description: "Vráti obchody (deals) naprieč všetkými účtami, voliteľne filtrované podľa stage.",
    input_schema: {
      type: "object" as const,
      properties: {
        stage: { type: "string", description: "napr. Prospecting, Qualification, Proposal, Negotiation, Closed Won, Closed Lost" },
        limit: { type: "integer" },
      },
    },
  },
  {
    name: "write_insight",
    description: "Zapíše výsledok analýzy (AI Brief, návrh follow-up e-mailu, odpoveď na otázku) do tabuľky ai_insights.",
    input_schema: {
      type: "object" as const,
      properties: {
        related_table: { type: "string" },
        related_id: { type: "string" },
        insight_type: { type: "string", description: "napr. ai_brief, followup_email, qa_answer, daily_digest" },
        content: { type: "string" },
      },
      required: ["related_table", "related_id", "insight_type", "content"],
    },
  },
  {
    name: "submit_daily_digest",
    description:
      "Zavolaj na konci pri generovaní denného digestu. Appka si nezávisle od teba dopočíta presný zoznam rizikových účtov a pipeline metriky priamo z databázy - ty len pošli krátke zhrnutie a 2-4 odporúčania.",
    input_schema: {
      type: "object" as const,
      properties: {
        summary: { type: "string", description: "krátke slovné zhrnutie (2-4 vety) aktuálneho stavu" },
        recommendations: { type: "array", items: { type: "string" } },
      },
      required: ["summary", "recommendations"],
    },
  },
  {
    name: "show_chart",
    description: "Zobrazí jednoduchý stĺpcový graf popri textovej odpovedi, keď to dáva zmysel (napr. porovnanie naprieč kategóriami).",
    input_schema: {
      type: "object" as const,
      properties: {
        title: { type: "string" },
        data: {
          type: "array",
          items: {
            type: "object" as const,
            properties: { label: { type: "string" }, value: { type: "number" } },
            required: ["label", "value"],
          },
        },
      },
      required: ["title", "data"],
    },
  },
];

function daysSince(dateIso: string): number {
  const then = new Date(dateIso + "T00:00:00Z").getTime();
  const today = new Date(new Date().toISOString().slice(0, 10) + "T00:00:00Z").getTime();
  return Math.max(0, Math.round((today - then) / (1000 * 60 * 60 * 24)));
}

// Nezávisle od toho, čo model povie - appka si zoznam rizikových účtov VŽDY dopočíta sama
// priamo z databázy (posledný kontakt > 30 dní ALEBO najnovšia poznámka má sentiment
// "Negative"), presne podľa pravidla z projektového zadania. Rovnaký princíp presnosti
// ako pri Farma projekte (CAPA po termíne sa tiež nikdy nepočíta z odpovede modelu).
export async function computeAtRiskAccounts(
  supabase: ReturnType<typeof getSupabaseAdmin>
): Promise<RiskAccountRow[]> {
  const [{ data: accounts, error: accErr }, { data: notes, error: noteErr }] = await Promise.all([
    supabase.from("accounts").select("*"),
    supabase.from("notes").select("*").order("note_date", { ascending: false }),
  ]);
  if (accErr) throw new Error(accErr.message);
  if (noteErr) throw new Error(noteErr.message);

  const latestNoteByAccount = new Map<string, Note>();
  for (const n of (notes ?? []) as Note[]) {
    if (!latestNoteByAccount.has(n.account_id)) latestNoteByAccount.set(n.account_id, n);
  }

  const risky: RiskAccountRow[] = [];
  for (const a of accounts ?? []) {
    const daysSinceContact = a.last_contact_date ? daysSince(a.last_contact_date) : null;
    const latestNote = latestNoteByAccount.get(a.account_id);
    const negativeLatest = latestNote?.sentiment === "Negative";
    const staleContact = daysSinceContact !== null && daysSinceContact > 30;

    if (staleContact || negativeLatest) {
      const reasons: string[] = [];
      if (staleContact) reasons.push(`posledný kontakt pred ${daysSinceContact} dňami`);
      if (negativeLatest) reasons.push("najnovšia poznámka má negatívny tón");
      risky.push({
        account_id: a.account_id,
        company_name: a.company_name,
        account_owner: a.account_owner,
        days_since_contact: daysSinceContact,
        negative_notes: (notes ?? []).filter((n: Note) => n.account_id === a.account_id && n.sentiment === "Negative").length,
        reason: reasons.join(" a "),
      });
    }
  }

  risky.sort((x, y) => (y.days_since_contact ?? 0) - (x.days_since_contact ?? 0));
  return risky;
}

export async function computePipelineByStage(
  supabase: ReturnType<typeof getSupabaseAdmin>
): Promise<PipelineStageSummary[]> {
  const { data, error } = await supabase.from("deals").select("stage, value_eur");
  if (error) throw new Error(error.message);

  const order = ["Prospecting", "Qualification", "Proposal", "Negotiation", "Closed Won", "Closed Lost"];
  const byStage = new Map<string, PipelineStageSummary>();
  for (const stage of order) byStage.set(stage, { stage, count: 0, value_eur: 0 });

  for (const d of data ?? []) {
    const key = d.stage ?? "Unknown";
    if (!byStage.has(key)) byStage.set(key, { stage: key, count: 0, value_eur: 0 });
    const row = byStage.get(key)!;
    row.count += 1;
    row.value_eur += Number(d.value_eur ?? 0);
  }

  return order.filter((s) => byStage.has(s)).map((s) => byStage.get(s)!);
}

// Rozdelenie účtov podľa toho, ako dávno bol posledný kontakt - nezávisle dopočítané
// appkou z last_contact_date (rovnaký zdroj dát ako computeAtRiskAccounts), aby dashboard
// vedel zobraziť koláčový graf namiesto dlhého, ťažko čitateľného zoznamu všetkých účtov.
export async function computeContactRecencyBuckets(
  supabase: ReturnType<typeof getSupabaseAdmin>
): Promise<{ bucket: string; label: string; count: number }[]> {
  const { data: accounts, error } = await supabase.from("accounts").select("last_contact_date");
  if (error) throw new Error(error.message);

  const buckets = [
    { bucket: "0-30", label: "0-30 dní", count: 0 },
    { bucket: "31-60", label: "31-60 dní", count: 0 },
    { bucket: "61-90", label: "61-90 dní", count: 0 },
    { bucket: "90+", label: "90+ dní", count: 0 },
    { bucket: "none", label: "Bez záznamu", count: 0 },
  ];

  for (const a of accounts ?? []) {
    if (!a.last_contact_date) { buckets[4].count += 1; continue; }
    const days = daysSince(a.last_contact_date);
    if (days <= 30) buckets[0].count += 1;
    else if (days <= 60) buckets[1].count += 1;
    else if (days <= 90) buckets[2].count += 1;
    else buckets[3].count += 1;
  }

  return buckets.filter((b) => b.count > 0);
}

export async function executeTool(name: string, input: any): Promise<any> {
  const supabase = getSupabaseAdmin();

  switch (name) {
    case "get_accounts": {
      let q = supabase.from("accounts").select("*").limit(input?.limit ?? 200);
      if (input?.account_status) q = q.eq("account_status", input.account_status);
      if (input?.industry) q = q.eq("industry", input.industry);
      const { data, error } = await q;
      if (error) throw new Error(error.message);
      return data;
    }

    case "get_account": {
      const { data, error } = await supabase
        .from("accounts")
        .select("*")
        .eq("account_id", input.account_id)
        .maybeSingle();
      if (error) throw new Error(error.message);
      return data;
    }

    case "get_deals_for_account": {
      const { data, error } = await supabase
        .from("deals")
        .select("*")
        .eq("account_id", input.account_id)
        .order("expected_close_date", { ascending: true });
      if (error) throw new Error(error.message);
      return data;
    }

    case "get_notes_for_account": {
      const { data, error } = await supabase
        .from("notes")
        .select("*")
        .eq("account_id", input.account_id)
        .order("note_date", { ascending: false });
      if (error) throw new Error(error.message);
      return data;
    }

    case "get_deals": {
      let q = supabase.from("deals").select("*").limit(input?.limit ?? 200);
      if (input?.stage) q = q.eq("stage", input.stage);
      const { data, error } = await q;
      if (error) throw new Error(error.message);
      return data;
    }

    case "write_insight": {
      const { data, error } = await supabase
        .from("ai_insights")
        .insert({
          related_table: input.related_table,
          related_id: input.related_id,
          insight_type: input.insight_type,
          content: input.content,
        })
        .select()
        .single();
      if (error) throw new Error(error.message);
      return data;
    }

    case "submit_daily_digest": {
      const [atRiskAccounts, pipelineByStage] = await Promise.all([
        computeAtRiskAccounts(supabase),
        computePipelineByStage(supabase),
      ]);

      const openStages = ["Prospecting", "Qualification", "Proposal", "Negotiation"];
      const openPipelineValue = pipelineByStage
        .filter((s) => openStages.includes(s.stage))
        .reduce((sum, s) => sum + s.value_eur, 0);
      const closedWon = pipelineByStage.find((s) => s.stage === "Closed Won")?.count ?? 0;
      const closedLost = pipelineByStage.find((s) => s.stage === "Closed Lost")?.count ?? 0;
      const winRate = closedWon + closedLost > 0 ? Math.round((closedWon / (closedWon + closedLost)) * 100) : 0;

      const digest = {
        generated_at: new Date().toISOString(),
        at_risk_accounts: atRiskAccounts,
        pipeline_by_stage: pipelineByStage,
        open_pipeline_value_eur: Math.round(openPipelineValue),
        win_rate_pct: winRate,
        summary: input.summary,
        recommendations: input.recommendations ?? [],
      };

      const md = [
        `## Denný digest - Account Intelligence`,
        ``,
        input.summary,
        ``,
        `### Rizikové účty (${atRiskAccounts.length})`,
        ...atRiskAccounts.map((a) => `- ${a.company_name} (${a.account_id}) - ${a.reason}`),
        ``,
        `### Odporúčania`,
        ...(input.recommendations ?? []).map((r: string) => `- ${r}`),
      ].join("\n");

      const { error } = await supabase.from("ai_insights").insert({
        related_table: "accounts",
        related_id: "ALL",
        insight_type: "daily_digest",
        content: md,
      });
      if (error) throw new Error(error.message);

      return digest;
    }

    case "show_chart": {
      return { title: input.title, data: input.data };
    }

    default:
      throw new Error(`Neznámy nástroj: ${name}`);
  }
}
