import { describe, expect, it } from "vitest";
import { nextPresses } from "@/app/presenter";

describe("Shift+P three times", () => {
  it("fires on the third press within 1.5 seconds of the one before", () => {
    let s = nextPresses([], 1000);
    expect(s).toEqual({ fire: false, times: [1000] });
    s = nextPresses(s.times, 1800);
    expect(s.fire).toBe(false);
    s = nextPresses(s.times, 2600);
    expect(s).toEqual({ fire: true, times: [] });
  });

  it("starts again when the pause between two presses is too long", () => {
    const s = nextPresses([1000, 1500], 4000);
    expect(s).toEqual({ fire: false, times: [4000] });
  });

  it("starts again after it fired", () => {
    expect(nextPresses([], 5000).fire).toBe(false);
  });
});
