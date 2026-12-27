#!/usr/bin/env python3
"""
Conversor simples de imagens para WebP responsivo — Catálogo Amo Você Cestas.

Gera automaticamente duas variantes dentro de img/webp/ (sem apagar os originais):
  - img/webp/<caminho>.webp      (lado maior máx. 1080px, qualidade 72 — galeria/lightbox)
  - img/webp/<caminho>-600.webp  (largura máx. 600px, qualidade 68 — cards/mobile)

Exemplos de uso:
  python scripts/otimizar-imagens.py                  # Atualiza todo o catálogo ativo (incremental)
  python scripts/otimizar-imagens.py img/pascoa-27    # Converte apenas uma pasta nova
  python scripts/otimizar-imagens.py --check          # Só verifica se falta algum WebP
  python scripts/otimizar-imagens.py --force          # Reconverte todas as imagens alvo
"""

from __future__ import annotations

import argparse
import re
import sys
from pathlib import Path

try:
    from PIL import Image, ImageOps
except ImportError:
    print("Erro: biblioteca Pillow não encontrada.")
    print("Instale com: pip install pillow")
    sys.exit(1)

REPO_ROOT = Path(__file__).resolve().parent.parent
IMG_ROOT = REPO_ROOT / "img"
WEBP_ROOT = IMG_ROOT / "webp"
DEFAULT_DIRS = ["img/catalogo", "img/natal-26", "img/extras"]
LOGO_REL = Path("icons/logo.png")
PRODUCTS_FILE = REPO_ROOT / "products" / "products-catalogo.js"
RASTER_EXTS = {".jpg", ".jpeg", ".png"}


def is_inside(path: Path, parent: Path) -> bool:
    try:
        path.resolve().relative_to(parent.resolve())
        return True
    except ValueError:
        return False


def format_kb(num_bytes: int) -> str:
    return f"{num_bytes / 1024:.0f} KB"


def save_webp(img: Image.Image, out_path: Path, max_dim: int, quality: int, by_width: bool) -> None:
    out_path.parent.mkdir(parents=True, exist_ok=True)
    work = img.copy()
    has_alpha = work.mode in ("RGBA", "LA") or (work.mode == "P" and "transparency" in work.info)
    work = work.convert("RGBA" if has_alpha else "RGB")
    width, height = work.size
    if by_width:
        if width > max_dim:
            new_height = max(1, round(height * max_dim / width))
            work = work.resize((max_dim, new_height), Image.Resampling.LANCZOS)
    else:
        if max(width, height) > max_dim:
            work.thumbnail((max_dim, max_dim), Image.Resampling.LANCZOS)
    work.save(out_path, "WEBP", quality=quality, method=6)


def output_paths_for(src: Path) -> list[tuple[Path, int, int, bool]]:
    rel = src.resolve().relative_to(IMG_ROOT.resolve())
    stem = rel.with_suffix("")
    if rel == LOGO_REL:
        return [(WEBP_ROOT / f"{stem}.webp", 380, 85, True)]
    return [
        (WEBP_ROOT / f"{stem}.webp", 1080, 72, False),
        (WEBP_ROOT / f"{stem}-600.webp", 600, 68, True),
    ]


def is_up_to_date(src: Path, outs: list[tuple[Path, int, int, bool]]) -> bool:
    src_mtime = src.stat().st_mtime
    for out_path, _, _, _ in outs:
        if not out_path.exists():
            return False
        if out_path.stat().st_mtime < src_mtime:
            return False
    return True


def discover_catalog_images() -> list[Path]:
    found: list[Path] = []
    if not PRODUCTS_FILE.exists():
        return found
    content = PRODUCTS_FILE.read_text(encoding="utf-8")
    pattern = re.compile(r'["\'](img/[^"\']+\.(?:jpg|jpeg|png))["\']', re.IGNORECASE)
    for match in pattern.findall(content):
        candidate = (REPO_ROOT / match).resolve()
        if candidate.exists() and is_inside(candidate, IMG_ROOT) and not is_inside(candidate, WEBP_ROOT):
            found.append(candidate)
    return found


def collect_targets(raw_targets: list[str]) -> tuple[list[Path], list[str]]:
    errors: list[str] = []
    collected: dict[Path, Path] = {}

    def add_file(path: Path) -> None:
        resolved = path.resolve()
        if not is_inside(resolved, IMG_ROOT):
            errors.append(f"Ignorado (fora de img/): {path}")
            return
        if is_inside(resolved, WEBP_ROOT):
            return
        if resolved.suffix.lower() not in RASTER_EXTS:
            return
        collected[resolved] = resolved

    def add_dir(directory: Path) -> None:
        resolved_dir = directory.resolve()
        if not is_inside(resolved_dir, IMG_ROOT):
            errors.append(f"Ignorado (fora de img/): {directory}")
            return
        for item in sorted(resolved_dir.rglob("*")):
            if item.is_file():
                add_file(item)

    if raw_targets:
        for raw in raw_targets:
            target = Path(raw)
            if not target.is_absolute():
                cwd_candidate = (Path.cwd() / target).resolve()
                repo_candidate = (REPO_ROOT / target).resolve()
                target = cwd_candidate if cwd_candidate.exists() else repo_candidate
            if not target.exists():
                errors.append(f"Não encontrado: {raw}")
                continue
            if target.is_dir():
                add_dir(target)
            else:
                add_file(target)
    else:
        for rel_dir in DEFAULT_DIRS:
            dir_path = REPO_ROOT / rel_dir
            if dir_path.is_dir():
                add_dir(dir_path)
        logo_path = IMG_ROOT / LOGO_REL
        if logo_path.is_file():
            add_file(logo_path)
        for img_path in discover_catalog_images():
            add_file(img_path)

    return sorted(collected.keys()), errors


def main() -> int:
    parser = argparse.ArgumentParser(
        description="Converte imagens de img/ para variantes WebP responsivas em img/webp/."
    )
    parser.add_argument(
        "caminhos",
        nargs="*",
        help="Pastas ou arquivos dentro de img/ (vazio = catálogo ativo + auto-descoberta em products-catalogo.js).",
    )
    parser.add_argument(
        "-f",
        "--force",
        action="store_true",
        help="Reconverte mesmo se o WebP já estiver atualizado.",
    )
    parser.add_argument(
        "-c",
        "--check",
        action="store_true",
        help="Apenas verifica se faltam variantes WebP ou se há arquivos desatualizados.",
    )
    args = parser.parse_args()

    targets, errors = collect_targets(args.caminhos)

    if errors:
        for err in errors:
            print(f"[AVISO] {err}")

    if not targets:
        print("Nenhuma imagem (.jpg, .jpeg, .png) encontrada nos caminhos informados.")
        return 1 if errors else 0

    converted = 0
    skipped = 0
    pending: list[Path] = []
    failed: list[str] = []
    bytes_before = 0
    bytes_full_after = 0
    bytes_sm_after = 0

    for src in targets:
        rel_display = src.relative_to(REPO_ROOT).as_posix()
        outs = output_paths_for(src)

        if not args.force and is_up_to_date(src, outs):
            skipped += 1
            continue

        if args.check:
            pending.append(src)
            print(f"[PENDENTE] {rel_display}")
            continue

        try:
            orig_size = src.stat().st_size
            bytes_before += orig_size
            with Image.open(src) as im:
                im_t = ImageOps.exif_transpose(im)
                sizes_info = []
                for out_path, max_dim, quality, by_width in outs:
                    save_webp(im_t, out_path, max_dim, quality, by_width)
                    out_size = out_path.stat().st_size
                    if out_path.name.endswith("-600.webp"):
                        bytes_sm_after += out_size
                        sizes_info.append(f"600w: {format_kb(out_size)}")
                    else:
                        bytes_full_after += out_size
                        sizes_info.append(f"full: {format_kb(out_size)}")
            converted += 1
            print(f"[OK] {rel_display} ({format_kb(orig_size)} -> {', '.join(sizes_info)})")
        except Exception as exc:
            failed.append(f"{rel_display}: {exc}")
            print(f"[ERRO] {rel_display}: {exc}")

    print("")
    if args.check:
        if pending:
            print(f"Faltam ou estão desatualizadas {len(pending)} imagem(ns) ({skipped} já OK).")
            print("Rode: python scripts/otimizar-imagens.py")
            return 1
        print(f"Tudo OK! {skipped} imagem(ns) com variantes WebP atualizadas.")
        return 0

    print("=== RESUMO ===")
    print(f"  Convertidas:     {converted}")
    print(f"  Já atualizadas:  {skipped}")
    print(f"  Erros:           {len(failed)}")
    if converted > 0:
        print(f"  Peso original:   {bytes_before / (1024 * 1024):.2f} MB")
        print(f"  Gerado full:     {bytes_full_after / (1024 * 1024):.2f} MB")
        if bytes_sm_after > 0:
            print(f"  Gerado 600w:     {bytes_sm_after / (1024 * 1024):.2f} MB")
    print("  Originais mantidos intactos (para og:image e fallback).")

    if failed:
        return 1
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
