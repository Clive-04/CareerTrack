import { act, renderHook } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import useNewIds from "@/hooks/useNewIds";

beforeEach(() => { vi.useFakeTimers(); });
afterEach(() => { vi.useRealTimers(); });

describe("useNewIds", () => {
  it("calls an added item new once, not the first loaded ones", () => {
    const hook = renderHook(({ ids, loading }) => useNewIds(ids, loading), { initialProps: { ids: [] as string[], loading: true } });
    hook.rerender({ ids: ["a"], loading: false });
    expect([...hook.result.current]).toEqual([]);
    hook.rerender({ ids: ["a", "b"], loading: false });
    expect([...hook.result.current]).toEqual(["b"]);
    act(() => { vi.advanceTimersByTime(1000); });
    expect([...hook.result.current]).toEqual([]);
  });
});
