/**
 * POST /api/analyze-settings
 *
 * Secure server-side boundary between the React frontend and the
 * Claude API. This is a Vercel serverless function (Node.js runtime).
 *
 * Why this exists:
 * - The Anthropic API key must NEVER be shipped to the browser.
 *   Any `VITE_*` env var is inlined into the client bundle at build
 *   time, so the key lives here instead, read from a server-only
 *   environment variable (`ANTHROPIC_API_KEY`) that Vite never sees.
 * - This endpoint builds the system + user prompt, calls Claude,
 *   and returns ONLY the structured JSON the frontend expects.
 * - It never forwards raw Claude/network error details to the
 *   client — only a generic failure signal, so the frontend can
 *   fall back to local recommendations without leaking internals.
 *
 * Request body:  { settings: { fullName, email, theme, language,
 *                   notifications: { email, push, quietHours },
 *                   accessibility: { largerText, highContrast, reduceMotion } } }
 * Success (200): { summary: string, recommendations: [...] }
 * Failure (4xx/5xx): { error: string }  -- generic, safe to show/log
 */

const ANTHROPIC_API_URL = 'https://api.anthropic.com/v1/messages';
const ANTHROPIC_MODEL = 'claude-sonnet-4-6';
const REQUEST_TIMEOUT_MS = 15000;

const SYSTEM_PROMPT = `You are a digital settings advisor. Analyze user preferences and provide concise, practical recommendations. Do not invent information. Only make recommendations based on the provided settings. Do not provide medical, legal, financial, or other high-risk advice. Return ONLY valid JSON matching the requested schema, with no markdown formatting, no code fences, and no additional commentary.

The JSON schema is:
{
  "summary": "Short personalized summary (1-2 sentences)",
  "recommendations": [
    {
      "title": "Recommendation title",
      "description": "Useful explanation",
      "priority": "low" | "medium" | "high",
      "action": "Specific suggested action"
    }
  ]
}

Provide between 1 and 4 recommendations, based on meaningful combinations of the user's settings. Do not simply restate the settings back to the user.`;

function buildUserPrompt(settings) {
  return `Here are the user's current settings as JSON:\n\n${JSON.stringify(
    settings,
    null,
    2
  )}\n\nAnalyze these settings and respond with ONLY the JSON object described in the system prompt.`;
}

function sanitizeSettingsForPrompt(rawSettings) {
  // Only forward the fields we actually want analyzed. This keeps the
  // prompt small, avoids sending anything unexpected to the model, and
  // means a malformed client payload can't smuggle extra instructions.
  const s = rawSettings || {};

  return {
    theme: typeof s.theme === 'string' ? s.theme : null,
    language: typeof s.language === 'string' ? s.language : null,
    notifications: {
      email: Boolean(s.emailNotifications),
      push: Boolean(s.pushNotifications),
      quietHours: Boolean(s.quietHours),
    },
    accessibility: {
      largerText: Boolean(s.largerText),
      highContrast: Boolean(s.highContrast),
      reduceMotion: Boolean(s.reducedMotion),
    },
  };
}

function extractJson(text) {
  // Claude is instructed to return raw JSON, but strip code fences
  // defensively in case the model wraps the response anyway.
  const trimmed = text.trim();
  const fencedMatch = trimmed.match(/```(?:json)?\s*([\s\S]*?)\s*```/i);
  const candidate = fencedMatch ? fencedMatch[1] : trimmed;

  return JSON.parse(candidate);
}

export default async function handler(req, res) {
  if (req.method !== 'POST') {
    res.setHeader('Allow', 'POST');
    return res.status(405).json({ error: 'Method not allowed.' });
  }

  const apiKey = process.env.ANTHROPIC_API_KEY;

  if (!apiKey) {
    // No key configured server-side. Fail safely and generically —
    // the frontend will fall back to local recommendations.
    console.error('ANTHROPIC_API_KEY is not set on the server.');
    return res.status(503).json({ error: 'AI service is not configured.' });
  }

  let body = req.body;

  if (typeof body === 'string') {
    try {
      body = JSON.parse(body);
    } catch {
      return res.status(400).json({ error: 'Invalid request body.' });
    }
  }

  const settings = sanitizeSettingsForPrompt(body?.settings);

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS);

  try {
    const response = await fetch(ANTHROPIC_API_URL, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-api-key': apiKey,
        'anthropic-version': '2023-06-01',
      },
      body: JSON.stringify({
        model: ANTHROPIC_MODEL,
        max_tokens: 800,
        system: SYSTEM_PROMPT,
        messages: [
          { role: 'user', content: buildUserPrompt(settings) },
        ],
      }),
      signal: controller.signal,
    });

    clearTimeout(timeout);

    if (response.status === 429) {
      return res.status(429).json({ error: 'Rate limited. Please try again shortly.' });
    }

    if (!response.ok) {
      console.error('Anthropic API error:', response.status, await safeText(response));
      return res.status(502).json({ error: 'AI service returned an error.' });
    }

    const data = await response.json();
    const textBlock = Array.isArray(data.content)
      ? data.content.find((block) => block.type === 'text')
      : null;

    if (!textBlock || typeof textBlock.text !== 'string') {
      console.error('Unexpected Anthropic response shape:', data);
      return res.status(502).json({ error: 'AI service returned an unexpected response.' });
    }

    let parsed;

    try {
      parsed = extractJson(textBlock.text);
    } catch (parseError) {
      console.error('Failed to parse AI JSON:', parseError, textBlock.text);
      return res.status(502).json({ error: 'AI service returned malformed data.' });
    }

    // Basic shape check here too (the frontend re-validates
    // independently — defense in depth).
    if (
      !parsed ||
      typeof parsed.summary !== 'string' ||
      !Array.isArray(parsed.recommendations)
    ) {
      console.error('AI JSON missing required fields:', parsed);
      return res.status(502).json({ error: 'AI service returned incomplete data.' });
    }

    return res.status(200).json(parsed);
  } catch (error) {
    clearTimeout(timeout);

    if (error.name === 'AbortError') {
      return res.status(504).json({ error: 'AI service timed out.' });
    }

    console.error('Unexpected error calling Anthropic API:', error);
    return res.status(500).json({ error: 'Unexpected server error.' });
  }
}

async function safeText(response) {
  try {
    return await response.text();
  } catch {
    return '<unreadable body>';
  }
}