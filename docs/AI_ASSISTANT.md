# My Space — Phase 2 AI Assistant (P2-A Assumptions & Setup)

## 1. Free-Tier & Provider Assumptions
- **Strictly secret-driven config:** The Edge Function reads `AI_PROVIDER`, `AI_MODEL`, and `AI_API_KEY` from Supabase Edge Function Secrets only. There is **no hardcoded model ID** and **no silent fallback** to another model or provider.
- **Zero-cost / no billing assumption:** You are responsible for ensuring the Google AI Studio project owning `AI_API_KEY` has **no billing account attached** so requests remain strictly on the Free Tier (HTTP `429` returned cleanly when quota is reached).
- **Supported initial value:** `AI_PROVIDER=gemini` with any currently active Free-Tier `AI_MODEL` ID from your Google AI Studio dashboard.

## 2. Privacy & Data Handling Assumptions
- **Private notes & journal excluded by default:** In the initial MVP, `public.notes` (both quick notes and daily journal entries/reflections/mood) are **not retrieved or sent** to Gemini. Grounding metadata marks `notes` as excluded by privacy policy.
- **Read-only workspace access:** Workspace queries execute through `userClient` (caller's JWT + anon key), so PostgreSQL RLS enforces owner-only isolation. The assistant cannot create, update, or delete any workspace records in Phase 2 MVP.
- **Restricted `adminClient` (`service_role`):** Used strictly for:
  1. Calling `public.consume_ai_quota(...)` (atomic rate limiting).
  2. Persisting `ai_messages` (`user` and `assistant` rows with `context_summary`).
  3. Creating/updating `ai_conversations` timestamp & initial title.
- **Google Free-Tier data policy:** Free-tier prompts/responses may be used by Google to improve products depending on region and account type. Do not paste passwords, credentials, or sensitive personal secrets into chat.

## 3. Exact Setup Commands (Do Not Run Until Reviewed)

```bash
# 1. Link Supabase CLI (if not already linked)
npx supabase login
npx supabase link --project-ref YOUR_PROJECT_REF

# 2. Apply migration 0003_ai_assistant.sql
#    (or paste supabase/migrations/0003_ai_assistant.sql into Supabase SQL Editor)
npx supabase db push

# 3. Set Edge Function secrets (choose your active Free-Tier model ID in AI Studio)
npx supabase secrets set AI_PROVIDER=gemini AI_MODEL=YOUR_FREE_TIER_MODEL_ID AI_API_KEY=YOUR_GEMINI_FREE_TIER_KEY

# Optional: override default rolling quotas (defaults: 10/min, 60/day)
# npx supabase secrets set AI_QUOTA_PER_MINUTE=10 AI_QUOTA_PER_DAY=60

# 4. Deploy Edge Function (JWT verification enabled by default)
npx supabase functions deploy ai-assistant
```
