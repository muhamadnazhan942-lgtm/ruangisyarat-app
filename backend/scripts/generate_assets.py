"""Hasilkan diagram tangan per huruf dari data landmark, plus teks langkah.

Pemakaian:
    python scripts/generate_assets.py --data <folder data/landmarks> [--limit 40]

Output:
    public/contoh/<HURUF>.svg
    scripts/output/symbol_updates.sql   (UPDATE untuk material_items)
"""
import argparse
import json
import os
import random

FINGERS = {
    "thumb": [1, 2, 3, 4],
    "index": [5, 6, 7, 8],
    "middle": [9, 10, 11, 12],
    "ring": [13, 14, 15, 16],
    "pinky": [17, 18, 19, 20],
}
LABEL = {
    "thumb": "ibu jari",
    "index": "jari telunjuk",
    "middle": "jari tengah",
    "ring": "jari manis",
    "pinky": "jari kelingking",
}
BONES = [
    (0, 1), (1, 2), (2, 3), (3, 4),
    (0, 5), (5, 6), (6, 7), (7, 8),
    (5, 9), (9, 10), (10, 11), (11, 12),
    (9, 13), (13, 14), (14, 15), (15, 16),
    (13, 17), (17, 18), (18, 19), (19, 20),
    (0, 17),
]


def dist3(a, b):
    return ((a["x"] - b["x"]) ** 2 + (a["y"] - b["y"]) ** 2 + (a["z"] - b["z"]) ** 2) ** 0.5


def extendedness(landmarks, idxs):
    straight = dist3(landmarks[idxs[0]], landmarks[idxs[-1]])
    path = sum(dist3(landmarks[idxs[i]], landmarks[idxs[i + 1]]) for i in range(len(idxs) - 1))
    return straight / path if path > 0 else 0.0


def load_samples(root, letter, limit, rng):
    folder = os.path.join(root, letter)
    if not os.path.isdir(folder):
        return []
    names = sorted(f for f in os.listdir(folder) if f.endswith(".json"))
    if len(names) > limit:
        names = rng.sample(names, limit)
    samples = []
    for name in names:
        try:
            with open(os.path.join(folder, name), encoding="utf-8") as handle:
                data = json.load(handle)
            if isinstance(data, dict) and "landmarks" in data:
                data = data["landmarks"]
            if len(data) == 21:
                samples.append(data)
        except Exception:
            continue
    return samples


def median_points(samples):
    points = []
    for index in range(21):
        xs = sorted(sample[index]["x"] for sample in samples)
        ys = sorted(sample[index]["y"] for sample in samples)
        mid = len(xs) // 2
        points.append({"x": xs[mid], "y": ys[mid]})
    return points


def to_svg(points, size=240, pad=26):
    xs = [p["x"] for p in points]
    ys = [p["y"] for p in points]
    min_x, max_x = min(xs), max(xs)
    min_y, max_y = min(ys), max(ys)
    span = max(max_x - min_x, max_y - min_y) or 1.0
    scale = (size - pad * 2) / span
    offset_x = (size - (max_x - min_x) * scale) / 2
    offset_y = (size - (max_y - min_y) * scale) / 2

    def project(point):
        px = offset_x + (point["x"] - min_x) * scale
        py = offset_y + (point["y"] - min_y) * scale
        return round(px, 1), round(py, 1)

    projected = [project(p) for p in points]
    bones = "\n".join(
        f'    <line x1="{projected[a][0]}" y1="{projected[a][1]}" x2="{projected[b][0]}" y2="{projected[b][1]}" />'
        for a, b in BONES
    )
    dots = "\n".join(
        f'    <circle cx="{x}" cy="{y}" r="3.2" />' for x, y in projected
    )
    return f"""<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {size} {size}" width="{size}" height="{size}" role="img" aria-label="Diagram landmark tangan">
  <rect width="{size}" height="{size}" rx="18" fill="#eff3ea" />
  <g stroke="#2f4332" stroke-width="5" stroke-linecap="round" opacity="0.85">
{bones}
  </g>
  <g fill="#0b7a60">
{dots}
  </g>
</svg>
"""


def steps_for(samples):
    medians = {}
    for finger, idxs in FINGERS.items():
        values = sorted(extendedness(sample, idxs) for sample in samples)
        medians[finger] = values[len(values) // 2]

    def word(value):
        if value >= 0.85:
            return "diluruskan"
        if value <= 0.60:
            return "dibengkokkan"
        return "setengah membengkok"

    shape = ", ".join(f"{LABEL[f]} {word(medians[f])}" for f in ("thumb", "index", "middle", "ring", "pinky"))
    return (
        "Hadapkan tangan kanan ke kamera, telapak menghadap depan.|"
        f"Bentuk tangan: {shape}.|"
        "Jaga pergelangan tetap di tengah bingkai kamera.|"
        "Tahan 0,8 detik sampai simbol terbaca stabil."
    )


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("--data", required=True)
    parser.add_argument("--limit", type=int, default=40)
    parser.add_argument("--out", default=os.path.join("..", "frontend", "public", "contoh", "huruf"))
    parser.add_argument("--sql", default=os.path.join("scripts", "output", "symbol_updates.sql"))
    parser.add_argument("--json", default=os.path.join("..", "frontend", "lib", "data", "symbol-assets.json"))
    parser.add_argument("--image-ext", default="png", help="ekstensi gambar di public/contoh (png dari bagan, svg dari landmark)")
    parser.add_argument("--no-svg", action="store_true", help="jangan menimpa gambar; hanya tulis langkah dan manifest")
    args = parser.parse_args()

    os.makedirs(args.out, exist_ok=True)
    os.makedirs(os.path.dirname(args.sql), exist_ok=True)
    rng = random.Random(42)

    statements = []
    assets = {}
    made = []
    for letter in "ABCDEFGHIJKLMNOPQRSTUVWXYZ":
        samples = load_samples(args.data, letter, args.limit, rng)
        if len(samples) < 5:
            print(f"{letter}: dilewati, sampel {len(samples)}")
            continue

        if not args.no_svg:
            with open(os.path.join(args.out, f"{letter}.svg"), "w", encoding="utf-8") as handle:
                handle.write(to_svg(median_points(samples)))
        made.append(letter)

        steps = steps_for(samples)
        assets[letter] = {"image": f"/contoh/huruf/{letter}.{args.image_ext}", "steps": steps.split("|")}
        escaped = steps.replace("'", "''")
        statements.append(
            "update public.material_items set image_path = '/contoh/{L}.svg', steps = '{S}'\n"
            "where symbol = '{L}' and material_id = (select id from public.materials where slug = 'alfabet-sibi');".format(
                L=letter, S=escaped
            )
        )

    with open(args.sql, "w", encoding="utf-8") as handle:
        handle.write("\n\n".join(statements) + "\n")

    with open(args.json, "w", encoding="utf-8") as handle:
        json.dump(assets, handle, ensure_ascii=False, indent=2)

    print(f"SVG dibuat: {len(made)} ({''.join(made)})")
    print(f"SQL: {args.sql}")
    print(f"JSON: {args.json}")


if __name__ == "__main__":
    main()
