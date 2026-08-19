"use client";

import { useState } from "react";

/**
 * Znovupoužiteľný riadok akcií pod odpoveďou agenta / denným digestom: poslať e-mailom
 * (cez mailto: - otvorí používateľov vlastný e-mailový klient, appka sama nič neodosiela),
 * skopírovať naformátovaný text pre firemný chat (MS Teams/Slack a pod. - appka nemá vlastnú
 * integráciu na konkrétny chat nástroj, preto ponúka text pripravený na jednoduché vloženie),
 * a voliteľne stiahnuť obsah ako PDF (rovnaký princíp ako pri mesačnej správe v Projekte 1 -
 * appka vyrenderuje PDF z presne tých istých dát, ktoré je vidieť na obrazovke).
 */
export function ShareBar({
  subject,
  shareText,
  pdfEndpoint,
  pdfPayload,
  pdfFilename,
}: {
  subject: string;
  shareText: string;
  pdfEndpoint?: string;
  pdfPayload?: unknown;
  pdfFilename?: string;
}) {
  const [downloading, setDownloading] = useState(false);
  const [copied, setCopied] = useState(false);

  function sendByEmail() {
    const body = encodeURIComponent(shareText);
    const subj = encodeURIComponent(subject);
    window.location.href = `mailto:?subject=${subj}&body=${body}`;
  }

  async function copyForChat() {
    try {
      await navigator.clipboard.writeText(shareText);
      setCopied(true);
      setTimeout(() => setCopied(false), 2200);
    } catch {
      alert("Kopírovanie do schránky zlyhalo v tomto prehliadači - označ a skopíruj text ručne.");
    }
  }

  async function downloadPdf() {
    if (!pdfEndpoint) return;
    setDownloading(true);
    try {
      const res = await fetch(pdfEndpoint, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(pdfPayload ?? {}),
      });
      if (!res.ok) throw new Error(`PDF sa nepodarilo vygenerovať (${res.status}).`);
      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = pdfFilename ?? "export.pdf";
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(url);
    } catch (err: any) {
      alert(err?.message ?? "Chyba pri sťahovaní PDF.");
    } finally {
      setDownloading(false);
    }
  }

  return (
    <div className="btn-row share-bar">
      <button type="button" className="btn btn-secondary" onClick={sendByEmail}>
        ✉️ Poslať e-mailom
      </button>
      <button type="button" className="btn btn-secondary" onClick={copyForChat}>
        {copied ? "Skopírované ✓" : "📋 Kopírovať pre Teams/chat"}
      </button>
      {pdfEndpoint && (
        <button type="button" className="btn btn-secondary" onClick={downloadPdf} disabled={downloading}>
          {downloading ? "Pripravujem PDF..." : "⬇ Stiahnuť ako PDF"}
        </button>
      )}
    </div>
  );
}
