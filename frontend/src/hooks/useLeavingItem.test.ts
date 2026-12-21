import { act, renderHook } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import useLeavingItem from "@/hooks/useLeavingItem";

const ash = { id: "ash" };
const birch = { id: "birch" };

beforeEach(() => { vi.useFakeTimers(); });
afterEach(() => { vi.useRealTimers(); });

function setup(items: { id: string }[]) {
  const hook = renderHook(({ list }) => useLeavingItem(list), { initialProps: { list: items } });
  return {
    ids: () => hook.result.current.rows.map(({ id }) => id),
    leavingId: () => hook.result.current.leavingId,
    setLeaving: (item: { id: string } | null) => act(() => hook.result.current.setLeaving(item)),
    show: (list: { id: string }[]) => hook.rerender({ list }),
  };
}

describe("useLeavingItem", () => {
  it("keeps the last deleted item briefly, then lets it go without any animation event", () => {
    const list = setup([ash]);
    list.setLeaving(ash);
    expect(list.leavingId()).toBeNull();
    list.show([]);
    expect(list.ids()).toEqual(["ash"]);
    expect(list.leavingId()).toBe("ash");
    act(() => { vi.advanceTimersByTime(500); });
    expect(list.ids()).toEqual([]);
  });

  it("changes nothing when the delete fails", () => {
    const list = setup([ash, birch]);
    list.setLeaving(ash);
    list.setLeaving(null);
    expect(list.ids()).toEqual(["ash", "birch"]);
    list.show([birch]);
    expect(list.ids()).toEqual(["birch"]);
  });

  it("gives a second deleted item its full time", () => {
    const list = setup([ash, birch]);
    list.setLeaving(ash);
    list.show([birch]);
    act(() => { vi.advanceTimersByTime(300); });
    list.setLeaving(birch);
    list.show([]);
    act(() => { vi.advanceTimersByTime(300); });
    expect(list.ids()).toEqual(["birch"]);
    act(() => { vi.advanceTimersByTime(200); });
    expect(list.ids()).toEqual([]);
  });
});
