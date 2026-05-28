import { describe, it, expect } from "vitest";
import { render, screen } from "@testing-library/react";
import { WizardLayout } from "./WizardLayout";

describe("WizardLayout", () => {
  it("renders the step strip with the correct number of dots", () => {
    render(
      <WizardLayout steps={["Detected", "Pick repos", "Start"]} currentStep={0}>
        <div>body</div>
      </WizardLayout>,
    );
    expect(screen.getAllByRole("listitem")).toHaveLength(3);
    expect(screen.getByText("Detected")).toBeInTheDocument();
    expect(screen.getByText("Pick repos")).toBeInTheDocument();
    expect(screen.getByText("Start")).toBeInTheDocument();
  });

  it("highlights the current step", () => {
    render(
      <WizardLayout steps={["A", "B", "C"]} currentStep={1}>
        <div>body</div>
      </WizardLayout>,
    );
    const items = screen.getAllByRole("listitem");
    expect(items[1].getAttribute("data-active")).toBe("true");
    expect(items[0].getAttribute("data-active")).toBe("false");
  });

  it("supports a 2-step single_repo flow", () => {
    render(
      <WizardLayout steps={["Detected", "Start"]} currentStep={0}>
        <div>body</div>
      </WizardLayout>,
    );
    expect(screen.getAllByRole("listitem")).toHaveLength(2);
  });
});
