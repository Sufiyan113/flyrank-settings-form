/**
 * Local, rule-based recommendation engine.
 *
 * This is intentionally NOT the primary AI feature — it is the
 * fallback that keeps the AI Assistant useful when the Claude-backed
 * `/api/analyze-settings` endpoint is unavailable, slow, rate limited,
 * or returns something we cannot validate.
 *
 * Keeping this logic in its own module lets AIAssistant.jsx call the
 * exact same function whether the fallback is triggered by a network
 * error, an HTTP error, or a malformed AI response.
 */

export function getFallbackRecommendations(settings) {
  const recommendations = [];

  if (settings?.emailNotifications && !settings?.quietHours) {
    recommendations.push({
      title: 'Consider enabling Quiet Hours',
      description:
        'Email notifications are enabled, but quiet hours are currently disabled. A quiet period can help reduce interruptions.',
      priority: 'medium',
      action: 'Enable Quiet Hours',
    });
  }

  if (settings?.pushNotifications && !settings?.quietHours) {
    recommendations.push({
      title: 'Reduce notification interruptions',
      description:
        'Push notifications are enabled without quiet hours. Consider setting a quiet period if you want fewer interruptions.',
      priority: 'medium',
      action: 'Configure Quiet Hours',
    });
  }

  if (settings?.largerText && !settings?.highContrast) {
    recommendations.push({
      title: 'Consider pairing larger text with high contrast',
      description:
        'Your larger-text preference is enabled. High contrast can further improve readability if you need stronger visual separation.',
      priority: 'low',
      action: 'Enable High Contrast',
    });
  }

  if (
    settings?.largerText ||
    settings?.highContrast ||
    settings?.reducedMotion
  ) {
    recommendations.push({
      title: 'Your accessibility preferences are active',
      description:
        'You have enabled accessibility-focused settings. Keeping these preferences enabled can improve your overall experience.',
      priority: 'low',
      action: 'Keep current accessibility settings',
    });
  }

  if (recommendations.length === 0) {
    recommendations.push({
      title: 'Your settings look balanced',
      description:
        'No obvious configuration improvements were detected from your current preferences.',
      priority: 'low',
      action: 'Keep current settings',
    });
  }

  return {
    summary:
      'Generated locally because AI recommendations were unavailable.',
    recommendations,
  };
}