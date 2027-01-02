import type { Prisma } from "generated/prisma/client";
import {
  MAX_LOGO_BYTES,
  MAX_LOGO_SIDE,
} from "shared/model/organization/organization.logo";

/** Reads only the id of the logo: the image has its own endpoint. */
export const withLogoId = {
  Logo: { select: { id: true } },
} satisfies Prisma.OrganizationInclude;

export type OrganizationWithLogoId = Prisma.OrganizationGetPayload<{
  include: typeof withLogoId;
}>;

const PNG_SIGNATURE = Buffer.from([
  0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a,
]);
// The signature, then the IHDR chunk: length, type, width, height.
const WIDTH_OFFSET = 16;
const HEIGHT_OFFSET = 20;
const MIN_PNG_BYTES = 24;

/**
 * Looks at the content, because the sender chooses the declared type. The sides
 * are checked too: a small file can unpack to an enormous image.
 */
export const isLogoPng = (image: Buffer): boolean => {
  if (image.length < MIN_PNG_BYTES || image.length > MAX_LOGO_BYTES) {
    return false;
  }
  return (
    image.subarray(0, PNG_SIGNATURE.length).equals(PNG_SIGNATURE) &&
    image.toString("latin1", 12, WIDTH_OFFSET) === "IHDR" &&
    isLogoSide(image.readUInt32BE(WIDTH_OFFSET)) &&
    isLogoSide(image.readUInt32BE(HEIGHT_OFFSET))
  );
};

const isLogoSide = (pixels: number) => pixels >= 1 && pixels <= MAX_LOGO_SIDE;
