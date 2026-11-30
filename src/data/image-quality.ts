// Cloudflare Images returns near-lossless WebP (about 8x the bytes) when <Image> has no quality, so every <Image> passes one.
export const imageQuality = {
  standard: 80,
  // For images that visibly lose fine detail such as hair at `standard`. scripts/image-detail-check.cjs decides.
  fineDetail: 95,
};
