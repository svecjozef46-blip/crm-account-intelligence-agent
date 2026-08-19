"use client";

export type DonutSegment = { label: string; value: number; color: string };

/**
 * Koláčový (donut) graf pre rozdelenie celku na niekoľko kategórií - iný typ grafu než
 * RadialGauge (jedno percento) alebo PipelineFunnel/BarChart (porovnanie veličín). Použitý
 * na rozdelenie účtov podľa toho, ako dávno bol posledný kontakt - "časť z celku" otázka,
 * pre ktorú je koláčový graf vhodnou formou (málo kategórií, súčet = 100 %).
 */
export function DonutChart({ segments, centerLabel }: { segments: DonutSegment[]; centerLabel?: string }) {
  const total = segments.reduce((s, seg) => s + seg.value, 0);
  if (total === 0) return null;

  const r = 52;
  const strokeWidth = 22;
  const circumference = 2 * Math.PI * r;

  let cumulative = 0;
  const arcs = segments.map((seg) => {
    const fraction = seg.value / total;
    const dash = fraction * circumference;
    const gap = circumference - dash;
    const offset = -cumulative * circumference;
    cumulative += fraction;
    return { ...seg, dash, gap, offset, pct: Math.round(fraction * 100) };
  });

  return (
    <div className="donut-wrap">
      <div className="donut-figure">
        <svg width="140" height="140" viewBox="0 0 140 140">
          <g transform="rotate(-90 70 70)">
            {arcs.map((a, i) => (
              <circle
                key={i}
                cx="70"
                cy="70"
                r={r}
                fill="none"
                stroke={a.color}
                strokeWidth={strokeWidth}
                strokeDasharray={`${a.dash} ${a.gap}`}
                strokeDashoffset={a.offset}
              />
            ))}
          </g>
        </svg>
        {centerLabel && <div className="donut-center">{centerLabel}</div>}
      </div>
      <div className="donut-legend">
        {arcs.map((a, i) => (
          <div className="donut-legend-row" key={i}>
            <span className="donut-dot" style={{ background: a.color }} />
            <span className="donut-legend-label">{a.label}</span>
            <span className="donut-legend-value">{a.value} · {a.pct}%</span>
          </div>
        ))}
      </div>
    </div>
  );
}
