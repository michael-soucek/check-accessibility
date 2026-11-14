// schema.org data for search engines. "<" is escaped so no value can close the script tag.
import Link from "next/link";
import { SITE_URL } from "@/lib/site";

export function JsonLd({ data }: { data: object }) {
  return <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(data).replace(/</g, "\\u003c") }} />;
}

/** A visible breadcrumb trail plus the matching BreadcrumbList data. The last item is the current page. */
export function Breadcrumbs({ items }: { items: { name: string; path: string }[] }) {
  return (
    <>
      <nav aria-label="Breadcrumb" className="breadcrumbs">
        <ol>
          {items.map((it, i) =>
            i === items.length - 1 ? (
              <li key={it.path} aria-current="page">
                {it.name}
              </li>
            ) : (
              <li key={it.path}>
                <Link href={it.path}>{it.name}</Link>
              </li>
            ),
          )}
        </ol>
      </nav>
      <JsonLd
        data={{
          "@context": "https://schema.org",
          "@type": "BreadcrumbList",
          itemListElement: items.map((it, i) => ({ "@type": "ListItem", position: i + 1, name: it.name, item: `${SITE_URL}${it.path}` })),
        }}
      />
    </>
  );
}
