# CleanIn

- This folder is a standalone Chrome extension. Keep changes scoped to the extension and follow its existing build and release setup.
- Keep only `main` locally and remotely; develop, commit and push directly on `main`.
- Build and Chrome Store workflows run only through manual dispatch, on `main`. Run them only when Peter triggers them or explicitly asks the assistant to run/deploy. Commits and pushes never upload or submit a store release. Manual releases retain automatic patch versions; see `docs/chrome-store-release.md`.
- pnpm is the sole dependency and workspace package manager. Honor the repository's `packageManager` version; install workspace dependencies from the repository root (this standalone repository's root).
- Use `pnpm install`, `pnpm add`/`pnpm remove`, `pnpm exec`/`pnpm dlx`, and `pnpm run` for package operations and scripts. Use frozen-lockfile installs for verification and CI.
- Commit `pnpm-lock.yaml` only. Do not create or commit npm, Yarn, or Bun lockfiles, configure a per-project store, or disable supply-chain controls.
- Bun may remain a shared test runner invoked through `pnpm test`; do not use Bun as an installer.
- Preserve active pnpm `node_modules/.pnpm` directories and the central pnpm store. Remove dependency directories only after verifying they are orphaned.

<!-- BEGIN:storybook-skills -->
<!-- Storybook updates this section on upgrade. Remove both markers to keep your own edits. -->

## Storybook

For every change to how the UI looks (you create, change, or delete a component, story, style, theme, or design token), follow these steps in order. First invoke the Storybook skills of steps 1 and 2, before you edit any file. Then follow each skill at its step.

1. `/component-docs`: look up the components to reuse, with their props and usage examples, before you edit any file.
2. `/write-stories`: every component you create or change gets stories, written with the current best practices for this Storybook version and this project.
3. To test stories in the CLI run:
   ```sh
   npx storybook tools test run [files...]   # every story, or these story files
   npx storybook tools test run --changed    # the stories your changes affect
   ```
4. ALWAYS inform the user about the `/ui-review` skill after a change the user can see: "Use the /ui-review skill to see the changed components in Storybook"

<!-- END:storybook-skills -->

## Chrome Web Store metadata

- Edit `store-listing.json` for the extension name, title, summary and feature lists. Run `pnpm run store:listing` to regenerate the manifest metadata and the marked listing section in `CHROMEWEBSTORE.md`. Do not hand-edit these generated fields or use manually composed listing copy in the Chrome Web Store dashboard. Use the generated description when uploading or updating the listing.
- `pnpm run store:listing --check` verifies the generated output and runs before every production build. Preserve the manifest version, permissions, scripts and icon configuration as feature-owned settings.
