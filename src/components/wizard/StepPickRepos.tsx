import { useMemo, useState } from "react";

import { useOnboarding } from "@/api/onboardingContext";
import { Button } from "@/components/Button";
import { color, fontSize, space } from "@/design/tokens";

import { FlatPicker } from "./FlatPicker";
import { GroupedPicker } from "./GroupedPicker";

import type { WorkspaceType } from "@/types/onboarding";

interface Props {
  onNext: (selectedPaths: string[]) => void;
  committedType: WorkspaceType;
}

export function StepPickRepos({ onNext, committedType }: Props) {
  const { state } = useOnboarding();
  const repos = useMemo(() => state?.enumeration.repos ?? [], [state]);
  const allPaths = useMemo(() => repos.map((r) => r.path), [repos]);

  const [selected, setSelected] = useState<Set<string>>(() => {
    const prior = state?.selection?.selected_paths;
    if (prior && prior.length > 0) return new Set(prior);
    return new Set(allPaths);
  });
  const [layout, setLayout] = useState<"flat" | "grouped">(
    committedType === "monorepo" ? "grouped" : "flat",
  );

  if (!state) return null;

  const toggle = (path: string) => {
    setSelected((s) => {
      const next = new Set(s);
      if (next.has(path)) next.delete(path);
      else next.add(path);
      return next;
    });
  };

  const selectAll = () => setSelected(new Set(allPaths));
  const clearAll = () => setSelected(new Set());

  return (
    <div>
      <h1 style={{ fontSize: fontSize["2xl"], color: color.textPrimary, margin: 0 }}>
        Pick repos to score
      </h1>
      <p style={{ color: color.textMuted, marginTop: space.sm }}>
        {committedType === "monorepo"
          ? "Pick which packages you want included in the scan."
          : "Pick which repos you want included in the scan."}
      </p>

      {/* Toolbar */}
      <div
        style={{
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          margin: `${space["2xl"]}px 0 ${space.lg}px 0`,
          padding: `${space.md}px ${space.lg}px`,
          background: color.bgSurfaceRaised,
          borderRadius: 8,
        }}
      >
        <div style={{ color: color.textMuted, fontSize: fontSize.sm }}>
          {selected.size} of {allPaths.length} selected
        </div>
        <div style={{ display: "flex", gap: space.sm }}>
          <Button variant="ghost" onClick={selectAll}>Select all</Button>
          <Button variant="ghost" onClick={clearAll}>Clear</Button>
          <Button
            variant="ghost"
            onClick={() => setLayout((l) => (l === "flat" ? "grouped" : "flat"))}
            aria-label="Toggle layout"
          >
            {layout === "flat" ? "Group by folder" : "Flatten"}
          </Button>
        </div>
      </div>

      {layout === "flat" ? (
        <FlatPicker repos={repos} selected={selected} onToggle={toggle} />
      ) : (
        <GroupedPicker repos={repos} selected={selected} onToggle={toggle} />
      )}

      <div
        style={{
          marginTop: space["3xl"],
          display: "flex",
          justifyContent: "flex-end",
        }}
      >
        <Button
          variant="primary"
          disabled={selected.size === 0}
          onClick={() => onNext(Array.from(selected))}
        >
          Next: Start →
        </Button>
      </div>
    </div>
  );
}
