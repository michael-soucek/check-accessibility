// /contrast-checker: the WCAG contrast maths from src/lib/contrast.ts as a tool.
// The explanation is server-rendered (readable by search engines and without
// JavaScript); the checker itself also renders on the server with a sample pair.
import Link from "next/link";
import { AppSchema } from "@/components/AppSchema";
import { ContrastChecker } from "@/components/ContrastChecker";
import { Breadcrumbs } from "@/components/JsonLd";
import { pageMeta } from "@/lib/meta";

const DESCRIPTION =
  "Check the contrast ratio of two colours against WCAG AA and AAA, for normal and large text, and get the closest text colour that passes. Free, in your browser.";

export const metadata = pageMeta({
  title: "Color Contrast Checker: WCAG AA/AAA Ratio + Suggested Fix",
  description: DESCRIPTION,
  path: "/contrast-checker",
  absolute: true,
});

export default function ContrastPage() {
  return (
    <article className="explainer">
      <AppSchema path="/contrast-checker" name="Colour contrast checker" description={DESCRIPTION} />
      <Breadcrumbs
        items={[
          { name: "Home", path: "/" },
          { name: "Contrast checker", path: "/contrast-checker" },
        ]}
      />
      <h1>Colour contrast checker</h1>
      <p className="lede">
        Enter a text colour and a background colour to see their contrast ratio, whether they pass WCAG at Level AA and
        AAA, and the closest text colour that would pass.
      </p>

      <ContrastChecker />

      <h2>What the numbers mean</h2>
      <p>
        WCAG measures contrast as a ratio from 1:1 (the same colour twice) to 21:1 (black on white). It compares the{" "}
        <em>relative luminance</em> of the two colours, how bright each looks to the human eye: (L1 + 0.05) ÷ (L2 +
        0.05), where L1 is the lighter colour. Green counts most and blue least, because that is how our eyes work.
      </p>
      <ul>
        <li>
          <strong>Level AA</strong> (<Link href="/wcag/1-4-3-contrast-minimum">1.4.3 Contrast (Minimum)</Link>): at
          least 4.5:1 for normal text and 3:1 for large text. This is the level most laws and contracts require.
        </li>
        <li>
          <strong>Level AAA</strong> (<Link href="/wcag/1-4-6-contrast-enhanced">1.4.6 Contrast (Enhanced)</Link>): at
          least 7:1 for normal text and 4.5:1 for large text.
        </li>
        <li>
          <strong>Icons and controls</strong> (<Link href="/wcag/1-4-11-non-text-contrast">1.4.11 Non-text Contrast</Link>
          , Level AA): at least 3:1 for the parts of buttons, form fields and icons that people need to see to use them.
        </li>
      </ul>
      <p>
        <strong>Large text</strong> means at least 24px (18pt), or at least 18.66px (14pt) if bold. The thresholds are
        exact: 4.49:1 does not pass 4.5:1, so this checker never rounds a ratio up.
      </p>

      <h2>How the suggested colour is chosen</h2>
      <p>
        If the pair fails, the checker mixes your text colour towards black (on a light background) or white (on a dark
        one) in 1% steps and stops at the first mix that passes. The hue stays the same and the change is as small as
        possible. For example, grey <code>#777777</code> on white is 4.47:1 and fails AA; the suggestion is{" "}
        <code>#767676</code> (4.54:1), the lightest grey that passes. If no text colour can reach the target on your
        background, change the background instead.
      </p>
      <p>Our page scanner uses the same code, so a scan report suggests the same colours.</p>

      <h2>What a contrast checker can’t tell you</h2>
      <ul>
        <li>
          Text on photos, gradients or semi-transparent backgrounds has no single background colour. Check the lightest
          and darkest parts behind the text by eye.
        </li>
        <li>Text in images (logos, banners) has to meet the same ratios, and needs a person to check it.</li>
        <li>
          Logos and purely decorative text are exempt, and so is text in controls nobody can use (disabled buttons).
        </li>
        <li>
          Colour alone shouldn’t carry meaning, such as a link that is only a different colour from the text around it
          (see <Link href="/rules/link-in-text-block">links must be distinguishable without relying on colour</Link>).
        </li>
      </ul>
      <p>
        To find every low-contrast element on a page at once, <Link href="/">scan the page</Link>: the report lists each
        one with its ratio and a suggested colour. Fix guide:{" "}
        <Link href="/rules/color-contrast">elements must meet minimum colour contrast</Link>.
      </p>
    </article>
  );
}
