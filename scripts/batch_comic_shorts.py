#!/usr/bin/env python3
"""Batch generator for vertical comic-style MP4 shorts using local Kokoro TTS,
comic_video_renderer.mjs, FFmpeg loudnorm (-14 LUFS), and ebur128 validation.
"""
import argparse, concurrent.futures, json, pathlib, shutil, subprocess as sp, sys
import numpy as np
import soundfile as sf

SKILL = pathlib.Path(__file__).resolve().parent.parent
RENDERER = SKILL / "scripts" / "comic_video_renderer.mjs"
LOUDNESS_CHECK = SKILL / "scripts" / "audio_loudness_check.py"
BGM_MAP = {
    "hitman": SKILL / "assets/b-audio-library/audio/music/bgm-hitman.mp3",
    "five-armies": SKILL / "assets/b-audio-library/audio/music/bgm-five-armies.mp3",
    "volatile": SKILL / "assets/b-audio-library/audio/music/bgm-volatile-reaction.mp3",
    "decisions": SKILL / "assets/b-audio-library/audio/music/bgm-decisions.mp3",
    "morning": SKILL / "assets/b-audio-library/audio/music/bgm-morning.mp3",
}
SFX_MAP = {
    "thunder": SKILL / "assets/b-audio-library/audio/rubberduck-general-100-2/sfx100v2_thunder_01.ogg",
    "swish": SKILL / "assets/b-audio-library/audio/artisticdude-swishes/swish-3.wav",
    "bell": SKILL / "assets/b-audio-library/audio/kenney-impact/impactBell_heavy_002.ogg",
    "impact": SKILL / "assets/b-audio-library/audio/kenney-impact/impactPlate_heavy_003.ogg",
}


def synth_video_audio(pipe, spec: dict, proj: pathlib.Path, sr: int = 24000) -> dict:
    voice = spec.get("voice", "em_alex")
    speed = float(spec.get("speed", 1.02))
    lead, gap, tail = 0.35, 0.30, 0.80
    chunks = [np.zeros(int(lead * sr), dtype=np.float32)]
    t = lead
    timings = []
    for idx, line in enumerate(spec["lines"]):
        text = line["text"].strip()
        parts = [np.asarray(a, dtype=np.float32) for _, _, a in pipe(text, voice=voice, speed=speed)]
        wav = np.concatenate(parts) if parts else np.zeros(int(0.5 * sr), dtype=np.float32)
        nz = np.where(np.abs(wav) > 0.004)[0]
        if len(nz):
            wav = wav[max(0, int(nz[0]) - int(0.03 * sr)):min(len(wav), int(nz[-1]) + int(0.08 * sr))]
        dur = len(wav) / sr
        start, end = t, t + dur
        pstart = 0.0 if idx == 0 else t - gap * 0.5
        pend = end + (tail if idx == len(spec["lines"]) - 1 else gap * 0.5)
        entry = dict(line)
        entry.update({
            "shot": idx + 1,
            "speechStart": round(start, 3),
            "speechEnd": round(end, 3),
            "start": round(pstart, 3),
            "end": round(pend, 3),
            "duration": round(pend - pstart, 3),
        })
        timings.append(entry)
        chunks.append(wav)
        pad = gap if idx < len(spec["lines"]) - 1 else tail
        chunks.append(np.zeros(int(pad * sr), dtype=np.float32))
        t = end + pad
    audio_dir = proj / "audio"
    audio_dir.mkdir(parents=True, exist_ok=True)
    full = np.concatenate(chunks)
    peak = float(np.max(np.abs(full))) or 1.0
    sf.write(audio_dir / "narration.wav", full * (0.92 / peak), sr)
    data = {"voice": voice, "sampleRate": sr, "totalDuration": round(len(full) / sr, 3), "shots": timings}
    (audio_dir / "timings.json").write_text(json.dumps(data, ensure_ascii=False, indent=2), encoding="utf-8")
    return data


def mix_audio(spec: dict, timings: dict, proj: pathlib.Path) -> pathlib.Path:
    work = proj / "work"
    work.mkdir(parents=True, exist_ok=True)
    total_dur = timings["totalDuration"]
    bgm = BGM_MAP.get(spec.get("bgm", "hitman"), BGM_MAP["hitman"])
    inputs = ["-i", str(proj / "audio/narration.wav"), "-stream_loop", "-1", "-i", str(bgm)]
    fc = [
        "[0:a]aresample=48000,volume=1.18[narr]",
        f"[1:a]aresample=48000,atrim=0:{total_dur:.3f},asetpts=PTS-STARTPTS,volume=0.14,afade=t=in:st=0:d=1.2,afade=t=out:st={max(0, total_dur-2.5):.3f}:d=2.5[bgm]",
    ]
    labels = ["[narr]", "[bgm]"]
    idx = 2
    for s in timings["shots"]:
        sfx_path = SFX_MAP.get(s.get("sfx", "swish"), SFX_MAP["swish"])
        if not sfx_path.exists():
            continue
        delay = max(0, int(s["start"] * 1000))
        vol = 0.25 if s.get("sfx") in ("thunder", "impact") else 0.19
        inputs += ["-i", str(sfx_path)]
        fc.append(f"[{idx}:a]aresample=48000,volume={vol},adelay={delay}|{delay}[sfx{idx}]")
        labels.append(f"[sfx{idx}]")
        idx += 1
    fc.append(f"{''.join(labels)}amix=inputs={len(labels)}:duration=first:dropout_transition=2:normalize=0,loudnorm=I=-14:LRA=7:TP=-1.5[out]")
    out = work / "mixed.m4a"
    sp.run(["ffmpeg", "-loglevel", "error", "-y", *inputs, "-filter_complex", ";".join(fc),
            "-map", "[out]", "-c:a", "aac", "-b:a", "192k", "-ar", "48000", "-ac", "2", str(out)], check=True)
    return out


def render_video(proj: pathlib.Path, mixed_audio: pathlib.Path, out_mp4: pathlib.Path, fps: int = 30):
    timings = json.loads((proj / "audio/timings.json").read_text(encoding="utf-8"))
    total_frames = int(timings["totalDuration"] * fps + 0.999)
    work = proj / "work"
    step = (total_frames + 3) // 4
    chunks = [(i * step, min(total_frames, (i + 1) * step)) for i in range(4) if i * step < total_frames]

    def run_chunk(bounds):
        a, b = bounds
        dst = work / f"chunk_{a}_{b}.mp4"
        log_path = work / f"chunk_{a}_{b}.log"
        with log_path.open("wb") as log:
            n = sp.Popen(["node", str(RENDERER), str(proj), "range", str(a), str(b)], stdout=sp.PIPE, stderr=log)
            f = sp.Popen([
                "ffmpeg", "-loglevel", "error", "-y",
                "-f", "rawvideo", "-video_size", "1080x1920", "-pix_fmt", "rgba", "-framerate", str(fps),
                "-i", "-", "-vf", "scale=in_range=full:out_range=tv:out_color_matrix=bt709,format=yuv420p",
                "-c:v", "libx264", "-preset", "veryfast", "-crf", "25",
                "-maxrate", "2500k", "-bufsize", "5000k",
                "-colorspace", "bt709", "-color_trc", "bt709", "-color_primaries", "bt709",
                "-g", "60", "-threads", "3", "-an", "-video_track_timescale", "30000", str(dst)
            ], stdin=n.stdout, stderr=log)
            n.stdout.close()
            if n.wait() or f.wait():
                raise RuntimeError(f"Chunk {a}-{b} failed, see {log_path}")
        return dst

    with concurrent.futures.ThreadPoolExecutor(max_workers=2) as pool:
        parts = list(pool.map(run_chunk, chunks))
    parts_txt = work / "parts.txt"
    parts_txt.write_text("".join(f"file '{p.name}'\n" for p in parts), encoding="utf-8")
    out_mp4.parent.mkdir(parents=True, exist_ok=True)
    sp.run(["ffmpeg", "-loglevel", "error", "-y", "-f", "concat", "-safe", "0", "-i", str(parts_txt),
            "-i", str(mixed_audio), "-map", "0:v:0", "-map", "1:a:0", "-c:v", "copy", "-c:a", "copy",
            "-shortest", "-movflags", "+faststart", str(out_mp4)], check=True)


def main() -> int:
    ap = argparse.ArgumentParser()
    ap.add_argument("manifest", help="JSON manifest with videos array")
    ap.add_argument("--out-dir", required=True)
    ap.add_argument("--work-dir", required=True)
    ap.add_argument("--clean-cache", action="store_true", help="Delete intermediate chunks after each video")
    args = ap.parse_args()

    from kokoro import KPipeline
    pipe = KPipeline(lang_code="e", repo_id="hexgrad/Kokoro-82M")
    manifest = json.loads(pathlib.Path(args.manifest).read_text(encoding="utf-8"))
    out_dir = pathlib.Path(args.out_dir).resolve()
    work_root = pathlib.Path(args.work_dir).resolve()
    out_dir.mkdir(parents=True, exist_ok=True)
    work_root.mkdir(parents=True, exist_ok=True)

    results = []
    for item in manifest["videos"]:
        slug = item["slug"]
        motifs = [l.get("motif") for l in item["lines"] if l.get("motif")]
        if len(motifs) != len(set(motifs)):
            dupes = sorted({m for m in motifs if motifs.count(m) > 1})
            raise ValueError(f"[{slug}] Duplicate motifs blocked (anti-repetition gate): {dupes}")
        proj = work_root / slug
        proj.mkdir(parents=True, exist_ok=True)
        out_mp4 = out_dir / f"{slug}.mp4"
        print(f"=== [{slug}] Synth ===", flush=True)
        timings = synth_video_audio(pipe, item, proj)
        print(f"=== [{slug}] Mix ({timings['totalDuration']:.2f}s) ===", flush=True)
        mixed = mix_audio(item, timings, proj)
        print(f"=== [{slug}] Render ===", flush=True)
        render_video(proj, mixed, out_mp4)
        print(f"=== [{slug}] Loudness check ===", flush=True)
        check = sp.run([sys.executable, str(LOUDNESS_CHECK), str(out_mp4), "--strict"], capture_output=True, text=True)
        results.append({"slug": slug, "file": str(out_mp4), "duration": timings["totalDuration"], "loudness_ok": check.returncode == 0})
        print(check.stdout.strip(), flush=True)
        if args.clean_cache:
            shutil.rmtree(proj, ignore_errors=True)
    (out_dir / "batch_results.json").write_text(json.dumps(results, ensure_ascii=False, indent=2), encoding="utf-8")
    print("BATCH_DONE", len(results), flush=True)
    return 0


if __name__ == "__main__":
    sys.exit(main())
