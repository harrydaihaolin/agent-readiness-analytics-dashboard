import { describe, it, expect } from "vitest";
import { render, screen } from "@testing-library/react";
import { WaterFlowBar } from "./WaterFlowBar";

describe("WaterFlowBar", () => {
  it("renders a progress bar with width matching pct", () => {
    render(<WaterFlowBar pct={60} />);
    const bar = screen.getByRole("progressbar");
    expect(bar.getAttribute("aria-valuenow")).toBe("60");
    expect(bar.getAttribute("aria-valuemax")).toBe("100");
  });

  it("clamps pct < 0 to 0 and > 100 to 100", () => {
    const { rerender } = render(<WaterFlowBar pct={-10} />);
    expect(screen.getByRole("progressbar").getAttribute("aria-valuenow")).toBe("0");
    rerender(<WaterFlowBar pct={150} />);
    expect(screen.getByRole("progressbar").getAttribute("aria-valuenow")).toBe("100");
  });
});
