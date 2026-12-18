import sharp from "sharp";
import { AppError } from "../../utils/errors";

const escapeXml = (value: string): string =>
  value.replace(/[<>&'"]/g, (char) => {
    const entities: Record<string, string> = {
      "<": "&lt;",
      ">": "&gt;",
      "&": "&amp;",
      "'": "&apos;",
      '"': "&quot;",
    };
    return entities[char];
  });

/**
 * Stamps the verified coupon code onto a generated flyer. The code is never
 * drawn by the AI model, so it is always exact. The offer stays a surprise:
 * the band shows only the code, revealed on redeem.
 */
export const addCouponCode = async (image: Buffer, code: string): Promise<Buffer> => {
  const metadata = await sharp(image).metadata();
  if (!metadata.width || !metadata.height) {
    throw new AppError("FLYER_IMAGE_INVALID", "Could not read the generated flyer image.", 502);
  }
  const width = metadata.width;
  const height = metadata.height;
  const bandHeight = Math.max(112, Math.round(height * 0.19));
  const fontSize = Math.max(28, Math.round(width * 0.075));
  const letterSpacing = Math.max(3, Math.round(fontSize * 0.16));
  const codeText = escapeXml(code);
  const interference = Array.from({ length: 7 }, (_, index) => {
    const y = Math.round(bandHeight * (0.28 + (index % 4) * 0.15));
    const x1 = Math.round(width * (0.12 + index * 0.03));
    const x2 = Math.round(width * (0.62 + index * 0.035));
    const curve = Math.round((index % 2 ? 1 : -1) * bandHeight * 0.12);
    return `<path d="M${x1},${y} Q${Math.round((x1 + x2) / 2)},${y + curve} ${x2},${y + curve}" />`;
  }).join("");
  const overlay = Buffer.from(
    `<svg width="${width}" height="${height}" xmlns="http://www.w3.org/2000/svg">
      <rect x="0" y="${height - bandHeight}" width="${width}" height="${bandHeight}" fill="#111827" fill-opacity="0.86"/>
      <text x="${width / 2}" y="${height - bandHeight + 28}" text-anchor="middle" fill="#fde68a" font-family="Arial,sans-serif" font-size="${Math.max(14, Math.round(fontSize * 0.3))}" font-weight="700" letter-spacing="2">MYSTERY OFFER · REDEEM ON EDDY</text>
      <g fill="none" stroke="#f8fafc" stroke-opacity="0.34" stroke-width="2">${interference}</g>
      <text x="${width / 2}" y="${height - Math.round(bandHeight * 0.25)}" text-anchor="middle" fill="#fff" font-family="monospace" font-size="${fontSize}" font-weight="800" letter-spacing="${letterSpacing}" transform="rotate(-1 ${width / 2} ${height - Math.round(bandHeight * 0.25)})">${codeText}</text>
    </svg>`,
  );
  return sharp(image).composite([{ input: overlay }]).jpeg({ quality: 90 }).toBuffer();
};

/** Final flyer bytes: JPEG, with the coupon band when the owner chose an offer. */
export const finalizeFlyerImage = (image: Buffer, couponCode?: string): Promise<Buffer> =>
  couponCode
    ? addCouponCode(image, couponCode)
    : sharp(image).jpeg({ quality: 90 }).toBuffer();
