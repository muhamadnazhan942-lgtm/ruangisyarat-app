"""Latih ulang MLP landmark dan ekspor ke format yang dipakai aplikasi.

Pemakaian:
    python scripts/train_model.py --data <folder data/landmarks> [--letters ABC...] [--epochs 800]

Output:
    public/model/mlp.json          bobot + scaler + kelas
    scripts/output/train-report.txt
"""
import argparse
import json
import os
import pickle

import numpy as np
from sklearn.metrics import accuracy_score, classification_report
from sklearn.model_selection import train_test_split
from sklearn.neural_network import MLPClassifier
from sklearn.preprocessing import StandardScaler

STATIC_LETTERS = "ABCDEFGHIKLMNOPQRSTUVWXY"


def load_samples(data_dir, letters):
    X, y = [], []
    for letter in letters:
        folder = os.path.join(data_dir, letter)
        if not os.path.isdir(folder):
            continue
        for name in sorted(os.listdir(folder)):
            if not name.endswith(".json"):
                continue
            try:
                with open(os.path.join(folder, name), encoding="utf-8") as handle:
                    landmarks = json.load(handle)
                if isinstance(landmarks, dict) and "landmarks" in landmarks:
                    landmarks = landmarks["landmarks"]
                vector = [value for point in landmarks for value in (point["x"], point["y"], point["z"])]
            except Exception:
                continue
            if len(vector) == 63:
                X.append(vector)
                y.append(letter)
    return np.array(X, dtype=np.float64), np.array(y)


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("--data", required=True)
    parser.add_argument("--letters", default=STATIC_LETTERS, help="huruf yang dilatih; default 24 statis tanpa J dan Z")
    parser.add_argument("--epochs", type=int, default=800)
    parser.add_argument("--out", default=os.path.join("..", "frontend", "public", "model", "mlp.json"))
    parser.add_argument("--report", default=os.path.join("scripts", "output", "train-report.txt"))
    args = parser.parse_args()

    X, y = load_samples(args.data, args.letters)
    if len(X) == 0:
        raise SystemExit("Tidak ada sampel. Periksa --data dan folder huruf.")

    classes = sorted(set(y))
    print(f"Sampel: {len(X)} · fitur: {X.shape[1]} · kelas: {len(classes)} ({''.join(classes)})")

    scaler = StandardScaler()
    X_scaled = scaler.fit_transform(X)
    X_train, X_test, y_train, y_test = train_test_split(
        X_scaled, y, test_size=0.2, random_state=42, stratify=y
    )

    model = MLPClassifier(
        hidden_layer_sizes=(128, 64),
        activation="relu",
        max_iter=args.epochs,
        random_state=42,
        early_stopping=True,
        validation_fraction=0.15,
        learning_rate_init=0.001,
    )
    model.fit(X_train, y_train)

    predictions = model.predict(X_test)
    accuracy = accuracy_score(y_test, predictions)
    report = classification_report(y_test, predictions, labels=classes, zero_division=0)
    print(f"Akurasi uji (hold-out 20%): {accuracy * 100:.1f}%")

    payload = {
        "architecture": "MLP",
        "activation": "relu",
        "output_activation": "softmax",
        "layers": [{"in": w.shape[0], "out": w.shape[1]} for w in model.coefs_],
        "weights": [w.tolist() for w in model.coefs_],
        "biases": [b.tolist() for b in model.intercepts_],
        "classes": [str(c) for c in classes],
        "scaler": {"mean": scaler.mean_.tolist(), "scale": scaler.scale_.tolist()},
    }

    os.makedirs(os.path.dirname(args.out), exist_ok=True)
    with open(args.out, "w", encoding="utf-8") as handle:
        json.dump(payload, handle)
    os.makedirs(os.path.dirname(args.report), exist_ok=True)
    with open(args.report, "w", encoding="utf-8") as handle:
        handle.write(f"Akurasi uji: {accuracy:.4f}\nSampel: {len(X)}\nKelas: {''.join(classes)}\n\n{report}")

    with open(os.path.join(os.path.dirname(args.report), "model.pkl"), "wb") as handle:
        pickle.dump({"model": model, "scaler": scaler, "classes": classes}, handle)

    print(f"Model: {args.out}")
    print(f"Laporan: {args.report}")


if __name__ == "__main__":
    main()
