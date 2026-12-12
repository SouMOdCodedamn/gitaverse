// Optional AI wording for Ask, using the reader's own API key. The key stays in this browser
// (localStorage) and the request goes straight from the browser to the provider; this site
// has no server and never sees it.
export type Provider = { id: string; name: string; baseUrl: string; defaultModel: string; keyUrl: string; note: string };

export const PROVIDERS: Provider[] = [
  { id: "gemini", name: "Google Gemini", baseUrl: "https://generativelanguage.googleapis.com/v1beta/openai", defaultModel: "gemini-flash-latest", keyUrl: "https://aistudio.google.com/apikey", note: "Free plan with daily limits" },
  { id: "groq", name: "Groq", baseUrl: "https://api.groq.com/openai/v1", defaultModel: "openai/gpt-oss-120b", keyUrl: "https://console.groq.com/keys", note: "Free plan with daily limits" },
  { id: "openrouter", name: "OpenRouter", baseUrl: "https://openrouter.ai/api/v1", defaultModel: "google/gemma-4-31b-it:free", keyUrl: "https://openrouter.ai/keys", note: "Free models end in :free" },
];

export type AiSettings = { provider: string; key: string; model: string };
const STORE = "gitaverse.ai";

export function loadAi(): AiSettings | null {
  try {
    const s = JSON.parse(localStorage.getItem(STORE) ?? "null");
    return s?.key ? s : null;
  } catch {
    return null;
  }
}
export function saveAi(s: AiSettings | null) {
  if (s) localStorage.setItem(STORE, JSON.stringify(s));
  else localStorage.removeItem(STORE);
}

const SYSTEM = `You help readers find what Bhagavad-gītā As It Is by His Divine Grace A.C. Bhaktivedanta Swami Prabhupāda says about their question.
Rules:
- Use ONLY the verses given. Do not quote or cite any other verse, book or teacher.
- Cite verses exactly as [Bg. 2.47]. Every point you make must cite at least one given verse.
- Present the teaching faithfully, as Śrīla Prabhupāda's translations present it. Do not add your own philosophy or other interpretations.
- Be warm, humble and brief: 120 to 200 words.
- End by inviting the reader to read Śrīla Prabhupāda's full purports to the cited verses.`;

export async function askAi(settings: AiSettings, context: string, signal?: AbortSignal, lang: "en" | "hi" = "en"): Promise<string> {
  const p = PROVIDERS.find((x) => x.id === settings.provider);
  if (!p) throw new Error("Unknown provider");
  const res = await fetch(`${p.baseUrl}/chat/completions`, {
    method: "POST",
    signal,
    headers: { "Content-Type": "application/json", Authorization: `Bearer ${settings.key}` },
    body: JSON.stringify({
      model: settings.model || p.defaultModel,
      messages: [
        { role: "system", content: lang === "hi" ? `${SYSTEM}\n- Write the whole answer in Hindi, in Devanagari script only, using the Hindi translations given. Still cite verses exactly as [Bg. 2.47].` : SYSTEM },
        { role: "user", content: context },
      ],
      temperature: 0.3,
    }),
  });
  if (!res.ok) {
    const text = await res.text().catch(() => "");
    throw new Error(res.status === 401 || res.status === 403 ? "The API key was refused." : `The AI service answered ${res.status}. ${text.slice(0, 160)}`);
  }
  const json = await res.json();
  const answer: string | undefined = json?.choices?.[0]?.message?.content;
  if (!answer) throw new Error("The AI service returned no answer.");
  return answer.trim();
}
