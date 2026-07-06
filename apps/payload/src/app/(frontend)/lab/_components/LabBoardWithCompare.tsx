"use client";

import { useState, useCallback } from "react";
import { LabBoard } from "./LabBoard";
import { CompareBar } from "./CompareBar";
import type { LabModel, LabSuite, LabResult } from "@/lib/lab/feed";

// ---------------------------------------------------------------------------
// Props
// ---------------------------------------------------------------------------

type LabBoardWithCompareProps = {
  models: LabModel[];
  suites: LabSuite[];
  cellEntries: [string, LabResult][];
  modelNames: Map<string, string>;
  onCompare?: (selected: string[]) => void;
};

// ---------------------------------------------------------------------------
// Component
// ---------------------------------------------------------------------------

export function LabBoardWithCompare({
  models,
  suites,
  cellEntries,
  modelNames,
  onCompare,
}: LabBoardWithCompareProps) {
  const [selected, setSelected] = useState<string[]>([]);
  const [boardKey, setBoardKey] = useState(0);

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
        onCompare={onCompare ?? (() => {})}
        onClear={handleClear}
      />
    </>
  );
}
