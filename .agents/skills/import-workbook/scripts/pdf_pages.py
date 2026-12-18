"""Render a PDF contact sheet or mapped exercises. Requires Pillow and pdftoppm."""
import argparse
import json
import re
import subprocess
import tempfile
from pathlib import Path

from PIL import Image, ImageDraw


def render(pdf, folder, size, number=None):
    cmd = ["pdftoppm", "-scale-to", str(size), "-png"]
    if number is not None:
        cmd += ["-f", str(number), "-l", str(number), "-singlefile"]
    subprocess.run([*cmd, str(pdf.resolve()), "page"], cwd=folder, check=True)


def preview(pdf, folder, output):
    render(pdf, folder, 320)
    pages = sorted(folder.glob("page-*.png"), key=lambda p: int(p.stem.split("-")[-1]))
    if not pages:
        raise ValueError("No PDF pages rendered")
    for offset in range(0, len(pages), 24):
        batch = pages[offset:offset+24]
        grid = Image.new("RGB", (6*330, ((len(batch)+5)//6)*350), "white")
        draw = ImageDraw.Draw(grid)
        for i, path in enumerate(batch):
            x, y = i%6*330, i//6*350
            with Image.open(path) as page:
                grid.paste(page, (x+(330-page.width)//2, y))
            draw.text((x+140, y+322), f"PDF {offset+i+1}", fill="black", font_size=16)
        grid.save(output / f"index-{offset+1}.jpg", quality=90)
    print(len(pages), "PDF pages")


def export(pdf, folder, output, mapping):
    entries = json.loads(mapping.read_text(encoding="utf-8-sig"))
    if not isinstance(entries, list) or not entries:
        raise ValueError("Expected a non-empty list")
    used = set()
    for row in entries:
        key = row["id"]
        if not re.fullmatch("[a-z0-9][a-z0-9-]*", key) or key in used:
            raise ValueError(f"Invalid or repeated id: {key}")
        used.add(key)
        for kind in ("page", "answer"):
            if kind == "answer" and kind not in row:
                print("No answer:", key)
                continue
            parts = []
            for number, *box in row[kind]:
                if type(number) is not int or number < 1:
                    raise ValueError(f"Invalid PDF page: {number}")
                path = folder / f"{number}.png"
                if not path.exists():
                    render(pdf, folder, 1600, number)
                    (folder / "page.png").rename(path)
                with Image.open(path) as im:
                    if not box:
                        box = [0, 0, 1, 1]
                    x, y, right, bottom = box
                    if not (0 <= x < right <= 1 and 0 <= y < bottom <= 1):
                        raise ValueError(f"Invalid {kind} box for {key}: {box}")
                    rect = (round(x*im.width), round(y*im.height),
                            round(right*im.width), round(bottom*im.height))
                    part = im.crop(rect).convert("RGB")
                    if not min(part.size):
                        raise ValueError(f"Empty crop for {key}")
                    parts.append(part)
            if not parts:
                raise ValueError(f"Empty {kind} for {key}")
            result = Image.new("RGB", (max(p.width for p in parts), sum(p.height for p in parts)), "white")
            top = 0
            for part in parts:
                result.paste(part, (0, top))
                top += part.height
            dest = output / f"{kind}-{key}.webp"
            result.save(dest, quality=89)
            with Image.open(dest) as check:
                check.load()
    print(len(used), "exercises")


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("pdf", type=Path)
    parser.add_argument("output", type=Path, help="New staging directory")
    parser.add_argument("--map", type=Path, help="JSON crop list. Omit for contact sheets.")
    args = parser.parse_args()
    args.output.mkdir(parents=True, exist_ok=False)
    with tempfile.TemporaryDirectory() as temp:
        if args.map:
            export(args.pdf, Path(temp), args.output, args.map)
        else:
            preview(args.pdf, Path(temp), args.output)
