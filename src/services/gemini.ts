import { TriageResult, NutritionResult, UserRole, AppMode } from "../types";
import { logGeminiError } from "../lib/errorLogger";
import { auth } from "../lib/firebase";

class HttpError extends Error {
  status: number;
  constructor(message: string, status: number) {
    super(message);
    this.status = status;
  }
}

async function callWithRetry<T>(fn: () => Promise<T>, maxRetries = 2): Promise<T> {
  let attempt = 0;
  while (true) {
    try {
      return await fn();
    } catch (error: unknown) {
      const status = error instanceof HttpError ? error.status : undefined;
      if (
        attempt >= maxRetries ||
        status === 400 ||
        status === 401 ||
        status === 403 ||
        status === 429 ||
        status === 503
      ) {
        throw error;
      }
      attempt++;
      await new Promise((res) => setTimeout(res, 1500 * attempt));
    }
  }
}

export function extractJsonObject<T = any>(raw: string): T | null {
  if (!raw) return null;
  const fenced = raw.match(/```(?:json)?\s*([\s\S]*?)```/i);
  const candidate = fenced ? fenced[1].trim() : raw.trim();
  const objMatch = candidate.match(/\{[\s\S]*\}/);
  if (!objMatch) return null;
  try {
    return JSON.parse(objMatch[0]) as T;
  } catch {
    return null;
  }
}

export async function chatWithAI(
  message: string,
  history: { role: 'user' | 'model'; content: string }[],
  image?: string,
  externalContext?: string,
  _userRole?: UserRole,
  activeMode?: AppMode
) {
  try {
    const token = await auth.currentUser?.getIdToken();
    if (!token) {
      return {
        text: "🐾 AI asistanı kullanabilmek için lütfen önce giriş yapın.",
        rawText: "",
        triageData: undefined,
        nutritionData: undefined
      };
    }

    const response = await callWithRetry(async () => {
      const res = await fetch("/api/chat", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "Authorization": `Bearer ${token}`
        },
        body: JSON.stringify({
          message,
          history: Array.isArray(history) ? history : [],
          image,
          externalContext,
          activeMode
        })
      });

      if (!res.ok) {
        let errorMessage = `API error: ${res.statusText}`;
        try {
          const errBody = await res.json();
          if (typeof errBody?.error === 'string' && errBody.error) {
            errorMessage = errBody.error;
          }
        } catch {
          // ignore non-JSON error body
        }
        throw new HttpError(errorMessage, res.status);
      }

      return await res.json() as { text?: string };
    });

    const text = response.text || "";

    let triageData: TriageResult | undefined;
    let nutritionData: NutritionResult | undefined;
    let displayText = text;

    const triageMatch = text.match(/```json\s*(\{[\s\S]*?"patisaglik_triyaj"[\s\S]*?\})\s*```/);
    if (triageMatch) {
      try {
        const parsed = JSON.parse(triageMatch[1]);
        triageData = parsed.patisaglik_triyaj;
        displayText = displayText.replace(triageMatch[0], "");
      } catch (e) {
        console.error("Triage JSON parse error", e);
      }
    }

    const nutritionMatch = text.match(/```json\s*(\{[\s\S]*?"patisaglik_beslenme"[\s\S]*?\})\s*```/);
    if (nutritionMatch) {
      try {
        const parsed = JSON.parse(nutritionMatch[1]);
        nutritionData = parsed.patisaglik_beslenme;
        displayText = displayText.replace(nutritionMatch[0], "");
      } catch (e) {
        console.error("Nutrition JSON parse error", e);
      }
    }

    return {
      text: displayText.trim(),
      rawText: text,
      triageData,
      nutritionData
    };
  } catch (error: unknown) {
    const err = error instanceof Error ? error : new Error('Unknown AI error');
    await logGeminiError(err, message);
    const friendlyMessage =
      error instanceof HttpError && error.message && !error.message.startsWith('API error:')
        ? `🐾 ${error.message}`
        : "🐾 AI şu an meşgul, lütfen tekrar deneyin.";
    return {
      text: friendlyMessage,
      rawText: '',
      triageData: undefined,
      nutritionData: undefined
    };
  }
}
