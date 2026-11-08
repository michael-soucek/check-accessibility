import Link from "next/link";

export default function NotFound() {
  return (
    <>
      <h1>Page not found</h1>
      <p>
        That page or scan doesn’t exist. Scan results are kept for a limited time.{" "}
        <Link href="/">Check a page</Link>
      </p>
    </>
  );
}
