import { runAgent, SYSTEM_PROMPT } from "@/lib/agent";
import { toNdjsonStream } from "@/lib/stream";

export const dynamic = "force-dynamic";

export async function POST(req: Request) {
  const { account_id } = await req.json();
  if (!account_id) {
    return new Response(JSON.stringify({ type: "error", text: "Chýba account_id." }), { status: 400 });
  }

  const userMessage = `Navrhni follow-up e-mail pre účet ${account_id}: over si účet, jeho obchody (deals) a poznámky (notes), a napíš krátky, konkrétny e-mail (Predmet: ... a telo e-mailu) nadväzujúci na poslednú komunikáciu/stav obchodu. Na záver zavolaj write_insight s related_table='accounts', related_id='${account_id}', insight_type='followup_email'.`;

  const gen = runAgent(SYSTEM_PROMPT, userMessage);
  return new Response(toNdjsonStream(gen), {
    headers: { "Content-Type": "application/x-ndjson; charset=utf-8" },
  });
}
