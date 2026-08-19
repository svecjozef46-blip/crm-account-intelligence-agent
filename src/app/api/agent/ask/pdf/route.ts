import { renderToBuffer } from "@react-pdf/renderer";
import { QaAnswerPdfDocument } from "@/lib/qaAnswerPdf";
import type { ChartData } from "@/lib/types";

export const dynamic = "force-dynamic";

// Rovnaký princíp ako pri Projekte 1 (mesačná správa): žiadna vlastná logika ani volanie
// agenta tu, iba vyrenderuje PDF z presne tých dát (otázka + odpoveď + prípadný graf),
// ktoré appka už zobrazuje na obrazovke po dokončení agenta.
export async function POST(req: Request) {
  let body: { question?: string; answer?: string; chart?: ChartData | null };
  try {
    body = await req.json();
  } catch {
    return new Response(JSON.stringify({ error: "Neplatné dáta." }), {
      status: 400,
      headers: { "Content-Type": "application/json; charset=utf-8" },
    });
  }

  if (!body?.question || !body?.answer) {
    return new Response(JSON.stringify({ error: "Chýba otázka alebo odpoveď." }), {
      status: 400,
      headers: { "Content-Type": "application/json; charset=utf-8" },
    });
  }

  const buffer = await renderToBuffer(
    QaAnswerPdfDocument({
      question: body.question,
      answer: body.answer,
      chart: body.chart ?? null,
      generatedAt: new Date().toISOString(),
    })
  );

  return new Response(new Uint8Array(buffer), {
    headers: {
      "Content-Type": "application/pdf",
      "Content-Disposition": 'attachment; filename="odpoved-agenta.pdf"',
    },
  });
}
