#!/usr/bin/env python3
"""Deterministic FFmpeg ebur128 loudness checker for exported videos/audio.

Inspired by the -14 LUFS / <= -1.0 dBTP mastering target in
mromidev/claude-animated-shorts (MIT License), using only stdlib + ffmpeg.
"""
import argparse, json, re, subprocess, sys


def measure(path: str) -> dict:
    proc = subprocess.run(
        ["ffmpeg", "-nostats", "-hide_banner", "-i", path, "-af", "ebur128=peak=true", "-f", "null", "-"],
        capture_output=True, text=True, check=False,
    )
    if proc.returncode != 0:
        raise RuntimeError(f"ffmpeg failed ({proc.returncode}): {proc.stderr[-500:]}")
    out = proc.stderr

    def grab(pattern: str):
        m = re.findall(pattern, out)
        return float(m[-1]) if m else None

    return {
        "file": path,
        "integrated_lufs": grab(r"I:\s*(-?\d+(?:\.\d+)?)\s*LUFS"),
        "lra_lu": grab(r"LRA:\s*(-?\d+(?:\.\d+)?)\s*LU"),
        "true_peak_dbtp": grab(r"Peak:\s*(-?\d+(?:\.\d+)?)\s*dBFS"),
    }


def main() -> int:
    ap = argparse.ArgumentParser(description="Check LUFS, LRA and true peak via ffmpeg ebur128.")
    ap.add_argument("media", help="Path to MP4, WAV, M4A, or MP3 file")
    ap.add_argument("--target-lufs", type=float, default=-14.0)
    ap.add_argument("--tolerance", type=float, default=2.5)
    ap.add_argument("--max-peak", type=float, default=-1.0)
    ap.add_argument("--strict", action="store_true", help="Exit 1 if outside target range")
    args = ap.parse_args()

    res = measure(args.media)
    lufs, tp = res["integrated_lufs"], res["true_peak_dbtp"]
    ok_lufs = lufs is not None and abs(lufs - args.target_lufs) <= args.tolerance
    ok_peak = tp is not None and tp <= args.max_peak
    res["ok"] = bool(ok_lufs and ok_peak)
    res["checks"] = {
        "lufs_in_range": ok_lufs,
        "peak_safe": ok_peak,
        "target_lufs": args.target_lufs,
        "tolerance": args.tolerance,
        "max_peak_dbtp": args.max_peak,
    }
    print(json.dumps(res, indent=2))
    return 0 if (not args.strict or res["ok"]) else 1


if __name__ == "__main__":
    sys.exit(main())
