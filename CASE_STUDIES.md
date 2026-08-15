# Case Study: AI Settings Assistant

## Problem

Settings screens are typically passive: users see a list of toggles
and dropdowns with no guidance on which combinations actually serve
them well (e.g. notifications on but no quiet hours configured).

## Solution

A React settings form (profile, appearance, notifications,
accessibility) paired with an AI assistant that analyzes the current
settings snapshot and returns a short summary plus prioritized,
actionable recommendations, backed by Claude via a secure serverless
API boundary.

## Architecture

`SettingsForm` lifts its state to `App`, which passes it to
`AIAssistant`. On "Analyze My Settings", the assistant POSTs the
settings to `/api/analyze-settings`, a Vercel serverless function
that holds the Anthropic API key server-side, builds the system/user
prompt, calls Claude, and returns structured JSON. See the
"Architecture" section of `README.md` for the full diagram.

## AI Integration

Claude is prompted as a "digital settings advisor" and instructed to
return only JSON matching an agreed schema (`summary` +
`recommendations[]`, each with `title`, `description`, `priority`,
`action`). The response is validated twice (server-side shape check,
full client-side validation in `src/lib/validateAiResponse.js`)
before it's ever rendered.

## Accessibility

Audited against axe/WAVE principles; found and fixed a missing
page-level `<h1>` and a fragmented `aria-live` region pattern in the
AI assistant. Full detail in the README's "Accessibility" section.

## Testing

Vitest + React Testing Library. Original 6 `SettingsForm` tests
preserved unmodified. Added tests for `AIAssistant` covering idle,
loading, success, API-failure fallback, network-error fallback,
malformed-response fallback, empty-recommendations fallback, the
`aria-live` region, and duplicate-click protection, plus unit tests
for the validation and fallback-engine modules.

## Performance

Dependency-light by design (React + Vite, no UI kit, no router) to
keep the Lighthouse Performance score achievable. Actual Lighthouse
numbers have not yet been measured/recorded — see "Known Limitations"
in the README.

## Deployment

Vercel, with the frontend built via `npm run build` (output `dist`)
and `api/analyze-settings.js` deployed automatically as a serverless
function. `ANTHROPIC_API_KEY` is configured as a server-only
environment variable in the Vercel project, never exposed to the
client bundle.

## Challenges

Designing the failure paths (network error, timeout, rate limit,
malformed JSON, empty recommendations, no API key) to all converge on
the same local-fallback behavior, without ever rendering unvalidated
AI output, took more iteration than the happy-path integration
itself.

## Results

Not yet measured in this environment — test pass/fail counts,
coverage percentage, Lighthouse scores, and a live production URL all
require running in an environment with normal network access. See
`DEPLOYMENT_CHECKLIST.md` for exactly what to run and confirm.

## Future Improvements

See "Future Improvements" in `README.md`: Playwright E2E coverage, a
one-click retry on the fallback notice, persisted settings, and
streaming AI responses.