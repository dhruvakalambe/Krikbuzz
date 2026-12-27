
type GeminiClient = {
  models: {
    generateContent: (options: {
      model: string;
      contents: string;
      config?: {
        temperature?: number;
        maxOutputTokens?: number;
      };
    }) => Promise<{ text?: string }>;
  };
};

const apiKey = process.env.GEMINI_API_KEY;
const MODEL = "gemini-3.8-flash";

let ai: GeminiClient | null = null;

let geminiQuotaBlockedUntil = 0;

async function getAI(): Promise<GeminiClient | null> {
  if (ai) return ai;
  if (!apiKey) return null;

  const { GoogleGenAI } = await import("@google/genai");
  ai = new GoogleGenAI({ apiKey }) as GeminiClient;

  return ai;
}

async function askGemini(prompt: string): Promise<string | null> {
  if (Date.now() < geminiQuotaBlockedUntil) {
    console.warn("Gemini quota cooldown active. Skipping request.");
    return null;
  }

  try {
    const client = await getAI();

    if (!client) {
      console.warn("Gemini API key is not configured.");
      return null;
    }

    const response = await client.models.generateContent({
      model: MODEL,
      contents: prompt,
      config: {
        temperature: 0.2,
        maxOutputTokens: 100,
      },
    });

    return response.text?.trim() || null;
  } catch (error) {
    const message =
      error instanceof Error ? error.message : String(error);

    if (
      message.includes("429") ||
      message.includes("RESOURCE_EXHAUSTED")
    ) {
      geminiQuotaBlockedUntil = Date.now() + 60 * 60 * 1000;

      console.warn(
        "Gemini quota exceeded. Requests paused for 1 hour."
      );
    } else {
      console.error("Gemini request failed:", error);
    }

    return null;
  }
}

export async function generateBallCommentary(
  ballData: Record<string, unknown>
): Promise<string | null> {
  const result = await askGemini(`
You are a professional cricket commentator.

Write exactly ONE short, engaging commentary line about this delivery.

Use ONLY the supplied ball data. Do not invent events, player actions,
match situations, or statistics. If information is missing, leave it out.

Ball data:
${JSON.stringify(ballData)}
`);

  return result?.replace(/^["']|["']$/g, "").slice(0, 250) ?? null;
}

export async function moderateChatMessage(
  message: string
): Promise<boolean | null> {
  const result = await askGemini(`
You are a cricket community chat moderator.

Decide whether this message contains harassment, targeted abuse,
threats, hateful slurs, or severe personal insults.

Return ONLY one word:
ALLOW
or
BLOCK

A normal cricket disagreement, criticism of a player's performance,
or harmless banter should be ALLOW.

Message:
${JSON.stringify(message)}
`);

  if (!result) return null;

  const decision = result.trim().toUpperCase();

  if (decision === "ALLOW") return true;
  if (decision === "BLOCK") return false;

  return null;
}

export async function generateMatchAnswer(
  question: string,
  matchData: Record<string, unknown>
): Promise<string | null> {
  return askGemini(`
You are Krikbuzz's cricket match data assistant.

Answer using ONLY the supplied match data.

Never invent or assume facts.
If the data does not contain the answer, respond exactly:
I can't verify that from the match data.

Keep the answer concise.

Stored match data:
${JSON.stringify(matchData)}

User question:
${JSON.stringify(question)}
`);
}
