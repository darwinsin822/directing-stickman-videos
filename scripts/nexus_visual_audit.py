#!/usr/bin/env python3
"""Deterministic anti-repetition & script-coherence auditor for comic video batches.

Checks:
1. No duplicate motif inside any single video.
2. Reports motifs reused from prior videos (tracked in optional history JSON).
3. Verifies every motif exists in scripts/comic_video_renderer.mjs.
4. Basic Spanish keyword coherence check between motif and shot text/title.
"""
import argparse, json, pathlib, re, sys

SKILL = pathlib.Path(__file__).resolve().parent.parent
RENDERER = SKILL / "scripts" / "comic_video_renderer.mjs"

SEMANTIC_HINTS = {
    "logan": ["logan", "wolverine", "garras", "viejo", "promesa"],
    "ultron_head": ["ultrón", "ultron", "cabeza", "circuitos", "robot"],
    "wasteland": ["desierto", "baldías", "horizonte", "muro", "frontera", "tierra"],
    "claws_slash": ["garras", "adamantium", "slash", "promesa", "pelear"],
    "zombies": ["zombi", "muertas", "hambre", "plaga"],
    "sinister": ["sinister", "barón", "baron", "traición", "clonar"],
    "dna_helix": ["adn", "genét", "clon", "ciencia", "muestras"],
    "sinister_court": ["espías", "corte", "pilares", "nobles", "imperio", "trono"],
    "helicarrier_fall": ["helicarrier", "llamas", "desplom", "cae", "nueva york"],
    "shield_broken": ["escudo", "steve", "capitán", "capitan", "grietas"],
    "white_flash": ["destello", "blanco", "luz", "apagó", "reinicio", "estalló"],
    "portal_616": ["616", "tierra", "multiverso", "renacer", "despertó", "comenzar"],
    "ironman": ["tony", "iron man", "armadura", "stark", "plateada"],
    "ironman_vs_cap": ["tony", "steve", "pelea", "matarse", "escudo", "armadura", "cap"],
    "liferaft": ["balsa", "nave", "escap", "hogar", "despegaba", "fuga"],
    "technopolis": ["technopolis", "ciudad", "armadura", "reino", "humo", "cenizas"],
    "maker": ["creador", "reed", "ultimate"],
    "maker_vs_reed": ["reeds", "reed", "creador", "espejo"],
    "maker_sliced": ["clones", "copias", "pedazos", "multiplic", "corte"],
    "cabal": ["cábala", "cabala", "thanos", "rebelión", "escape"],
    "owen": ["owen", "molécula", "molecula", "bomba", "reece"],
    "doom": ["doom", "dios emperador", "castillo", "trono", "palacio"],
    "multiverse": ["multiverso", "universo", "cosmos", "infinito", "realidad", "fin"],
}


def available_motifs() -> set[str]:
    src = RENDERER.read_text(encoding="utf-8")
    return set(re.findall(r"motif\s*===\s*'([^']+)'", src))


def audit(manifest_path: pathlib.Path, history_path: pathlib.Path | None, strict_history: bool = False) -> dict:
    manifest = json.loads(manifest_path.read_text(encoding="utf-8"))
    valid = available_motifs()
    prior_used: set[str] = set()
    if history_path and history_path.exists():
        prior_used = set(json.loads(history_path.read_text(encoding="utf-8")).get("used_motifs", []))

    report = {"manifest": str(manifest_path), "videos": [], "all_ok": True}
    for v in manifest.get("videos", []):
        slug = v["slug"]
        seen, dupes, unknown, reused_prior, weak_match = set(), [], [], [], []
        for idx, line in enumerate(v.get("lines", []), 1):
            m = line.get("motif", "")
            txt = f"{line.get('badge','')} {line.get('title','')} {line.get('text','')}".lower()
            if m in seen:
                dupes.append((idx, m))
            seen.add(m)
            if m not in valid:
                unknown.append((idx, m))
            if m in prior_used:
                reused_prior.append((idx, m))
            hints = SEMANTIC_HINTS.get(m)
            if hints and not any(h in txt for h in hints):
                weak_match.append((idx, m, line.get("title", "")))
        ok = (not dupes) and (not unknown) and (not (strict_history and reused_prior))
        if not ok:
            report["all_ok"] = False
        report["videos"].append({
            "slug": slug,
            "verdict": "APROBADO" if ok else "RECHAZADO",
            "shots": len(v.get("lines", [])),
            "intra_video_duplicates": dupes,
            "unknown_motifs": unknown,
            "reused_from_prior_videos": reused_prior,
            "weak_script_matches": weak_match,
        })
    return report


def main() -> int:
    ap = argparse.ArgumentParser()
    ap.add_argument("manifest")
    ap.add_argument("--history", help="JSON file listing used_motifs from previous videos")
    ap.add_argument("--strict-history", action="store_true")
    args = ap.parse_args()
    hp = pathlib.Path(args.history) if args.history else None
    rep = audit(pathlib.Path(args.manifest), hp, args.strict_history)
    print(json.dumps(rep, ensure_ascii=False, indent=2))
    return 0 if rep["all_ok"] else 1


if __name__ == "__main__":
    sys.exit(main())
