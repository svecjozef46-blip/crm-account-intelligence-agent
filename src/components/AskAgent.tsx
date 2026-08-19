"use client";

import { useState } from "react";
import { useAgentStream } from "@/lib/useAgentStream";
import { ActivityLog } from "./ActivityLog";
import { AgentAnswer } from "./AgentAnswer";
import { BarChart } from "./BarChart";
import { ShareBar } from "./ShareBar";
import type { ChartData } from "@/lib/types";

/**
 * HLAVNÝ interaktívny prvok appky: voľné textové pole, kde návštevník napíše
 * ĽUBOVOĽNÚ otázku o účtoch/obchodoch a agent na ňu reálne odpovie cez tool use.
 */
export function AskAgent() {
  const [question, setQuestion] = useState("");
  const [askedQuestion, setAskedQuestion] = useState("");
  const [dismissed, setDismissed] = useState(false);
  const { steps, running, finalText, structured, run } = useAgentStream("/api/agent/ask");
  const chart = structured["show_chart"] as ChartData | undefined;
  const hasOutput = !dismissed && (steps.length > 0 || running);

  const examples = [
    "ktoré účty sú rizikové a prečo?",
    "koľko obchodov sa uzatvára tento mesiac?",
    "ktorý obchodný zástupca má najvyššiu hodnotu otvorenej pipeline?",
  ];

  return (
    <div className="card ask-agent">
      <h3>Opýtaj sa agenta</h3>
      <p className="muted">
        Napíš ľubovoľnú otázku o účtoch, kontaktoch alebo obchodoch - agent si sám dotiahne relevantné dáta z databázy.
      </p>
      <form
        onSubmit={(e) => {
          e.preventDefault();
          if (!question.trim() || running) return;
          setAskedQuestion(question.trim());
          setDismissed(false);
          run({ question });
        }}
      >
        <textarea
          className="ask-input"
          placeholder="Napr. ktoré účty sú rizikové a prečo?"
          value={question}
          onChange={(e) => setQuestion(e.target.value)}
          rows={2}
        />
        <button type="submit" className="btn btn-primary" disabled={running || !question.trim()}>
          {running ? "Agent pracuje..." : "Opýtať sa agenta"}
        </button>
      </form>
      <div className="examples">
        {examples.map((ex) => (
          <button
            key={ex}
            type="button"
            className="chip"
            disabled={running}
            onClick={() => setQuestion(ex)}
          >
            {ex}
          </button>
        ))}
      </div>

      {hasOutput && (
        <>
          <div className="output-close-row">
            <button
              type="button"
              className="btn btn-secondary btn-close-output"
              onClick={() => setDismissed(true)}
            >
              ✕ Zavrieť výstup
            </button>
          </div>

          <ActivityLog steps={steps} running={running} />

          {finalText && (
            <AgentAnswer label="Odpoveď agenta" text={finalText}>
              {chart && <BarChart title={chart.title} data={chart.data} />}
              <ShareBar
                subject={`Account Intelligence Agent - odpoveď: ${askedQuestion}`}
                shareText={[
                  `Otázka: ${askedQuestion}`,
                  ``,
                  finalText,
                  chart && chart.data.length > 0
                    ? `\n${chart.title}\n${chart.data.map((d) => `- ${d.label}: ${d.value}`).join("\n")}`
                    : "",
                ].join("\n")}
                pdfEndpoint="/api/agent/ask/pdf"
                pdfPayload={{ question: askedQuestion, answer: finalText, chart: chart ?? null }}
                pdfFilename="odpoved-agenta.pdf"
              />
            </AgentAnswer>
          )}
        </>
      )}
    </div>
  );
}
