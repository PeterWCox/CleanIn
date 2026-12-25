import { developmentOutputDirectory } from "@petercoxhatesbridges/extension-tooling/paths";
import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import { resolve } from "node:path";
import manifest from "./public/manifest.json";
import { extensionName, extensionVersion } from "./extension.config";

const production = process.env.CLEANIN_PRODUCTION === "1";
export default defineConfig({
  root: "src",
  publicDir: "../public",
  plugins: [
    react(),
    {
      name: "development-branding",
      generateBundle() {
        if (production) return;
        const icons = Object.fromEntries(
          Object.entries(manifest.icons).map(([size, path]) => [
            size, path.replace("icons/", "icons/beta/"),
          ]),
        );
        this.emitFile({
          type: "asset",
          fileName: "manifest.json",
          source: JSON.stringify({
            ...manifest,
            icons,
            action: { ...manifest.action, default_icon: icons },
          }, null, 2) + "\n",
        });
      },
    },
    {
      name: "watch-extension-manifest",
      apply: "build",
      buildStart() {
        this.addWatchFile(resolve("public/manifest.json"));
      },
    },
  ],
  define: {
    __CLEANIN_BETA__: JSON.stringify(!production),
    __CLEANIN_NAME__: JSON.stringify(extensionName),
    __CLEANIN_VERSION__: JSON.stringify(extensionVersion),
  },
  build: {
    outDir: production
      ? resolve(process.env.CLEANIN_OUT_DIR ?? "dist")
      : developmentOutputDirectory("CleanIn"),
    emptyOutDir: true,
    rollupOptions: {
      input: {
        popup: resolve("src/popup/popup.html"),
        background: resolve("src/service-worker.ts"),
      },
      output: {
        entryFileNames: (chunk) =>
          chunk.name === "background" ? "background.js" : "popup/popup.js",
      },
    },
  },
});
