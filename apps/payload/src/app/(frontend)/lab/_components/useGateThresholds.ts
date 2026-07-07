"use client";

import { useEffect, useState } from "react";
import { FALLBACK_GATES, GATES_URL, type GateThresholds } from "./lab-gates";

/**
 * Fetch gate thresholds from the HF dataset on mount, returning FALLBACK_GATES
 * until they load (and permanently if the fetch fails). Aborts the in-flight
 * request on unmount, so a late resolve never calls setState on a dead
 * component.
 *
 * Consolidates the byte-identical gate-fetch effect that previously lived in
 * both LabBoard and CompareModal.
 */
export function useGateThresholds(): GateThresholds {
  const [gates, setGates] = useState<GateThresholds>(FALLBACK_GATES);

  useEffect(() => {
    const controller = new AbortController();
    fetch(GATES_URL, { signal: controller.signal })
      .then((res) => {
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        return res.json() as Promise<GateThresholds>;
      })
      .then((data) => setGates(data))
      .catch(() => {
        // keep the fallback (also swallows the AbortError on unmount)
      });
    return () => controller.abort();
  }, []);

  return gates;
}
