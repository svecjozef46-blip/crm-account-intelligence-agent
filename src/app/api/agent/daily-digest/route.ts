import { runAgent, SYSTEM_PROMPT } from "@/lib/agent";
import { toNdjsonStream } from "@/lib/stream";

export const dynamic = "force-dynamic";

export async function POST() {
  const userMessage = `Priprav denný digest: over si účty (get_accounts) a obchody (get_deals), napíš krátke zhrnutie aktuálneho stavu (2-4 vety) a 2-4 konkrétne odporúčania zamerané na to, čo treba riešiť najbližšie (dashboard appky už ukazuje kompletný prehľad, digest má priniesť niečo navyše, nie ho opakovať). Na záver zavolaj submit_daily_digest s týmto zhrnutím a odporúčaniami. NEZAVOLAJ write_insight - o zápis do databázy sa postará submit_daily_digest sám. Obchody uzatvárajúce sa čoskoro a rizikové účty s otvoreným obchodom appka dopočíta nezávisle, neposielaj ich.`;

  const gen = runAgent(SYSTEM_PROMPT, userMessage);
  return new Response(toNdjsonStream(gen), {
    headers: { "Content-Type": "application/x-ndjson; charset=utf-8" },
  });
}
