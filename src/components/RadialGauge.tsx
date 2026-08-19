"use client";

/**
 * Radiálny (kruhový) ukazovateľ - iný typ grafu než stĺpcový BarChart z Farma projektu,
 * použitý na jedno percentuálne číslo (napr. win rate). Bez závislosti na externej
 * knižnici, čisté SVG.
 */
export function RadialGauge({
  pct,
  caption,
  color = "#4a3aa7",
}: {
  pct: number;
  caption?: React.ReactNode;
  color?: string;
}) {
  const clamped = Math.max(0, Math.min(100, pct));
  const r = 46;
  const circumference = 2 * Math.PI * r;
  const offset = circumference * (1 - clamped / 100);

  return (
    <div className="gauge-wrap">
      <div className="gauge-figure">
        <svg width="108" height="108" viewBox="0 0 108 108">
          <circle cx="54" cy="54" r={r} fill="none" stroke="#eeecf7" strokeWidth="10" />
          <circle
            cx="54"
            cy="54"
            r={r}
            fill="none"
            stroke={color}
            strokeWidth="10"
            strokeLinecap="round"
            strokeDasharray={circumference}
            strokeDashoffset={offset}
            style={{ transition: "stroke-dashoffset .6s ease" }}
          />
        </svg>
        <div className="gauge-value">{clamped}%</div>
      </div>
      {caption && <div className="gauge-caption">{caption}</div>}
    </div>
  );
}
