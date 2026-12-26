import { generatePlanWithGemini } from './gemini';
import { generateIndianDietPlan } from './plan-generator.mjs';
import type { Env, UserProfile } from './types';

const DEFAULT_MODEL = 'gemini-4-hydrogen';
const MAX_BODY_BYTES = 1_000_000;

function getAllowedOrigins(env: Env): string[] {
  return (env.ALLOWED_ORIGINS || '')
    .split(',')
    .map((origin) => origin.trim())
    .filter(Boolean);
}

function buildCorsHeaders(request: Request, env: Env): Record<string, string> {
  const origin = request.headers.get('Origin');
  const allowedOrigins = getAllowedOrigins(env);
  const headers: Record<string, string> = {
    'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type, X-DesiMacro-Request',
    'Access-Control-Max-Age': '86400',
  };

  if (!origin) {
    return headers;
  }

  if (allowedOrigins.includes('*')) {
    headers['Access-Control-Allow-Origin'] = '*';
  } else if (allowedOrigins.includes(origin)) {
    headers['Access-Control-Allow-Origin'] = origin;
    headers['Vary'] = 'Origin';
  }

  return headers;
}

function jsonResponse(
  request: Request,
  env: Env,
  status: number,
  body: unknown
): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: {
      'Content-Type': 'application/json; charset=utf-8',
      ...buildCorsHeaders(request, env),
    },
  });
}

async function readJsonBody(request: Request): Promise<unknown> {
  const contentLength = request.headers.get('Content-Length');
  if (contentLength && Number(contentLength) > MAX_BODY_BYTES) {
    throw new Error('Request payload too large');
  }

  const raw = await request.text();
  if (raw.length > MAX_BODY_BYTES) {
    throw new Error('Request payload too large');
  }

  if (!raw.trim()) {
    return {};
  }

  try {
    return JSON.parse(raw);
  } catch {
    throw new Error('Invalid JSON payload');
  }
}

function isValidProfile(value: unknown): value is UserProfile {
  if (!value || typeof value !== 'object') return false;
  const profile = value as Partial<UserProfile>;
  return (
    typeof profile.age === 'number' &&
    Number.isFinite(profile.age) &&
    profile.age > 0 &&
    typeof profile.currentWeightKg === 'number' &&
    Number.isFinite(profile.currentWeightKg) &&
    profile.currentWeightKg > 0
  );
}

export default {
  async fetch(request: Request, env: Env): Promise<Response> {
    if (request.method === 'OPTIONS') {
      return new Response(null, {
        status: 204,
        headers: buildCorsHeaders(request, env),
      });
    }

    const url = new URL(request.url);
    const geminiApiKey = env.GEMINI_API_KEY?.trim() || '';
    const geminiModel = env.GEMINI_MODEL?.trim() || DEFAULT_MODEL;

    if (url.pathname === '/api/health') {
      if (request.method !== 'GET') {
        return jsonResponse(request, env, 405, { error: 'Method not allowed' });
      }
      return jsonResponse(request, env, 200, {
        status: 'ok',
        aiConfigured: Boolean(geminiApiKey),
        model: geminiApiKey ? geminiModel : 'local-indian-macro-engine',
      });
    }

    if (url.pathname === '/api/generate-plan') {
      if (request.method !== 'POST') {
        return jsonResponse(request, env, 405, { error: 'Method not allowed' });
      }

      try {
        const body = await readJsonBody(request);
        if (!isValidProfile(body)) {
          return jsonResponse(request, env, 400, {
            error: 'Missing required biometrics (age, currentWeightKg).',
          });
        }

        if (geminiApiKey) {
          try {
            const geminiPlan = await generatePlanWithGemini(body, geminiApiKey, geminiModel);
            const fallbackMeta = generateIndianDietPlan(body).metadata;
            return jsonResponse(request, env, 200, {
              ...geminiPlan,
              _meta: { ...fallbackMeta, source: 'gemini' },
            });
          } catch (err) {
            const message = err instanceof Error ? err.message : 'Unknown Gemini error';
            console.warn('[Diet Planner Service] Gemini call failed, using local engine fallback:', message);
          }
        }

        const { plan, metadata } = generateIndianDietPlan(body);
        return jsonResponse(request, env, 200, { ...plan, _meta: metadata });
      } catch (err) {
        const message = err instanceof Error ? err.message : 'Failed to generate diet plan.';
        return jsonResponse(request, env, 400, { error: message });
      }
    }

    return jsonResponse(request, env, 404, { error: 'Endpoint not found' });
  },
} satisfies ExportedHandler<Env>;
