import { renderToBuffer } from "@react-pdf/renderer";
import { DailyDigestPdfDocument } from "@/lib/dailyDigestPdf";
import type { DailyDigestData } from "@/lib/types";

export const dynamic = "force-dynamic";

// Rovnaký princíp ako pri PDF odpovede agenta a pri mesačnej správe v Projekte 1: appka
// vyrenderuje PDF z presne tých dát denného digestu, ktoré už boli vypočítané appkou
// (submit_daily_digest) a zobrazené na obrazovke - žiadny nový výpočet ani volanie agenta.
export async function POST(req: Request) {
  let digest: DailyDigestData;
  try {
    digest = (await req.json()) as DailyDigestData;
  } catch {
    return new Response(JSON.stringify({ error: "Neplatné dáta digestu." }), {
      status: 400,
      headers: { "Content-Type": "application/json; charset=utf-8" },
    });
  }

  if (!digest || typeof digest.summary !== "string") {
    return new Response(JSON.stringify({ error: "Chýbajú dáta denného digestu." }), {
      status: 400,
      headers: { "Content-Type": "application/json; charset=utf-8" },
    });
  }

  const buffer = await renderToBuffer(DailyDigestPdfDocument({ digest }));

  return new Response(new Uint8Array(buffer), {
    headers: {
      "Content-Type": "application/pdf",
      "Content-Disposition": 'attachment; filename="denny-digest.pdf"',
    },
  });
}
