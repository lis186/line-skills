# Rich menu mobile preview — uncalibrated

No real-device rich menu screenshots or measurements have been supplied. `iphone-430` means an assumed 430pt viewport, not measured iPhone accuracy. Android is also unmeasured. The preview always shows an expanded menu (even if selected=false); it renders image width to viewport width, scales height and areas proportionally, then adds an assumed 50pt chat bar. It omits the conversation, keyboard animation and safe area.

`--boxes` writes an object containing `areas`, numbered from 1, JSON Pointer paths, x/y/width/height in pt (=CSS px), relative to the **top-left of the menu image**, not the physical screen. Chat bar starts at imageHeight. `--scale` changes raster pixels per pt, not boxes. `--boxes-only boxes.json` runs geometry checks without image or Chrome and does not produce a preview.

Future calibration: prepare a grid image with a known 200px red ruler, create/upload to an explicitly authorized test account, capture expanded/collapsed device states, record device/LINE version, viewport width, menu height, chat bar, safe area and ruler scale. Never perform that publishing step automatically. Compare recorded numeric values with `tools/check-device.mjs`; that helper is not evidence of calibration by itself.
