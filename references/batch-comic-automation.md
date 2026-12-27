# Batch Comic Shorts Automation

Reusable local pipeline for producing a series of vertical (`1080×1920`, `30 fps`) comic-style narrated MP4 shorts in Spanish (or any Kokoro language), mastered to `-14 LUFS`, validated via `ebur128`, and optionally cleaned up after upload.

## Files
- `scripts/comic_video_renderer.mjs` — parameterized vertical comic renderer supporting palettes (`doom`, `beyonders`, `cosmic`, `fire`, `emerald`, `gold`, `mystic`, `storm`) and motifs (`doom`, `doom_mortal`, `beyonders`, `owen`, `thors`, `cabal`, `thanos_vs_doom`, `tribunal`, `strange`, `reed_vs_doom`, `multiverse`).
- `scripts/batch_comic_shorts.py` — batch runner synthesizing Kokoro TTS (`em_alex` / `ef_dora`), mixing bundled BGM + SFX with FFmpeg `loudnorm=I=-14:LRA=7:TP=-1.5`, rendering 4 parallel chunks per video, checking loudness with `audio_loudness_check.py --strict`, and purging intermediate caches when `--clean-cache` is passed.

## Usage

```bash
python3 scripts/batch_comic_shorts.py batch.json \
  --out-dir ./batch_out \
  --work-dir ./batch_work \
  --clean-cache
```

## Anti-Repetition & Nexus Visual Audit Gate (Mandatory)
1. **No repeated motifs inside a video:** `batch_comic_shorts.py` enforces a hard check (`Duplicate motifs blocked`) before rendering.
2. **Independent Nexus audit (`nexus run`):** Before publishing any new batch, audit the `batch.json` against the list of motifs already used in prior videos:
   - Flag any motif reused across previous videos.
   - Flag any shot whose motif does not visually match its Spanish script line.
   - Only render/upload videos approved by Nexus (`APROBADO`), or replace flagged motifs with new 2D comic motifs in `scripts/comic_video_renderer.mjs`.

## TikTok Web Upload & Zero-Storage Flow
1. Generate videos in batch with `--clean-cache` so only the final MP4s exist during upload.
2. Open `https://www.tiktok.com/tiktokstudio/upload` in the browser pane and sign in once.
3. Upload each final MP4 with its caption/hashtags from `batch.json`.
4. After confirming all uploads succeeded, delete `./batch_out` and `./batch_work` to leave zero local storage consumed.
