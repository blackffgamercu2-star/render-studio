# jack-barf-ghar — package notes (staged 2026-12-14, run 1)

Jack snow igloo vs wolf, Hindi explaining, reference style +
jump-cut (34 shots) + human physics/grip system, 77.647s vertical.
Plain three.js WEB scene: stock render.yml + engine/render.mjs.
Browser uploads only; GitHub connector mat use karna.

## Manifest
`render-jack-barf-ghar.json` (bundle ke andar; parent upload time par
root `render.json` par copy kare — staging me root render.json
NAHI chhua gaya):
{"chunks": 18, "fps": 30, "project": "jack-barf-ghar", "run": "1", "title": "Jack Ka Barf Ghar", "total_frames": 2330}
fps 30 NATIVE lazmi. Timing voice-locked: S1 Hindi 77.047s +
0.6s tail = 77.647s, 2330 frames. Line windows web/timing.json.
Audio mix.wav/mix.ogg (voice+SFX, -14.55 LUFS measured),
mix.ogg.b64 finish chain decode karta hai, audio_url khaali rakho.
Final render full quality: shadows/HDR ON (fast=1 sirf local proof).

## Contents (17 files, har file <25MB)
- web/index.html — scene (window.renderFrame, window.ready,
  window.totalFrames=2330, window.audit, window.__shots)
- web/timing.json, web/lib/ (three + loaders, CDN nahi)
- web/assets/ — jack_rig.glb (locked Jack), sky.hdr, wood PBR
- audio/mix.wav + mix.ogg + mix.ogg.b64 + cues.json (78 cues)
- render-jack-barf-ghar.json, PACKAGE_NOTES.md

## Finish chain (parent, browser se)
1. jack-barf-ghar/ folder repo projects/jack-barf-ghar/ par browser
   web-UI upload. UPLOAD COMPLETENESS GATE: repo list = local list
   (17 files), match bina dispatch nahi. Queue-aware account
   (samid909090 Actions email-unverified fail — gustuplode/blackff).
2. Manifest root render.json par SABSE AAKHIR me. Render ->
   release render-jack-barf-ghar-<run#> me Jack-Ka-Barf-Ghar.mp4.
   Run status usi session me padho.
3. Download verify 720x1280/30fps/77.6s/LUFS/contact sheet,
   phir Abid verdict. Bina haan post nahi. Pass nahi mana gaya.
