# Chrome Web Store releases

Pushing to **main** automatically builds the exact pushed commit, uploads it, and submits it for review, with automatic publication after approval. The workflow generates an increasing patch version and synchronizes the manifest and package versions automatically. Other branches remain build-only.

For a manual operation, run **Actions → Chrome Web Store release → Run workflow** on the branch to release. The selected branch is built; the default is `main`.

- `status` (default): read current store status and verify authentication; no build or upload.
- `upload`: build and save a new draft ZIP; do not submit for review.
- `publish`: build, upload, then submit for review with automatic publication after approval.

Release builds assign the version automatically before uploading. ZIP uploads do not update listing text, screenshots, privacy disclosures or visibility. Complete those in the dashboard first. A successful submission is not proof of approval or publication; run `status` or check the dashboard later. Upload processing is polled for up to five minutes and any failure prevents submission. Runs are serialized per repository.

## One-time account setup

Chosen project: `monzobudgetapp` (project number `1091148975463`).

Configured on 2 December 2026:

- APIs enabled: Chrome Web Store, IAM, IAM Credentials and Security Token Service.
- Service account: `chrome-store-publisher@monzobudgetapp.iam.gserviceaccount.com`.
- Provider: `projects/1091148975463/locations/global/workloadIdentityPools/chrome-store-github/providers/github`.
- Both repository-specific Workload Identity User bindings are installed, restricted by the provider to the release workflows and branches below.
- `CWS_WORKLOAD_IDENTITY_PROVIDER` and `CWS_SERVICE_ACCOUNT` repository variables are set in both repositories.
- Dashboard service account linked to publisher `752aa291-dc26-4c32-8970-5fc1f666f34e`; `CWS_PUBLISHER_ID` is configured in both repositories.
- Live OIDC authentication and Chrome Store status query passed: [verification run](https://github.com/PeterWCox/CleanIn/actions/runs/46876416059). No ZIP was uploaded and no review submission was made.

Authentication uses GitHub OIDC / Google Workload Identity Federation through a service account. No private key or refresh token is stored in GitHub.

1. In the chosen Google Cloud project, enable **Chrome Web Store API**, **IAM Service Account Credentials API**, **Security Token Service API**, and **IAM API** as needed.
2. Create a service account named `chrome-store-publisher`; it needs no project-wide role.
3. In [Chrome Developer Dashboard](https://chrome.google.com/webstore/devconsole), add its email under **Account → service account**. One service account can manage both extensions when they share a publisher. Read the publisher ID from **Publisher → Settings**; do not assume the dashboard URL is the API publisher ID.
4. Create a Workload Identity Pool and an OIDC provider with issuer `https://token.actions.githubusercontent.com`. Map `google.subject=assertion.sub`, `attribute.repository_id=assertion.repository_id`, and `attribute.repository_owner_id=assertion.repository_owner_id`.
5. Restrict the provider condition to PeterWCox’s numeric GitHub owner ID (`51972024`) and repository IDs. For a shared pool, permit only CleanIn (`1202779578`) and TLDA (`1432985192`). Also restrict `assertion.ref` to the release branches (`refs/heads/main` and `refs/heads/codex/dev`) and `assertion.workflow_ref` to each repository's `.github/workflows/chrome-store-release.yml` on those branches. These restrictions are enforced by Google, not caller-controlled workflow inputs.
6. On the service account, grant **Workload Identity User** (`roles/iam.workloadIdentityUser`) separately to each repository principal set: `principalSet://iam.googleapis.com/projects/PROJECT_NUMBER/locations/global/workloadIdentityPools/POOL_ID/attribute.repository_id/REPOSITORY_ID`. Do not grant a project-wide role or trust the whole pool.
7. Add these **repository Actions variables** in both GitHub repositories (Settings → Secrets and variables → Actions → Variables):

| Variable | Value |
| --- | --- |
| `CWS_WORKLOAD_IDENTITY_PROVIDER` | `projects/PROJECT_NUMBER/locations/global/workloadIdentityPools/POOL_ID/providers/PROVIDER_ID` |
| `CWS_SERVICE_ACCOUNT` | Service account email |
| `CWS_PUBLISHER_ID` | Publisher ID from the dashboard |

The workflow pins this repository's item ID to `nhnfpheccmajiphgfdehelakpblamgjp`. If the extensions have different publishers, configure separate service accounts/providers and variables.

After propagation, run `status` first. For a manual release, run `upload` for a draft or `publish` for review and publication. A push to `main` uses `publish` automatically; other pushes never upload or submit.

## References

- [Chrome API setup and upload semantics](https://developer.chrome.com/docs/webstore/using-api)
- [Chrome service account linkage](https://developer.chrome.com/docs/webstore/service-accounts)
- [Google GitHub auth and federation setup](https://github.com/google-github-actions/auth#setup)

### Automatic versions

Every push to the release branch runs the publishing workflow. Release builds add the workflow run number to the checked-in patch version, so no manual version bump is needed. Retries of the same run reuse its version. Source files are updated only in the CI checkout; no bot commit is created. Keep the checked-in version baseline stable between releases. Status checks do not change versions.

## Publisher correction — 4 December 2026

CleanIn now belongs to publisher `d2e5a3e3-751f-40c7-b1e1-4872e8578316`, shared with TLDA. Updated the CleanIn repository variable after the initial release received a 403 for the previous publisher. A read-only Chrome Store status check confirmed access to CleanIn under the current publisher: https://github.com/PeterWCox/CleanIn/actions/runs/47170263182. The original setup values above are historical.

### Replacing a pending review

The store blocks new uploads while review is pending. When intentionally replacing that submission, manually run `publish` on `main` with `replace_pending_review` enabled. This cancels the current review before uploading the selected revision and restarts review. Automatic pushes never cancel a review.
