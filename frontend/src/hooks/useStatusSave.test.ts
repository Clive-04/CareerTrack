import { act, renderHook } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import useStatusSave from "@/hooks/useStatusSave";

describe("useStatusSave", () => {
  it("keeps each row busy until its own save ends, then returns focus", async () => {
    const select = document.body.appendChild(document.createElement("select"));
    const { result } = renderHook(() => useStatusSave());
    const finish: Record<string, () => void> = {};
    const start = (id: string) => act(async () => { void result.current.saveStatus(id, select, () => new Promise((resolve) => { finish[id] = resolve; })); });
    await start("a");
    await start("b");
    expect(result.current.savingIds).toEqual(["a", "b"]);
    await act(async () => finish.a());
    expect(result.current.savingIds).toEqual(["b"]);
    expect(select).not.toHaveFocus();
    await act(async () => finish.b());
    expect(result.current.savingIds).toEqual([]);
    expect(select).toHaveFocus();
    select.remove();
  });
});
