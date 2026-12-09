import { validateExtension, zipExtension } from "@petercoxhatesbridges/extension-tooling";

const directory = process.env.EXTENSION_PACKAGE_DIR ?? "dist";
const { version } = validateExtension({
  directory,
  sourceVersions: ["public/manifest.json", "package.json"],
});
if (process.argv.includes("--zip")) {
  zipExtension({
    directory,
    archive: `artifacts/cleanin-chrome-store-v${version}.zip`,
    excludeSourceMaps: true,
  });
}
