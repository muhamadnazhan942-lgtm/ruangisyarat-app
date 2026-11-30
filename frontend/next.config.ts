import { existsSync, readFileSync } from "node:fs";
import path from "node:path";
import type { NextConfig } from "next";

// Env tinggal di backend/.env; Next membaca dari root proyeknya sendiri,
// jadi nilainya dimuat ke process.env sebelum build agar tetap ter-inline.
function loadBackendEnv() {
  const candidates = [
    path.join(process.cwd(), "..", "backend", ".env"),
    path.join(process.cwd(), "backend", ".env"),
  ];

  const file = candidates.find((candidate) => existsSync(candidate));
  if (!file) return;

  for (const line of readFileSync(file, "utf8").split(/\r?\n/)) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith("#")) continue;

    const separator = trimmed.indexOf("=");
    if (separator === -1) continue;

    const key = trimmed.slice(0, separator).trim();
    const value = trimmed.slice(separator + 1).trim().replace(/^["']|["']$/g, "");
    if (key && process.env[key] === undefined) process.env[key] = value;
  }
}

loadBackendEnv();

const nextConfig: NextConfig = {
  reactStrictMode: true,
};

export default nextConfig;
