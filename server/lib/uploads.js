import { randomUUID } from "node:crypto";
import { mkdir, rm, writeFile } from "node:fs/promises";
import path from "node:path";
import multer from "multer";
import { config } from "../config.js";
import { AppError } from "./http.js";

const avatarMulter = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: config.uploads.maxBytes, files: 1 },
}).single("avatar");

// Un MulterError no trae status: sin este mapeo un archivo grande terminaría en 500.
export function avatarUpload(req, res, next) {
  avatarMulter(req, res, (error) => {
    if (!error) {
      next();
      return;
    }
    if (error instanceof multer.MulterError) {
      if (error.code === "LIMIT_FILE_SIZE") {
        next(new AppError(413, "PAYLOAD_TOO_LARGE", "El archivo supera los 2 MB"));
        return;
      }
      next(
        new AppError(422, "VALIDATION_ERROR", "Archivo inválido", {
          [error.field ?? "file"]: [error.code],
        }),
      );
      return;
    }
    next(error);
  });
}

function startsWith(buffer, bytes, offset = 0) {
  return bytes.every((byte, index) => buffer[offset + index] === byte);
}

// El tipo se decide por los primeros bytes, nunca por la extensión ni el mimetype del navegador.
export function sniffImage(buffer) {
  if (!buffer || buffer.length < 12) {
    return null;
  }
  if (startsWith(buffer, [0xff, 0xd8, 0xff])) {
    return "image/jpeg";
  }
  if (startsWith(buffer, [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a])) {
    return "image/png";
  }
  if (buffer.toString("ascii", 0, 4) === "RIFF" && buffer.toString("ascii", 8, 12) === "WEBP") {
    return "image/webp";
  }
  return null;
}

export function absoluteUploadPath(relative) {
  return path.resolve(config.uploadDir, relative);
}

export async function saveUpload(subdir, buffer, ext) {
  const dir = path.resolve(config.uploadDir, subdir);
  await mkdir(dir, { recursive: true });
  const name = `${randomUUID()}.${ext}`;
  await writeFile(path.join(dir, name), buffer);
  return `${subdir}/${name}`;
}

export async function deleteUpload(relative) {
  if (!relative) {
    return;
  }
  await rm(absoluteUploadPath(relative), { force: true });
}
