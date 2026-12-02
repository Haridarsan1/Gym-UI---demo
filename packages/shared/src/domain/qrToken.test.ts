import { afterEach, describe, expect, it, vi } from "vitest";
import { newInviteToken, newQrToken } from "@/domain/qrToken";

afterEach(() => vi.unstubAllGlobals());

describe("newQrToken", () => {
  it("is qr- and 26 lowercase base32 characters", () => {
    expect(newQrToken()).toMatch(/^qr-[a-z2-7]{26}$/);
  });

  it("does not repeat (1,000 tokens, all different)", () => {
    expect(new Set(Array.from({ length: 1000 }, newQrToken)).size).toBe(1000);
  });

  it("uses every part of the alphabet, so no position is predictable", () => {
    const seen = Array.from({ length: 26 }, () => new Set<string>());
    for (let i = 0; i < 2000; i++) [...newQrToken().slice(3)].forEach((ch, at) => seen[at]!.add(ch));
    for (const s of seen) expect(s.size).toBeGreaterThan(28);
  });

  it("takes its bytes from crypto.getRandomValues, with no Math.random fallback", () => {
    const random = vi.spyOn(Math, "random");
    const getRandomValues = vi.fn((a: Uint8Array) => a.fill(0));
    vi.stubGlobal("crypto", { getRandomValues });
    expect(newQrToken()).toBe(`qr-${"a".repeat(26)}`);
    expect(getRandomValues).toHaveBeenCalledOnce();
    expect(random).not.toHaveBeenCalled();
  });

  it("refuses to make a weaker token when there is no secure random source", () => {
    vi.stubGlobal("crypto", undefined);
    expect(() => newQrToken()).toThrow(/secure random/);
  });
});

describe("newInviteToken", () => {
  it("is inv_ and 26 lowercase base32 characters", () => {
    expect(newInviteToken()).toMatch(/^inv_[a-z2-7]{26}$/);
  });

  it("does not repeat (1,000 tokens, all different)", () => {
    expect(new Set(Array.from({ length: 1000 }, newInviteToken)).size).toBe(1000);
  });

  it("takes its bytes from crypto.getRandomValues, with no Math.random fallback, and refuses without a secure source", () => {
    const random = vi.spyOn(Math, "random");
    const getRandomValues = vi.fn((a: Uint8Array) => a.fill(31));
    vi.stubGlobal("crypto", { getRandomValues });
    expect(newInviteToken()).toBe(`inv_${"7".repeat(26)}`);
    expect(random).not.toHaveBeenCalled();
    vi.stubGlobal("crypto", undefined);
    expect(() => newInviteToken()).toThrow(/secure random/);
  });
});
