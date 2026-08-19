"use client";

import { useEffect, useRef, useState } from "react";

/**
 * Malá "wow" animácia pri prvom vykreslení KPI dlaždice - číslo sa krátko odpočíta
 * smerom hore k finálnej hodnote namiesto toho, aby sa objavilo naraz. Zámerne
 * jednoduché (bez knižnice), trvá cca 700ms.
 */
export function CountUp({ value, suffix = "" }: { value: number; suffix?: string }) {
  const [display, setDisplay] = useState(0);
  const startRef = useRef<number | null>(null);

  useEffect(() => {
    let raf: number;
    const duration = 700;
    function tick(ts: number) {
      if (startRef.current === null) startRef.current = ts;
      const elapsed = ts - startRef.current;
      const progress = Math.min(1, elapsed / duration);
      const eased = 1 - Math.pow(1 - progress, 3);
      setDisplay(Math.round(value * eased));
      if (progress < 1) raf = requestAnimationFrame(tick);
    }
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [value]);

  return <>{display.toLocaleString("sk-SK")}{suffix}</>;
}
