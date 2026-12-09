# spike-demo10 — GitHub render-studio bundle

**Project:** `spike-demo10` — Spike reference video (60.23s) ke **pehle 10 second** ka demo,
usi ki asal voice ke saath. Full video ka naqsha: `~/workspace/spike-full-video/TIMELINE.md`.

## render.json / manifest (bundle root me hai)

```json
{"audio_url":"","chunks":8,"fps":30,"project":"spike-demo10","title":"Spike Demo 10s","total_frames":300}
```

- **Frames:** 300 (0–299), **fps 30** (engine finish step 30fps encode karta hai — isliye page ki
  timing frames me 30fps hisaab se hai, koi retime fix nahi chahiye), **720×1280** (canvas `#c`).
- **Chunks:** 8.
- **Audio:** `audio/mix.ogg.b64` — reference video ke **asal audio ka 0–10s hissa** (koi TTS nahi),
  Opus 96k mono, single-line base64. finish.sh decode + loudnorm (−14) karke mux karega.
- **Expected release:** tag `render-spike-demo10-<run#>`, asset **`Spike-Demo-10s.mp4`** + `qa_sheet.jpg`, duration 10.000s.

## Shots (reference ke exact cut points, 30fps frames)

| Shot | Frames | Time | Beat |
|---|---|---|---|
| S1 | 0–26 | 0.00–0.90 | Highway swoop — laal + teal sedan |
| S2 | 27–59 | 0.90–2.00 | Interior — spike driver (ghabraya, paseena), steel-blue spike chest ki taraf |
| S3 | 60–74 | 2.00–2.50 | Laal gaadi side tracking |
| S4 | 75–176 | 2.50–5.90 | Aerial city swoop — teal gaadi, parking lot, buildings |
| S5 | 177–206 | 5.90–6.90 | Avenue top-down — laal gaadi |
| S6 | 207–279 | 6.90–9.35 | Checkpoint — cop (topi, yellow vest), 3× STOP signs, PLEASE sign, laal gaadi rukti hai, cop jhukta hai |
| S7 | 280–299 | 9.35–10.00 | Interior — laal shirt driver seat-belt bandhta hai (shot demo ke end par beech me cut) |

Captions: safed bold + black stroke, neeche centre (y≈0.706), 1–2 words/card — **canvas ke andar**
render hote hain (engine sirf canvas capture karta hai, DOM overlay gayab ho jata hai).
Word timing asal voice ke whisper timestamps se (`~/workspace/spike-full-video/transcript_words.json`).

## Assets / licenses
- `web/assets/generic_sedan.glb` (16.7MB) — "Generic Sedan Car" by Márcio Meireles, CC-BY-4.0 (Sketchfab).
- `web/assets/sky.hdr` + asphalt textures — Poly Haven CC0.
- Baaki sab (city, cop, interiors, faces) isi page ke code se banta hai. Har file <24MB.

## Engine-contract test (local, PASS)
`engine_test.mjs` (render.mjs wala exact contract) se 7 shots ke frames eye-check hue:
`~/workspace/spike-full-video/demo/test_frames/` — shot1..shot7.
Maloom kamzoriyan: S4 me parking lot buildings ke peeche halka dikhta hai; road ka rang reference se
thoda zyada garam (sandy) hai; S3 me driver ka chehra side se peeche ki taraf padhta hai.

## Dispatch (main agent — browser route)
1. Is folder ke contents repo ke `projects/spike-demo10/` me; bundle wala `render.json` repo ROOT par
   (koi doosra upload in-flight na ho tabhi overwrite).
2. Push → Render workflow; completeness gate: repo ki file list is bundle se diff karke verify.
3. Run ka final status + release asset isi session me read-back (detached watcher nahi).
