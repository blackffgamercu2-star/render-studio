# jack-khufiya-ghar — package notes (staged 2026-12-13)

Jack underground hideout, Hindi explaining video, 51.003s vertical.
Plain three.js WEB scene: stock `.github/workflows/render.yml` +
`engine/render.mjs` drive it. NO new workflow needed.
Browser uploads only; GitHub connector mat use karna.

## Manifest
`render-jack-khufiya-ghar.json` (bundle ke andar; upload time par
parent isko root `render.json` par copy kare — staging me root
render.json NAHI chhua gaya):
{"chunks":18,"fps":24,"project":"jack-khufiya-ghar","run":"1",
 "title":"Jack Ka Khufiya Ghar","total_frames":1224}
Timing LOCKED to voice: S1 Hindi stem 50.403s + 0.6s tail =
51.003s, 24fps = 1224 frames. Line windows web/timing.json me
(= audio/voice_timing.json). fps:24 manifest me lazmi hai.
Audio mix.wav/mix.ogg 51.003s (voice + music + SFX, loudnorm
I=-14 TP=-1.5 applied; finish chain dobara loudnorm karega,
lagbhag no-op). engine/finish.sh mix.ogg.b64 decode karke mux
karta hai (audio_url khaali rakho manifest me).

## Contents (projects/jack-khufiya-ghar/, har file <25 MB)
- `web/index.html` — poora scene (window.renderFrame(f),
  window.ready, window.totalFrames=1224). Canvas NATIVE
  720x1280 (toon-city-speed5 precedent; 1080x1920 SwiftShader
  par 1224 frames bahut dheema hoga).
- `web/timing.json` — voice line windows (retiming = sirf ye file).
- `web/lib/` — three.module.js + addons loaders. CDN nahi.
- `web/assets/` — jack_rig.glb (17MB, Jack + 2 enemy clones isi
  se), sky.hdr, grass_diff.jpg, tree_small_02_light.glb,
  island_tree_01_light.glb.
- `audio/mix.wav` + `audio/mix.ogg` + `audio/mix.ogg.b64` —
  final mix (voice S1 front, music/SFX neeche).
- `audio/cues.json` — SFX cue list (collapse ~38.0s, fall
  impact 39.88s, dono voice windows ke andar).
- `render-jack-khufiya-ghar.json` — manifest copy.
- `PACKAGE_NOTES.md` — ye file.

## Finish chain (parent, browser se)
1. `jack-khufiya-ghar/` folder ko repo me
   `projects/jack-khufiya-ghar/` par browser web-UI se upload
   karo (sabse badi file jack_rig.glb 17MB < 25MB).
   UPLOAD COMPLETENESS GATE: upload ke baad repo folder ki file
   list local list se diff karo, match hue bina dispatch nahi.
2. Manifest ko root `render.json` par copy karo (browser editor).
   Push par render.yml trigger: plan -> 18 chunk jobs x 68
   frames -> finish (fps 24, loudnorm -14, QA) -> release
   `render-jack-khufiya-ghar-<run#>` me
   `Jack-Ka-Khufiya-Ghar.mp4` + qa_sheet.jpg.
   Local SwiftShader ~7-12s/frame @360x640 tha; 720x1280 chunk
   lamba chal sakta hai — run status usi session me padho,
   "dispatched" par mat ruko.
3. Download ke baad: duration 51.0s, LUFS ~-14, contact sheet
   eye-check, phir Abid ko verdict ke liye bhejo. Post mat karo
   bina Abid ki haan ke.

## Scene
Side cutaway diorama: upar ghaas/ped/gufa/nadi, neeche mitti
cross-section me khufiya ghar (bed/lamp/table), nadi tak surang,
raste me keelein wala gaddha jaal pattiyon se dhaka. Jack asal
rig (procedural IK: shovel/bucket grip bandha, planted feet),
dushman sainik olive uniform + helmet + backpack se alag.
13 beats voice line windows par locked; aakhir me camera
pullback + dusri taraf se dusra sainik (hook), Jack end me
bolta nahi.
