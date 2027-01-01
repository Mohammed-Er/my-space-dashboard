export const STARTER_PROMPTS = [
  'What should I prioritize today?',
  'Which projects are currently active?',
  'What deadlines are approaching?',
  'Which tasks are overdue?',
  'How much of my current workload is unfinished?',
  'Summarize my progress this week.',
];

/**
 * Formats HTTP/network/Edge Function errors into clear user-facing copy.
 */
export function formatAssistantError(error) {
  if (!error) return 'Something went wrong. Please try again.';
  const status = error.status ?? error.context?.status ?? null;
  const rawMessage = error.message || '';

  if (status === 401 || /invalid or expired session|authentication required/i.test(rawMessage)) {
    return 'Your session has expired. Please sign in again to use the assistant.';
  }
  if (status === 429 || /quota|limit|too many requests/i.test(rawMessage)) {
    return rawMessage || 'AI usage limit reached. Please wait and try again later.';
  }
  if (status === 503 || /not configured/i.test(rawMessage)) {
    return 'The AI assistant is not configured yet. Ask your administrator to finish server setup.';
  }
  if (status === 504 || /timed out/i.test(rawMessage)) {
    return 'The AI provider timed out. Please try again.';
  }
  if (/failed to send a request|networkerror|fetch/i.test(rawMessage)) {
    return 'Unable to reach the assistant service. Check your connection or backend setup.';
  }
  return rawMessage || 'Unable to complete your request. Please try again.';
}

/**
 * Summarizes `context_summary` metadata stored on assistant messages into a
 * compact label plus structured detail rows.
 */
export function summarizeContextSources(contextSummary) {
  if (!contextSummary || typeof contextSummary !== 'object') {
    return { label: '', details: [], omitted: [] };
  }

  const sources = contextSummary.sources || {};
  const parts = [];
  const details = [];

  for (const [domain, meta] of Object.entries(sources)) {
    if (!meta || typeof meta !== 'object') continue;
    const count = Number(meta.count ?? 0);
    if (count > 0) {
      parts.push(`${count} ${domain}`);
    }
    const extra = [];
    if (domain === 'tasks') {
      if (meta.overdue_count > 0) extra.push(`${meta.overdue_count} overdue`);
      if (meta.unfinished_total !== undefined) extra.push(`${meta.unfinished_total} unfinished total`);
    } else if (domain === 'habits') {
      if (meta.scheduled_today !== undefined) {
        extra.push(`${meta.completed_today ?? 0}/${meta.scheduled_today} today`);
      }
      if (meta.scheduled_last_7_days > 0) {
        extra.push(`${meta.completed_last_7_days ?? 0}/${meta.scheduled_last_7_days} last 7d`);
      }
    } else if (domain === 'goals' && meta.completed_count !== undefined) {
      extra.push(`${meta.completed_count}/${count} completed`);
    }

    details.push({
      domain,
      count,
      extra: extra.join(' · '),
      idCount: Array.isArray(meta.ids) ? meta.ids.length : 0,
    });
  }

  const label = parts.length > 0 ? `Based on: ${parts.join(', ')}` : 'No active workspace records used';
  const omitted = Array.isArray(contextSummary.omitted_or_empty)
    ? contextSummary.omitted_or_empty
    : [];

  return {
    label,
    asOfDate: contextSummary.as_of_date || null,
    timezone: contextSummary.timezone || null,
    mode: contextSummary.mode || null,
    details,
    omitted,
  };
}
