# CleanIn

- Pushes to `main` automatically build and submit the exact commit to the Chrome Web Store for review, with publication after approval. Release builds automatically synchronize manifest and package versions using an increasing patch version. `codex/dev` pushes remain build-only. See `docs/chrome-store-release.md`.
- This folder is a standalone Chrome extension. Keep changes scoped to the extension and follow its existing build and release setup.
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
