import { getSupabaseAdmin } from "@/lib/supabase";
import { computeAtRiskAccounts, computePipelineByStage, computeContactRecencyBuckets } from "@/lib/tools";
import type { DashboardMetrics } from "@/lib/types";

export const dynamic = "force-dynamic";

// Táto route NEVOLÁ agenta ani Anthropic API - je to obyčajný, rýchly a bezplatný priamy
// dotaz do databázy, presne rovnakou logikou, akú by (drahšie) použil aj agent v Dennom
// digeste. Živý dashboard tak funguje okamžite pri každom otvorení appky, bez zbytočnej
// spotreby plateného API kreditu len na zobrazenie čísel, ktoré appka vie spočítať sama.
export async function GET() {
  try {
    const supabase = getSupabaseAdmin();

    const [{ count: totalAccounts }, { count: activeAccounts }, atRiskAccounts, pipelineByStage, contactRecency] = await Promise.all([
      supabase.from("accounts").select("*", { count: "exact", head: true }),
      supabase.from("accounts").select("*", { count: "exact", head: true }).eq("account_status", "Active"),
      computeAtRiskAccounts(supabase),
      computePipelineByStage(supabase),
      computeContactRecencyBuckets(supabase),
    ]);

    const openStages = ["Prospecting", "Qualification", "Proposal", "Negotiation"];
    const openPipelineValue = pipelineByStage
      .filter((s) => openStages.includes(s.stage))
      .reduce((sum, s) => sum + s.value_eur, 0);

    const now = new Date();
    const monthStart = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), 1)).toISOString().slice(0, 10);
    const monthEnd = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() + 1, 1)).toISOString().slice(0, 10);

    const { data: closingDeals, error: closingErr } = await supabase
      .from("deals")
      .select("value_eur, expected_close_date, stage")
      .in("stage", openStages)
      .gte("expected_close_date", monthStart)
      .lt("expected_close_date", monthEnd);
    if (closingErr) throw new Error(closingErr.message);

    const closingThisMonthValue = (closingDeals ?? []).reduce((sum, d) => sum + Number(d.value_eur ?? 0), 0);

    const closedWon = pipelineByStage.find((s) => s.stage === "Closed Won")?.count ?? 0;
    const closedLost = pipelineByStage.find((s) => s.stage === "Closed Lost")?.count ?? 0;
    const winRate = closedWon + closedLost > 0 ? Math.round((closedWon / (closedWon + closedLost)) * 100) : 0;

    const metrics: DashboardMetrics = {
      generated_at: new Date().toISOString(),
      total_accounts: totalAccounts ?? 0,
      active_accounts: activeAccounts ?? 0,
      at_risk_count: atRiskAccounts.length,
      open_pipeline_value_eur: Math.round(openPipelineValue),
      closing_this_month_value_eur: Math.round(closingThisMonthValue),
      win_rate_pct: winRate,
      pipeline_by_stage: pipelineByStage,
      at_risk_accounts: atRiskAccounts,
      contact_recency: contactRecency,
    };

    return Response.json(metrics);
  } catch (err: any) {
    return Response.json({ error: err?.message ?? String(err) }, { status: 500 });
  }
}
