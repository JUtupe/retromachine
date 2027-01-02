/**
 * Every logo is stored as a PNG that fits in a square with this side. The web app
 * converts what the user picks, also an SVG, so the API never serves an image that
 * could contain a script.
 */
export const MAX_LOGO_SIDE = 256;

/** More than an uncompressed image of this size takes: 256 × 256 × 4 bytes. */
export const MAX_LOGO_BYTES = 300 * 1024;
