# Chrome Web Store Listing — CleanLinkedIn

Last updated: 2026-12-20

<!-- BEGIN:store-listing -->
## Store listing

**Name** CleanLinkedIn - Hide LinkedIn ads (100% working), suggested posts & media

**Short description** Hide or fade suggested and promoted LinkedIn posts, photos, videos and link previews. Clear sidebar news, puzzles and ads.

### Detailed description

CleanLinkedIn is a free Chrome extension that makes your LinkedIn feed easier to use and less distracting.

Features

✓ Hide promoted posts.
✓ Hide suggested posts.
✓ Hide sidebar ads, news and puzzles.

Other useful features

✓ Hide feed photos and videos, then reveal them when you want to.
✓ Hide photos and videos in comments.
✓ Hide link preview cards while keeping post text and inline links.
✓ Hide milestone artwork.

Your preferences are saved automatically and synced through Chrome.

CleanLinkedIn will always be free. It does not collect browsing data or send LinkedIn page content to a server.

Reviews are appreciated if CleanLinkedIn makes your LinkedIn feed more useful for you. Suggestions and bug reports are welcome too.

CleanLinkedIn works with the English LinkedIn interface. Changes to LinkedIn’s layout can affect detection.

This independent extension is not affiliated with or endorsed by LinkedIn.
<!-- END:store-listing -->

- Version: 2.0.0 (Manifest V3)
- Item ID: `nhnfpheccmajiphgfdehelakpblamgjp`
- Category: Social Networking
- Language: English (United Kingdom)

## Single purpose

Make the LinkedIn feed easier to read by letting users show, dim or hide unwanted feed content and sidebar sections using settings in the extension popup.

## Permissions justification

| Permission | Purpose |
| --- | --- |
| `scripting` | Load the feed filtering script on eligible LinkedIn tabs, including tabs already open when CleanLinkedIn starts. |
| `storage` | Save display preferences and sync them through Chrome; export and restore settings backups. No LinkedIn credentials or profile data are stored. |
| LinkedIn host permissions | Apply filters on the LinkedIn homepage and `/feed` paths. No other website access is requested. |

Permissions and host access are unchanged in 2.0.0.

## Privacy and data use

No developer-operated data collection, analytics or network transmission exists in the extension. Page content is inspected on the device to apply filters. Preferences use Chrome sync; backups are user-managed JSON files. Store dashboard analytics are separate from extension behaviour.

The existing dashboard has no data-collection categories selected and all three data-use certifications selected. Preserve these disclosures. The privacy-policy URL is currently blank in the dashboard; no policy URL was invented or added for this draft.

## Graphics and assets

The manifest references icons at 16, 32, 48, 64 and 128 pixels. Use `public/icons/icon128.png` for the store listing icon.

Generated promotional previews matching TLDA’s simple white layout, bold feature text and free badge:

| Asset | Dimensions | File | Status |
| --- | --- | --- | --- |
| Small promo tile | 440 × 280 | `store/promo-small-v5.jpg` | Submitted with 2.0.0 |
| Marquee promo tile | 1400 × 560 | `store/promo-marquee-v5.jpg` | Submitted with 2.0.0 |

Both exports are opaque JPEGs. The current v5 pair has a compact header with a slightly larger logo and the free badge at the top right. It omits the subtitle and uses “Hide suggested/promoted posts” and “Hide feed photos & videos”. They use CleanIn’s blue logo and describe current feed, sidebar, photo and video controls.

## Distribution and developer

Published listing: public, publisher `peter.w.cox`. The published version observed on 2026-11-23 is 1.5.2. Keep existing distribution, contact details and publication preferences.

## Build and release

GitHub Actions: `.github/workflows/build-extension.yml` follows TLDA’s release workflow: pushes to `main` and `codex/dev`, plus manual runs, install with a frozen pnpm lockfile, build a production package, check version consistency and JavaScript syntax, create a versioned ZIP, then upload it inside the `chrome-store-zip` artifact. The job has a 15-minute timeout and action versions are pinned to commit hashes. Run tests and type checking before pushing; they are separate from the release packaging flow. Store upload is manual and does not submit the item for review.

## Version history

| Version | Date | Changes | Status |
| --- | --- | --- | --- |
| 2.0.0 | 2026-11-23 | Show/Fade/Hide controls with icons and info tips; media reveal buttons; updated popup; backup and restore; legacy settings support. New-position artwork remains visible. | Submitted for review; automatic publication |

| Next patch | 2026-12-20 | Improved sidebar news, puzzle and ad filtering as cards load, and detection of promoted partnership posts. | Local development |

## Review notes

CleanIn 2.0.0 was submitted for review on 2026-11-23 with automatic publication after approval, following explicit user authorization. The dashboard confirmed “Your extension was submitted for review”. English LinkedIn UI is required; LinkedIn layout changes can affect detection. The retired new-position preference is accepted only for legacy compatibility and has no filtering effect.

### Listing refresh — 2026-11-29

The dashboard confirmed version 2.0.0 is published. Saved a new listing draft with the description above and the user-supplied screenshot first. The previous screenshot remains second. The new image is `screenshots/cleanin-webstore-2026-11-29.jpg` (1280 × 800 opaque JPEG), proportionally resized with a small white pad to preserve the full capture. No package change or review submission was made.

### Development fixes — 2026-11-30

- Hidden photo grids and photos with credentials or tagged-person controls now collapse their full attachment space; revealing restores the complete attachment.

- Added an independent Show, Fade or Hide filter for LinkedIn milestone celebration artwork, keeping post text visible. Defaults to Show.

- Milestone reveal buttons align with other media controls, use “Show Milestone”, and collapse the generated caption together with the artwork.

## GitHub Actions API releases — 2 December 2026

Manual status, draft-upload and submit-for-review operations are defined in `.github/workflows/chrome-store-release.yml`. See [credential setup and release instructions](docs/chrome-store-release.md). Account linkage and repository variables must be configured before API use. No store upload or submission was performed as part of adding this workflow.

## Draft package 2.0.1 — 2 December 2026

Patch version bump for the latest committed extension build. Chrome Web Store API confirmed draft package 2.0.1 uploaded successfully (`SUCCEEDED`) on 2 December 2026. No permission changes or review submission. Existing uncommitted local changes are excluded.

## Development copy — 4 December 2026

- Hidden media and milestone reveal buttons now use “Show” and “Hide”. Refresh any feed screenshots showing the previous labels before the next listing update.

## Development feature — 4 December 2026

- Added an independent Links Show/Fade/Hide setting, defaulting to Show. Hide collapses the complete article preview behind Show/Hide while preserving post text and inline links. Refresh Feed popup screenshots for the new Links row.

## Production releases — 4 December 2026

Pushes to `main` build and submit the exact commit for Chrome Web Store review, with automatic publication after approval. Release versions are generated in CI; development branch pushes remain build-only. This release includes Links Show/Fade/Hide controls and shorter reveal labels.

## Development fix — 12 December 2026

- The Links setting now covers LinkedIn newsletter cards, including both the cover and article summary.

## Icon correction — 13 December 2026

Removed the black matte around the rounded corners of the blue production and purple development icons. The corrected 128 × 128 production PNG is ready for the listing. The public listing icon has not been updated.

### Popup typography release 2.0.25 — 13 December 2026

The package uses the shared Space Grotesk popup title and tab heading styles. The previously pending submission was replaced with version 2.0.25. The Chrome Web Store API returned `PENDING_REVIEW`.

Release run: https://github.com/PeterWCox/CleanIn/actions/runs/49004767838

## Brush icon refresh — 20 December 2026

The production icon now combines the LinkedIn mark with a navy-handled, orange-bristled brush matching CleanYoutube. The purple development variant uses the same composition. The five manifest icon sizes and `logo.png` use the new artwork. Refresh the store icon, promo tiles and screenshots before the next release.

## Rename — 20 December 2026

Renamed the extension to CleanLinkedIn in the manifest, popup and listing. The same Chrome Web Store item and backup identity are retained.

## Version 2.0.26 submitted — 20 December 2026

The production brush icon and renamed listing description were saved in the publisher dashboard. Release run https://github.com/PeterWCox/CleanIn/actions/runs/50655822666 submitted source `302df0e` for review with automatic publication. The dashboard confirmed CleanLinkedIn version 2.0.26 Pending review on the existing item ID.

## Version 2.0.27 submitted — 20 December 2026

Updated the package title and generated listing description. Release run https://github.com/PeterWCox/CleanIn/actions/runs/50657812616 submitted source `64e3a6a` with automatic publication. Verified Pending review and exact equality with the generated description.
