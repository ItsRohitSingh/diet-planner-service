import { buildMasterPrompt, isValidPlan } from './prompt';
import type { DietPlanResponse, UserProfile } from './types';

interface GeminiApiResponse {
  candidates?: Array<{
    content?: {
      parts?: Array<{
        text?: string;
      }>;
    };
  }>;
}

export async function generatePlanWithGemini(
  profile: UserProfile,
  apiKey: string,
  model: string
): Promise<DietPlanResponse> {
  const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(
    model
  )}:generateContent`;

  const response = await fetch(endpoint, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'x-goog-api-key': apiKey,
    },
    body: JSON.stringify({
      contents: [{ role: 'user', parts: [{ text: buildMasterPrompt(profile) }] }],
      generationConfig: {
        temperature: 0.7,
        responseMimeType: 'application/json',
      },
    }),
  });

  if (!response.ok) {
    const errText = await response.text();
    throw new Error(`Gemini API ${response.status}: ${errText.slice(0, 240)}`);
  }

  const data = (await response.json()) as GeminiApiResponse;
  const rawText = data?.candidates?.[0]?.content?.parts?.[0]?.text;
  if (!rawText) {
    throw new Error('Empty response from Gemini API');
  }

  const parsed: unknown = JSON.parse(rawText);
  if (!isValidPlan(parsed)) {
    throw new Error('Gemini JSON failed DietPlanResponse schema validation');
  }

  return parsed;
}
