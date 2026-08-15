# Deployment Checklist

None of the boxes below have been checked off yet — they need to be
run and confirmed on a machine with normal network access (this
project was implemented in a sandboxed environment with no outbound
network access, so these could not be executed or verified here).

## Pre-deployment

- [ ] `npm install` completes cleanly
- [ ] `npm run test:run` — all tests passing (6 original + new
      AIAssistant/lib tests)
- [ ] `npm run test:coverage` — coverage report generated, ≥ 50% on
      `src/components` and `src/lib`
- [ ] `npm run build` completes with no errors
- [ ] Environment variables configured (`ANTHROPIC_API_KEY` set in
      Vercel project settings, not committed anywhere)
- [ ] Confirmed `.env` is not committed (`git status` clean, `.env`
      absent from `git ls-files`)
- [ ] Accessibility checked (axe/WAVE run against the built app, or
      browser devtools accessibility panel)
- [ ] Lighthouse checked (`npm run build && npm run preview`, then run
      Lighthouse against the preview URL) — record actual scores
- [ ] Error states tested manually (temporarily unset
      `ANTHROPIC_API_KEY` locally and confirm the fallback notice +
      local recommendations appear)
- [ ] API failure tested (simulate a non-200 from `/api/analyze-settings`,
      e.g. by throwing in the handler temporarily, and confirm the
      frontend falls back cleanly)
- [ ] Mobile layout tested (browser devtools responsive mode, at
      least one real device if available)
- [ ] Production configuration reviewed (build command `npm run
      build`, output directory `dist`, `vercel.json` rewrites correct)

## Deployment

- [ ] Production build deployed (via Vercel import + deploy)
- [ ] Production URL tested (loads, form works, no blank/broken states)
- [ ] AI endpoint tested against production (`/api/analyze-settings`
      returns a valid structured response with a real key configured)
- [ ] Browser console checked on the production URL (no errors)
- [ ] Network errors checked (devtools Network tab — no failed
      requests other than intentional test cases)

## Post-deployment

- [ ] Critical user flow tested end-to-end on production: fill in
      settings → Save → Analyze My Settings → recommendations appear
- [ ] Rollback procedure confirmed (see `REFLECTION.md` / README
      "Rollback Plan" — verify "Promote to Production" on the prior
      deployment actually works in the Vercel dashboard)
- [ ] README updated with actual Lighthouse scores and coverage
      percentage once measured
- [ ] Git repository clean (`git status` shows no unexpected
      untracked/modified files before tagging a release)

## Rollback Plan

See the "Rollback Plan" section in `README.md`. Summary: use Vercel's
"Promote to Production" on the last known-good deployment, or `git
revert` the offending commit(s) and push to trigger a new deployment.
If only the AI endpoint is misbehaving, removing/rotating
`ANTHROPIC_API_KEY` degrades the app to local-fallback mode rather
than breaking it.