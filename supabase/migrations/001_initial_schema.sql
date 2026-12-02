-- ============================================================================
-- Jai Parshuram Brahmin Seva Sanstha, District Sangli
-- Initial PostgreSQL Schema, Triggers & Row-Level Security (Supabase Compatible)
-- Migration: 001_initial_schema.sql
-- ============================================================================

-- Note: gen_random_uuid() is built into PostgreSQL 13+ (including Supabase).

-- ============================================================================
-- ENUMERATED TYPES
-- ============================================================================

CREATE TYPE public.user_role AS ENUM (
    'super_admin',
    'member',
    'business_user'
);

CREATE TYPE public.invite_status_type AS ENUM (
    'not_applicable',
    'link_sent',
    'joined'
);

CREATE TYPE public.business_category AS ENUM (
    'farmer',
    'business',
    'salaried',
    'doctor',
    'lawyer',
    'ca',
    'cs',
    'other'
);

CREATE TYPE public.business_thread_type AS ENUM (
    'advertisement',
    'requirement'
);

CREATE TYPE public.broadcast_type AS ENUM (
    'news_flash',
    'alert',
    'event'
);

CREATE TYPE public.credit_source_type AS ENUM (
    'daily_login',
    'referral_bonus',
    'scratch_offer',
    'sanstha_reward'
);

-- ============================================================================
-- TABLES (11 Core Tables)
-- ============================================================================

-- 1. sanstha_info
CREATE TABLE public.sanstha_info (
    id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    name        VARCHAR(255) NOT NULL,
    logo_url    TEXT,
    about_text  TEXT,
    updated_by  UUID,
    updated_at  TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- 2. users
CREATE TABLE public.users (
    id                UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    mobile_number     VARCHAR(20) UNIQUE NOT NULL,
    role              public.user_role NOT NULL DEFAULT 'member',
    referral_code     VARCHAR(32) UNIQUE NOT NULL,
    referred_by_id    UUID REFERENCES public.users(id) ON DELETE SET NULL,
    is_onboarded      BOOLEAN NOT NULL DEFAULT false,
    terms_accepted_at TIMESTAMPTZ,
    credit_balance    INTEGER NOT NULL DEFAULT 0,
    created_at        TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Link sanstha_info.updated_by to users.id after users table exists
ALTER TABLE public.sanstha_info
    ADD CONSTRAINT fk_sanstha_info_updated_by
    FOREIGN KEY (updated_by) REFERENCES public.users(id) ON DELETE SET NULL;

-- 3. user_profiles
CREATE TABLE public.user_profiles (
    id               UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id          UUID UNIQUE NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
    full_name        VARCHAR(255) NOT NULL,
    birth_date       DATE,
    shakha           VARCHAR(100),
    gotra            VARCHAR(100),
    blood_group      VARCHAR(10),
    taluka_city      VARCHAR(120),
    photo_url        TEXT,
    privacy_settings JSONB NOT NULL DEFAULT '{"show_mobile": "relatives_only", "show_dob": "public"}'::jsonb
);

-- 4. family_and_ancestors
CREATE TABLE public.family_and_ancestors (
    id                 UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    created_by_user_id UUID NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
    linked_user_id     UUID REFERENCES public.users(id) ON DELETE SET NULL,
    relative_name      VARCHAR(255) NOT NULL,
    relation_type      VARCHAR(100) NOT NULL,
    mobile_number      VARCHAR(20),
    birth_date         DATE,
    is_alive           BOOLEAN NOT NULL DEFAULT true,
    invite_status      public.invite_status_type NOT NULL DEFAULT 'not_applicable'
);

-- 5. business_profiles
CREATE TABLE public.business_profiles (
    id             UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id        UUID UNIQUE NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
    category       public.business_category NOT NULL,
    business_name  VARCHAR(255) NOT NULL,
    description    TEXT,
    business_phone VARCHAR(20),
    address        TEXT,
    average_rating NUMERIC(2,1) NOT NULL DEFAULT 0.0
);

-- 6. business_threads
CREATE TABLE public.business_threads (
    id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    business_id UUID NOT NULL REFERENCES public.business_profiles(id) ON DELETE CASCADE,
    thread_type public.business_thread_type NOT NULL,
    title       VARCHAR(255) NOT NULL,
    content     TEXT NOT NULL,
    created_at  TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- 7. daily_scratch_offers
CREATE TABLE public.daily_scratch_offers (
    id            UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    business_id   UUID NOT NULL REFERENCES public.business_profiles(id) ON DELETE CASCADE,
    offer_title   VARCHAR(255) NOT NULL,
    promo_code    VARCHAR(64) NOT NULL,
    reward_points INTEGER NOT NULL DEFAULT 10,
    valid_date    DATE NOT NULL
);

-- 8. user_scratched_cards
CREATE TABLE public.user_scratched_cards (
    id           UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id      UUID NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
    offer_id     UUID NOT NULL REFERENCES public.daily_scratch_offers(id) ON DELETE CASCADE,
    scratched_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    CONSTRAINT uq_user_scratched_cards_user_offer UNIQUE (user_id, offer_id)
);

-- 9. business_reviews
CREATE TABLE public.business_reviews (
    id               UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    business_id      UUID NOT NULL REFERENCES public.business_profiles(id) ON DELETE CASCADE,
    reviewer_user_id UUID NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
    rating           INTEGER NOT NULL CHECK (rating >= 1 AND rating <= 5),
    review_text      TEXT,
    owner_reply      TEXT,
    created_at       TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- 10. broadcasts_and_events
CREATE TABLE public.broadcasts_and_events (
    id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    type        public.broadcast_type NOT NULL,
    title       VARCHAR(255) NOT NULL,
    description TEXT NOT NULL,
    event_date  TIMESTAMPTZ,
    location    VARCHAR(255),
    is_active   BOOLEAN NOT NULL DEFAULT true,
    created_at  TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- 11. credit_points_ledger
CREATE TABLE public.credit_points_ledger (
    id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id     UUID NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
    points      INTEGER NOT NULL,
    source_type public.credit_source_type NOT NULL,
    description VARCHAR(255),
    created_at  TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- ============================================================================
-- INDEXES
-- ============================================================================

-- users
CREATE INDEX idx_users_referred_by_id ON public.users (referred_by_id);
CREATE INDEX idx_users_role ON public.users (role);

-- user_profiles (directory filtering by shakha, gotra, taluka_city, blood_group)
CREATE INDEX idx_user_profiles_shakha ON public.user_profiles (shakha);
CREATE INDEX idx_user_profiles_gotra ON public.user_profiles (gotra);
CREATE INDEX idx_user_profiles_taluka_city ON public.user_profiles (taluka_city);
CREATE INDEX idx_user_profiles_blood_group ON public.user_profiles (blood_group);

-- family_and_ancestors
CREATE INDEX idx_family_ancestors_created_by ON public.family_and_ancestors (created_by_user_id);
CREATE INDEX idx_family_ancestors_linked_user ON public.family_and_ancestors (linked_user_id);
CREATE INDEX idx_family_ancestors_mobile ON public.family_and_ancestors (mobile_number)
    WHERE mobile_number IS NOT NULL;

-- business_profiles
CREATE INDEX idx_business_profiles_category ON public.business_profiles (category);

-- business_threads
CREATE INDEX idx_business_threads_business_created ON public.business_threads (business_id, created_at DESC);
CREATE INDEX idx_business_threads_type ON public.business_threads (thread_type);

-- daily_scratch_offers & user_scratched_cards
CREATE INDEX idx_daily_scratch_offers_valid_date ON public.daily_scratch_offers (valid_date);
CREATE INDEX idx_daily_scratch_offers_business_id ON public.daily_scratch_offers (business_id);
CREATE INDEX idx_user_scratched_cards_user_id ON public.user_scratched_cards (user_id);
CREATE INDEX idx_user_scratched_cards_offer_id ON public.user_scratched_cards (offer_id);

-- business_reviews
CREATE INDEX idx_business_reviews_business_created ON public.business_reviews (business_id, created_at DESC);
CREATE INDEX idx_business_reviews_reviewer_id ON public.business_reviews (reviewer_user_id);

-- broadcasts_and_events
CREATE INDEX idx_broadcasts_active_type_date ON public.broadcasts_and_events (is_active, type, event_date);

-- credit_points_ledger
CREATE INDEX idx_credit_ledger_user_created ON public.credit_points_ledger (user_id, created_at DESC);

-- ============================================================================
-- FUNCTIONS & TRIGGERS
-- ============================================================================

-- Helper: Check if the authenticated Supabase user is a super_admin.
-- Uses SECURITY DEFINER to avoid recursive RLS lookups on public.users.
CREATE OR REPLACE FUNCTION public.is_super_admin()
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
    SELECT EXISTS (
        SELECT 1
        FROM public.users
        WHERE id = auth.uid()
          AND role = 'super_admin'
    );
$$;

-- Trigger 0: Keep sanstha_info.updated_at fresh on updates
CREATE OR REPLACE FUNCTION public.set_sanstha_updated_at()
RETURNS TRIGGER
LANGUAGE plpgsql
AS $$
BEGIN
    NEW.updated_at := now();
    RETURN NEW;
END;
$$;

CREATE TRIGGER trg_sanstha_info_updated_at
    BEFORE UPDATE ON public.sanstha_info
    FOR EACH ROW
    EXECUTE FUNCTION public.set_sanstha_updated_at();

-- Trigger 1: Auto-Link Relatives on Signup
-- When a new user is inserted into public.users, match any existing
-- family_and_ancestors rows with the same mobile_number and mark them joined.
CREATE OR REPLACE FUNCTION public.auto_link_relatives_on_signup()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
    IF NEW.mobile_number IS NOT NULL THEN
        UPDATE public.family_and_ancestors
        SET
            linked_user_id = NEW.id,
            invite_status  = 'joined'
        WHERE mobile_number = NEW.mobile_number
          AND (linked_user_id IS NULL OR invite_status <> 'joined');
    END IF;

    RETURN NEW;
END;
$$;

CREATE TRIGGER trg_auto_link_relatives_on_signup
    AFTER INSERT ON public.users
    FOR EACH ROW
    EXECUTE FUNCTION public.auto_link_relatives_on_signup();

-- Trigger 2: Auto-Update Business Rating
-- Recalculates business_profiles.average_rating whenever business_reviews
-- has an insert, update, or delete.
CREATE OR REPLACE FUNCTION public.auto_update_business_rating()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
    target_business_id UUID;
BEGIN
    IF TG_OP = 'DELETE' THEN
        target_business_id := OLD.business_id;
    ELSE
        target_business_id := NEW.business_id;
    END IF;

    UPDATE public.business_profiles bp
    SET average_rating = COALESCE((
        SELECT ROUND(AVG(br.rating)::NUMERIC, 1)
        FROM public.business_reviews br
        WHERE br.business_id = target_business_id
    ), 0.0)
    WHERE bp.id = target_business_id;

    -- If a review was reassigned to a different business, refresh the old one too
    IF TG_OP = 'UPDATE' AND OLD.business_id IS DISTINCT FROM NEW.business_id THEN
        UPDATE public.business_profiles bp
        SET average_rating = COALESCE((
            SELECT ROUND(AVG(br.rating)::NUMERIC, 1)
            FROM public.business_reviews br
            WHERE br.business_id = OLD.business_id
        ), 0.0)
        WHERE bp.id = OLD.business_id;
    END IF;

    RETURN COALESCE(NEW, OLD);
END;
$$;

CREATE TRIGGER trg_auto_update_business_rating
    AFTER INSERT OR UPDATE OR DELETE ON public.business_reviews
    FOR EACH ROW
    EXECUTE FUNCTION public.auto_update_business_rating();

-- Trigger 3: Auto-Update Credit Balance
-- Automatically adds points to users.credit_balance on ledger insertion.
CREATE OR REPLACE FUNCTION public.auto_update_credit_balance()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
    UPDATE public.users
    SET credit_balance = credit_balance + NEW.points
    WHERE id = NEW.user_id;

    RETURN NEW;
END;
$$;

CREATE TRIGGER trg_auto_update_credit_balance
    AFTER INSERT ON public.credit_points_ledger
    FOR EACH ROW
    EXECUTE FUNCTION public.auto_update_credit_balance();

-- ============================================================================
-- ROW-LEVEL SECURITY (RLS)
-- ============================================================================

ALTER TABLE public.sanstha_info          ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.users                 ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.user_profiles         ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.family_and_ancestors  ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.business_profiles     ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.business_threads      ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.daily_scratch_offers  ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.user_scratched_cards  ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.business_reviews      ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.broadcasts_and_events ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.credit_points_ledger  ENABLE ROW LEVEL SECURITY;

-- 1. sanstha_info: Public read, ONLY super_admin can insert/update/delete
CREATE POLICY "sanstha_info_select_all"
    ON public.sanstha_info
    FOR SELECT
    USING (true);

CREATE POLICY "sanstha_info_insert_super_admin"
    ON public.sanstha_info
    FOR INSERT
    WITH CHECK (public.is_super_admin());

CREATE POLICY "sanstha_info_update_super_admin"
    ON public.sanstha_info
    FOR UPDATE
    USING (public.is_super_admin())
    WITH CHECK (public.is_super_admin());

CREATE POLICY "sanstha_info_delete_super_admin"
    ON public.sanstha_info
    FOR DELETE
    USING (public.is_super_admin());

-- 2. users: Users can read/edit own record; super_admin has full access
CREATE POLICY "users_select_own_or_admin"
    ON public.users
    FOR SELECT
    USING (auth.uid() = id OR public.is_super_admin());

CREATE POLICY "users_insert_own_or_admin"
    ON public.users
    FOR INSERT
    WITH CHECK (
        public.is_super_admin()
        OR (auth.uid() = id AND role IN ('member', 'business_user'))
    );

CREATE POLICY "users_update_own_or_admin"
    ON public.users
    FOR UPDATE
    USING (auth.uid() = id OR public.is_super_admin())
    WITH CHECK (
        public.is_super_admin()
        OR (auth.uid() = id AND role IN ('member', 'business_user'))
    );

CREATE POLICY "users_delete_super_admin"
    ON public.users
    FOR DELETE
    USING (public.is_super_admin());

-- 3. user_profiles: Authenticated members can view community directory; owners/admin can write
CREATE POLICY "user_profiles_select_authenticated"
    ON public.user_profiles
    FOR SELECT
    USING (auth.uid() IS NOT NULL OR public.is_super_admin());

CREATE POLICY "user_profiles_insert_own"
    ON public.user_profiles
    FOR INSERT
    WITH CHECK (auth.uid() = user_id OR public.is_super_admin());

CREATE POLICY "user_profiles_update_own"
    ON public.user_profiles
    FOR UPDATE
    USING (auth.uid() = user_id OR public.is_super_admin())
    WITH CHECK (auth.uid() = user_id OR public.is_super_admin());

CREATE POLICY "user_profiles_delete_own"
    ON public.user_profiles
    FOR DELETE
    USING (auth.uid() = user_id OR public.is_super_admin());

-- 4. family_and_ancestors: Creator, linked relative, or super_admin can view; creator/admin can modify
CREATE POLICY "family_ancestors_select_involved"
    ON public.family_and_ancestors
    FOR SELECT
    USING (
        auth.uid() = created_by_user_id
        OR auth.uid() = linked_user_id
        OR public.is_super_admin()
    );

CREATE POLICY "family_ancestors_insert_own"
    ON public.family_and_ancestors
    FOR INSERT
    WITH CHECK (auth.uid() = created_by_user_id OR public.is_super_admin());

CREATE POLICY "family_ancestors_update_own"
    ON public.family_and_ancestors
    FOR UPDATE
    USING (auth.uid() = created_by_user_id OR public.is_super_admin())
    WITH CHECK (auth.uid() = created_by_user_id OR public.is_super_admin());

CREATE POLICY "family_ancestors_delete_own"
    ON public.family_and_ancestors
    FOR DELETE
    USING (auth.uid() = created_by_user_id OR public.is_super_admin());

-- 5. business_profiles: Public read for directory; only owner or super_admin can modify
CREATE POLICY "business_profiles_select_all"
    ON public.business_profiles
    FOR SELECT
    USING (true);

CREATE POLICY "business_profiles_insert_own"
    ON public.business_profiles
    FOR INSERT
    WITH CHECK (auth.uid() = user_id OR public.is_super_admin());

CREATE POLICY "business_profiles_update_own"
    ON public.business_profiles
    FOR UPDATE
    USING (auth.uid() = user_id OR public.is_super_admin())
    WITH CHECK (auth.uid() = user_id OR public.is_super_admin());

CREATE POLICY "business_profiles_delete_own"
    ON public.business_profiles
    FOR DELETE
    USING (auth.uid() = user_id OR public.is_super_admin());

-- 6. business_threads: Public read; only owning business user or super_admin can modify
CREATE POLICY "business_threads_select_all"
    ON public.business_threads
    FOR SELECT
    USING (true);

CREATE POLICY "business_threads_insert_owner"
    ON public.business_threads
    FOR INSERT
    WITH CHECK (
        public.is_super_admin()
        OR EXISTS (
            SELECT 1
            FROM public.business_profiles bp
            WHERE bp.id = business_id
              AND bp.user_id = auth.uid()
        )
    );

CREATE POLICY "business_threads_update_owner"
    ON public.business_threads
    FOR UPDATE
    USING (
        public.is_super_admin()
        OR EXISTS (
            SELECT 1
            FROM public.business_profiles bp
            WHERE bp.id = business_id
              AND bp.user_id = auth.uid()
        )
    )
    WITH CHECK (
        public.is_super_admin()
        OR EXISTS (
            SELECT 1
            FROM public.business_profiles bp
            WHERE bp.id = business_id
              AND bp.user_id = auth.uid()
        )
    );

CREATE POLICY "business_threads_delete_owner"
    ON public.business_threads
    FOR DELETE
    USING (
        public.is_super_admin()
        OR EXISTS (
            SELECT 1
            FROM public.business_profiles bp
            WHERE bp.id = business_id
              AND bp.user_id = auth.uid()
        )
    );

-- 7. daily_scratch_offers: Public read; only owning business user or super_admin can modify
CREATE POLICY "daily_scratch_offers_select_all"
    ON public.daily_scratch_offers
    FOR SELECT
    USING (true);

CREATE POLICY "daily_scratch_offers_insert_owner"
    ON public.daily_scratch_offers
    FOR INSERT
    WITH CHECK (
        public.is_super_admin()
        OR EXISTS (
            SELECT 1
            FROM public.business_profiles bp
            WHERE bp.id = business_id
              AND bp.user_id = auth.uid()
        )
    );

CREATE POLICY "daily_scratch_offers_update_owner"
    ON public.daily_scratch_offers
    FOR UPDATE
    USING (
        public.is_super_admin()
        OR EXISTS (
            SELECT 1
            FROM public.business_profiles bp
            WHERE bp.id = business_id
              AND bp.user_id = auth.uid()
        )
    )
    WITH CHECK (
        public.is_super_admin()
        OR EXISTS (
            SELECT 1
            FROM public.business_profiles bp
            WHERE bp.id = business_id
              AND bp.user_id = auth.uid()
        )
    );

CREATE POLICY "daily_scratch_offers_delete_owner"
    ON public.daily_scratch_offers
    FOR DELETE
    USING (
        public.is_super_admin()
        OR EXISTS (
            SELECT 1
            FROM public.business_profiles bp
            WHERE bp.id = business_id
              AND bp.user_id = auth.uid()
        )
    );

-- 8. user_scratched_cards: Users can view/claim their own scratched cards
CREATE POLICY "user_scratched_cards_select_own"
    ON public.user_scratched_cards
    FOR SELECT
    USING (auth.uid() = user_id OR public.is_super_admin());

CREATE POLICY "user_scratched_cards_insert_own"
    ON public.user_scratched_cards
    FOR INSERT
    WITH CHECK (auth.uid() = user_id OR public.is_super_admin());

CREATE POLICY "user_scratched_cards_delete_super_admin"
    ON public.user_scratched_cards
    FOR DELETE
    USING (public.is_super_admin());

-- 9. business_reviews: Public read; reviewer creates/deletes own, reviewer or business owner can update (for owner_reply)
CREATE POLICY "business_reviews_select_all"
    ON public.business_reviews
    FOR SELECT
    USING (true);

CREATE POLICY "business_reviews_insert_own"
    ON public.business_reviews
    FOR INSERT
    WITH CHECK (auth.uid() = reviewer_user_id OR public.is_super_admin());

CREATE POLICY "business_reviews_update_reviewer_or_owner"
    ON public.business_reviews
    FOR UPDATE
    USING (
        auth.uid() = reviewer_user_id
        OR public.is_super_admin()
        OR EXISTS (
            SELECT 1
            FROM public.business_profiles bp
            WHERE bp.id = business_id
              AND bp.user_id = auth.uid()
        )
    )
    WITH CHECK (
        auth.uid() = reviewer_user_id
        OR public.is_super_admin()
        OR EXISTS (
            SELECT 1
            FROM public.business_profiles bp
            WHERE bp.id = business_id
              AND bp.user_id = auth.uid()
        )
    );

CREATE POLICY "business_reviews_delete_own"
    ON public.business_reviews
    FOR DELETE
    USING (auth.uid() = reviewer_user_id OR public.is_super_admin());

-- 10. broadcasts_and_events: Active items readable by everyone; ONLY super_admin can insert/update/delete
CREATE POLICY "broadcasts_select_active_or_admin"
    ON public.broadcasts_and_events
    FOR SELECT
    USING (is_active = true OR public.is_super_admin());

CREATE POLICY "broadcasts_insert_super_admin"
    ON public.broadcasts_and_events
    FOR INSERT
    WITH CHECK (public.is_super_admin());

CREATE POLICY "broadcasts_update_super_admin"
    ON public.broadcasts_and_events
    FOR UPDATE
    USING (public.is_super_admin())
    WITH CHECK (public.is_super_admin());

CREATE POLICY "broadcasts_delete_super_admin"
    ON public.broadcasts_and_events
    FOR DELETE
    USING (public.is_super_admin());

-- 11. credit_points_ledger: Users can view their own ledger; only super_admin/service_role writes
CREATE POLICY "credit_ledger_select_own"
    ON public.credit_points_ledger
    FOR SELECT
    USING (auth.uid() = user_id OR public.is_super_admin());

CREATE POLICY "credit_ledger_insert_super_admin"
    ON public.credit_points_ledger
    FOR INSERT
    WITH CHECK (public.is_super_admin());

CREATE POLICY "credit_ledger_update_super_admin"
    ON public.credit_points_ledger
    FOR UPDATE
    USING (public.is_super_admin())
    WITH CHECK (public.is_super_admin());

CREATE POLICY "credit_ledger_delete_super_admin"
    ON public.credit_points_ledger
    FOR DELETE
    USING (public.is_super_admin());
