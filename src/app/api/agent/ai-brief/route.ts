import { runAgent, SYSTEM_PROMPT } from "@/lib/agent";
import { toNdjsonStream } from "@/lib/stream";

export const dynamic = "force-dynamic";

export async function POST(req: Request) {
  const { account_id } = await req.json();
  if (!account_id) {
    return new Response(JSON.stringify({ type: "error", text: "Chýba account_id." }), { status: 400 });
  }

  const userMessage = `Priprav AI Brief pre účet ${account_id}: over si účet, jeho obchody (deals) a poznámky (notes), zhrň históriu (max 5-6 viet) a navrhni 2-3 konkrétne ďalšie kroky. Na záver zavolaj write_insight s related_table='accounts', related_id='${account_id}', insight_type='ai_brief'.`;

  const gen = runAgent(SYSTEM_PROMPT, userMessage);
  return new Response(toNdjsonStream(gen), {
    headers: { "Content-Type": "application/x-ndjson; charset=utf-8" },
  });
}
