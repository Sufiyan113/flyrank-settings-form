import { useState, useRef, useCallback } from 'react';
import './AIAssistant.css';
import { getFallbackRecommendations } from '../lib/fallbackRecommendations';
import { validateAiResponse } from '../lib/validateAiResponse';

const API_ENDPOINT = '/api/analyze-settings';
const CLIENT_TIMEOUT_MS = 20000;

// UI states: 'idle' | 'loading' | 'success' | 'error' | 'fallback'
export default function AIAssistant({ settings }) {
  const [status, setStatus] = useState('idle');
  const [summary, setSummary] = useState('');
  const [recommendations, setRecommendations] = useState([]);
  const [statusMessage, setStatusMessage] = useState('');
  const requestIdRef = useRef(0);

  const generateRecommendations = useCallback(async () => {
    if (!settings) return;

    // Guard against duplicate in-flight requests if the user clicks
    // the button repeatedly while a request is already loading.
    if (status === 'loading') return;

    const requestId = ++requestIdRef.current;

    setStatus('loading');
    setStatusMessage('');

    const controller = new AbortController();
    const timeoutId = setTimeout(
      () => controller.abort(),
      CLIENT_TIMEOUT_MS
    );

    const useFallback = (currentSettings, message) => {
      const fallback = getFallbackRecommendations(currentSettings);
      setSummary(fallback.summary);
      setRecommendations(fallback.recommendations);
      setStatusMessage(message);
      setStatus('fallback');
    };

    try {
      const response = await fetch(API_ENDPOINT, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ settings }),
        signal: controller.signal,
      });

      clearTimeout(timeoutId);

      // A newer request has started since this one was sent; ignore
      // this stale response so the UI reflects the latest click.
      if (requestId !== requestIdRef.current) return;

      if (!response.ok) {
        useFallback(
          settings,
          "AI recommendations are temporarily unavailable. We've generated recommendations locally instead."
        );
        return;
      }

      const data = await response.json();
      const validation = validateAiResponse(data);

      if (!validation.valid) {
        useFallback(
          settings,
          "AI recommendations came back in an unexpected format. We've generated recommendations locally instead."
        );
        return;
      }

      setSummary(data.summary);
      setRecommendations(data.recommendations);
      setStatus('success');
    } catch (err) {
      clearTimeout(timeoutId);

      if (requestId !== requestIdRef.current) return;

      const message =
        err?.name === 'AbortError'
          ? "The AI request took too long. We've generated recommendations locally instead."
          : "AI recommendations are temporarily unavailable. We've generated recommendations locally instead.";

      useFallback(settings, message);
    }
  }, [settings, status]);

  const isLoading = status === 'loading';
  const hasResults = status === 'success' || status === 'fallback';

  return (
    <section
      className="ai-assistant"
      aria-labelledby="ai-assistant-title"
    >
      <div className="ai-assistant__header">
        <div>
          <p className="ai-assistant__eyebrow">AI ASSISTANT</p>

          <h2 id="ai-assistant-title" className="ai-assistant__title">
            Personal Settings Insights
          </h2>

          <p className="ai-assistant__description">
            Get personalized suggestions based on your current
            preferences.
          </p>
        </div>

        <div
          className="ai-assistant__badge"
          aria-label="AI powered"
        >
          AI
        </div>
      </div>

      <button
        type="button"
        className="ai-assistant__button"
        onClick={generateRecommendations}
        disabled={isLoading || !settings}
      >
        {isLoading ? 'Analyzing settings...' : 'Analyze My Settings'}
      </button>

      <div aria-live="polite" className="ai-assistant__live-region">
        {isLoading && (
          <div className="ai-assistant__loading" role="status">
            <span
              className="ai-assistant__spinner"
              aria-hidden="true"
            />
            <span>Reviewing your preferences...</span>
          </div>
        )}

        {status === 'fallback' && statusMessage && (
          <div className="ai-assistant__notice" role="status">
            {statusMessage}
          </div>
        )}

        {hasResults && (
          <div className="ai-assistant__results">
            {summary && (
              <p className="ai-assistant__summary">{summary}</p>
            )}

            <div className="ai-assistant__results-header">
              <h3>Recommendations</h3>

              <span>
                {recommendations.length}{' '}
                {recommendations.length === 1
                  ? 'suggestion'
                  : 'suggestions'}
              </span>
            </div>

            <div className="ai-assistant__recommendations">
              {recommendations.map((recommendation, index) => (
                <article
                  className="ai-assistant__recommendation"
                  key={`${recommendation.title}-${index}`}
                >
                  <div className="ai-assistant__recommendation-top">
                    <h4>{recommendation.title}</h4>

                    <span
                      className={`ai-assistant__priority ai-assistant__priority--${recommendation.priority}`}
                    >
                      {recommendation.priority}
                    </span>
                  </div>

                  <p>{recommendation.description}</p>

                  <div className="ai-assistant__action">
                    <strong>Suggested action:</strong>{' '}
                    {recommendation.action}
                  </div>
                </article>
              ))}
            </div>
          </div>
        )}
      </div>

      {!isLoading && !hasResults && (
        <div className="ai-assistant__empty">
          <span aria-hidden="true">✦</span>
          <p>
            Complete your settings first, then click{' '}
            <strong>Analyze My Settings</strong> to receive personalized
            recommendations.
          </p>
        </div>
      )}
    </section>
  );
}