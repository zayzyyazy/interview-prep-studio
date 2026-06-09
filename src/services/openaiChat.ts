/** Never log request bodies, headers, or API keys. */

export interface ChatCompletionResult {
  ok: true;
  text: string;
}

export interface ChatCompletionError {
  ok: false;
  error: string;
}

export type ChatCompletionResponse = ChatCompletionResult | ChatCompletionError;

export async function openaiChatCompletion(input: {
  apiKey: string;
  model: string;
  system: string;
  user: string;
  temperature?: number;
}): Promise<ChatCompletionResponse> {
  const temperature = input.temperature ?? 0.35;
  try {
    const res = await fetch("https://api.openai.com/v1/chat/completions", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${input.apiKey}`,
      },
      body: JSON.stringify({
        model: input.model,
        messages: [
          { role: "system", content: input.system },
          { role: "user", content: input.user },
        ],
        temperature,
      }),
    });

    const raw = await res.text();
    if (!res.ok) {
      let message = `Request failed (${res.status})`;
      try {
        const j = JSON.parse(raw) as { error?: { message?: string } };
        if (j.error?.message) message = j.error.message;
      } catch {
        /* ignore */
      }
      return { ok: false, error: message };
    }

    const json = JSON.parse(raw) as {
      choices?: Array<{ message?: { content?: string | null } }>;
    };
    const text = json.choices?.[0]?.message?.content;
    if (!text || typeof text !== "string") {
      return { ok: false, error: "Unexpected response shape from OpenAI." };
    }
    return { ok: true, text: text.trim() };
  } catch (e) {
    const message = e instanceof Error ? e.message : "Network error";
    return { ok: false, error: message };
  }
}

export async function testOpenAiConnection(
  apiKey: string,
  model: string,
): Promise<ChatCompletionResponse> {
  return openaiChatCompletion({
    apiKey,
    model,
    system: "You are a connectivity check. Reply with exactly: OK",
    user: "Ping",
    temperature: 0,
  });
}
