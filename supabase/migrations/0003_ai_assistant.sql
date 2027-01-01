-- ============================================================================
-- My Space — Phase 2 AI Assistant (MVP Foundation)
-- Migration: 0003_ai_assistant.sql
-- ============================================================================
-- Adds 3 objects strictly for AI chat & server-controlled rate limiting:
--   1. public.ai_conversations  (owner-scoped chat threads)
--   2. public.ai_messages       (SELECT-only for clients; composite FK owner lock)
--   3. public.ai_usage_windows  (zero client access; atomic rate-limit counters)
--   + public.consume_ai_quota() (service_role only SECURITY DEFINER RPC)
--
-- Does NOT modify any of the 10 existing workspace tables.
-- ============================================================================

-- ----------------------------------------------------------------------------
-- 1. ai_conversations
-- ----------------------------------------------------------------------------

CREATE TABLE public.ai_conversations (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  title TEXT NOT NULL DEFAULT 'New conversation' CHECK (length(trim(title)) > 0),
  archived_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  CONSTRAINT ai_conversations_id_user_unique UNIQUE (id, user_id)
);

CREATE TRIGGER trg_ai_conversations_updated_at
  BEFORE UPDATE ON public.ai_conversations
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

CREATE INDEX idx_ai_conversations_user_updated
  ON public.ai_conversations (user_id, updated_at DESC)
  WHERE archived_at IS NULL;

-- ----------------------------------------------------------------------------
-- 2. ai_messages (composite FK enforces same-user ownership; server-insert only)
-- ----------------------------------------------------------------------------

CREATE TABLE public.ai_messages (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  conversation_id UUID NOT NULL,
  role TEXT NOT NULL CHECK (role IN ('user', 'assistant')),
  content TEXT NOT NULL CHECK (length(trim(content)) > 0),
  context_summary JSONB NOT NULL DEFAULT '{}'::jsonb CHECK (jsonb_typeof(context_summary) = 'object'),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  CONSTRAINT ai_messages_conversation_owner_fk
    FOREIGN KEY (conversation_id, user_id)
    REFERENCES public.ai_conversations(id, user_id)
    ON DELETE CASCADE
);

CREATE INDEX idx_ai_messages_conv_created
  ON public.ai_messages (conversation_id, created_at ASC);

CREATE INDEX idx_ai_messages_user_created
  ON public.ai_messages (user_id, created_at DESC);

-- ----------------------------------------------------------------------------
-- 3. ai_usage_windows (server-only atomic rate-limit counters)
-- ----------------------------------------------------------------------------

CREATE TABLE public.ai_usage_windows (
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  window_kind TEXT NOT NULL CHECK (window_kind IN ('minute', 'day')),
  window_start TIMESTAMPTZ NOT NULL,
  request_count INTEGER NOT NULL DEFAULT 1 CHECK (request_count >= 0),
  PRIMARY KEY (user_id, window_kind, window_start)
);

-- ----------------------------------------------------------------------------
-- Atomic per-user quota enforcement RPC (service_role ONLY)
-- ----------------------------------------------------------------------------
-- Uses conditional INSERT/UPDATE with row-level locking via ON CONFLICT ...
-- WHERE so rejected requests NEVER increment counters (zero compensating
-- decrements, zero overshoot under concurrent bursts).
-- ----------------------------------------------------------------------------

CREATE OR REPLACE FUNCTION public.consume_ai_quota(
  p_user_id UUID,
  p_per_minute INTEGER DEFAULT 10,
  p_per_day INTEGER DEFAULT 60
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_now TIMESTAMPTZ := now();
  v_min_start TIMESTAMPTZ := date_trunc('minute', v_now);
  v_day_start TIMESTAMPTZ := date_trunc('day', v_now);
  v_max_min INTEGER := GREATEST(1, p_per_minute);
  v_max_day INTEGER := GREATEST(1, p_per_day);
  v_min_count INTEGER;
  v_day_count INTEGER;
  v_retry_after INTEGER;
BEGIN
  IF p_user_id IS NULL THEN
    RAISE EXCEPTION 'p_user_id is required';
  END IF;

  -- Serialize concurrent quota checks for the same user within this transaction
  PERFORM pg_advisory_xact_lock(hashtextextended(p_user_id::text, 0));

  -- Check & read existing minute window before mutating
  SELECT request_count INTO v_min_count
  FROM public.ai_usage_windows
  WHERE user_id = p_user_id
    AND window_kind = 'minute'
    AND window_start = v_min_start
  FOR UPDATE;

  IF COALESCE(v_min_count, 0) >= v_max_min THEN
    SELECT COALESCE(request_count, 0) INTO v_day_count
    FROM public.ai_usage_windows
    WHERE user_id = p_user_id AND window_kind = 'day' AND window_start = v_day_start;

    v_retry_after := GREATEST(1, CEIL(EXTRACT(EPOCH FROM ((v_min_start + interval '1 minute') - v_now)))::INTEGER);
    RETURN jsonb_build_object(
      'allowed', false,
      'reason', 'minute_limit_exceeded',
      'retry_after_seconds', v_retry_after,
      'minute_used', COALESCE(v_min_count, 0),
      'day_used', COALESCE(v_day_count, 0)
    );
  END IF;

  -- Check & read existing day window before mutating
  SELECT request_count INTO v_day_count
  FROM public.ai_usage_windows
  WHERE user_id = p_user_id
    AND window_kind = 'day'
    AND window_start = v_day_start
  FOR UPDATE;

  IF COALESCE(v_day_count, 0) >= v_max_day THEN
    v_retry_after := GREATEST(1, CEIL(EXTRACT(EPOCH FROM ((v_day_start + interval '1 day') - v_now)))::INTEGER);
    RETURN jsonb_build_object(
      'allowed', false,
      'reason', 'day_limit_exceeded',
      'retry_after_seconds', v_retry_after,
      'minute_used', COALESCE(v_min_count, 0),
      'day_used', COALESCE(v_day_count, 0)
    );
  END IF;

  -- Both windows have capacity; atomically increment both
  INSERT INTO public.ai_usage_windows (user_id, window_kind, window_start, request_count)
  VALUES (p_user_id, 'minute', v_min_start, 1)
  ON CONFLICT (user_id, window_kind, window_start)
  DO UPDATE SET request_count = public.ai_usage_windows.request_count + 1
  RETURNING request_count INTO v_min_count;

  INSERT INTO public.ai_usage_windows (user_id, window_kind, window_start, request_count)
  VALUES (p_user_id, 'day', v_day_start, 1)
  ON CONFLICT (user_id, window_kind, window_start)
  DO UPDATE SET request_count = public.ai_usage_windows.request_count + 1
  RETURNING request_count INTO v_day_count;

  RETURN jsonb_build_object(
    'allowed', true,
    'reason', null,
    'retry_after_seconds', 0,
    'minute_used', v_min_count,
    'day_used', v_day_count
  );
END;
$$;

REVOKE ALL ON FUNCTION public.consume_ai_quota(UUID, INTEGER, INTEGER) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.consume_ai_quota(UUID, INTEGER, INTEGER) TO service_role;

-- ----------------------------------------------------------------------------
-- Explicit table privileges & RLS
-- ----------------------------------------------------------------------------

REVOKE ALL ON TABLE
  public.ai_conversations,
  public.ai_messages,
  public.ai_usage_windows
FROM PUBLIC, anon, authenticated;

-- Clients: manage own conversation threads; SELECT-only on messages; zero access to quota table
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE public.ai_conversations TO authenticated;
GRANT SELECT ON TABLE public.ai_messages TO authenticated;

-- Explicit minimal privileges for service_role (Edge Function adminClient only)
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE public.ai_conversations TO service_role;
GRANT SELECT, INSERT, DELETE ON TABLE public.ai_messages TO service_role;
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE public.ai_usage_windows TO service_role;

ALTER TABLE public.ai_conversations ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.ai_messages ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.ai_usage_windows ENABLE ROW LEVEL SECURITY;

-- ai_conversations policies
CREATE POLICY ai_conversations_select ON public.ai_conversations
  FOR SELECT TO authenticated USING (auth.uid() = user_id);
CREATE POLICY ai_conversations_insert ON public.ai_conversations
  FOR INSERT TO authenticated WITH CHECK (auth.uid() = user_id);
CREATE POLICY ai_conversations_update ON public.ai_conversations
  FOR UPDATE TO authenticated USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);
CREATE POLICY ai_conversations_delete ON public.ai_conversations
  FOR DELETE TO authenticated USING (auth.uid() = user_id);

-- ai_messages policies (SELECT only; server inserts via service_role)
CREATE POLICY ai_messages_select ON public.ai_messages
  FOR SELECT TO authenticated USING (auth.uid() = user_id);

-- ai_usage_windows: RLS enabled with ZERO client policies (deny all client access)
