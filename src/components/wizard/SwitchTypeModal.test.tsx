import { describe, it, expect, vi } from "vitest";
import { render, screen, fireEvent } from "@testing-library/react";
import { SwitchTypeModal } from "./SwitchTypeModal";

describe("SwitchTypeModal", () => {
  it("renders three type cards", () => {
    render(<SwitchTypeModal onPick={() => {}} onClose={() => {}} />);
    expect(screen.getByText(/single repo/i)).toBeInTheDocument();
    expect(screen.getByText(/monorepo/i)).toBeInTheDocument();
    expect(screen.getByText(/workspace/i)).toBeInTheDocument();
  });

  it("picking a card calls onPick with the type", () => {
    const onPick = vi.fn();
    render(<SwitchTypeModal onPick={onPick} onClose={() => {}} />);
    fireEvent.click(screen.getByRole("button", { name: /single repo/i }));
    expect(onPick).toHaveBeenCalledWith("single_repo");
  });

  it("close button calls onClose", () => {
    const onClose = vi.fn();
    render(<SwitchTypeModal onPick={() => {}} onClose={onClose} />);
    fireEvent.click(screen.getByRole("button", { name: /cancel/i }));
    expect(onClose).toHaveBeenCalled();
  });
});
