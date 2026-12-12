# Add standalone LINE rich menu skill; organize line-skills

Adds offline image/area checks, official JSON validation, numbered menu previews and pt boxes, templates and official-spec references. Renames README/package metadata to line-skills while retaining the Flex skill directory, CLI, documentation and golden output. No new dependencies or version bumps.

Shared modules are vendored into each skill folder so copying one skill works independently. A sync check runs in npm test. Flex's established renderer/validator/preview stay unchanged; its shared copies are intentionally unused to avoid behavior changes.

Verified official constraints include image formats/dimensions/ratio/1 MB, 20 areas, 300/14-character field limits, validation responses and PC unavailability. Exact rich menu Unicode counting and MB byte convention remain qualified. Rich menu device geometry is explicitly uncalibrated.

Validation rerun at `5f0793accb7c8495889cc2f921600d7ab4258eb9`, with product code unchanged from implementation commit bc65712. Later commits touch only docs/pr/; scope proof is in docs/pr/1/code-scope.log and verification.log. `LINE_TEST_NO_LISTEN=1 npm test`: 5 file suites pass; detailed run: 382 cases, 324 pass, 0 fail, 58 skipped (**not run in sandbox**). Unrestricted `npm test` exits 1: file counts 5 total, 3 pass, 2 fail, 0 skipped; socket integrations cannot run here. Golden: 301 pass; security: 6 pass; two mutation probes pass; shared copies match; golden diff is empty.

The earlier implementation-time Chrome attempt failed. The current preview attempt at the tested SHA also exits 2 with `preview=error reason=Chrome exited or pipe failed`; no PNG exists and visual verification remains incomplete. Fixture and separately regenerated boxes are committed. No real-device accuracy is claimed. Unrestricted tests and PNG capture/inspection remain external follow-up. See [EVIDENCE.md](EVIDENCE.md) and logs under docs/pr/1/ for current commands, counts and limitations.

Existing draft PR: https://github.com/lis186/line-skills/pull/1. Keep it draft; no merge performed. Push result is recorded in [push.log](push.log); this local description has not been applied remotely.
