# directing-stickman-videos

Skill para agentes de IA que convierte temas, notas, artículos o guiones en videos animados MP4 (2D stickman, pizarra blanca, estilos narrativos y personalizados) en formato `16:9` y `9:16`.

> **Origen y atribución:** Basado en [`doorlessai/stickman-video-director`](https://github.com/doorlessai/stickman-video-director) (licencia MIT).  
> **Muestras completas en video:** [Estilos y galería oficial](https://github.com/doorlessai/stickman-video-director/blob/main/README.md#style-gallery)

---

## Instalación rápida

```bash
npm install --no-audit --no-fund
node scripts/autopilot.mjs doctor
```

## Requisitos locales

- **Node.js** `>= 20` (`@napi-rs/canvas`, `sharp`)
- **Python 3** (con `numpy`, `Pillow` y opcionalmente `kokoro` / `soundfile` para narración neural offline en español)
- **FFmpeg** y **FFprobe**

---

## A · Model Engine (`A1–A10`)

Describe los visuales y la acción en un *prompt* para que un modelo de video por IA genere los clips (se recomienda Google Flow).

| ID | Estilo | Descripción | Ideal para |
| --- | --- | --- | --- |
| **A1** | Classic Black & White | Fondos blancos o negros con metáforas visuales marcadas. | Conceptos científicos, crecimiento personal, negocios |
| **A2** | Modern Pop | Gráficos tecnológicos limpios o colores intensos con movimiento ágil. | Herramientas de IA, tecnología, aventuras coloridas |
| **A3** | Prehistoric Cave | Líneas de tinta toscas, textura de cueva y reacciones exageradas. | Sátira laboral, humor negro, fábulas |
| **A4** | Cozy Storytelling | Luz suave y gestos sutiles en escenarios cotidianos. | Emociones del día a día, relaciones, historias de crecimiento |
| **A5** | Historical Cartoon | Contornos gruesos, caras expresivas y escenarios de época coloridos. | Historia mundial, civilizaciones, vida cotidiana antigua |
| **A6** | Amber Noir | Luz ámbar y sombras profundas para crear suspenso cinematográfico. | *Thrillers* con giros, historias *what-if*, fábulas modernas |
| **A7** | Rubber Hose Animation | Escenarios vintage pintados y comedia física elástica. | Comedia absurda, fábulas, cortos musicales |
| **A8** | Studio Ghibli | Paisajes brillantes pintados a mano y movimiento lleno de vida. | Viajes, aventuras cotidianas, historias sobre oficios |
| **A9** | Voxel Sandbox | Mundos de bloques, movimiento rápido y mecanismos interactivos. | Aventuras cortas, acertijos de construcción, rescates |
| **A10** | Paper Stop Motion | Figuras de papel recortado sobre utilería hecha a mano en un teatro en miniatura. | Fábulas sin diálogos, comedia física, sorpresas cotidianas |

---

## B · Code Engine / Autopilot (`B1–B10`)

Anima por código capas de personajes, fondos y utilería para renderizar el MP4 localmente con FFmpeg, música de fondo, efectos de sonido y subtítulos (se recomienda Codex o Claude Code).

| ID | Estilo | Descripción | Ideal para |
| --- | --- | --- | --- |
| **B1** | Minimal Line Art | Dibujos de tinta simples y texto clave sobre lienzo casi blanco. | Explicaciones educativas, ciencia, demos de productos |
| **B2** | Colorful Hand-Drawn | Escenarios cotidianos coloridos, líneas finas y movimiento suave. | Sueño, hábitos, psicología diaria |
| **B3** | Retro TV | Pantallas oscuras, figuras brillantes y líneas de escaneo de TV retro. | Datos curiosos, comportamiento animal, misterios cortos |
| **B4** | Survival Thriller | Luz y sombra muy marcadas que vuelven inquietantes los lugares comunes. | Reglas de supervivencia, leyendas urbanas, escapes |
| **B5** | Avatar Explainer | Presentador ilustrado recurrente, tipografía llamativa y metáforas. | Divulgación con host fijo, cultura pop, comentario humorístico |
| **B6** | Meme Story Animation | Caras exageradas y cortes rápidos para rematar chistes. | Historia extraña, estafas, comedias con giro |
| **B7** | Pixel Theater | Personajes en *pixel art* dentro de escenarios inspirados en videojuegos. | Decisiones de vida, fábulas gamificadas, humor negro |
| **B8** | Greek Mythology | Escenarios míticos pintados a mano, luz dorada cálida y personajes 2D expresivos. | Mitos griegos, leyendas, fábulas sobre poder y destino |
| **B9** | Whiteboard Animation | Trazos finos de pluma negra dibujan, etiquetan y editan un diagrama en pizarra blanca. | Psicología, hábitos, procesos, comparaciones |
| **B10** | Slice of Life | Figuras blancas actuando decisiones cotidianas en escenas nocturnas frías o interiores cálidos. | Hábitos con el móvil, oportunidades perdidas, decisiones diarias |

---

## Utilidades integradas (control de calidad)

- **`references/shorts-retention-style-bible.md`** — Guía compacta de ritmo narrativo, gancho, transiciones y sonoridad (`-14 LUFS`), adaptada de [`mromidev/claude-animated-shorts`](https://github.com/mromidev/claude-animated-shorts) (licencia MIT).
- **`scripts/audio_loudness_check.py`** — Validador determinista con `ffmpeg ebur128` para comprobar `LUFS`, `LRA` y *true peak* (`dBTP`) en cualquier video exportado:

```bash
python3 scripts/audio_loudness_check.py salida.mp4 --strict
```

### Automatización en lote (Cómic Vertical + Auditoría Nexus / DeepSeek)

- **`scripts/comic_video_renderer.mjs`** — Renderizador cómic 2D (`1080×1920`, `30 fps`, *halftone*, líneas de velocidad, onomatopeyas, subtítulos palabra por palabra y motivos propios para cada historia).
- **`scripts/batch_comic_shorts.py`** — Orquestador en lote con Kokoro TTS, mezcla BGM/SFX, `loudnorm` (`-14 LUFS`), compresión directa `<50 MiB` para TikTok, compuerta anti-repetición y `--clean-cache`.
- **`scripts/nexus_visual_audit.py`** — Auditor determinista de repetición interna/histórica y coherencia guion ↔ imagen (complementa la auditoría con Nexus / DeepSeek).
- **`references/batch-comic-automation.md`** — Guía de uso del flujo completo de lote, auditoría y limpieza.

```bash
python3 scripts/nexus_visual_audit.py batch.json --history prior_motifs.json
python3 scripts/batch_comic_shorts.py batch.json --out-dir ./out --work-dir ./work --clean-cache
```

Consulta [`SKILL.md`](./SKILL.md) para ver todas las reglas y referencias.
