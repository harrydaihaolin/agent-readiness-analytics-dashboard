import { describe, it, expect } from "vitest";
import { render, screen } from "@testing-library/react";
import { CompletionScoreboard } from "./CompletionScoreboard";

describe("CompletionScoreboard", () => {
  it("renders overall score + pillar grid", () => {
    render(
      <CompletionScoreboard
        overallScore={82.3}
        pillarScores={{ cognitive_load: 90, feedback: 80, flow: 75, safety: 85 }}
        repoCount={5}
      />,
    );
    expect(screen.getByText("82.3")).toBeInTheDocument();
    expect(screen.getByText(/cognitive load/i)).toBeInTheDocument();
    expect(screen.getByText(/feedback/i)).toBeInTheDocument();
    expect(screen.getByText(/5 repos/i)).toBeInTheDocument();
  });
});
