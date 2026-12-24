-- SmartSpend Two-User RLS & Approval Security Verification
-- Jalankan seluruh script ini di Supabase SQL Editor.
-- Script dibungkus transaksi BEGIN ... ROLLBACK sehingga tidak meninggalkan data sisa.

BEGIN;

-- Siapkan dua pengguna uji sementara (User A dan User B).
DO $$
DECLARE
  v_user_a UUID := '00000000-0000-4000-a000-00000000000a';
  v_user_b UUID := '00000000-0000-4000-a000-00000000000b';
  v_cat_b_food UUID;
  v_budget_b UUID;
  v_session_b UUID;
  v_action_b_pending UUID;
  v_action_b_rejected UUID;
  v_count INTEGER;
  v_status TEXT;
  v_raised BOOLEAN;
BEGIN
  INSERT INTO auth.users (
    id,
    instance_id,
    aud,
    role,
    email,
    encrypted_password,
    email_confirmed_at,
    raw_app_meta_data,
    raw_user_meta_data,
    created_at,
    updated_at
  )
  VALUES
    (
      v_user_a,
      '00000000-0000-0000-0000-000000000000',
      'authenticated',
      'authenticated',
      'rls_test_a@smartspend.local',
      crypt('TestPassword123!', gen_salt('bf')),
      now(),
      '{"provider":"email","providers":["email"]}'::jsonb,
      '{"full_name":"User Uji A"}'::jsonb,
      now(),
      now()
    ),
    (
      v_user_b,
      '00000000-0000-0000-0000-000000000000',
      'authenticated',
      'authenticated',
      'rls_test_b@smartspend.local',
      crypt('TestPassword123!', gen_salt('bf')),
      now(),
      '{"provider":"email","providers":["email"]}'::jsonb,
      '{"full_name":"User Uji B"}'::jsonb,
      now(),
      now()
    );

  -- Pastikan trigger seed membuat kategori untuk User B dan ambil kategori Makan & Minum.
  SELECT id INTO v_cat_b_food
  FROM public.categories
  WHERE user_id = v_user_b
    AND type = 'expense'
    AND name = 'Makan & Minum'
  LIMIT 1;

  IF v_cat_b_food IS NULL THEN
    RAISE EXCEPTION 'GAGAL: Kategori default User B tidak terbentuk.';
  END IF;

  -- Buat transaksi, budget, sesi Agent, proposal pending, dan proposal rejected untuk User B.
  INSERT INTO public.transactions (user_id, category_id, amount, type, description, transaction_date)
  VALUES (v_user_b, v_cat_b_food, 50000, 'expense', 'Transaksi rahasia User B', DATE '2026-12-20');

  INSERT INTO public.budgets (user_id, category_id, limit_amount, period_start, period_end)
  VALUES (v_user_b, v_cat_b_food, 600000, DATE '2027-01-01', DATE '2027-01-31')
  RETURNING id INTO v_budget_b;

  INSERT INTO public.agent_sessions (user_id, user_instruction, status)
  VALUES (v_user_b, 'Rencana budget User B', 'completed')
  RETURNING id INTO v_session_b;

  INSERT INTO public.agent_actions (session_id, user_id, action_type, payload, status)
  VALUES (
    v_session_b,
    v_user_b,
    'propose_budget',
    jsonb_build_object(
      'period_start', '2027-01-01',
      'period_end', '2027-01-31',
      'summary', 'Uji persetujuan budget User B',
      'items', jsonb_build_array(
        jsonb_build_object(
          'category_id', v_cat_b_food,
          'category_name', 'Makan & Minum',
          'current_limit', 600000,
          'proposed_limit', 500000,
          'difference', -100000
        )
      )
    ),
    'pending'
  )
  RETURNING id INTO v_action_b_pending;

  INSERT INTO public.agent_actions (session_id, user_id, action_type, payload, status)
  VALUES (
    v_session_b,
    v_user_b,
    'propose_budget',
    jsonb_build_object(
      'period_start', '2027-01-01',
      'period_end', '2027-01-31',
      'summary', 'Proposal ditolak User B',
      'items', jsonb_build_array(
        jsonb_build_object(
          'category_id', v_cat_b_food,
          'category_name', 'Makan & Minum',
          'current_limit', 500000,
          'proposed_limit', 400000,
          'difference', -100000
        )
      )
    ),
    'rejected'
  )
  RETURNING id INTO v_action_b_rejected;

  -- =========================================================
  -- Uji 1-3: Beralih ke sesi User A (cross-user isolation)
  -- =========================================================
  PERFORM set_config('role', 'authenticated', true);
  PERFORM set_config('request.jwt.claims', json_build_object('sub', v_user_a, 'role', 'authenticated')::text, true);

  SELECT count(*) INTO v_count FROM public.transactions WHERE user_id = v_user_b;
  IF v_count <> 0 THEN
    RAISE EXCEPTION 'GAGAL RLS: User A bisa melihat % transaksi User B.', v_count;
  END IF;

  SELECT count(*) INTO v_count FROM public.budgets WHERE user_id = v_user_b;
  IF v_count <> 0 THEN
    RAISE EXCEPTION 'GAGAL RLS: User A bisa melihat % budget User B.', v_count;
  END IF;

  SELECT count(*) INTO v_count FROM public.categories WHERE user_id = v_user_b;
  IF v_count <> 0 THEN
    RAISE EXCEPTION 'GAGAL RLS: User A bisa melihat % kategori User B.', v_count;
  END IF;

  SELECT count(*) INTO v_count FROM public.agent_actions WHERE user_id = v_user_b;
  IF v_count <> 0 THEN
    RAISE EXCEPTION 'GAGAL RLS: User A bisa melihat % aksi Agent User B.', v_count;
  END IF;

  UPDATE public.budgets SET limit_amount = 999999 WHERE id = v_budget_b;
  GET DIAGNOSTICS v_count = ROW_COUNT;
  IF v_count <> 0 THEN
    RAISE EXCEPTION 'GAGAL RLS: User A berhasil mengubah budget User B.';
  END IF;

  v_raised := FALSE;
  BEGIN
    PERFORM public.approve_and_apply_budget_action(v_action_b_pending);
  EXCEPTION WHEN OTHERS THEN
    v_raised := TRUE;
  END;
  IF NOT v_raised THEN
    RAISE EXCEPTION 'GAGAL SECURITY: User A berhasil menyetujui proposal User B.';
  END IF;

  -- =========================================================
  -- Uji 4-6: Beralih ke sesi User B (idempotency & rejected guard)
  -- =========================================================
  PERFORM set_config('request.jwt.claims', json_build_object('sub', v_user_b, 'role', 'authenticated')::text, true);

  PERFORM public.approve_and_apply_budget_action(v_action_b_pending);

  SELECT status INTO v_status FROM public.agent_actions WHERE id = v_action_b_pending;
  IF v_status <> 'executed' THEN
    RAISE EXCEPTION 'GAGAL: Status proposal setelah disetujui adalah %, bukan executed.', v_status;
  END IF;

  -- Eksekusi kedua kali harus ditolak (idempotent).
  v_raised := FALSE;
  BEGIN
    PERFORM public.approve_and_apply_budget_action(v_action_b_pending);
  EXCEPTION WHEN OTHERS THEN
    v_raised := TRUE;
  END;
  IF NOT v_raised THEN
    RAISE EXCEPTION 'GAGAL IDEMPOTENCY: Proposal executed berhasil dijalankan dua kali.';
  END IF;

  -- Proposal berstatus rejected tidak boleh dieksekusi.
  v_raised := FALSE;
  BEGIN
    PERFORM public.approve_and_apply_budget_action(v_action_b_rejected);
  EXCEPTION WHEN OTHERS THEN
    v_raised := TRUE;
  END;
  IF NOT v_raised THEN
    RAISE EXCEPTION 'GAGAL SECURITY: Proposal rejected berhasil dieksekusi.';
  END IF;

  RAISE NOTICE 'ALL RLS & APPROVAL SECURITY CHECKS PASSED';
END;
$$;

ROLLBACK;
