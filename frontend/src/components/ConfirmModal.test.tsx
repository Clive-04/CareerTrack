import { act, fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import ConfirmModal from "@/components/ConfirmModal";

const props = { title: "Delete this job?", confirmLabel: "Delete job", onCancel: vi.fn(), onConfirm: vi.fn() };
const button = (name: string) => screen.getByRole("button", { name });

describe("ConfirmModal", () => {
  it("describes the target and focuses Cancel", () => {
    const onCancel = vi.fn();
    render(<ConfirmModal {...props} open description="Frontend Developer will be deleted." onCancel={onCancel} />);

    expect(screen.getByRole("alertdialog", { name: "Delete this job?" })).toHaveAccessibleDescription("Frontend Developer will be deleted.");
    expect(button("Cancel")).toHaveFocus();
    fireEvent.keyDown(document, { key: "Escape" });
    expect(onCancel).toHaveBeenCalledOnce();
  });

  it("confirms once, and can't be closed until that finishes", async () => {
    let finish = () => {};
    const onCancel = vi.fn();
    const onConfirm = vi.fn(() => new Promise<void>((resolve) => { finish = resolve; }));
    render(<ConfirmModal {...props} open description="Text" onCancel={onCancel} onConfirm={onConfirm} />);

    fireEvent.click(button("Delete job"));
    fireEvent.click(button("Delete job"));
    fireEvent.keyDown(document, { key: "Escape" });
    expect(onConfirm).toHaveBeenCalledOnce();
    expect(onCancel).not.toHaveBeenCalled();
    expect(button("Close")).toBeDisabled();
    await act(async () => finish());
    expect(button("Delete job")).toBeEnabled();
  });

  it("shows an error, and leaves the page once closed", async () => {
    const { rerender } = render(<ConfirmModal {...props} open description="Text" error="The job could not be deleted." />);
    expect(screen.getByRole("alert")).toHaveTextContent("The job could not be deleted.");
    await act(async () => rerender(<ConfirmModal {...props} open={false} description={null} />));
    expect(screen.queryByRole("alertdialog")).not.toBeInTheDocument();
  });
});
