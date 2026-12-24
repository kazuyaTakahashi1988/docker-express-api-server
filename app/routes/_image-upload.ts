import { randomBytes } from "node:crypto";
import { mkdir } from "node:fs/promises";
import { join } from "node:path";

import createError from "http-errors";
import multer from "multer";
import sharp from "sharp";

// Multer は上限に達した時点で拒否する。変換前の画像は公開ディレクトリに置かない。
export const upload = multer({ limits: { fileSize: 8_000_000 } });

export async function saveImage(
  file: Express.Multer.File | undefined,
  prefix: "PostImage" | "UserImage" | "ContentImage",
  width?: number,
) {
  if (!file) {
    return "";
  }

  const directory = "public/uploads";
  const filename = `${prefix}-${randomBytes(16).toString("hex")}.jpg`;
  const image = sharp(file.buffer);
  if (width !== undefined) {
    image.resize(width);
  }
  await mkdir(directory, { recursive: true });
  try {
    await image.jpeg({ quality: 20 }).toFile(join(directory, filename));
  } catch (error) {
    if (
      error instanceof Error &&
      /Input buffer|corrupt|unsupported image/i.test(error.message)
    ) {
      throw createError(422);
    }
    throw error;
  }
  return filename;
}
