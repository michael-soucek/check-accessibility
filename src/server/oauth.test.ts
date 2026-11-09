import { beforeAll, describe, expect, it } from "vitest";
import { checkState, enabledProviders, identify, startOAuth, userForIdentity } from "./oauth";
import { createSignInLink, redeemToken } from "./auth";

beforeAll(() => {
  process.env.GOOGLE_CLIENT_ID = "test-google-id";
  process.env.GOOGLE_CLIENT_SECRET = "s";
  process.env.GITHUB_CLIENT_ID = "test-github-id";
  process.env.GITHUB_CLIENT_SECRET = "s";
});

// A fake fetch that answers like Google/GitHub would.
const json = (body: unknown, status = 200) => new Response(JSON.stringify(body), { status });
const idToken = (claims: object) =>
  `x.${Buffer.from(JSON.stringify(claims)).toString("base64url")}.sig`;
const google = (claims: object) => (async () => json({ id_token: idToken(claims) })) as unknown as typeof fetch;
const goodClaims = () => ({
  iss: "https://accounts.google.com",
  aud: "test-google-id",
  exp: Math.floor(Date.now() / 1000) + 600,
  sub: "g-123",
  email: "Sam@Example.com",
  email_verified: true,
});
function github(emails: unknown) {
  return (async (url: string) =>
    url.includes("access_token")
      ? json({ access_token: "t" })
      : url.endsWith("/user")
        ? json({ id: 42 })
        : json(emails)) as unknown as typeof fetch;
}

describe("Continue with Google / GitHub", () => {
  it("only shows providers that are configured", () => {
    expect(enabledProviders()).toEqual(["google", "github"]);
  });

  it("sends Google a state and a PKCE challenge, and remembers them", () => {
    const s = startOAuth("google")!;
    const u = new URL(s.redirect);
    expect(u.hostname).toBe("accounts.google.com");
    expect(u.searchParams.get("scope")).toBe("openid email");
    expect(u.searchParams.get("code_challenge_method")).toBe("S256");
    const [, state, verifier] = s.cookie.split(".");
    expect(u.searchParams.get("state")).toBe(state);
    expect(checkState("google", state, s.cookie)).toBe(verifier);
  });

  it("rejects a callback whose state doesn't match this browser (login CSRF)", () => {
    const s = startOAuth("google")!;
    expect(checkState("google", "someone-elses-state", s.cookie)).toBeNull();
    expect(checkState("github", s.cookie.split(".")[1], s.cookie)).toBeNull();
    expect(checkState("google", "x", undefined)).toBeNull();
  });

  it("reads a verified Google email", async () => {
    expect(await identify("google", "code", "v", google(goodClaims()))).toEqual({ subject: "g-123", email: "sam@example.com" });
  });

  it("refuses Google tokens that are unverified, for another app, or expired", async () => {
    await expect(identify("google", "c", "v", google({ ...goodClaims(), email_verified: false }))).rejects.toThrow();
    await expect(identify("google", "c", "v", google({ ...goodClaims(), aud: "other-app" }))).rejects.toThrow();
    await expect(identify("google", "c", "v", google({ ...goodClaims(), exp: 1 }))).rejects.toThrow();
    await expect(identify("google", "c", "v", google({ ...goodClaims(), iss: "https://evil.example" }))).rejects.toThrow();
  });

  it("uses GitHub's primary VERIFIED email, never an unverified one", async () => {
    const r = await identify("github", "c", "v", github([
      { email: "unverified@x.com", primary: true, verified: false },
      { email: "ok@x.com", primary: false, verified: true },
    ]));
    expect(r).toEqual({ subject: "42", email: "ok@x.com" });
    await expect(identify("github", "c", "v", github([{ email: "a@x.com", primary: true, verified: false }]))).rejects.toThrow();
  });

  it("Google and an email link with the same address reach the same account", () => {
    const made = createSignInLink("same@example.com");
    if (made === "too-many") throw new Error();
    const viaEmail = redeemToken(new URL(made.link).searchParams.get("token")!)!.user;
    const viaGoogle = userForIdentity("google", "g-same", "same@example.com");
    expect(viaGoogle.id).toBe(viaEmail.id);
  });

  it("a known identity keeps its account even if the email changed at Google", () => {
    const first = userForIdentity("google", "g-moves", "old@example.com");
    const later = userForIdentity("google", "g-moves", "new@example.com");
    expect(later.id).toBe(first.id);
  });
});
