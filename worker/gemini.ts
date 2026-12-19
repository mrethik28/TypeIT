import { sanitizeWords } from "../src/core/shared";
import { isClean } from "./validate";

const ENDPOINT = "https://generativelanguage.googleapis.com/v1beta/models";

export async function fetchTopicWords(topic: string, apiKey: string, model: string): Promise<string[]> {
  const prompt = [
    "You supply practice words for a typing-speed test.",
    `List 150 distinct single English words closely related to the topic: "${topic}".`,
    "Rules: lowercase letters a-z only; no spaces, hyphens, digits or apostrophes;",
    "mix short (3-4 letters), medium (5-7) and long (8-11) words;",
    "nothing offensive. If the topic is inappropriate or meaningless, return common everyday words instead.",
  ].join(" ");

  const res = await fetch(`${ENDPOINT}/${encodeURIComponent(model)}:generateContent`, {
    method: "POST",
    headers: { "content-type": "application/json", "x-goog-api-key": apiKey },
    body: JSON.stringify({
      contents: [{ role: "user", parts: [{ text: prompt }] }],
      generationConfig: {
        responseMimeType: "application/json",
        responseSchema: { type: "ARRAY", items: { type: "STRING" } },
        temperature: 1,
      },
    }),
  });
  if (!res.ok) throw new Error(`Gemini ${res.status}: ${(await res.text()).slice(0, 300)}`);

  const data = (await res.json()) as {
    candidates?: { content?: { parts?: { text?: string }[] } }[];
  };
  const text = data.candidates?.[0]?.content?.parts?.map((p) => p.text ?? "").join("") ?? "";
  let parsed: unknown;
  try {
    parsed = JSON.parse(text);
  } catch {
    throw new Error("Gemini returned non-JSON output");
  }
  return sanitizeWords(parsed).filter(isClean);
}
