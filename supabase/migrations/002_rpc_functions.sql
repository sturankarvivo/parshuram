-- ============================================================================
-- Jai Parshuram Brahmin Seva Sanstha, District Sangli
-- Secure RPC Functions for Client-Side Operations Under Strict RLS
-- Migration: 002_rpc_functions.sql
-- ============================================================================

-- 1. Daily login check-in (+10 points once per calendar day)
CREATE OR REPLACE FUNCTION public.claim_daily_checkin()
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
    v_user_id UUID := auth.uid();
    v_already_claimed BOOLEAN;
    v_new_balance INTEGER;
BEGIN
    IF v_user_id IS NULL THEN
        RAISE EXCEPTION 'Authentication required';
    END IF;

    SELECT EXISTS (
        SELECT 1
        FROM public.credit_points_ledger
        WHERE user_id = v_user_id
          AND source_type = 'daily_login'
          AND created_at::date = CURRENT_DATE
    ) INTO v_already_claimed;

    IF v_already_claimed THEN
        SELECT credit_balance INTO v_new_balance
        FROM public.users
        WHERE id = v_user_id;

        RETURN jsonb_build_object(
            'awarded', false,
            'points', 0,
            'credit_balance', COALESCE(v_new_balance, 0)
        );
    END IF;

    INSERT INTO public.credit_points_ledger (user_id, points, source_type, description)
    VALUES (v_user_id, 10, 'daily_login', 'Daily community check-in bonus');

    SELECT credit_balance INTO v_new_balance
    FROM public.users
    WHERE id = v_user_id;

    RETURN jsonb_build_object(
        'awarded', true,
        'points', 10,
        'credit_balance', COALESCE(v_new_balance, 0)
    );
END;
$$;

-- 2. Scratch card offer claim (idempotent; credits ledger once per user+offer)
CREATE OR REPLACE FUNCTION public.claim_scratch_offer(p_offer_id UUID)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
    v_user_id UUID := auth.uid();
    v_offer RECORD;
    v_inserted_id UUID;
    v_new_balance INTEGER;
BEGIN
    IF v_user_id IS NULL THEN
        RAISE EXCEPTION 'Authentication required';
    END IF;

    SELECT o.id, o.offer_title, o.promo_code, o.reward_points, o.valid_date, bp.business_name
    INTO v_offer
    FROM public.daily_scratch_offers o
    JOIN public.business_profiles bp ON bp.id = o.business_id
    WHERE o.id = p_offer_id;

    IF v_offer.id IS NULL THEN
        RAISE EXCEPTION 'Offer not found';
    END IF;

    INSERT INTO public.user_scratched_cards (user_id, offer_id)
    VALUES (v_user_id, p_offer_id)
    ON CONFLICT (user_id, offer_id) DO NOTHING
    RETURNING id INTO v_inserted_id;

    IF v_inserted_id IS NOT NULL THEN
        INSERT INTO public.credit_points_ledger (user_id, points, source_type, description)
        VALUES (
            v_user_id,
            v_offer.reward_points,
            'scratch_offer',
            format('Scratched offer: %s (%s)', v_offer.offer_title, v_offer.business_name)
        );
    END IF;

    SELECT credit_balance INTO v_new_balance
    FROM public.users
    WHERE id = v_user_id;

    RETURN jsonb_build_object(
        'claimed_now', v_inserted_id IS NOT NULL,
        'reward_points', CASE WHEN v_inserted_id IS NOT NULL THEN v_offer.reward_points ELSE 0 END,
        'promo_code', v_offer.promo_code,
        'credit_balance', COALESCE(v_new_balance, 0)
    );
END;
$$;

-- 3. Apply referral code or referrer mobile number during onboarding
CREATE OR REPLACE FUNCTION public.apply_referral_code(p_code_or_mobile TEXT)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
    v_user_id UUID := auth.uid();
    v_clean TEXT := trim(COALESCE(p_code_or_mobile, ''));
    v_referrer_id UUID;
    v_updated_id UUID;
BEGIN
    IF v_user_id IS NULL THEN
        RAISE EXCEPTION 'Authentication required';
    END IF;

    IF v_clean = '' THEN
        RETURN jsonb_build_object('linked', false);
    END IF;

    SELECT id INTO v_referrer_id
    FROM public.users
    WHERE id <> v_user_id
      AND (upper(referral_code) = upper(v_clean) OR mobile_number = v_clean)
    LIMIT 1;

    IF v_referrer_id IS NULL THEN
        RETURN jsonb_build_object('linked', false, 'reason', 'Referrer not found');
    END IF;

    UPDATE public.users
    SET referred_by_id = v_referrer_id
    WHERE id = v_user_id
      AND referred_by_id IS NULL
    RETURNING id INTO v_updated_id;

    IF v_updated_id IS NOT NULL THEN
        INSERT INTO public.credit_points_ledger (user_id, points, source_type, description)
        VALUES (v_referrer_id, 25, 'referral_bonus', 'Community member joined via your referral');
    END IF;

    RETURN jsonb_build_object(
        'linked', v_updated_id IS NOT NULL,
        'referrer_id', v_referrer_id
    );
END;
$$;

-- 4. Multi-level referral network counts (Level 1 & Level 2) without leaking private columns
CREATE OR REPLACE FUNCTION public.get_my_referral_counts()
RETURNS JSONB
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
    WITH level1 AS (
        SELECT id
        FROM public.users
        WHERE referred_by_id = auth.uid()
    ),
    level2 AS (
        SELECT u.id
        FROM public.users u
        JOIN level1 l1 ON u.referred_by_id = l1.id
    )
    SELECT jsonb_build_object(
        'level1_count', (SELECT COUNT(*)::int FROM level1),
        'level2_count', (SELECT COUNT(*)::int FROM level2)
    );
$$;

GRANT EXECUTE ON FUNCTION public.claim_daily_checkin() TO authenticated;
GRANT EXECUTE ON FUNCTION public.claim_scratch_offer(UUID) TO authenticated;
GRANT EXECUTE ON FUNCTION public.apply_referral_code(TEXT) TO authenticated;
GRANT EXECUTE ON FUNCTION public.get_my_referral_counts() TO authenticated;
