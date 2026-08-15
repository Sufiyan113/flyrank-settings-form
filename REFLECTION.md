# Reflection

**What was hardest and why?**
The hardest part wasn't the AI integration itself — it was designing
the failure paths *before* the happy path, since almost every
requirement in this project (resilience, structured output
validation, fallback behavior) is really about what happens when the
AI call *doesn't* work cleanly. Deciding exactly where validation
should live (server-side basic check, then a full client-side check)
and making sure a malformed response is treated identically to a
network failure took more thought than the prompt itself.

**What would you do differently next time?**
I'd add a lightweight schema library (e.g. Zod) for the response
validation instead of hand-rolling `validateAiResponse.js`. Hand-
rolling it kept the dependency list small, which mattered here, but a
schema library would make the validation easier to extend if the
response shape grows.

**What surprised you or taught you something unexpected?**
How much of "AI resilience" is really just ordinary defensive
frontend engineering — request cancellation for stale responses,
guarding against duplicate in-flight requests, treating "valid JSON
but wrong shape" as a first-class failure mode alongside network
errors. None of that is specific to LLMs; it's the same discipline
you'd want around any unreliable third-party API, and it was a useful
reminder not to treat "AI feature" as a special category that gets a
pass on normal error handling.

**What trade-offs did you make?**
I collapsed the spec's separate "Error" and "Fallback" UI states into
one: since the local fallback engine is always computable (it's pure
client-side logic with no external dependency), there's no realistic
scenario where the app has "no idle state, no error handled" — an AI
failure always resolves into a fallback with a clear, honest notice
rather than a dead-end error message. I judged that giving users a
useful result plus a "why" is better than an extra state that would
usually just say "try again" right before the fallback kicks in
anyway.

**What did you learn about production frontend development?**
That "production-ready" is disproportionately about the boring 20%:
env var boundaries, what happens on a 429, what happens on a
malformed response, whether a live region actually announces
correctly to a screen reader. The core feature (call an LLM, show
recommendations) was the easy part; the checklist of things that have
to be true for it to be trustworthy in production is where the real
work is.