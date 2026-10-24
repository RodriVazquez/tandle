// Calidad adaptativa de la videollamada. Único lugar con los números de calidad (escalas,
// bitrates, umbrales, intervalo de estadísticas): ningún otro archivo de client/src los repite.

export const TIERS = [
  { id: "1080p", label: "HD 1080p", scaleResolutionDownBy: 1, maxBitrate: 3_500_000 },
  { id: "720p", label: "HD 720p", scaleResolutionDownBy: 1.5, maxBitrate: 1_800_000 },
  { id: "480p", label: "SD 480p", scaleResolutionDownBy: 2.25, maxBitrate: 800_000 },
];

export const VIDEO_CONSTRAINTS = {
  video: { width: { ideal: 1920 }, height: { ideal: 1080 }, frameRate: { ideal: 30 } },
  audio: true,
};

export const STATS_INTERVAL_MS = 2000;
export const DOWNGRADE_SAMPLES = 2;
export const UPGRADE_SAMPLES = 5;
export const DOWNGRADE_LOSS = 0.05;
export const UPGRADE_LOSS = 0.02;
export const DOWNGRADE_BITRATE_FACTOR = 0.8;
export const UPGRADE_BITRATE_FACTOR = 1.2;

export const INITIAL_TIER = TIERS[0].id;

const indexOf = (tierId) => TIERS.findIndex((tier) => tier.id === tierId);

export function tierById(tierId) {
  return TIERS[indexOf(tierId)] ?? TIERS[0];
}

export function encodingFor(tierId) {
  const { scaleResolutionDownBy, maxBitrate } = tierById(tierId);
  return { scaleResolutionDownBy, maxBitrate };
}

// Decide el próximo tier (índice 0 = mejor calidad) a partir de las muestras, la más nueva al
// final. Baja con dos muestras malas seguidas; sube con cinco buenas; nunca salta dos tiers.
export function nextTier(currentTierId, samples) {
  const index = Math.max(0, indexOf(currentTierId));
  const current = TIERS[index];

  const recent = samples.slice(-DOWNGRADE_SAMPLES);
  const isBad = (sample) =>
    sample.lossRatio > DOWNGRADE_LOSS ||
    sample.availableBitrate < current.maxBitrate * DOWNGRADE_BITRATE_FACTOR;
  if (index < TIERS.length - 1 && recent.length === DOWNGRADE_SAMPLES && recent.every(isBad)) {
    return TIERS[index + 1].id;
  }

  if (index > 0 && samples.length >= UPGRADE_SAMPLES) {
    const better = TIERS[index - 1];
    const isGood = (sample) =>
      sample.lossRatio < UPGRADE_LOSS &&
      sample.availableBitrate >= better.maxBitrate * UPGRADE_BITRATE_FACTOR;
    if (samples.slice(-UPGRADE_SAMPLES).every(isGood)) {
      return better.id;
    }
  }

  return current.id;
}

// Una muestra a partir de un RTCStatsReport (como array): pérdida del video que llega al otro lado
// y bitrate de salida disponible. Sin dato de bitrate, infinito: no se baja sin evidencia.
export function statsToSample(stats) {
  const remoteVideo = stats.find((s) => s.type === "remote-inbound-rtp" && s.kind === "video");
  const pair = stats.find(
    (s) => s.type === "candidate-pair" && (s.nominated === true || s.selected === true),
  );
  return {
    lossRatio: remoteVideo?.fractionLost ?? 0,
    availableBitrate: pair?.availableOutgoingBitrate ?? Number.POSITIVE_INFINITY,
  };
}
