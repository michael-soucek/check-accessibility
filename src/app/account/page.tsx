import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { currentUser } from "@/server/auth";
import { history } from "@/server/history";

export const metadata: Metadata = { title: "Your account", robots: { index: false } };
export const dynamic = "force-dynamic";

const STATUS: Record<string, string> = { queued: "Waiting", running: "Running", done: "Finished", error: "Failed" };

export default async function AccountPage({ searchParams }: PageProps<"/account">) {
  const user = await currentUser();
  if (!user) redirect("/signin");
  const items = await history(user.id);
  const { confirm } = await searchParams;

  return (
    <>
      <section className="hero" aria-labelledby="account-title">
        <h1 id="account-title">Your scans</h1>
        <p>
          Signed in as <strong>{user.email}</strong>. Scans you start while signed in are listed here, and your
          checklist answers are saved to your account.
        </p>
      </section>

      {items.length === 0 ? (
        <p>
          No scans yet. <Link href="/">Check a page or a site</Link>.
        </p>
      ) : (
        <div className="table-wrap report">
          <table>
            <caption>Your 50 most recent scans</caption>
            <thead>
              <tr>
                <th scope="col">Address</th>
                <th scope="col">Type</th>
                <th scope="col">Date</th>
                <th scope="col">Result</th>
              </tr>
            </thead>
            <tbody>
              {items.map((i) => (
                <tr key={i.id}>
                  <th scope="row" className="break">
                    <Link href={i.kind === "site" ? `/sites/${i.id}` : `/scans/${i.id}`}>{i.url}</Link>
                  </th>
                  <td>{i.kind === "site" ? `Site (${i.pages} pages)` : "Page"}</td>
                  <td>{new Date(i.createdAt).toISOString().slice(0, 10)}</td>
                  <td>
                    {i.status !== "done"
                      ? STATUS[i.status] ?? i.status
                      : i.score !== null
                        ? `Score ${i.score}`
                        : "Finished"}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      <p className="hint">Scans are kept for a year while you have an account (30 days without one).</p>

      <h2>Account</h2>
      <form method="post" action="/api/auth/signout">
        <button type="submit" className="button secondary">
          Sign out
        </button>
      </form>

      <h3>Delete your account</h3>
      <p>
        This deletes your account and your saved checklist answers. It can’t be undone. Your scan reports stay
        available to anyone who has their links, but are no longer connected to you.
      </p>
      <form method="post" action="/api/auth/delete" className="danger-zone">
        <div className="field">
          <label htmlFor="confirm">Type DELETE to confirm</label>
          <input
            id="confirm"
            name="confirm"
            type="text"
            autoComplete="off"
            aria-describedby={confirm ? "confirm-error" : undefined}
            aria-invalid={confirm ? true : undefined}
          />
          {confirm && (
            <p id="confirm-error" className="form-error" role="alert">
              Type DELETE in capital letters to confirm.
            </p>
          )}
        </div>
        <button type="submit" className="button danger">
          Delete my account
        </button>
      </form>
    </>
  );
}
