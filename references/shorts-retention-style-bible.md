# Shorts Retention & Visual Craft Bible

> Distilled from [`mromidev/claude-animated-shorts`](https://github.com/mromidev/claude-animated-shorts) (MIT License — measured study of 20 animated story shorts). Keep only the rules that serve the current video; do not copy third-party scripts, characters, or voiceovers.

## Audio & Pacing Targets
- **Start fast:** Begin narration on frame `1–4` (no dead intro, logo, or filler CTA unless requested).
- **Speech density:** Steady rhythm (`~3.5–4.1` words/sec for snappy shorts; slower `~2.4–2.9` words/sec for calm literary/Ghibli essays).
- **Loudness target:** `-14.0 LUFS` integrated (`-15.0 LUFS` acceptable for softer narration), `LRA ~2.4–6.0 LU`, true peak `<= -1.0 dBTP`.
- **Music ducking:** Keep music bed roughly `6–10 dB` below voice (`-3 dB` dip during speech phrases, blooming gently in pauses).
- Verify exported files with `python3 scripts/audio_loudness_check.py <output.mp4>`.

## Script Formula (Story Shorts)
1. **Hook (sentence 1, ~10–16 words):** State a paradox or striking fact immediately — no setup.
2. **Setting (1–2 lines):** Concrete visual details, present tense.
3. **Escalation (3–6 beats):** Reactions, contrast, or rising stakes.
4. **Mystery / Pivot beat:** One clear question or pivot phrase (*"You see,"* / *"Pero en realidad,"*) leading into the mechanism or insight.
5. **Payoff (last 1–2 sentences):** Short, memorable twist or emotional landing; end cleanly on the final word.

## Camera & Motion
- **Prefer calm holds + burst moves:** Hold steady on ~75–80% of frames; use **ease-out bursts** (`8–10` frames decay) for camera pans/zooms or gentle slow push-ins during holds.
- **Avoid jarring hard cuts:** Favor continuous movement, 4-frame flash accents on dramatic hits, or `6–8` frame crossfade dissolves when changing location.
- **Light by story beat:** Shift palette temperature with the narrative arc (bright/noon → warm sunset → cool twilight/night-blue for explanation or reflection).

## Visual Contrast Targets
- Aim for deep darks (`p2 ~0.03–0.11`) and crisp highlights (`p98 ~0.90–1.00`) so silhouettes, subtitles, and focal props stay legible on small screens.
