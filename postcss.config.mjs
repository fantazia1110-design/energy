import fs from "node:fs";
import path from "node:path";

/*
 * Tailwind CSS v4 auto-detects class candidates by recursively scanning the
 * *entire* `process.cwd()` (`@tailwindcss/postcss` option `base`, see
 * node_modules/@tailwindcss/postcss/dist/index.d.mts). Every file under the
 * project root that is not git-ignored is handed to the native
 * `@tailwindcss/oxide` scanner.
 *
 * This repository keeps large generated artefacts in the project root that are
 * NOT covered by .gitignore — an unpacked Electron distribution
 * (`desktop-fresh-*`), staged Next.js output (`.next-runtime-verify-*`) and
 * `desktop-resources/`. Scanning them makes oxide exhaust memory and abort:
 *
 *   memory allocation of 8053063680 bytes failed
 *
 * which kills `next dev` while PostCSS processes `globals.css`. It is a native
 * (Rust) allocation, so `NODE_OPTIONS=--max-old-space-size` cannot help.
 *
 * Scoping the scan explicitly to `src/` keeps the candidate set to the actual
 * application source (~520 files) and makes the CSS pipeline independent of
 * whatever build artefacts happen to live in the project root.
 */
const projectRoot = process.cwd();
const srcDir = path.join(projectRoot, "src");
const scanBase = fs.existsSync(srcDir) ? srcDir : projectRoot;

const postcssConfig = {
  plugins: {
    "@tailwindcss/postcss": { base: scanBase },
  },
};

export default postcssConfig;
