// Container that surfaces every pending prompt as a PromptCard, sorted
// by enqueue time (oldest first). When the queue is empty the queue
// renders nothing — the sidebar / page can still show a count.
//
// Optimistic-update note: the SSE provider's `prompt.answered` event
// is what authoritatively removes a prompt from the queue, but we
// optimistically hide it on POST success so the user isn't confused
// by a half-second flicker before the SSE round-trip completes.

import { useState } from "react";
import { PromptCard } from "./PromptCard";
import { color } from "@/design/tokens";
import type { PromptRecord } from "@/types";

interface Props {
  scanId: string;
  prompts: PromptRecord[];
  fetcher?: typeof fetch;
}

export function PromptsQueue({ scanId, prompts, fetcher }: Props) {
  const [optimisticallyHidden, setHidden] = useState<Set<string>>(new Set());
  const visible = prompts.filter((p) => !optimisticallyHidden.has(p.prompt_id));

  if (visible.length === 0) return null;

  const onAnswered = (promptId: string) =>
    setHidden((prev) => {
      const next = new Set(prev);
      next.add(promptId);
      return next;
    });

  return (
    <section aria-label="pending-prompts">
      <div
        style={{
          fontSize: 11,
          color: color.accentPrimary,
          textTransform: "uppercase",
          letterSpacing: "0.06em",
          marginBottom: 6,
        }}
      >
        Pending prompts ({visible.length})
      </div>
      {visible.map((p) => (
        <PromptCard
          key={p.prompt_id}
          scanId={scanId}
          prompt={p}
          fetcher={fetcher}
          onAnswered={onAnswered}
        />
      ))}
    </section>
  );
}
