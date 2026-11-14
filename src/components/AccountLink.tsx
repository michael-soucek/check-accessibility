"use client";

// "Sign in" or "Your scans" in the header. Asked from the browser (GET
// /api/auth/me) so the layout doesn't read cookies and pages can be static.
// Until the answer arrives it shows "Sign in", which still works for a
// signed-in visitor: /signin sends them on to /account.

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";

export function AccountLink() {
  const path = usePathname();
  const [signedIn, setSignedIn] = useState(false);
  useEffect(() => {
    let live = true;
    fetch("/api/auth/me", { cache: "no-store" })
      .then((r) => (r.ok ? r.json() : { signedIn: false }))
      .then((d: { signedIn?: boolean }) => live && setSignedIn(Boolean(d.signedIn)))
      .catch(() => {});
    return () => {
      live = false;
    };
  }, [path]); // re-ask after navigation: signing in or out changes the answer
  return signedIn ? <Link href="/account">Your scans</Link> : <Link href="/signin">Sign in</Link>;
}
