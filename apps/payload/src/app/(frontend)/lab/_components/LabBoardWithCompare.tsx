"use client";

import { useState, useCallback } from "react";
import { LabBoard } from "./LabBoard";
import { CompareBar } from "./CompareBar";
import { CompareModal } from "./CompareModal";
import type { LabModel, LabSuite, LabResult } from "@/lib/lab/feed";

// ---------------------------------------------------------------------------
// Props
// ---------------------------------------------------------------------------

type LabBoardWithCompareProps = {
  models: LabModel[];
  suites: LabSuite[];
  cellEntries: [string, LabResult][];
  modelNames: Map<string, string>;
};

// ---------------------------------------------------------------------------
// Component
// ---------------------------------------------------------------------------

export function LabBoardWithCompare({
  models,
  suites,
  cellEntries,
  modelNames,
}: LabBoardWithCompareProps) {
  const [selected, setSelected] = useState<string[]>([]);
  const [boardKey, setBoardKey] = useState(0);
  const [compareOpen, setCompareOpen] = useState(false);

  const handleClear = useCallback(() => {
    setSelected([]);
    setBoardKey((k) => k + 1); // remount LabBoard to reset its internal state
  }, []);

  return (
    <>
      <LabBoard
        key={boardKey}
        models={models}
        suites={suites}
        cellEntries={cellEntries}
        onSelectionChange={setSelected}
      />
      <CompareBar
        selected={selected}
        modelNames={modelNames}
        onCompare={() => setCompareOpen(true)}
        onClear={handleClear}
      />
      <CompareModal
        open={compareOpen}
        onClose={() => setCompareOpen(false)}
        selected={selected}
        models={models}
        suites={suites}
        cellEntries={cellEntries}
        modelNames={modelNames}
      />
    </>
  );
}
