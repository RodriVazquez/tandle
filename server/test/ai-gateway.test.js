import { existsSync, readFileSync } from "node:fs";
import { describe, expect, it, vi } from "vitest";
import { generateTutorReply } from "../ai/gateway.js";
import { AppError } from "../lib/http.js";

const TEMPLATE = "server/ai/prompts/tutor-system.txt";

function fakeClient(create) {
  return { messages: { create: vi.fn(create) } };
}

const reply = async () => ({
  content: [{ type: "text", text: "Great!" }],
  stop_reason: "end_turn",
  usage: { input_tokens: 12, output_tokens: 8 },
});

describe("gateway del tutor IA", () => {
  it("llama al cliente con el modelo, max_tokens y effort bajo, sin thinking", async () => {
    const client = fakeClient(reply);
    const messages = [{ role: "user", content: "Hi!" }];
    const result = await generateTutorReply(client, { system: "Be nice.", messages });

    expect(client.messages.create).toHaveBeenCalledTimes(1);
    const params = client.messages.create.mock.calls[0][0];
    expect(params.model).toBe("claude-haiku-5-5");
    expect(params.max_tokens).toBe(1024);
    expect(params.output_config).toEqual({ effort: "low" });
    expect(params).not.toHaveProperty("thinking");
    expect(params.system).toBe("Be nice.");
    expect(params.messages).toEqual(messages);

    expect(result).toEqual({
      text: "Great!",
      stopReason: "end_turn",
      inputTokens: 12,
      outputTokens: 8,
    });
  });

  it("une sólo los bloques de texto", async () => {
    const client = fakeClient(async () => ({
      content: [
        { type: "thinking", thinking: "" },
        { type: "text", text: "Hello " },
        { type: "text", text: "there" },
      ],
      stop_reason: "end_turn",
      usage: { input_tokens: 1, output_tokens: 2 },
    }));
    const result = await generateTutorReply(client, { system: "s", messages: [] });
    expect(result.text).toBe("Hello there");
  });

  it("un error del proveedor se convierte en 503 AI_UNAVAILABLE", async () => {
    const client = fakeClient(async () => {
      throw Object.assign(new Error("overloaded"), { status: 529 });
    });
    const error = await generateTutorReply(client, { system: "s", messages: [] }).catch(
      (err) => err,
    );
    expect(error).toBeInstanceOf(AppError);
    expect(error.status).toBe(503);
    expect(error.code).toBe("AI_UNAVAILABLE");
  });

  it("la plantilla del prompt existe y tiene cada campo", () => {
    expect(existsSync(TEMPLATE)).toBe(true);
    const template = readFileSync(TEMPLATE, "utf8");
    expect(template).toContain("[[displayName]]");
    expect(template).toContain("[[nativeLanguageName]]");
    expect(template).toContain("[[learningLanguageName]]");
    expect(template).toContain("[[level]]");
    expect(template).toContain("[[interests]]");
  });
});
