# Official sources

Checked live on 2026-12-12 before implementation. Links refer to the official current documentation, not second-hand planning notes.

- [Validate rich menu object](https://developers.line.biz/en/reference/messaging-api/#validate-rich-menu-object): POST `/v2/bot/richmenu/validate`, rich menu body, bearer token; success 200 `{}`; invalid 400 with string `message` and `details` entries (`message`, `property`). Not a live API experiment.
- [Rich menu object / size](https://developers.line.biz/en/reference/messaging-api/#rich-menu-object): required size, selected, name, chatBarText, areas; name ≤300 characters; chatBarText ≤14 characters; ≤20 areas; width 800–2500, height ≥250, width/height ≥1.45.
- [Upload rich menu image](https://developers.line.biz/en/reference/messaging-api/#upload-rich-menu-image): JPEG/PNG, same dimension/ratio limits, ≤1 MB; attached images cannot be replaced.
- [Use rich menus](https://developers.line.biz/en/docs/messaging-api/using-rich-menus/): image → object with tap areas → upload → set default workflow. This skill only validates/previews.
- [Overview](https://developers.line.biz/en/docs/messaging-api/rich-menus-overview/): unavailable on LINE for PC (Windows/macOS).
- [line-openapi](https://github.com/line/line-openapi/blob/main/messaging-api.yml): RichMenuRequest maxLength 300/14; RichMenuBounds integer x/y ≥0, width/height ≥1, max 2147483647. RichMenuSize only encodes integer ≥1, so use reference constraints too. RichMenuRequest omits required/maxItems; reference supplies these. `/validate/batch` accepts RichMenuBatchRequest for replacement/unlink operations, not an array of menus.

## Unverified or local policies

- Official text says **characters**, not bytes. Exact chatBarText treatment of surrogate pairs, combining sequences and emoji is unconfirmed for rich menus; text-message UTF-16 rules are not assumed to apply. Offline check counts Unicode code points, warning if UTF-16 length exceeds the limit; LINE decides.
- Official “1 MB” does not specify decimal/binary bytes. We conservatively cap at 1,000,000; 1,000,001–1,048,576 acceptance is unverified.
- Image dimensions equal JSON size is a local consistency requirement; no explicit rejection guarantee was found. Bounds containment is a local check. Overlap and <44pt touch targets are heuristic warnings, not official rejection rules.
- No real-device rich menu measurements exist here. Full-width scaling and 50pt chat bar are preview assumptions; see device-ios.md.
