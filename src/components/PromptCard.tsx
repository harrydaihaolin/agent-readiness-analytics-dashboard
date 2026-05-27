// One interactive prompt rendered inside the PromptsQueue.
//
// One card per prompt kind (6 total). The cards share a thin shell with
// title / hint / action buttons; only the body differs. The card POSTs
// the answer through `dashboardClient.answerPrompt` and either:
//   - the parent's optimistic update removes it from the queue (default),
//   - the SSE provider's `prompt.answered` event removes it (real path).
// The card disables itself on click to prevent double-submission.

import { useState } from "react";
import { Button } from "./Button";
import { DashboardApiError, answerPrompt } from "@/api/dashboardClient";
import { color, radius } from "@/design/tokens";
import type {
  ClassifyPromptPayload,
  ClarifyPromptPayload,
  MembersPromptPayload,
  PromptAnswer,
  PromptRecord,
  RatifyPromptPayload,
  TopActionPromptPayload,
  UmbrellaPromptPayload,
} from "@/types";

interface CardProps {
  scanId: string;
  prompt: PromptRecord;
  fetcher?: typeof fetch;
  onAnswered?: (promptId: string) => void;
}

export function PromptCard(props: CardProps) {
  const { prompt } = props;
  const payload = prompt.payload;
  if (!payload) {
    return null; // requested without payload — defensive only
  }
  switch (payload.type) {
    case "classify":
      return <ClassifyCard {...props} payload={payload} />;
    case "members":
      return <MembersCard {...props} payload={payload} />;
    case "umbrella":
      return <UmbrellaCard {...props} payload={payload} />;
    case "topaction":
      return <TopActionCard {...props} payload={payload} />;
    case "ratify":
      return <RatifyCard {...props} payload={payload} />;
    case "clarify":
      return <ClarifyCard {...props} payload={payload} />;
  }
}

// ---------------------------------------------------------------------
// Shell + send helper
// ---------------------------------------------------------------------

interface ShellProps {
  title: string;
  hint?: string;
  default_action?: PromptRecord["default_action"];
  children: React.ReactNode;
}

function Shell({ title, hint, default_action, children }: ShellProps) {
  return (
    <div
      style={{
        background: color.bgSurface,
        border: `1px solid ${color.borderDefault}`,
        borderRadius: radius.card,
        padding: 12,
        marginBottom: 12,
      }}
    >
      <div
        style={{
          fontSize: 11,
          color: color.accentPrimary,
          textTransform: "uppercase",
          letterSpacing: "0.06em",
          marginBottom: 4,
        }}
      >
        {title}
      </div>
      {hint && (
        <div style={{ fontSize: 13, color: color.textPrimary, marginBottom: 8 }}>
          {hint}
        </div>
      )}
      {children}
      {default_action && (
        <div
          style={{
            fontSize: 10,
            color: color.textFaint,
            marginTop: 8,
            textTransform: "uppercase",
            letterSpacing: "0.04em",
          }}
        >
          Default if unanswered: {JSON.stringify(default_action)}
        </div>
      )}
    </div>
  );
}

function useSubmit(props: CardProps) {
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const submit = async (answer: PromptAnswer) => {
    setBusy(true);
    setErr(null);
    try {
      await answerPrompt(props.scanId, props.prompt.prompt_id, answer, props.fetcher);
      props.onAnswered?.(props.prompt.prompt_id);
    } catch (e) {
      setErr(
        e instanceof DashboardApiError
          ? `Submit failed (HTTP ${e.status})`
          : e instanceof Error
            ? e.message
            : "Submit failed",
      );
    } finally {
      setBusy(false);
    }
  };
  return { submit, busy, err };
}

function ErrLine({ message }: { message: string | null }) {
  if (!message) return null;
  return (
    <div style={{ fontSize: 11, color: color.danger, marginTop: 6 }}>{message}</div>
  );
}

// ---------------------------------------------------------------------
// Individual cards
// ---------------------------------------------------------------------

function ClassifyCard(p: CardProps & { payload: ClassifyPromptPayload }) {
  const { payload } = p;
  const { submit, busy, err } = useSubmit(p);
  return (
    <Shell
      title="Classify workspace"
      hint="Which of these best matches the workspace?"
      default_action={p.prompt.default_action}
    >
      <div style={{ display: "flex", flexWrap: "wrap", gap: 6 }}>
        {payload.options.map((o) => (
          <Button
            key={o.id}
            variant="secondary"
            disabled={busy}
            onClick={() => submit({ type: "classify", option_id: o.id })}
            aria-label={`classify-${o.id}`}
          >
            {o.label}{" "}
            <span style={{ color: color.textFaint, marginLeft: 6 }}>
              ({(o.confidence * 100).toFixed(0)}%)
            </span>
          </Button>
        ))}
      </div>
      <ErrLine message={err} />
    </Shell>
  );
}

function MembersCard(p: CardProps & { payload: MembersPromptPayload }) {
  const { payload } = p;
  const [selected, setSelected] = useState<Set<string>>(
    () => new Set(payload.preselected),
  );
  const { submit, busy, err } = useSubmit(p);
  const toggle = (id: string) => {
    const next = new Set(selected);
    if (next.has(id)) next.delete(id);
    else next.add(id);
    setSelected(next);
  };
  return (
    <Shell
      title="Select members"
      hint="Which repos belong to this workspace?"
      default_action={p.prompt.default_action}
    >
      <div style={{ display: "flex", flexDirection: "column", gap: 4 }}>
        {payload.candidates.map((c) => (
          <label
            key={c.id}
            style={{
              fontSize: 13,
              color: color.textPrimary,
              display: "flex",
              alignItems: "center",
              gap: 6,
            }}
          >
            <input
              type="checkbox"
              checked={selected.has(c.id)}
              onChange={() => toggle(c.id)}
              aria-label={`member-${c.id}`}
            />{" "}
            {c.name}
            <span style={{ color: color.textFaint, fontSize: 11 }}>
              ({c.detected_type})
            </span>
          </label>
        ))}
      </div>
      <div style={{ marginTop: 8 }}>
        <Button
          variant="primary"
          disabled={busy}
          onClick={() =>
            submit({ type: "members", included: Array.from(selected) })
          }
          aria-label="members-submit"
        >
          {busy ? "Submitting…" : "Submit"}
        </Button>
      </div>
      <ErrLine message={err} />
    </Shell>
  );
}

function UmbrellaCard(p: CardProps & { payload: UmbrellaPromptPayload }) {
  const { payload } = p;
  const [pick, setPick] = useState<string | null>(payload.preselected_id ?? null);
  const { submit, busy, err } = useSubmit(p);
  return (
    <Shell
      title="Pick umbrella manifest"
      hint="Which ontology manifest is the workspace umbrella?"
      default_action={p.prompt.default_action}
    >
      {payload.candidates.map((c) => (
        <label
          key={c.id}
          style={{
            fontSize: 13,
            color: color.textPrimary,
            display: "flex",
            gap: 6,
            alignItems: "center",
          }}
        >
          <input
            type="radio"
            checked={pick === c.id}
            onChange={() => setPick(c.id)}
            name={`umbrella-${p.prompt.prompt_id}`}
            aria-label={`umbrella-${c.id}`}
          />{" "}
          <code style={{ fontSize: 12 }}>{c.path}</code>
        </label>
      ))}
      <div style={{ marginTop: 8 }}>
        <Button
          variant="primary"
          disabled={busy || pick === null}
          onClick={() =>
            pick && submit({ type: "umbrella", manifest_id: pick })
          }
          aria-label="umbrella-submit"
        >
          {busy ? "Submitting…" : "Submit"}
        </Button>
      </div>
      <ErrLine message={err} />
    </Shell>
  );
}

function TopActionCard(p: CardProps & { payload: TopActionPromptPayload }) {
  const { payload } = p;
  const { submit, busy, err } = useSubmit(p);
  return (
    <Shell
      title="Apply top action?"
      hint={`Run check ${payload.check_id}? The scanner can apply the structured fix and run verify.`}
      default_action={p.prompt.default_action}
    >
      {payload.fix_hint && (
        <pre
          style={{
            background: color.bgCanvas,
            padding: 8,
            borderRadius: 4,
            fontSize: 12,
            color: color.textPrimary,
            margin: "4px 0 8px",
            overflowX: "auto",
          }}
        >
          {payload.fix_hint}
        </pre>
      )}
      <div style={{ display: "flex", gap: 6 }}>
        <Button
          variant="primary"
          disabled={busy}
          onClick={() => submit({ type: "topaction", decision: "apply" })}
          aria-label="topaction-apply"
        >
          Apply
        </Button>
        <Button
          variant="secondary"
          disabled={busy}
          onClick={() => submit({ type: "topaction", decision: "skip" })}
          aria-label="topaction-skip"
        >
          Skip
        </Button>
      </div>
      <ErrLine message={err} />
    </Shell>
  );
}

function RatifyCard(p: CardProps & { payload: RatifyPromptPayload }) {
  const { payload } = p;
  const { submit, busy, err } = useSubmit(p);
  return (
    <Shell
      title="Ratify proposal"
      hint={`Finding ${payload.finding_id}. Suggested: ${payload.suggested_action}.`}
      default_action={p.prompt.default_action}
    >
      <div style={{ display: "flex", flexWrap: "wrap", gap: 6 }}>
        {(["accept", "reject", "open_pr", "defer"] as const).map((d) => (
          <Button
            key={d}
            variant={d === payload.suggested_action ? "primary" : "secondary"}
            disabled={busy}
            onClick={() => submit({ type: "ratify", decision: d })}
            aria-label={`ratify-${d}`}
          >
            {d.replace("_", " ")}
          </Button>
        ))}
      </div>
      <ErrLine message={err} />
    </Shell>
  );
}

function ClarifyCard(p: CardProps & { payload: ClarifyPromptPayload }) {
  const { payload } = p;
  const [text, setText] = useState("");
  const { submit, busy, err } = useSubmit(p);
  return (
    <Shell
      title="Clarification needed"
      hint={payload.question}
      default_action={p.prompt.default_action}
    >
      {payload.suggested_answers.length > 0 && (
        <div style={{ display: "flex", flexWrap: "wrap", gap: 6, marginBottom: 6 }}>
          {payload.suggested_answers.map((s) => (
            <Button
              key={s}
              variant="secondary"
              disabled={busy}
              onClick={() => submit({ type: "clarify", option_id: s })}
              aria-label={`clarify-suggested-${s}`}
            >
              {s}
            </Button>
          ))}
        </div>
      )}
      {payload.allow_freeform && (
        <div style={{ display: "flex", gap: 6 }}>
          <input
            type="text"
            value={text}
            onChange={(e) => setText(e.target.value)}
            placeholder="type your answer"
            aria-label="clarify-freeform"
            style={{
              flex: 1,
              background: color.bgCanvas,
              border: `1px solid ${color.borderDefault}`,
              borderRadius: 4,
              padding: "6px 8px",
              fontSize: 13,
              color: color.textPrimary,
            }}
          />
          <Button
            variant="primary"
            disabled={busy || !text.trim()}
            onClick={() => submit({ type: "clarify", freeform: text.trim() })}
            aria-label="clarify-submit"
          >
            Submit
          </Button>
        </div>
      )}
      <ErrLine message={err} />
    </Shell>
  );
}
