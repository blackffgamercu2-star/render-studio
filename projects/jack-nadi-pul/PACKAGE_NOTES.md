# jack-nadi-pul — package notes (staged 2026-12-14, run 1)

Jack river bridge vs crocodile, Hindi explaining, JUMP-CUT style
(40 shots, phase slices, boring middles cut), 69.207s vertical.
Plain three.js WEB scene: stock render.yml + engine/render.mjs.
Browser uploads only; GitHub connector mat use karna.

## Manifest
`render-jack-nadi-pul.json` (bundle ke andar; parent upload time par
root `render.json` par copy kare — staging me root render.json
NAHI chhua gaya, md5 42bfc3b2…):
{"chunks":18,"fps":30,"project":"jack-nadi-pul","run":"1",
 "title":"Jack Ka Nadi Pul","total_frames":2077}
fps 30 NATIVE lazmi. Timing voice-locked: S1 Hindi 68.607s +
0.6s tail = 69.207s, 2077 frames. Line windows web/timing.json.
Audio mix.wav/mix.ogg (voice+SFX, -14.30 LUFS), mix.ogg.b64
finish chain decode karta hai, audio_url khaali rakho.

## Contents (23 files, har file <25MB, kul ~56MB)
- web/index.html — scene (window.renderFrame, window.ready,
  window.totalFrames=2077, window.audit, window.__shots)
- web/timing.json, web/lib/ (three + loaders, CDN nahi)
- web/assets/ — jack_rig.glb (locked Jack), sky.hdr, PBR textures,
  background tree GLBs
- audio/mix.wav + mix.ogg + mix.ogg.b64 + cues.json (86 cues)
- render-jack-nadi-pul.json, PACKAGE_NOTES.md

## Finish chain (parent, browser se)
1. jack-nadi-pul/ folder repo projects/jack-nadi-pul/ par browser
   web-UI upload. UPLOAD COMPLETENESS GATE: repo list = local list
   (23 files), match bina dispatch nahi. Queue-aware account.
2. Manifest root render.json par SABSE AAKHIR me. Render ->
   release render-jack-nadi-pul-<run#> me Jack-Ka-Nadi-Pul.mp4.
   Run status usi session me padho.
3. Download verify 720x1280/30fps/69.2s/LUFS/contact sheet,
   phir Abid verdict. Bina haan post nahi. Pass nahi mana gaya.
