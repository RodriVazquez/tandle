import { readdirSync, readFileSync, statSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";
import { encodingFor, nextTier, statsToSample } from "../src/call/quality.js";

const sample = (lossRatio, availableBitrate) => ({ lossRatio, availableBitrate });
const times = (count, value) => Array.from({ length: count }, () => value);

describe("nextTier", () => {
  const cases = [
    ["1080p", [sample(0.06, 5000000), sample(0.07, 5000000)], "720p", "dos muestras con pérdida"],
    [
      "1080p",
      [sample(0.07, 5000000), sample(0.01, 5000000)],
      "1080p",
      "sólo una mala de las últimas 2",
    ],
    ["720p", [sample(0.01, 1200000), sample(0.01, 1200000)], "480p", "1 200 000 < 1 440 000"],
    ["480p", [sample(0.2, 100000), sample(0.2, 100000)], "480p", "no hay tier más bajo"],
    ["480p", times(5, sample(0.01, 2200000)), "720p", "2 200 000 ≥ 2 160 000"],
    ["480p", times(4, sample(0.01, 2200000)), "480p", "faltan muestras"],
    ["480p", times(5, sample(0.01, 2000000)), "480p", "2 000 000 < 2 160 000"],
    ["720p", times(5, sample(0.01, 4200000)), "1080p", "4 200 000 ≥ 4 200 000"],
    ["480p", times(5, sample(0.0, 10000000)), "720p", "nunca salta a 1080p"],
    ["1080p", times(5, sample(0.0, 10000000)), "1080p", "ya es el mejor"],
  ];

  for (const [current, samples, expected, why] of cases) {
    it(`${current} → ${expected} (${why})`, () => {
      expect(nextTier(current, samples)).toBe(expected);
    });
  }
});

describe("encodingFor", () => {
  it("devuelve la escala y el bitrate de cada tier", () => {
    expect(encodingFor("1080p")).toEqual({ scaleResolutionDownBy: 1, maxBitrate: 3500000 });
    expect(encodingFor("720p")).toEqual({ scaleResolutionDownBy: 1.5, maxBitrate: 1800000 });
    expect(encodingFor("480p")).toEqual({ scaleResolutionDownBy: 2.25, maxBitrate: 800000 });
  });
});

describe("statsToSample", () => {
  it("toma la pérdida del video remoto y el bitrate del par nominado", () => {
    const stats = [
      { type: "remote-inbound-rtp", kind: "video", fractionLost: 0.03 },
      { type: "candidate-pair", nominated: true, availableOutgoingBitrate: 2500000 },
    ];
    expect(statsToSample(stats)).toEqual({ lossRatio: 0.03, availableBitrate: 2500000 });
  });

  it("sin datos no baja: pérdida 0 y bitrate infinito", () => {
    expect(statsToSample([])).toEqual({ lossRatio: 0, availableBitrate: Number.POSITIVE_INFINITY });
  });
});

describe("números de calidad", () => {
  const srcDir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../src");
  const qualityFile = path.join(srcDir, "call", "quality.js");

  function sourceFiles(dir) {
    return readdirSync(dir).flatMap((name) => {
      const full = path.join(dir, name);
      if (statSync(full).isDirectory()) {
        return sourceFiles(full);
      }
      return /\.(js|jsx)$/.test(name) ? [full] : [];
    });
  }

  it("sólo client/src/call/quality.js tiene escalas y bitrates de los tiers", () => {
    const forbidden = [
      /scaleResolutionDownBy:\s*[\d.]/,
      /3_500_000|1_800_000|800_000/,
      /3500000|1800000|800000/,
    ];
    const files = sourceFiles(srcDir).filter((file) => file !== qualityFile);
    expect(files.length).toBeGreaterThan(0);
    for (const file of files) {
      const source = readFileSync(file, "utf8");
      for (const pattern of forbidden) {
        expect(pattern.test(source), `${path.relative(srcDir, file)} ${pattern}`).toBe(false);
      }
    }
  });
});
