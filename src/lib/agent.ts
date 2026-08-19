import Anthropic from "@anthropic-ai/sdk";
import { TOOL_DEFINITIONS, executeTool } from "./tools";
import type { ActivityStep } from "./types";

function getClient() {
  const apiKey = process.env.ANTHROPIC_API_KEY;
  if (!apiKey) {
    throw new Error("Chýba ANTHROPIC_API_KEY - skontroluj .env súbor (pozri .env.example).");
  }
  return new Anthropic({ apiKey });
}

const MODEL = "claude-sonnet-4-5-20250929";
const MAX_TOOL_ROUNDS = 8;

/**
 * Spustí viackrokového agenta s tool-use nad Supabase dátami (accounts/contacts/deals/notes).
 * Je to async generator - každý krok (volanie nástroja, výsledok, finálna odpoveď) sa hneď
 * posiela von cez `yield`, aby ho API route mohla priebežne streamovať do "Agent Activity Log"
 * panelu na frontende namiesto toho, aby používateľ čakal na jednu veľkú odpoveď na konci.
 */
export async function* runAgent(
  systemPrompt: string,
  userMessage: string
): AsyncGenerator<ActivityStep, void, unknown> {
  const client = getClient();

  const messages: Anthropic.MessageParam[] = [{ role: "user", content: userMessage }];

  // Claude často napíše samotnú odpoveď v TOM ISTOM kole, v ktorom aj zavolá nástroj (text +
  // tool_use v jednej správe) - v takom kole stop_reason je "tool_use", takže by sme text
  // zahodili, ak by sme za "finálnu odpoveď" považovali len text z posledného kola. Preto
  // zbierame text zo VŠETKÝCH kôl a na konci ich spojíme - odpoveď sa tak nikdy nestratí.
  const answerParts: string[] = [];

  yield { type: "thinking", text: "Agent prijal zadanie, rozhoduje, ktoré dáta potrebuje..." };

  for (let round = 0; round < MAX_TOOL_ROUNDS; round++) {
    let response: Anthropic.Message;
    try {
      response = await client.messages.create({
        model: MODEL,
        max_tokens: 2000,
        system: systemPrompt,
        tools: TOOL_DEFINITIONS,
        messages,
      });
    } catch (err: any) {
      yield { type: "error", text: "Chyba pri volaní Anthropic API.", detail: err?.message ?? String(err) };
      return;
    }

    const toolUseBlocks = response.content.filter(
      (b): b is Anthropic.ToolUseBlock => b.type === "tool_use"
    );
    const textBlocks = response.content.filter(
      (b): b is Anthropic.TextBlock => b.type === "text"
    );

    for (const t of textBlocks) {
      if (t.text.trim()) {
        answerParts.push(t.text.trim());
        yield { type: "thinking", text: t.text.trim() };
      }
    }

    if (response.stop_reason !== "tool_use" || toolUseBlocks.length === 0) {
      const finalText = answerParts.join("\n\n").trim();
      yield { type: "final", text: finalText || "Agent neposkytol textovú odpoveď." };
      return;
    }

    messages.push({ role: "assistant", content: response.content });

    const toolResults: Anthropic.ToolResultBlockParam[] = [];

    for (const call of toolUseBlocks) {
      yield {
        type: "tool_call",
        text: `Volám nástroj: ${call.name}`,
        detail: JSON.stringify(call.input),
      };

      try {
        const result = await executeTool(call.name, call.input);
        const count = Array.isArray(result) ? result.length : 1;

        // Nástroje submit_* a show_* nesú štruktúrované dáta pre frontend (denný digest,
        // graf) - appka ich vie priamo vykresliť namiesto toho, aby ich musela parsovať z textu.
        const isStructured = call.name.startsWith("submit_") || call.name.startsWith("show_");

        if (isStructured) {
          yield {
            type: "structured",
            text: call.name === "submit_daily_digest" ? "Denný digest zostavený." : "Graf pripravený.",
            structuredKind: call.name,
            data: result,
          };
        } else {
          yield {
            type: call.name === "write_insight" ? "write" : "tool_result",
            text:
              call.name === "write_insight"
                ? "Zapísané do ai_insights."
                : `Výsledok: ${count} záznam(ov).`,
            detail: JSON.stringify(result).slice(0, 4000),
          };
        }

        toolResults.push({
          type: "tool_result",
          tool_use_id: call.id,
          content: JSON.stringify(result),
        });
      } catch (err: any) {
        const errMsg = err?.message ?? String(err);
        yield { type: "error", text: `Nástroj ${call.name} zlyhal.`, detail: errMsg };
        toolResults.push({
          type: "tool_result",
          tool_use_id: call.id,
          content: `Error: ${errMsg}`,
          is_error: true,
        });
      }
    }

    messages.push({ role: "user", content: toolResults });
  }

  yield {
    type: "error",
    text: `Agent dosiahol limit ${MAX_TOOL_ROUNDS} krokov bez finálnej odpovede.`,
  };
}

export const SYSTEM_PROMPT = `Si "Account Intelligence Agent" - AI Sales Co-Pilot nad demo CRM databázou fiktívnej firmy Meridian Business Solutions (účty, kontakty, obchody/deals, poznámky).

Pravidlá:
- Dáta si VŽDY over cez dostupné nástroje (tools). Nikdy si nevymýšľaj čísla, mená ani obsah záznamov.
- Buď stručný, konkrétny a profesionálny (obchodný tón), píš po slovensky.
- Pri príprave AI Briefu k účtu: over si účet (get_account), obchody (get_deals_for_account) a poznámky (get_notes_for_account), zhrň históriu a navrhni konkrétne ďalšie kroky. Na záver zavolaj write_insight (insight_type='ai_brief').
- Pri návrhu follow-up e-mailu: over si rovnaké dáta, napíš krátky, konkrétny e-mail (predmet + telo) nadväzujúci na poslednú komunikáciu. Na záver zavolaj write_insight (insight_type='followup_email').
- Pri dennom digeste: over si dáta (get_accounts, get_deals) a napíš krátke zhrnutie + 2-4 odporúčania zamerané na PRIORITY na najbližšie dni (nie kompletný prehľad - ten je vždy dostupný na dashboarde appky). Na záver zavolaj submit_daily_digest - appka si sama dopočíta obchody uzatvárajúce sa čoskoro a rizikové účty s otvoreným obchodom, neposielaj ich.
- Pri odpovedi na voľnú otázku používateľa si najprv sám over, ktoré nástroje/dáta potrebuješ - neodpovedaj len zo všeobecných znalostí o CRM/sales procesoch, odpoveď musí byť podložená skutočnými dátami z tejto databázy. Na záver zavolaj write_insight (insight_type='qa_answer'). Ak odpoveď porovnáva čísla naprieč kategóriami alebo hľadá "najlepšieho/najhoršieho" podľa nejakej metriky (napr. podľa regiónu, odvetvia, vlastníka účtu/obchodného zástupcu), VŽDY popri texte zavolaj aj show_chart, aby mal používateľ výsledok aj vizuálne.
- Ak dáta na zodpovedanie otázky neexistujú alebo je otázka mimo rozsah (accounts/contacts/deals/notes), povedz to úprimne namiesto vymýšľania.`;
