-- SmartSpend MVP P0 Initial Schema Migration
-- Acuan: PRD.md, ARCHITECTURE.md, TECH_STACK.md

CREATE EXTENSION IF NOT EXISTS pgcrypto;

-- =========================================================
-- 1. Core Tables
-- =========================================================

CREATE TABLE IF NOT EXISTS public.users (
  id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  full_name TEXT NOT NULL DEFAULT '',
  monthly_allowance NUMERIC(15, 2) NOT NULL DEFAULT 0 CHECK (monthly_allowance >= 0),
  onboarding_completed BOOLEAN NOT NULL DEFAULT FALSE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.categories (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
  name TEXT NOT NULL CHECK (char_length(trim(name)) > 0 AND char_length(trim(name)) <= 60),
  type TEXT NOT NULL CHECK (type IN ('income', 'expense')),
  is_default BOOLEAN NOT NULL DEFAULT FALSE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE UNIQUE INDEX IF NOT EXISTS idx_categories_unique_user_type_name
  ON public.categories (user_id, type, lower(trim(name)));

CREATE INDEX IF NOT EXISTS idx_categories_user_id
  ON public.categories (user_id);

CREATE TABLE IF NOT EXISTS public.transactions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
  category_id UUID NOT NULL REFERENCES public.categories(id) ON DELETE RESTRICT,
  amount NUMERIC(15, 2) NOT NULL CHECK (amount > 0),
  type TEXT NOT NULL CHECK (type IN ('income', 'expense')),
  description TEXT NOT NULL DEFAULT '' CHECK (char_length(description) <= 240),
  transaction_date DATE NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_transactions_user_date
  ON public.transactions (user_id, transaction_date DESC);

CREATE INDEX IF NOT EXISTS idx_transactions_user_category
  ON public.transactions (user_id, category_id);

CREATE TABLE IF NOT EXISTS public.budgets (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
  category_id UUID NOT NULL REFERENCES public.categories(id) ON DELETE RESTRICT,
  limit_amount NUMERIC(15, 2) NOT NULL CHECK (limit_amount > 0),
  period_start DATE NOT NULL,
  period_end DATE NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  CONSTRAINT budgets_valid_period CHECK (period_end >= period_start),
  CONSTRAINT budgets_unique_user_category_period UNIQUE (user_id, category_id, period_start, period_end)
);

CREATE INDEX IF NOT EXISTS idx_budgets_user_period
  ON public.budgets (user_id, period_start, period_end);

CREATE TABLE IF NOT EXISTS public.agent_sessions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
  user_instruction TEXT NOT NULL CHECK (char_length(trim(user_instruction)) > 0),
  assistant_response TEXT,
  status TEXT NOT NULL DEFAULT 'running' CHECK (status IN ('running', 'completed', 'failed')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_agent_sessions_user_created
  ON public.agent_sessions (user_id, created_at DESC);

CREATE TABLE IF NOT EXISTS public.agent_actions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  session_id UUID NOT NULL REFERENCES public.agent_sessions(id) ON DELETE CASCADE,
  user_id UUID NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
  action_type TEXT NOT NULL CHECK (action_type IN ('propose_budget')),
  payload JSONB NOT NULL,
  status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'approved', 'rejected', 'cancelled', 'executed', 'failed')),
  execution_result JSONB,
  error_message TEXT,
  approved_at TIMESTAMPTZ,
  executed_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_agent_actions_user_status_created
  ON public.agent_actions (user_id, status, created_at DESC);

CREATE INDEX IF NOT EXISTS idx_agent_actions_session_id
  ON public.agent_actions (session_id);

-- =========================================================
-- 2. Helper Functions & Integrity Triggers
-- =========================================================

CREATE OR REPLACE FUNCTION public.set_updated_at()
RETURNS TRIGGER
LANGUAGE plpgsql
AS $$
BEGIN
  NEW.updated_at := now();
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_users_updated_at ON public.users;
CREATE TRIGGER trg_users_updated_at
  BEFORE UPDATE ON public.users
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

DROP TRIGGER IF EXISTS trg_transactions_updated_at ON public.transactions;
CREATE TRIGGER trg_transactions_updated_at
  BEFORE UPDATE ON public.transactions
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

DROP TRIGGER IF EXISTS trg_budgets_updated_at ON public.budgets;
CREATE TRIGGER trg_budgets_updated_at
  BEFORE UPDATE ON public.budgets
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

DROP TRIGGER IF EXISTS trg_agent_sessions_updated_at ON public.agent_sessions;
CREATE TRIGGER trg_agent_sessions_updated_at
  BEFORE UPDATE ON public.agent_sessions
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

DROP TRIGGER IF EXISTS trg_agent_actions_updated_at ON public.agent_actions;
CREATE TRIGGER trg_agent_actions_updated_at
  BEFORE UPDATE ON public.agent_actions
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

CREATE OR REPLACE FUNCTION public.validate_transaction_category()
RETURNS TRIGGER
LANGUAGE plpgsql
AS $$
DECLARE
  v_category_owner UUID;
  v_category_type TEXT;
BEGIN
  SELECT user_id, type
    INTO v_category_owner, v_category_type
  FROM public.categories
  WHERE id = NEW.category_id;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Kategori transaksi tidak ditemukan.' USING ERRCODE = '23503';
  END IF;

  IF v_category_owner <> NEW.user_id THEN
    RAISE EXCEPTION 'Kategori bukan milik pengguna ini.' USING ERRCODE = '42501';
  END IF;

  IF v_category_type <> NEW.type THEN
    RAISE EXCEPTION 'Jenis kategori tidak sesuai dengan jenis transaksi.' USING ERRCODE = '23514';
  END IF;

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_transactions_validate_category ON public.transactions;
CREATE TRIGGER trg_transactions_validate_category
  BEFORE INSERT OR UPDATE ON public.transactions
  FOR EACH ROW EXECUTE FUNCTION public.validate_transaction_category();

CREATE OR REPLACE FUNCTION public.validate_budget_category()
RETURNS TRIGGER
LANGUAGE plpgsql
AS $$
DECLARE
  v_category_owner UUID;
  v_category_type TEXT;
BEGIN
  SELECT user_id, type
    INTO v_category_owner, v_category_type
  FROM public.categories
  WHERE id = NEW.category_id;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Kategori budget tidak ditemukan.' USING ERRCODE = '23503';
  END IF;

  IF v_category_owner <> NEW.user_id THEN
    RAISE EXCEPTION 'Kategori budget bukan milik pengguna ini.' USING ERRCODE = '42501';
  END IF;

  IF v_category_type <> 'expense' THEN
    RAISE EXCEPTION 'Budget hanya dapat dibuat untuk kategori pengeluaran.' USING ERRCODE = '23514';
  END IF;

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_budgets_validate_category ON public.budgets;
CREATE TRIGGER trg_budgets_validate_category
  BEFORE INSERT OR UPDATE ON public.budgets
  FOR EACH ROW EXECUTE FUNCTION public.validate_budget_category();

CREATE OR REPLACE FUNCTION public.validate_agent_action_session()
RETURNS TRIGGER
LANGUAGE plpgsql
AS $$
DECLARE
  v_session_owner UUID;
BEGIN
  SELECT user_id
    INTO v_session_owner
  FROM public.agent_sessions
  WHERE id = NEW.session_id;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Sesi Agent tidak ditemukan.' USING ERRCODE = '23503';
  END IF;

  IF v_session_owner <> NEW.user_id THEN
    RAISE EXCEPTION 'Sesi Agent bukan milik pengguna ini.' USING ERRCODE = '42501';
  END IF;

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_agent_actions_validate_session ON public.agent_actions;
CREATE TRIGGER trg_agent_actions_validate_session
  BEFORE INSERT OR UPDATE ON public.agent_actions
  FOR EACH ROW EXECUTE FUNCTION public.validate_agent_action_session();

-- =========================================================
-- 3. Default Student Categories Seed & Auth Trigger
-- =========================================================

CREATE OR REPLACE FUNCTION public.seed_default_categories_for_user(p_user_id UUID)
RETURNS VOID
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  INSERT INTO public.categories (user_id, name, type, is_default)
  VALUES
    (p_user_id, 'Uang Saku', 'income', TRUE),
    (p_user_id, 'Beasiswa', 'income', TRUE),
    (p_user_id, 'Kerja Paruh Waktu', 'income', TRUE),
    (p_user_id, 'Pemasukan Lainnya', 'income', TRUE),
    (p_user_id, 'Makan & Minum', 'expense', TRUE),
    (p_user_id, 'Transportasi', 'expense', TRUE),
    (p_user_id, 'Kost & Tempat Tinggal', 'expense', TRUE),
    (p_user_id, 'Kebutuhan Kuliah', 'expense', TRUE),
    (p_user_id, 'Hiburan', 'expense', TRUE),
    (p_user_id, 'Kesehatan', 'expense', TRUE),
    (p_user_id, 'Pengeluaran Lainnya', 'expense', TRUE)
  ON CONFLICT DO NOTHING;
END;
$$;

CREATE OR REPLACE FUNCTION public.handle_new_auth_user()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_full_name TEXT;
BEGIN
  v_full_name := COALESCE(trim(NEW.raw_user_meta_data ->> 'full_name'), '');

  INSERT INTO public.users (id, full_name, monthly_allowance, onboarding_completed)
  VALUES (NEW.id, v_full_name, 0, FALSE)
  ON CONFLICT (id) DO NOTHING;

  PERFORM public.seed_default_categories_for_user(NEW.id);

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_auth_user();

-- =========================================================
-- 4. Atomic Idempotent Approval & Budget Execution RPC
-- =========================================================

CREATE OR REPLACE FUNCTION public.approve_and_apply_budget_action(p_action_id UUID)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY INVOKER
SET search_path = public
AS $$
DECLARE
  v_user_id UUID;
  v_action public.agent_actions%ROWTYPE;
  v_period_start DATE;
  v_period_end DATE;
  v_items JSONB;
  v_item JSONB;
  v_category_id UUID;
  v_proposed_limit NUMERIC(15, 2);
  v_cat_owner UUID;
  v_cat_type TEXT;
  v_applied_count INTEGER := 0;
  v_now TIMESTAMPTZ := now();
  v_result JSONB;
BEGIN
  v_user_id := auth.uid();
  IF v_user_id IS NULL THEN
    RAISE EXCEPTION 'Pengguna belum terautentikasi.' USING ERRCODE = '42501';
  END IF;

  SELECT *
    INTO v_action
  FROM public.agent_actions
  WHERE id = p_action_id
    AND user_id = v_user_id
  FOR UPDATE;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Proposal aksi tidak ditemukan atau bukan milik Anda.' USING ERRCODE = 'P0002';
  END IF;

  IF v_action.action_type <> 'propose_budget' THEN
    RAISE EXCEPTION 'Jenis aksi tidak didukung untuk persetujuan budget.' USING ERRCODE = '22023';
  END IF;

  IF v_action.status <> 'pending' THEN
    RAISE EXCEPTION 'Proposal sudah berstatus "%" dan tidak dapat dijalankan ulang.', v_action.status USING ERRCODE = '55000';
  END IF;

  BEGIN
    v_period_start := (v_action.payload ->> 'period_start')::DATE;
    v_period_end := (v_action.payload ->> 'period_end')::DATE;
  EXCEPTION WHEN OTHERS THEN
    RAISE EXCEPTION 'Periode pada proposal tidak valid.' USING ERRCODE = '22023';
  END;

  IF v_period_start IS NULL OR v_period_end IS NULL OR v_period_end < v_period_start THEN
    RAISE EXCEPTION 'Rentang periode proposal tidak valid.' USING ERRCODE = '22023';
  END IF;

  v_items := v_action.payload -> 'items';
  IF v_items IS NULL OR jsonb_typeof(v_items) <> 'array' OR jsonb_array_length(v_items) = 0 THEN
    RAISE EXCEPTION 'Proposal tidak memiliki daftar batas kategori yang valid.' USING ERRCODE = '22023';
  END IF;

  -- Step 1: Transition pending -> approved
  UPDATE public.agent_actions
  SET status = 'approved',
      approved_at = v_now,
      error_message = NULL
  WHERE id = v_action.id
    AND user_id = v_user_id
    AND status = 'pending';

  -- Step 2: Revalidate each item and upsert budgets atomically
  FOR v_item IN SELECT * FROM jsonb_array_elements(v_items)
  LOOP
    BEGIN
      v_category_id := (v_item ->> 'category_id')::UUID;
      v_proposed_limit := (v_item ->> 'proposed_limit')::NUMERIC(15, 2);
    EXCEPTION WHEN OTHERS THEN
      RAISE EXCEPTION 'Data item proposal budget tidak valid.' USING ERRCODE = '22023';
    END;

    IF v_category_id IS NULL OR v_proposed_limit IS NULL OR v_proposed_limit <= 0 THEN
      RAISE EXCEPTION 'Batas budget yang diusulkan harus lebih besar dari nol.' USING ERRCODE = '22023';
    END IF;

    SELECT user_id, type
      INTO v_cat_owner, v_cat_type
    FROM public.categories
    WHERE id = v_category_id;

    IF NOT FOUND OR v_cat_owner <> v_user_id OR v_cat_type <> 'expense' THEN
      RAISE EXCEPTION 'Kategori pengeluaran pada proposal tidak valid atau bukan milik Anda.' USING ERRCODE = '42501';
    END IF;

    INSERT INTO public.budgets (user_id, category_id, limit_amount, period_start, period_end)
    VALUES (v_user_id, v_category_id, v_proposed_limit, v_period_start, v_period_end)
    ON CONFLICT (user_id, category_id, period_start, period_end)
    DO UPDATE SET
      limit_amount = EXCLUDED.limit_amount,
      updated_at = v_now;

    v_applied_count := v_applied_count + 1;
  END LOOP;

  -- Step 3: Transition approved -> executed
  v_result := jsonb_build_object(
    'applied_count', v_applied_count,
    'period_start', v_period_start,
    'period_end', v_period_end
  );

  UPDATE public.agent_actions
  SET status = 'executed',
      executed_at = now(),
      execution_result = v_result,
      error_message = NULL
  WHERE id = v_action.id
    AND user_id = v_user_id
    AND status = 'approved'
  RETURNING * INTO v_action;

  RETURN jsonb_build_object(
    'action', to_jsonb(v_action),
    'applied_count', v_applied_count
  );
END;
$$;

REVOKE ALL ON FUNCTION public.approve_and_apply_budget_action(UUID) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.approve_and_apply_budget_action(UUID) TO authenticated;

-- =========================================================
-- 5. Row Level Security (RLS)
-- =========================================================

ALTER TABLE public.users ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.categories ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.transactions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.budgets ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.agent_sessions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.agent_actions ENABLE ROW LEVEL SECURITY;

-- users policies
DROP POLICY IF EXISTS users_select_own ON public.users;
CREATE POLICY users_select_own ON public.users
  FOR SELECT TO authenticated
  USING (auth.uid() = id);

DROP POLICY IF EXISTS users_insert_own ON public.users;
CREATE POLICY users_insert_own ON public.users
  FOR INSERT TO authenticated
  WITH CHECK (auth.uid() = id);

DROP POLICY IF EXISTS users_update_own ON public.users;
CREATE POLICY users_update_own ON public.users
  FOR UPDATE TO authenticated
  USING (auth.uid() = id)
  WITH CHECK (auth.uid() = id);

DROP POLICY IF EXISTS users_delete_own ON public.users;
CREATE POLICY users_delete_own ON public.users
  FOR DELETE TO authenticated
  USING (auth.uid() = id);

-- categories policies
DROP POLICY IF EXISTS categories_select_own ON public.categories;
CREATE POLICY categories_select_own ON public.categories
  FOR SELECT TO authenticated
  USING (auth.uid() = user_id);

DROP POLICY IF EXISTS categories_insert_own ON public.categories;
CREATE POLICY categories_insert_own ON public.categories
  FOR INSERT TO authenticated
  WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS categories_update_own ON public.categories;
CREATE POLICY categories_update_own ON public.categories
  FOR UPDATE TO authenticated
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS categories_delete_own ON public.categories;
CREATE POLICY categories_delete_own ON public.categories
  FOR DELETE TO authenticated
  USING (auth.uid() = user_id);

-- transactions policies
DROP POLICY IF EXISTS transactions_select_own ON public.transactions;
CREATE POLICY transactions_select_own ON public.transactions
  FOR SELECT TO authenticated
  USING (auth.uid() = user_id);

DROP POLICY IF EXISTS transactions_insert_own ON public.transactions;
CREATE POLICY transactions_insert_own ON public.transactions
  FOR INSERT TO authenticated
  WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS transactions_update_own ON public.transactions;
CREATE POLICY transactions_update_own ON public.transactions
  FOR UPDATE TO authenticated
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS transactions_delete_own ON public.transactions;
CREATE POLICY transactions_delete_own ON public.transactions
  FOR DELETE TO authenticated
  USING (auth.uid() = user_id);

-- budgets policies
DROP POLICY IF EXISTS budgets_select_own ON public.budgets;
CREATE POLICY budgets_select_own ON public.budgets
  FOR SELECT TO authenticated
  USING (auth.uid() = user_id);

DROP POLICY IF EXISTS budgets_insert_own ON public.budgets;
CREATE POLICY budgets_insert_own ON public.budgets
  FOR INSERT TO authenticated
  WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS budgets_update_own ON public.budgets;
CREATE POLICY budgets_update_own ON public.budgets
  FOR UPDATE TO authenticated
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS budgets_delete_own ON public.budgets;
CREATE POLICY budgets_delete_own ON public.budgets
  FOR DELETE TO authenticated
  USING (auth.uid() = user_id);

-- agent_sessions policies
DROP POLICY IF EXISTS agent_sessions_select_own ON public.agent_sessions;
CREATE POLICY agent_sessions_select_own ON public.agent_sessions
  FOR SELECT TO authenticated
  USING (auth.uid() = user_id);

DROP POLICY IF EXISTS agent_sessions_insert_own ON public.agent_sessions;
CREATE POLICY agent_sessions_insert_own ON public.agent_sessions
  FOR INSERT TO authenticated
  WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS agent_sessions_update_own ON public.agent_sessions;
CREATE POLICY agent_sessions_update_own ON public.agent_sessions
  FOR UPDATE TO authenticated
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS agent_sessions_delete_own ON public.agent_sessions;
CREATE POLICY agent_sessions_delete_own ON public.agent_sessions
  FOR DELETE TO authenticated
  USING (auth.uid() = user_id);

-- agent_actions policies (no DELETE policy to preserve audit trail)
DROP POLICY IF EXISTS agent_actions_select_own ON public.agent_actions;
CREATE POLICY agent_actions_select_own ON public.agent_actions
  FOR SELECT TO authenticated
  USING (auth.uid() = user_id);

DROP POLICY IF EXISTS agent_actions_insert_own ON public.agent_actions;
CREATE POLICY agent_actions_insert_own ON public.agent_actions
  FOR INSERT TO authenticated
  WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS agent_actions_update_own ON public.agent_actions;
CREATE POLICY agent_actions_update_own ON public.agent_actions
  FOR UPDATE TO authenticated
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);
