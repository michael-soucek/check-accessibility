"use client";

// The email box on /signin. Same accessibility pattern as the scan form:
// a real label, errors linked with aria-describedby and announced, focus
// back to the input on error; success is announced and replaces the form.

import { useRef, useState } from "react";

export function SignInForm() {
  const inputRef = useRef<HTMLInputElement>(null);
  const [email, setEmail] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [sending, setSending] = useState(false);
  const [sentTo, setSentTo] = useState<string | null>(null);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (sending) return;
    setError(null);
    setSending(true);
    try {
      const res = await fetch("/api/auth/request", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error ?? "Something went wrong.");
      setSentTo(email.trim());
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong.");
      inputRef.current?.focus();
    } finally {
      setSending(false);
    }
  }

  if (sentTo) {
    return (
      <div className="progress-box" role="status">
        <h2>Check your email</h2>
        <p>
          We sent a sign-in link to <strong>{sentTo}</strong>. It works once and expires in 15 minutes. If it
          isn’t there in a minute, look in your spam folder.
        </p>
        <p>
          <button type="button" className="button secondary" onClick={() => setSentTo(null)}>
            Use a different email
          </button>
        </p>
      </div>
    );
  }

  return (
    <form className="scan-form" onSubmit={submit} noValidate>
      <div className="field">
        <label htmlFor="email">Email address</label>
        <p className="hint" id="email-hint">
          We’ll email you a link to sign in. No password needed. New here? The same link creates your account.
        </p>
        <div className="url-row">
          <input
            ref={inputRef}
            id="email"
            name="email"
            type="email"
            autoComplete="email"
            spellCheck={false}
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            aria-invalid={error ? true : undefined}
            aria-describedby={error ? "email-hint email-error" : "email-hint"}
          />
          <button type="submit" className="button" aria-disabled={sending}>
            {sending ? "Sending…" : "Email me a link"}
          </button>
        </div>
        {error && (
          <p id="email-error" className="form-error" role="alert">
            {error}
          </p>
        )}
      </div>
    </form>
  );
}
