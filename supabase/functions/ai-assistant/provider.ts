/**
 * Provider-independent LLM adapter.
 * Strictly secret-driven: NEVER hardcodes a model ID and NEVER falls back to
 * another model or paid provider.
 */

export class ProviderConfigError extends Error {
  constructor(message) {
    super(message);
    this.name = 'ProviderConfigError';
  }
}

export class ProviderRequestError extends Error {
  constructor(message, status = 502) {
    super(message);
    this.name = 'ProviderRequestError';
    this.status = status;
  }
}

/**
 * Validates required provider environment variables.
 * Throws ProviderConfigError explicitly if any are missing or invalid.
 */
export function readProviderConfig(envGet) {
  const provider = (envGet('AI_PROVIDER') || '').trim().toLowerCase();
  const model = (envGet('AI_MODEL') || '').trim();
  const apiKey = (envGet('AI_API_KEY') || '').trim();

  if (!provider) {
    throw new ProviderConfigError('AI_PROVIDER secret is not configured.');
  }
  if (provider !== 'gemini') {
    throw new ProviderConfigError(
      `Unsupported AI_PROVIDER "${provider}". Only "gemini" is enabled in this build.`,
    );
  }
  if (!model) {
    throw new ProviderConfigError(
      'AI_MODEL secret is not configured. Set an active free-tier model ID in Supabase secrets.',
    );
  }
  if (!apiKey) {
    throw new ProviderConfigError('AI_API_KEY secret is not configured.');
  }

  return { provider, model, apiKey };
}

/**
 * Sends a chat completion request using the configured provider.
 * @param {object} params
 * @param {object} params.config - { provider, model, apiKey }
 * @param {string} params.systemPrompt
 * @param {Array<{ role: 'user' | 'assistant', content: string }>} params.messages
 * @param {number} [params.maxOutputTokens=800]
 * @param {number} [params.timeoutMs=20000]
 * @param {typeof fetch} [params.fetchImpl=fetch]
 */
export async function generateCompletion({
  config,
  systemPrompt,
  messages,
  maxOutputTokens = 800,
  timeoutMs = 20000,
  fetchImpl = fetch,
}) {
  if (!config || config.provider !== 'gemini') {
    throw new ProviderConfigError('Invalid provider configuration.');
  }

  const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(
    config.model,
  )}:generateContent`;

  const contents = messages.map((msg) => ({
    role: msg.role === 'assistant' ? 'model' : 'user',
    parts: [{ text: String(msg.content || '') }],
  }));

  const body = {
    system_instruction: {
      parts: [{ text: systemPrompt }],
    },
    contents,
    generationConfig: {
      maxOutputTokens,
      temperature: 0.3,
    },
  };

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);

  let response;
  try {
    response = await fetchImpl(endpoint, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-goog-api-key': config.apiKey,
      },
      body: JSON.stringify(body),
      signal: controller.signal,
    });
  } catch (err) {
    if (err && err.name === 'AbortError') {
      throw new ProviderRequestError('AI provider request timed out. Please try again.', 504);
    }
    throw new ProviderRequestError('Unable to reach AI provider.', 502);
  } finally {
    clearTimeout(timer);
  }

  if (response.status === 429) {
    throw new ProviderRequestError(
      'AI free-tier quota reached or rate-limited. No paid fallback is enabled; please try again later.',
      429,
    );
  }

  if (!response.ok) {
    let detail = '';
    try {
      const errJson = await response.json();
      detail = errJson?.error?.message ? ` (${errJson.error.message})` : '';
    } catch {
      detail = '';
    }
    if (response.status === 404) {
      throw new ProviderRequestError(
        `Configured AI_MODEL "${config.model}" was not found or is unavailable.${detail}`,
        502,
      );
    }
    if (response.status === 401 || response.status === 403) {
      throw new ProviderRequestError(
        `AI provider rejected credentials or access${detail}`,
        502,
      );
    }
    throw new ProviderRequestError(`AI provider error (HTTP ${response.status})${detail}`, 502);
  }

  const data = await response.json();
  const parts = data?.candidates?.[0]?.content?.parts;
  const text = Array.isArray(parts)
    ? parts.map((p) => (typeof p?.text === 'string' ? p.text : '')).join('').trim()
    : '';

  if (!text) {
    throw new ProviderRequestError('AI provider returned an empty response.', 502);
  }

  return {
    text,
    provider: config.provider,
    model: config.model,
    usage: data?.usageMetadata ?? null,
  };
}
