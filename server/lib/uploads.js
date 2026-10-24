import { randomUUID } from "node:crypto";
import { mkdir, rm, writeFile } from "node:fs/promises";
import path from "node:path";
import multer from "multer";
import { config } from "../config.js";
import { AppError } from "./http.js";

// Un archivo en memoria por request, con el tope de config.uploads.maxBytes.
// Un MulterError no trae status: sin este mapeo un archivo grande terminaría en 500.
function memoryUpload(field) {
  const parse = multer({
    storage: multer.memoryStorage(),
    limits: { fileSize: config.uploads.maxBytes, files: 1 },
  }).single(field);
  return (req, res, next) => mapMulterErrors(parse, req, res, next);
}

export const avatarUpload = memoryUpload("avatar");
export const voiceUpload = memoryUpload("audio");

// Tipos de audio aceptados, comparados sin parámetros: "audio/webm;codecs=opus" → "audio/webm".
// Safari graba audio/mp4.
const AUDIO_EXTENSIONS = { "audio/webm": "webm", "audio/ogg": "ogg", "audio/mp4": "m4a" };

export function audioExtension(mime) {
  const base = String(mime ?? "")
    .split(";")[0]
    .trim()
    .toLowerCase();
  return AUDIO_EXTENSIONS[base] ?? null;
}

function mapMulterErrors(parse, req, res, next) {
  parse(req, res, (error) => {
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
