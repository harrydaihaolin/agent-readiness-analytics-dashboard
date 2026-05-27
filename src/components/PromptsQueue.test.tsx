import { describe, expect, it, vi } from "vitest";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { PromptsQueue } from "./PromptsQueue";
import type { PromptRecord } from "@/types";

function clarify(id: string): PromptRecord {
  return {
    seq: 1,
    event: "requested",
    prompt_id: id,
    at: "2026-01-01T00:00:00Z",
    blocking: false,
    payload: {
      type: "clarify",
      question: `q-${id}`,
      suggested_answers: [],
      allow_freeform: true,
    },
    default_action: { type: "clarify", freeform: "default" },
  };
}

function topAction(id: string): PromptRecord {
  return {
    seq: 2,
    event: "requested",
    prompt_id: id,
    at: "2026-01-01T00:00:00Z",
    blocking: true,
    payload: {
      type: "topaction",
      check_id: "ci.tests_in_workflow",
      action: {},
      verify: {},
      fix_hint: "do the thing",
    },
    default_action: { type: "topaction", decision: "skip" },
  };
}

describe("PromptsQueue", () => {
  it("renders nothing when there are no pending prompts", () => {
    const { container } = render(
      <PromptsQueue scanId="abc" prompts={[]} />,
    );
    expect(container.textContent).toBe("");
  });

  it("renders one PromptCard per pending prompt", () => {
    render(
      <PromptsQueue
        scanId="abc"
        prompts={[clarify("p-1"), topAction("p-2")]}
      />,
    );
    expect(screen.getByText(/q-p-1/)).toBeInTheDocument();
    expect(screen.getByLabelText("topaction-apply")).toBeInTheDocument();
  });

  it("optimistically hides a prompt after successful submit", async () => {
    const fetcher = vi.fn().mockResolvedValue(
      new Response(
        JSON.stringify({ accepted_at: "now", seq: 1, superseded: false }),
        { status: 200 },
      ),
    );
    render(
      <PromptsQueue
        scanId="abc"
        prompts={[clarify("p-1")]}
        fetcher={fetcher as unknown as typeof fetch}
      />,
    );
    fireEvent.change(screen.getByLabelText("clarify-freeform"), {
      target: { value: "user answer" },
    });
    fireEvent.click(screen.getByLabelText("clarify-submit"));
    await waitFor(() => expect(fetcher).toHaveBeenCalledTimes(1));
    await waitFor(() => expect(screen.queryByText(/q-p-1/)).toBeNull());
  });

  it("shows an error inline when submit fails", async () => {
    const fetcher = vi.fn().mockResolvedValue(
      new Response(JSON.stringify({ error: "unknown_prompt" }), { status: 404 }),
    );
    render(
      <PromptsQueue
        scanId="abc"
        prompts={[clarify("p-1")]}
        fetcher={fetcher as unknown as typeof fetch}
      />,
    );
    fireEvent.change(screen.getByLabelText("clarify-freeform"), {
      target: { value: "x" },
    });
    fireEvent.click(screen.getByLabelText("clarify-submit"));
    await waitFor(() =>
      expect(screen.getByText(/Submit failed/)).toBeInTheDocument(),
    );
  });
});
