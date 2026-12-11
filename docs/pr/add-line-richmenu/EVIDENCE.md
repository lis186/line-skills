# add-line-richmenu evidence

Branch: `add-line-richmenu`.
Baseline/main starting commit: `db1df4863a6df233e7121252a9c2aba2bfb01942`.
Implementation and source commit for final evidence: `bc6571200f91f6be117125bb020d4372cae37462`.
Evidence is committed separately after the implementation; its carrier SHA is available with `git log -1 --format=%H -- docs/pr/add-line-richmenu/EVIDENCE.md`.
Date: 2026-12-12. Runtime available here: Node v24.22.1; Node 22 was not separately exercised. No dependencies, version bumps, tags, remote changes, real LINE validation, menu creation/upload/deletion or publication.

## Baseline before changes

Clean starting HEAD was db1df48, the supplied main baseline. `npm test` ran before edits; [baseline.log](baseline.log) contains the output. Its tail (Node's outer reporter counts files here):

```text
✔ tests/golden.test.mjs
✔ tests/security.test.mjs
✖ tests/validate.test.mjs
ℹ tests 3
ℹ pass 2
ℹ fail 1
```

The failing suite opens a local fake server, prohibited by the supplied sandbox policy. It is **not run in sandbox** for subsequent checks; no retry of socket tests or permission request was made. This is not evidence that the complete unrestricted baseline passed.

## Final commands and results

`LINE_TEST_NO_LISTEN=1 npm test` — [final.log](final.log):

```text
shared copies: match
✔ tests/golden.test.mjs
✔ tests/richmenu/core.test.mjs
✔ tests/richmenu/validate.test.mjs
✔ tests/security.test.mjs
✔ tests/validate.test.mjs
ℹ tests 5
ℹ pass 5
ℹ fail 0
```

To expose individual test counts with the available Node 24 runner:
`LINE_TEST_NO_LISTEN=1 node --test --test-isolation=none tests/*.test.mjs tests/richmenu/*.test.mjs` — [detailed.log](detailed.log):

```text
ℹ tests 382
ℹ suites 0
ℹ pass 324
ℹ fail 0
ℹ cancelled 0
ℹ skipped 58
ℹ todo 0
```

57 Flex loopback-suite cases and 1 rich menu loopback integration are explicitly skipped: **not run in sandbox**. Default `npm test` retains these integrations when that opt-out is absent. Rich menu in-process transport tests still exercise yes/no/error/skipped, exact POST/body/auth, timeout/redirect options, invalid bases, malformed responses and token redaction. They are not presented as socket integration results.

Additional checks:

- `node tests/golden.test.mjs`: **301 pass, 0 fail**, [golden.log](golden.log).
- `node tests/security.test.mjs`: **6 pass, 0 fail**, [security.log](security.log).
- `node tools/richmenu-break-proof.mjs`: **2 probes pass, 0 fail**, [break-proof.log](break-proof.log). Intentionally removing the 20-area boundary or allowing redirects is detected; source files are unchanged.
- `node tools/sync-shared.mjs --check`: **match**, [sync.log](sync.log). Standalone copied-folder imports/rendering and boxes generation are also tested.
- `git diff --stat db1df48 -- tests/data/golden`: **empty**, [golden-diff.log](golden-diff.log). Flex preview, validator and renderer source are byte-identical to baseline; only metadata and unused vendored libraries were added to that skill.
- `git diff --check`: clean, [diff-check.log](diff-check.log).
- `node skills/line-richmenu/scripts/check-image.mjs docs/pr/add-line-richmenu/menu-fixture.png skills/line-richmenu/references/templates/six-grid.json`: PNG 2500×1686, 23966 bytes, **0 issues**, [image.log](image.log). Header checks do not prove decoding/integrity.
- `LINE_VALIDATE_NO_STORE=1 LINE_VALIDATE_TOKEN= node skills/line-richmenu/scripts/validate.mjs skills/line-richmenu/references/templates/six-grid.json`: **valid=skipped**, acceptance NOT verified, [skip.log](skip.log).

## Preview evidence and limitation

`node skills/line-richmenu/scripts/preview.mjs skills/line-richmenu/references/templates/six-grid.json --image docs/pr/add-line-richmenu/menu-fixture.png --out docs/pr/add-line-richmenu/preview.png --boxes docs/pr/add-line-richmenu/boxes.json` was attempted once during implementation, using the source later committed as bc65712. Exact result: `preview=error reason=Chrome exited or pipe failed` ([preview.log](preview.log)). No screenshot was produced, and there is no stale preview.png. **PNG capture / visual UI verification is not completed in this sandbox.** No Chrome flags weakening its sandbox were added and the attempt was not repeated.

Geometry command on source commit bc65712:
`node skills/line-richmenu/scripts/preview.mjs skills/line-richmenu/references/templates/six-grid.json --boxes-only docs/pr/add-line-richmenu/boxes.json`.

[boxes.json](boxes.json) includes a sourceCommit attribution added after generation and has six areas, 430pt image width, ~289.992pt image height and assumed 50pt bar, total raster CSS height 340. [menu-fixture.png](menu-fixture.png) is an original synthetic input image, **not a preview screenshot**. Boxes, warning policies and inert hostile content are tested. Rich menu has **no real-device calibration**; neither iPhone nor Android accuracy is claimed.

## Specifications

Official links and qualifications: [official-docs.md](../../../skills/line-richmenu/references/official-docs.md).

Verified against LINE reference, guide/overview and line-openapi before implementation: validate route/body/auth; 200 empty object and 400 error message/details structure; JPEG/PNG and ≤1 MB; width 800–2500, height ≥250, width/height ≥1.45 for image/size; name ≤300 characters; chatBarText ≤14 characters (not bytes); ≤20 areas; integer/nonnegative origins and positive dimensions; rich menus unavailable on PC; attached images cannot be replaced. `/validate/batch` validates replacement/unlink requests, not multiple menu objects.

Unverified/local policies: exact emoji/combining/surrogate counting for rich menu chatBarText; decimal versus binary MB (checker uses conservative 1,000,000); server rejection for image/JSON size mismatch; overlap prohibition and minimum touch target (warnings only); full-width preview and 50pt bar/device geometry. No live token/API experiment was performed. Image/size matching and bounds containment are local consistency checks; action schemas remain the official validator's responsibility.

## Layout decision

`shared/*.mjs` is the development source, vendored into each skill's `scripts/lib/` with `tools/sync-shared.mjs`. `npm test` checks byte equality. Either skill folder is independently copyable. Flex keeps its existing CLI/implementation and calibrated tools to preserve behavior; the shared modules follow its token precedence and CDP approach but its new copies are intentionally unused. Feature-specific Flex image analysis remains unchanged. Shared device helpers only compare numbers and ruler scale. See [shared-code.md](../../shared-code.md).

## PR / publication status

No PR link: push was not attempted because this session's explicit launcher policy says **“git push/fetch/gc/config/worktree are not available.”** This is an environment restriction, not a newly observed GitHub 403. The supplied historical 403 is not reused as a current error. No other credential/token/workaround was attempted; origin was untouched. [PR.md](PR.md) contains the prepared draft description.

Initial commit attempt failed with `Author identity unknown` / `fatal: unable to auto-detect email address`; the commit then succeeded using process-local Codex author/committer environment variables, without git config. The post-commit packed-refs.lock warning accompanied exit 0, as documented by the launcher.

## WAITING FOR APPROVAL

On an authorized machine, push this local branch and create a **draft** PR against main using PR.md. Complete socket integrations and capture/review a PNG preview there. Claude cross-review and any real-device calibration remain external follow-up; no other agent was contacted. No interactive request is pending in this unattended run.
