import { describe, expect, it } from "vitest";
import { createSignInLink, deleteAccount, normalizeEmail, publicUrl, redeemToken, userForSession } from "./auth";
import { db } from "./db";

const tokenOf = (link: string) => new URL(link).searchParams.get("token")!;

describe("sign-in by email link", () => {
  it("accepts real-looking addresses and cleans them", () => {
    expect(normalizeEmail("  Pat@Example.COM ")).toBe("pat@example.com");
    expect(normalizeEmail("not-an-email")).toBeNull();
    expect(normalizeEmail("a@b")).toBeNull();
    expect(normalizeEmail("<script>@x.com")).toBeNull();
    expect(normalizeEmail(42)).toBeNull();
  });

  it("builds links from the configured address, never the request", () => {
    const made = createSignInLink("host@example.com");
    if (made === "too-many") throw new Error("unexpected");
    expect(made.link.startsWith(`${publicUrl()}/signin/verify?token=`)).toBe(true);
  });

  it("stores only a hash of the token", () => {
    const made = createSignInLink("hash@example.com");
    if (made === "too-many") throw new Error("unexpected");
    const rows = db().prepare("SELECT token_hash FROM login_tokens WHERE email = ?").all("hash@example.com") as { token_hash: string }[];
    expect(rows.map((r) => r.token_hash)).not.toContain(tokenOf(made.link));
  });

  it("a link works once, creates the account, and gives a working session", () => {
    const made = createSignInLink("once@example.com");
    if (made === "too-many") throw new Error("unexpected");
    const first = redeemToken(tokenOf(made.link));
    expect(first?.user.email).toBe("once@example.com");
    expect(userForSession(first!.sessionValue)?.email).toBe("once@example.com");
    expect(redeemToken(tokenOf(made.link))).toBeNull(); // second use fails
  });

  it("an expired link fails", () => {
    const t0 = Date.now();
    const made = createSignInLink("late@example.com", t0);
    if (made === "too-many") throw new Error("unexpected");
    expect(redeemToken(tokenOf(made.link), t0 + 16 * 60 * 1000)).toBeNull();
  });

  it("junk tokens and sessions are rejected", () => {
    expect(redeemToken("x")).toBeNull();
    expect(redeemToken("A".repeat(43))).toBeNull();
    expect(userForSession("nope")).toBeNull();
    expect(userForSession(undefined)).toBeNull();
  });

  it("at most 3 links per address per hour", () => {
    for (let i = 0; i < 3; i++) expect(createSignInLink("flood@example.com")).not.toBe("too-many");
    expect(createSignInLink("flood@example.com")).toBe("too-many");
  });

  it("deleting the account ends its sessions", () => {
    const made = createSignInLink("bye@example.com");
    if (made === "too-many") throw new Error("unexpected");
    const s = redeemToken(tokenOf(made.link))!;
    deleteAccount(s.user.id);
    expect(userForSession(s.sessionValue)).toBeNull();
  });
});
