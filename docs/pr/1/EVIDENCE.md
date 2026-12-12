# add-line-richmenu evidence

Branch: `add-line-richmenu`.
Baseline/main starting commit: `db1df4863a6df233e7121252a9c2aba2bfb01942`.
Implementation commit: `bc6571200f91f6be117125bb020d4372cae37462`.
Current tests, mutation probes, image check, preview attempt and boxes generation ran at `5f0793accb7c8495889cc2f921600d7ab4258eb9` (2026-12-12). Product code is unchanged from that commit. `5f0793a` and subsequent evidence commits touch only docs/pr/; see [code-scope.log](code-scope.log) and [verification.log](verification.log). Historical git diff output necessarily retains former evidence paths.
Evidence is committed separately after the implementation; its carrier SHA is available with `git log -1 --format=%H -- docs/pr/1/EVIDENCE.md`.
Date: 2026-12-12. Runtime available here: Node v24.22.1; Node 22 was not separately exercised. No dependencies, version bumps, tags, real LINE validation, menu creation/upload/deletion or publication were performed.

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

`npm test` without the opt-out was attempted once at the tested SHA — [unrestricted.log](unrestricted.log): exit 1; outer reporter tests 5, pass 3, fail 2, skipped 0. The failing files are `tests/richmenu/validate.test.mjs` and `tests/validate.test.mjs`, which require loopback sockets. The outer reporter only prints file failures, not an EPERM stack. Socket integrations are **not run in sandbox**; these file counts are not individual case counts. No unrestricted success is claimed and no socket retry was made. The reviewer's external result is historical context, not this run's evidence.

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
- `node skills/line-richmenu/scripts/check-image.mjs docs/pr/1/menu-fixture.png skills/line-richmenu/references/templates/six-grid.json`: PNG 2500×1686, 23966 bytes, **0 issues**, [image.log](image.log). Header checks do not prove decoding/integrity.
- `LINE_VALIDATE_NO_STORE=1 LINE_VALIDATE_TOKEN= node skills/line-richmenu/scripts/validate.mjs skills/line-richmenu/references/templates/six-grid.json`: **valid=skipped**, acceptance NOT verified, [skip.log](skip.log).

## Preview evidence and limitation

The implementation-time attempt on source later committed as bc65712 failed with `preview=error reason=Chrome exited or pipe failed`. The current attempt at `5f0793accb7c8495889cc2f921600d7ab4258eb9` used:

`node skills/line-richmenu/scripts/preview.mjs skills/line-richmenu/references/templates/six-grid.json --image docs/pr/1/menu-fixture.png --out docs/pr/1/preview.png --boxes docs/pr/1/boxes.json`

Sandboxed result at that time: **exit 2**, exact output `preview=error reason=Chrome exited or pipe failed` ([preview.log](preview.log)); no PNG was produced in the sandbox.

**Update 2026-12-12 18:05 Taipei (outside the agent sandbox):** the same command was rerun at `ea26b9666e2c6377d74e1f7b82f8c73809cf067a` and succeeded: **exit 0**, [preview.png](preview.png) written, PNG 1290×1020, 25803 bytes, sha256 `724ab1cdecbc00ce08bae3613e17db90337d7cf4dc9e1cf1dd609874d642b86c`. The regenerated `boxes.json` is byte-identical to the committed one. Visual inspection: six coloured cells in a 2×3 grid with numbered badges 1–6, and the chat bar at the bottom with a keyboard icon and 「選單 ▼」. No Chrome flags were added or changed; the PNG was produced by `preview.mjs` itself. Earlier sandboxed failures are kept above as history. See the appended section of [preview.log](preview.log). PNG capture is **completed**.

The failed capture deletes boxes before Chrome runs, so geometry was regenerated separately at the same tested SHA using `node skills/line-richmenu/scripts/preview.mjs skills/line-richmenu/references/templates/six-grid.json --boxes-only docs/pr/1/boxes.json` (exit 0, [boxes.log](boxes.log)). [boxes.json](boxes.json) is unmodified command output; attribution is in the log. It has six areas, 430pt width, ~289.992pt image height, assumed 50pt bar and total CSS height 340. [menu-fixture.png](menu-fixture.png) is a synthetic input, not a screenshot. No real-device calibration or accuracy is claimed.

## Specifications

Official links and qualifications: [official-docs.md](../../../skills/line-richmenu/references/official-docs.md).

Verified against LINE reference, guide/overview and line-openapi before implementation: validate route/body/auth; 200 empty object and 400 error message/details structure; JPEG/PNG and ≤1 MB; width 800–2500, height ≥250, width/height ≥1.45 for image/size; name ≤300 characters; chatBarText ≤14 characters (not bytes); ≤20 areas; integer/nonnegative origins and positive dimensions; rich menus unavailable on PC; attached images cannot be replaced. `/validate/batch` validates replacement/unlink requests, not multiple menu objects.

Unverified/local policies: exact emoji/combining/surrogate counting for rich menu chatBarText; decimal versus binary MB (checker uses conservative 1,000,000); server rejection for image/JSON size mismatch; overlap prohibition and minimum touch target (warnings only); full-width preview and 50pt bar/device geometry. No live token/API experiment was performed. Image/size matching and bounds containment are local consistency checks; action schemas remain the official validator's responsibility.

## Layout decision

`shared/*.mjs` is the development source, vendored into each skill's `scripts/lib/` with `tools/sync-shared.mjs`. `npm test` checks byte equality. Either skill folder is independently copyable. Flex keeps its existing CLI/implementation and calibrated tools to preserve behavior; the shared modules follow its token precedence and CDP approach but its new copies are intentionally unused. Feature-specific Flex image analysis remains unchanged. Shared device helpers only compare numbers and ruler scale. See [shared-code.md](../../shared-code.md).

## PR / publication status

Existing **draft PR #1**: https://github.com/lis186/line-skills/pull/1 (supplied dispatch context). This task does not create another PR, change draft state or merge. [PR.md](PR.md) is the updated local description; it has not been applied remotely.

Push to `origin add-line-richmenu` was attempted; exact result and exit code are in [push.log](push.log). No alternate credentials or network workaround were used.

## WAITING FOR APPROVAL

Update 2026-12-12 (outside the sandbox, at `ea26b9666e2c6377d74e1f7b82f8c73809cf067a`): preview PNG generated, inspected and committed ([preview.png](preview.png)); unrestricted `npm test` passes **382 tests, 382 pass, 0 fail, 0 skipped** ([unrestricted-outside-sandbox.log](unrestricted-outside-sandbox.log)). The evidence commits are on `origin/add-line-richmenu`. The draft PR description has not been updated remotely. Owner merge decision is pending after Claude's second review; nothing here merges or marks the PR ready.
