export function AccountStatusBadge({ status }: { status: string | null }) {
  const s = (status ?? "").toLowerCase();
  let cls = "badge badge-neutral";
  if (s === "active") cls = "badge badge-ok";
  else if (s === "at risk") cls = "badge badge-warn";
  else if (s === "churned") cls = "badge badge-crit";
  else if (s === "prospect") cls = "badge badge-blue";
  return <span className={cls}>{status ?? "—"}</span>;
}

export function StageBadge({ stage }: { stage: string }) {
  let cls = "badge badge-violet";
  if (stage === "Closed Won") cls = "badge badge-ok";
  else if (stage === "Closed Lost") cls = "badge badge-crit";
  return <span className={cls}>{stage}</span>;
}

export function SentimentBadge({ sentiment }: { sentiment: string | null }) {
  const s = (sentiment ?? "").toLowerCase();
  let cls = "badge badge-neutral";
  if (s === "positive") cls = "badge badge-ok";
  else if (s === "negative") cls = "badge badge-crit";
  else if (s === "neutral") cls = "badge badge-blue";
  return <span className={cls}>{sentiment ?? "—"}</span>;
}

export function RiskBadge({ atRisk }: { atRisk: boolean }) {
  if (!atRisk) return null;
  return <span className="badge badge-crit">Rizikový</span>;
}
