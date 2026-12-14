# jack-ped-ghar — package notes (staged 2026-12-14)

Jack jungle treehouse, Hindi explaining video, 71.885s vertical.
Plain three.js WEB scene: stock `.github/workflows/render.yml` +
`engine/render.mjs` drive it. NO new workflow needed.
Browser uploads only; GitHub connector mat use karna.

## Manifest
`render-jack-ped-ghar.json` (bundle ke andar; upload time par
parent isko root `render.json` par copy kare — staging me root
render.json NAHI chhua gaya):
{"chunks":18,"fps":30,"project":"jack-ped-ghar","run":"1",
 "title":"Jack Ka Ped Ghar","total_frames":2157}
fps 30 NATIVE lazmi hai (finish chain 30fps encode karta hai;
24fps par pichhli video me retime bug aaya tha).
Timing LOCKED to voice: S1 Hindi stem 71.285s + 0.6s tail =
71.885s, 30fps = 2157 frames. Line windows web/timing.json me.
Audio mix.wav/mix.ogg 71.885s (voice + music + SFX, measured
-13.82 LUFS / TP -1.45). engine/finish.sh mix.ogg.b64 decode
karke mux karta hai (audio_url khaali rakho manifest me).

## Contents (projects/jack-ped-ghar/, har file <25 MB)
- `web/index.html` — poora scene (window.renderFrame(f),
  window.ready, window.totalFrames=2157, window.audit(step)).
  Canvas NATIVE 720x1280.
- `web/timing.json` — voice line windows.
- `web/lib/` — three.module.js + addons loaders. CDN nahi.
- `web/assets/` — jack_rig.glb (Jack locked rig), sky.hdr,
  grass_diff/nor, woodfloor_diff/nor/rough (planks PBR),
  metalplate_diff/nor (bucket/cans PBR), tree GLBs (background).
- `audio/mix.wav` + `audio/mix.ogg` + `audio/mix.ogg.b64`
- `audio/cues.json` — 36 SFX cues keyed to line windows
  (cans clang ~59.5s, bucket splash ~39.5s, leopard growl).
- `render-jack-ped-ghar.json`, `PACKAGE_NOTES.md`

## Finish chain (parent, browser se)
1. `jack-ped-ghar/` folder repo me `projects/jack-ped-ghar/`
   par browser web-UI upload. UPLOAD COMPLETENESS GATE: repo
   file list local list se diff, match bina dispatch nahi.
   Queue-aware account chuno (busy account par render.json
   mat badlo).
2. Manifest root `render.json` par copy (sabse aakhir me).
   Push par render.yml: plan -> 18 chunks x ~120 frames ->
   finish (fps 30, loudnorm -14, QA) -> release
   `render-jack-ped-ghar-<run#>` me `Jack-Ka-Ped-Ghar.mp4`.
   Run ka final status usi session me padho.
3. Download ke baad duration 71.9s / LUFS / contact sheet
   verify, phir Abid ko verdict ke liye. Bina haan post nahi.
