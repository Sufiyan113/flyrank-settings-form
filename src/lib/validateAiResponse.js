/**
 * Validates the shape of a response claiming to come from
 * /api/analyze-settings before it is ever rendered.
 *
 * We do NOT trust the LLM output. Even though the server asks Claude
 * to return only JSON matching this schema, models can still return
 * malformed, incomplete, or unexpected data — and the network layer
 * between the browser and the server can also corrupt or truncate
 * a response. This function is the single gate everything passes
 * through before it reaches the UI.
 *
 * Expected shape:
 * {
 *   summary: string,
 *   recommendations: [
 *     {
 *       title: string,
 *       description: string,
 *       priority: 'low' | 'medium' | 'high',
 *       action: string,
 *     },
 *     ...
 *   ]
 * }
 */

const VALID_PRIORITIES = new Set(['low', 'medium', 'high']);

function isNonEmptyString(value) {
  return typeof value === 'string' && value.trim().length > 0;
}

export function validateAiResponse(data) {
  if (!data || typeof data !== 'object') {
    return { valid: false, reason: 'Response was not a JSON object.' };
  }

  if (!isNonEmptyString(data.summary)) {
    return { valid: false, reason: 'Missing or invalid "summary".' };
  }

  if (!Array.isArray(data.recommendations)) {
    return {
      valid: false,
      reason: '"recommendations" was not an array.',
    };
  }

  if (data.recommendations.length === 0) {
    return {
      valid: false,
      reason: '"recommendations" was empty.',
    };
  }

  for (const recommendation of data.recommendations) {
    if (!recommendation || typeof recommendation !== 'object') {
      return {
        valid: false,
        reason: 'A recommendation entry was not an object.',
      };
    }

    if (!isNonEmptyString(recommendation.title)) {
      return {
        valid: false,
        reason: 'A recommendation was missing a "title".',
      };
    }

    if (!isNonEmptyString(recommendation.description)) {
      return {
        valid: false,
        reason: 'A recommendation was missing a "description".',
      };
    }

    if (!isNonEmptyString(recommendation.action)) {
      return {
        valid: false,
        reason: 'A recommendation was missing an "action".',
      };
    }

    if (!VALID_PRIORITIES.has(recommendation.priority)) {
      return {
        valid: false,
        reason: 'A recommendation had an invalid "priority".',
      };
    }
  }

  return { valid: true };
}