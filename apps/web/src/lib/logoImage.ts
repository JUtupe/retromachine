import {
  MAX_LOGO_BYTES,
  MAX_LOGO_SIDE,
} from "shared/model/organization/organization.logo";

const SVG_TYPE = "image/svg+xml";

/** What the user can pick; every format becomes a PNG. */
export const LOGO_TYPES = ["image/png", "image/jpeg", "image/webp", SVG_TYPE];

interface Size {
  width: number;
  height: number;
}

/** Fits the image in the logo square and keeps its proportions. */
export const fitLogo = ({ width, height }: Size, canGrow = false): Size => {
  const scale = MAX_LOGO_SIDE / Math.max(width, height);
  const used = canGrow ? scale : Math.min(scale, 1);
  return {
    width: Math.max(1, Math.round(width * used)),
    height: Math.max(1, Math.round(height * used)),
  };
};

/** The size of an SVG drawing; undefined when it does not say. */
export const parseViewBox = (viewBox: string | null): Size | undefined => {
  const [, , width, height] = (viewBox ?? "")
    .trim()
    .split(/[\s,]+/)
    .map(Number);
  return width > 0 && height > 0 ? { width, height } : undefined;
};

/**
 * Draws the picked image as a small PNG. An SVG is only drawn, never sent, so
 * nothing that it contains can run for other people. Rejects when the browser
 * cannot read the image.
 */
export const toLogoPng = async (file: File): Promise<Blob> => {
  const isSvg = file.type === SVG_TYPE;
  const url = URL.createObjectURL(isSvg ? await withSvgSize(file) : file);
  try {
    const image = await loadImage(url);
    const size = fitLogo(
      { width: image.naturalWidth, height: image.naturalHeight },
      isSvg,
    );
    return await drawPng(image, size);
  } finally {
    URL.revokeObjectURL(url);
  }
};

/** Browsers disagree about an SVG that has only a viewBox, so it gets a size. */
const withSvgSize = async (file: File): Promise<Blob> => {
  const svg = new DOMParser().parseFromString(await file.text(), SVG_TYPE);
  const size = parseViewBox(svg.documentElement.getAttribute("viewBox"));
  if (!size) return file;

  const { width, height } = fitLogo(size, true);
  svg.documentElement.setAttribute("width", String(width));
  svg.documentElement.setAttribute("height", String(height));
  return new Blob([new XMLSerializer().serializeToString(svg)], {
    type: SVG_TYPE,
  });
};

const loadImage = (url: string) =>
  new Promise<HTMLImageElement>((resolve, reject) => {
    const image = new Image();
    image.onload = () =>
      image.naturalWidth > 0 && image.naturalHeight > 0
        ? resolve(image)
        : reject(new Error("The image has no size"));
    image.onerror = () => reject(new Error("The image cannot be read"));
    image.src = url;
  });

const drawPng = async (
  image: HTMLImageElement,
  { width, height }: Size,
): Promise<Blob> => {
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const context = canvas.getContext("2d");
  if (!context) throw new Error("The browser cannot draw the logo");
  context.imageSmoothingQuality = "high";
  context.drawImage(image, 0, 0, width, height);

  const png = await new Promise<Blob | null>((resolve) =>
    canvas.toBlob(resolve, "image/png"),
  );
  if (!png || png.size > MAX_LOGO_BYTES) {
    throw new Error("The logo cannot be saved as a PNG");
  }
  return png;
};
