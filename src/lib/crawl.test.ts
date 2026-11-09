import { describe, expect, it } from "vitest";
import { candidate, folderOf, parseRobots, parseSitemap, pickPages, robotsAllows, templateGroup } from "./crawl";

describe("robots.txt", () => {
  const robots = parseRobots(`
# comment
User-agent: Googlebot
Disallow: /only-google-cares

User-agent: otherbot
User-agent: *
Disallow: /admin
Disallow: /*.php$
Allow: /admin/public
Sitemap: https://example.com/sitemap.xml
`);

  it("reads only the rules for everyone (*), and the sitemap", () => {
    expect(robots.disallow).toEqual(["/admin", "/*.php$"]);
    expect(robots.allow).toEqual(["/admin/public"]);
    expect(robots.sitemaps).toEqual(["https://example.com/sitemap.xml"]);
  });

  it("longest match wins, Allow wins a tie, $ means end of path", () => {
    expect(robotsAllows(robots, "/only-google-cares")).toBe(true);
    expect(robotsAllows(robots, "/admin/users")).toBe(false);
    expect(robotsAllows(robots, "/admin/public/page")).toBe(true);
    expect(robotsAllows(robots, "/index.php")).toBe(false);
    expect(robotsAllows(robots, "/index.php?x=1")).toBe(true);
    expect(robotsAllows(robots, "/about")).toBe(true);
  });

  it("an empty Disallow blocks nothing", () => {
    expect(robotsAllows(parseRobots("User-agent: *\nDisallow:"), "/anything")).toBe(true);
  });
});

describe("sitemap.xml", () => {
  it("reads page URLs, decoding &amp;", () => {
    const xml = `<urlset><url><loc>https://a.com/</loc></url><url><loc> https://a.com/x?a=1&amp;b=2 </loc></url></urlset>`;
    expect(parseSitemap(xml)).toEqual({ urls: ["https://a.com/", "https://a.com/x?a=1&b=2"], sitemaps: [] });
  });
  it("recognises a sitemap index", () => {
    const xml = `<sitemapindex><sitemap><loc><![CDATA[https://a.com/s1.xml]]></loc></sitemap></sitemapindex>`;
    expect(parseSitemap(xml)).toEqual({ urls: [], sitemaps: ["https://a.com/s1.xml"] });
  });
});

describe("which links are pages worth scanning", () => {
  const host = "a.com";
  it("keeps same-site pages and cleans them", () => {
    expect(candidate("https://a.com/about?utm_source=x&b=2&a=1#team", host)).toBe("https://a.com/about?a=1&b=2");
  });
  it("skips other sites, files, and links that do something", () => {
    expect(candidate("https://b.com/", host)).toBeNull();
    expect(candidate("https://a.com/report.pdf", host)).toBeNull();
    expect(candidate("https://a.com/logout", host)).toBeNull();
    expect(candidate("https://a.com/cart/add?id=3", host)).toBeNull();
    expect(candidate("mailto:hi@a.com", host)).toBeNull();
    expect(candidate("https://a.com:8080/", host)).toBeNull();
  });
});

describe("choosing a representative sample", () => {
  it("groups pages by kind", () => {
    expect(templateGroup("https://a.com/")).toBe("/");
    expect(templateGroup("https://a.com/Blog/2024/post")).toBe("blog/3");
    expect(templateGroup("https://a.com/contact")).toBe("contact/1");
  });

  it("takes one of each kind before a second of any", () => {
    const start = "https://a.com/";
    const blog = [1, 2, 3, 4, 5].map((n) => `https://a.com/blog/post-${n}`);
    const picked = pickPages(start, [...blog, "https://a.com/contact", "https://a.com/shop/item/1", start], 5);
    expect(picked).toEqual([
      start,
      "https://a.com/blog/post-1",
      "https://a.com/contact",
      "https://a.com/shop/item/1",
      "https://a.com/blog/post-2",
    ]);
  });

  it("stays in the start page's folder first, then fills from the rest of the site", () => {
    const start = "https://a.com/demo/before/home.html";
    expect(folderOf(start)).toBe("/demo/before/");
    const picked = pickPages(
      start,
      ["https://a.com/", "https://a.com/legal", "https://a.com/demo/before/news.html", "https://a.com/demo/before/tickets.html"],
      4,
    );
    expect(picked).toEqual([start, "https://a.com/demo/before/news.html", "https://a.com/demo/before/tickets.html", "https://a.com/"]);
  });

  it("respects robots.txt and the limit", () => {
    const robots = parseRobots("User-agent: *\nDisallow: /private");
    const picked = pickPages("https://a.com/", ["https://a.com/private/x", "https://a.com/a", "https://a.com/b"], 2, robots);
    expect(picked).toEqual(["https://a.com/", "https://a.com/a"]);
  });
});
