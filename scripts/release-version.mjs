import { setReleaseVersion } from "@petercoxhatesbridges/extension-tooling";

setReleaseVersion({
  manifestPath: "public/manifest.json",
  versionFiles: ["package.json"],
});
