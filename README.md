# directing-stickman-videos

Skill para agentes de IA que convierte temas, notas, artículos o guiones en videos animados MP4 (2D stickman, pizarra blanca, estilos narrativos y personalizados) en formato `16:9` y `9:16`.

> **Origen y atribución:** Basado en [`doorlessai/stickman-video-director`](https://github.com/doorlessai/stickman-video-director) (licencia MIT).

## Instalación rápida

```bash
npm install --no-audit --no-fund
node scripts/autopilot.mjs doctor
```

## Requisitos locales

- **Node.js** `>= 20` (`@napi-rs/canvas`, `sharp`)
- **Python 3** (con `numpy`, `Pillow` y opcionalmente `kokoro` / `soundfile` para narración neural offline en español)
- **FFmpeg** y **FFprobe**

## Motores incluidos

- **A · Model Engine (`A1–A10`):** storyboards y prompts para modelos de video/imagen por IA.
- **B · Code Engine / Autopilot (`B1–B10`):** renderizado local con código, FFmpeg, música de fondo, efectos de sonido y subtítulos.

Consulta [`SKILL.md`](./SKILL.md) para ver todas las reglas y referencias.
