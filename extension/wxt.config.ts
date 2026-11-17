import { defineConfig } from "wxt";
import { createRequire } from "node:module";
import path from "node:path";
import type { Plugin } from "vite";

const require = createRequire(import.meta.url);
const SITE_SRC = path.resolve(__dirname, "../src");

/**
 * The website's shared code imports itself as "@/lib/...", "@/components/...".
 * WXT reserves "@" for the extension's own folder, so this plugin points those
 * four folders at the website's src/ instead, ahead of WXT's alias.
 * (The extension's own files use relative imports.)
 */
function sharedSiteCode(): Plugin {
  return {
    name: "shared-site-code",
    enforce: "post",
    config(config) {
      const entry = { find: /^@\/(lib|components|styles|data)\//, replacement: `${SITE_SRC}/$1/` };
      const current = config.resolve?.alias ?? {};
      const list = Array.isArray(current) ? current : Object.entries(current).map(([find, replacement]) => ({ find, replacement }));
      config.resolve = { ...config.resolve, alias: [entry, ...list] };
    },
  };
}

// The end-to-end test can't click the toolbar icon, which is what grants
// activeTab. Its build (CA_E2E=1, written to a separate folder that is never
// published) gets access to 127.0.0.1 only, where the test serves its page.
const E2E = process.env.CA_E2E === "1";

// See DECISIONS.md (step 10) for why WXT, and why these permissions.
export default defineConfig({
  outDir: E2E ? ".output-e2e" : ".output",
  modules: ["@wxt-dev/module-react"],
  // "@/..." means the WEBSITE's src folder, so the extension reuses the site's
  // rules, scoring, fix guides and report instead of copying them.
  // The extension's own files use relative imports.
  vite: () => ({
    plugins: [sharedSiteCode()],
    resolve: {
      // The shared files live outside this folder; make sure they use OUR copy
      // of React and axe-core, never a second one from the website's node_modules.
      dedupe: ["react", "react-dom", "axe-core"],
    },
  }),
  manifest: {
    name: "Check Accessibility",
    description:
      "Check the page you're on against WCAG, right in your browser. Works on pages behind a login. Nothing is uploaded.",
    homepage_url: "https://checkaccessibility.org",
    // activeTab: we can read a page ONLY after you click our icon (or press the
    // shortcut) on it, and only that tab. No access to your browsing otherwise.
    permissions: ["activeTab", "scripting", "sidePanel", "storage"],
    // Test builds only: CA_E2E_HOSTS="<all_urls>" lets the real-sites test open any site.
    ...(E2E ? { host_permissions: [process.env.CA_E2E_HOSTS || "http://127.0.0.1/*"] } : {}),
    action: { default_title: "Check this page for accessibility problems (Alt+Shift+A)" },
    commands: {
      _execute_action: {
        suggested_key: { default: "Alt+Shift+A" },
        description: "Check the current page",
      },
    },
  },
  hooks: {
    // axe-core is injected into the page being checked as its own file.
    "build:publicAssets": (_wxt, assets) => {
      assets.push({ absoluteSrc: require.resolve("axe-core/axe.min.js"), relativeDest: "axe.min.js" });
    },
  },
});
