"use client";

import { useEffect, useRef, useState } from "react";
import type { ActivityStep } from "@/lib/types";

const ICONS: Record<ActivityStep["type"], string> = {
  thinking: "…",
  tool_call: "→",
  tool_result: "←",
  write: "✓",
  structured: "▤",
  final: "★",
  error: "✕",
};

export function ActivityLog({ steps, running }: { steps: ActivityStep[]; running: boolean }) {
  const endRef = useRef<HTMLDivElement | null>(null);
  const prevRunning = useRef(running);
  const [collapsed, setCollapsed] = useState(false);

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: "smooth", block: "end" });
  }, [steps.length]);

  // Keď agent dokončí prácu (running: true -> false), log sa sám zbalí - nech je
  // v popredí hlavne výsledok, priebeh ostáva schovaný jeden klik ďaleko. Počas
  // behu (running) sa log vždy ukazuje celý, bez ohľadu na predchádzajúci stav.
  useEffect(() => {
    if (prevRunning.current && !running) {
      setCollapsed(true);
    }
    prevRunning.current = running;
  }, [running]);

  if (steps.length === 0 && !running) return null;

  const expanded = running || !collapsed;

  return (
    <div className="activity-log">
      <button
        type="button"
        className="activity-log-header activity-log-toggle"
        onClick={() => setCollapsed((c) => !c)}
        disabled={running}
        aria-expanded={expanded}
      >
        <span className="activity-log-title">
          Agent Activity Log {running && <span className="pulse-dot" />}
        </span>
        {!running && (
          <span className="activity-log-caret">
            {collapsed ? "▸ zobraziť priebeh" : "▾ skryť priebeh"}
          </span>
        )}
      </button>
      {expanded && (
        <div className="activity-log-body">
          {steps.map((s, i) => (
            <div key={i} className={`activity-line activity-${s.type}`}>
              <span className="activity-icon">{ICONS[s.type]}</span>
              <span className="activity-text">{s.text}</span>
              {s.detail && <div className="activity-detail">{s.detail}</div>}
            </div>
          ))}
          {running && <div className="activity-line activity-thinking">agent pracuje...</div>}
          <div ref={endRef} />
        </div>
      )}
    </div>
  );
}
