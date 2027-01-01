import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';
import {
  buildSystemPrompt,
  buildWorkspaceContext,
  getServerDateContext,
} from './context.ts';
import {
  ProviderConfigError,
  ProviderRequestError,
  generateCompletion,
  readProviderConfig,
} from './provider.ts';

const MAX_MESSAGE_LENGTH = 2000;
const MAX_HISTORY_MESSAGES = 10;
const MAX_OUTPUT_TOKENS = 800;
const PROVIDER_TIMEOUT_MS = 20000;
const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

const CORS_HEADERS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
};

function jsonResponse(body, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...CORS_HEADERS, 'Content-Type': 'application/json' },
  });
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: CORS_HEADERS });
  }

  if (req.method !== 'POST') {
    return jsonResponse({ error: 'Method not allowed.' }, 405);
  }

  // 1. Validate caller JWT (never trust client-sent user IDs or dates)
  const authHeader = req.headers.get('Authorization');
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return jsonResponse({ error: 'Authentication required.' }, 401);
  }

  const supabaseUrl = Deno.env.get('SUPABASE_URL');
  const anonKey = Deno.env.get('SUPABASE_ANON_KEY');
  const serviceRoleKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY');

  if (!supabaseUrl || !anonKey || !serviceRoleKey) {
    return jsonResponse({ error: 'Server database configuration missing.' }, 500);
  }

  // Authenticated caller client — enforces PostgreSQL RLS on all workspace reads
  const userClient = createClient(supabaseUrl, anonKey, {
    global: { headers: { Authorization: authHeader } },
    auth: { persistSession: false, autoRefreshToken: false },
  });

  const { data: authData, error: authError } = await userClient.auth.getUser();
  if (authError || !authData?.user) {
    return jsonResponse({ error: 'Invalid or expired session.' }, 401);
  }
  const userId = authData.user.id;

  // 2. Validate request body
  let body;
  try {
    body = await req.json();
  } catch {
    return jsonResponse({ error: 'Invalid JSON request body.' }, 400);
  }

  const rawMessage = typeof body?.message === 'string' ? body.message.trim() : '';
  const rawConvId = body?.conversationId ?? null;

  if (!rawMessage) {
    return jsonResponse({ error: 'Message is required.' }, 400);
  }
  if (rawMessage.length > MAX_MESSAGE_LENGTH) {
    return jsonResponse(
      { error: `Message must be ${MAX_MESSAGE_LENGTH} characters or fewer.` },
      400,
    );
  }
  if (rawConvId !== null && (typeof rawConvId !== 'string' || !UUID_RE.test(rawConvId))) {
    return jsonResponse({ error: 'Invalid conversationId format.' }, 400);
  }

  // 3. Validate provider secrets BEFORE consuming quota
  let providerConfig;
  try {
    providerConfig = readProviderConfig((key) => Deno.env.get(key));
  } catch (err) {
    if (err instanceof ProviderConfigError) {
      return jsonResponse({ error: err.message }, 503);
    }
    return jsonResponse({ error: 'AI provider configuration error.' }, 503);
  }

  // Restricted admin client — ONLY for atomic quota + chat persistence
  const adminClient = createClient(supabaseUrl, serviceRoleKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  });

  // 4. Atomic per-user quota check (service_role only RPC)
  const perMinute = Number(Deno.env.get('AI_QUOTA_PER_MINUTE')) || 10;
  const perDay = Number(Deno.env.get('AI_QUOTA_PER_DAY')) || 60;

  const { data: quota, error: quotaError } = await adminClient.rpc('consume_ai_quota', {
    p_user_id: userId,
    p_per_minute: perMinute,
    p_per_day: perDay,
  });

  if (quotaError) {
    return jsonResponse({ error: 'Could not verify usage quota.' }, 500);
  }
  if (!quota?.allowed) {
    return jsonResponse(
      {
        error:
          quota?.reason === 'day_limit_exceeded'
            ? 'Daily AI usage limit reached. Please try again tomorrow.'
            : 'Too many requests. Please wait a moment and try again.',
        retry_after_seconds: quota?.retry_after_seconds ?? 60,
      },
      429,
    );
  }

  // 5. Verify existing conversation ownership via userClient (RLS)
  //    (New conversations are created AFTER generation so provider errors leave no orphans.)
  let conversationId = rawConvId;
  let historyMessages = [];

  if (conversationId) {
    const { data: existingConv, error: convErr } = await userClient
      .from('ai_conversations')
      .select('id')
      .eq('id', conversationId)
      .is('archived_at', null)
      .maybeSingle();

    if (convErr || !existingConv) {
      return jsonResponse({ error: 'Conversation not found.' }, 404);
    }

    const { data: historyRows } = await userClient
      .from('ai_messages')
      .select('role, content')
      .eq('conversation_id', conversationId)
      .order('created_at', { ascending: false })
      .limit(MAX_HISTORY_MESSAGES);

    historyMessages = [...(historyRows ?? [])].reverse();
  }

  // 6. Server-side timezone & date context (ignores any client-sent dates)
  const { data: settings } = await userClient
    .from('user_settings')
    .select('timezone')
    .eq('user_id', userId)
    .maybeSingle();

  const dateCtx = getServerDateContext(settings?.timezone);

  // 7. Retrieve scoped workspace context via RLS (notes/journal excluded by default)
  const { workspaceData, contextSummary } = await buildWorkspaceContext(
    userClient,
    dateCtx,
    rawMessage,
  );

  const promptMessages = [...historyMessages, { role: 'user', content: rawMessage }];
  const systemPrompt = buildSystemPrompt({ dateCtx, workspaceData });

  // 8. Call Gemini Flash via provider adapter (no paid fallback)
  let completion;
  try {
    completion = await generateCompletion({
      config: providerConfig,
      systemPrompt,
      messages: promptMessages,
      maxOutputTokens: MAX_OUTPUT_TOKENS,
      timeoutMs: PROVIDER_TIMEOUT_MS,
    });
  } catch (err) {
    if (err instanceof ProviderRequestError) {
      return jsonResponse({ error: err.message }, err.status);
    }
    return jsonResponse({ error: 'Unexpected AI provider error.' }, 502);
  }

  // 9. Create conversation if new (only after successful completion)
  if (!conversationId) {
    const autoTitle = rawMessage.slice(0, 60) + (rawMessage.length > 60 ? '…' : '');
    const { data: newConv, error: createErr } = await adminClient
      .from('ai_conversations')
      .insert({ user_id: userId, title: autoTitle })
      .select('id')
      .single();

    if (createErr || !newConv) {
      return jsonResponse({ error: 'Could not create conversation.' }, 500);
    }
    conversationId = newConv.id;
  }

  // 10. Persist both messages strictly via restricted adminClient with deterministic ordering
  const userMsgTime = new Date();
  const assistantMsgTime = new Date(userMsgTime.getTime() + 1);

  const { data: insertedRows, error: insertErr } = await adminClient
    .from('ai_messages')
    .insert([
      {
        user_id: userId,
        conversation_id: conversationId,
        role: 'user',
        content: rawMessage,
        context_summary: {},
        created_at: userMsgTime.toISOString(),
      },
      {
        user_id: userId,
        conversation_id: conversationId,
        role: 'assistant',
        content: completion.text,
        context_summary: contextSummary,
        created_at: assistantMsgTime.toISOString(),
      },
    ])
    .select('id, role, content, context_summary, created_at');

  if (insertErr) {
    return jsonResponse({ error: 'Generated reply could not be saved.' }, 500);
  }

  await adminClient
    .from('ai_conversations')
    .update({ updated_at: assistantMsgTime.toISOString() })
    .eq('id', conversationId)
    .eq('user_id', userId);

  const assistantMsg = insertedRows?.find((r) => r.role === 'assistant') ?? {
    role: 'assistant',
    content: completion.text,
    context_summary: contextSummary,
  };

  return jsonResponse({
    conversationId,
    message: assistantMsg,
    provider: completion.provider,
    model: completion.model,
    quota: {
      minute_used: quota.minute_used,
      day_used: quota.day_used,
    },
  });
});
