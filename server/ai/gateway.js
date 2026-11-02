import Anthropic from "@anthropic-ai/sdk";
import { config } from "../config.js";
import { AppError } from "../lib/http.js";
import { logger } from "../lib/logger.js";

// Único archivo que conoce al proveedor de IA. Sin clave (dev y tests) no hay cliente: las rutas
// del tutor responden AI_UNAVAILABLE. Los tests pasan un cliente falso a generateTutorReply.
export function createAiClient() {
  return config.ai.apiKey
    ? new Anthropic({ apiKey: config.ai.apiKey, timeout: config.ai.timeoutMs, maxRetries: 2 })
    : null;
}

// Haiku 5.5 piensa de forma adaptativa por defecto: no se manda `thinking` (ni budget_tokens ni
// disabled) y el costo se controla con effort bajo. Sin prefill del asistente.
export async function generateTutorReply(client, { system, messages }) {
  let response;
  try {
    response = await client.messages.create({
      model: config.ai.model,
      max_tokens: config.ai.maxTokens,
      system,
      messages,
      output_config: { effort: "low" },
    });
  } catch (err) {
    logger.error("ai_provider_failed", { model: config.ai.model, err });
    throw new AppError(503, "AI_UNAVAILABLE", "El tutor no está disponible ahora");
  }
  const text = response.content
    .filter((block) => block.type === "text")
    .map((block) => block.text)
    .join("");
  return {
    text,
    stopReason: response.stop_reason,
    inputTokens: response.usage?.input_tokens ?? 0,
    outputTokens: response.usage?.output_tokens ?? 0,
  };
}

// Pedido con salida JSON estructurada (output_config.format): el modelo responde un objeto que
// cumple `schema` (JSON Schema). Devuelve `data` ya parseado, o null si declinó o no hay JSON
// válido; quien llama valida la forma con zod. Mismo esfuerzo bajo que el tutor.
export async function generateStructured(client, { system, messages, schema, maxTokens }) {
  let response;
  try {
    response = await client.messages.create({
      model: config.ai.model,
      max_tokens: maxTokens,
      system,
      messages,
      output_config: { effort: "low", format: { type: "json_schema", schema } },
    });
  } catch (err) {
    logger.error("ai_provider_failed", { model: config.ai.model, err });
    throw new AppError(503, "AI_UNAVAILABLE", "La IA no está disponible ahora");
  }
  const text = response.content
    .filter((block) => block.type === "text")
    .map((block) => block.text)
    .join("");
  let data = null;
  if (response.stop_reason !== "refusal") {
    try {
      data = JSON.parse(text);
    } catch {
      data = null;
    }
  }
  return {
    data,
    stopReason: response.stop_reason,
    inputTokens: response.usage?.input_tokens ?? 0,
    outputTokens: response.usage?.output_tokens ?? 0,
  };
}
