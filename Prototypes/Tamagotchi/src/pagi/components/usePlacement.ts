import { useEffect, useState } from "react";
import { PERCH_INSET, PERCH_OVERLAP, SITTING_SIZE } from "../config";

export type Perch = "reading" | "recommend";

export interface Placement {
  left: number;
  top: number;
}

function findPlacement(perch: Perch): Placement | null {
  const element = document.querySelector(`[data-pagi-perch="${perch}"]`);
  if (!element) return null;
  const rect = element.getBoundingClientRect();
  const top = rect.top - SITTING_SIZE.height + PERCH_OVERLAP;
  const left = rect.right - PERCH_INSET - SITTING_SIZE.width;
  const onScreen =
    top >= 0 &&
    top + SITTING_SIZE.height <= window.innerHeight &&
    left >= 0 &&
    left + SITTING_SIZE.width <= window.innerWidth;
  return onScreen ? { left, top } : null;
}

export function usePlacement(
  perch: Perch | null,
  layoutVersion: number,
): Placement | null {
  const [placement, setPlacement] = useState<Placement | null>(null);

  useEffect(() => {
    if (!perch) return;
    let frame = 0;
    const scheduleUpdate = () => {
      window.cancelAnimationFrame(frame);
      frame = window.requestAnimationFrame(() =>
        setPlacement(findPlacement(perch)),
      );
    };
    const observer = new MutationObserver(scheduleUpdate);
    observer.observe(document.body, { childList: true, subtree: true });
    window.addEventListener("scroll", scheduleUpdate, {
      capture: true,
      passive: true,
    });
    window.addEventListener("resize", scheduleUpdate);
    scheduleUpdate();
    return () => {
      window.cancelAnimationFrame(frame);
      observer.disconnect();
      window.removeEventListener("scroll", scheduleUpdate, { capture: true });
      window.removeEventListener("resize", scheduleUpdate);
    };
  }, [perch, layoutVersion]);

  return perch ? placement : null;
}
