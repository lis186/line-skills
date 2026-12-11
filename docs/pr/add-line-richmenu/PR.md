# Add standalone LINE rich menu skill; organize line-skills

Adds offline image/area checks, official JSON validation, numbered menu previews and pt boxes, templates and official-spec references. Renames README/package metadata to line-skills while retaining the Flex skill directory, CLI, documentation and golden output. No new dependencies or version bumps.

Shared modules are vendored into each skill folder so copying one skill works independently. A sync check runs in npm test. Flex's established renderer/validator/preview stay unchanged; its shared copies are intentionally unused to avoid behavior changes.

Verified official constraints include image formats/dimensions/ratio/1 MB, 20 areas, 300/14-character field limits, validation responses and PC unavailability. Exact rich menu Unicode counting and MB byte convention remain qualified. Rich menu device geometry is explicitly uncalibrated.

Validation on source commit bc6571200f91f6be117125bb020d4372cae37462: 324 individual tests pass, 0 fail, 58 socket tests skipped under explicit sandbox opt-out. Flex alone: 301 golden checks and 6 security checks pass; golden diff against db1df48 is empty. Two mutation probes detect broken boundaries/redirect policies. Copied-folder and shared-sync checks pass.

Baseline npm test: golden/security files pass; fake-server suite cannot run in this sandbox. Final `LINE_TEST_NO_LISTEN=1 npm test` passes all five files. Default socket integrations remain enabled for unrestricted CI. Chrome capture here returned `Chrome exited or pipe failed`; image fixture and boxes are committed, but no screenshot/visual approval or real-device accuracy is claimed. Before merge, run unrestricted npm test and capture/review the PNG. See docs/pr/add-line-richmenu/EVIDENCE.md and logs for commands and limitations.
