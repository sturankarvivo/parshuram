-- ============================================================================
-- Jai Parshuram Brahmin Seva Sanstha, District Sangli
-- Seed Data for Local Testing, Frontend UI & AI Chatbot Verification
-- File: supabase/seed.sql
-- ============================================================================

BEGIN;

-- ============================================================================
-- 1. USERS (1 Super Admin + 5 Community Members with Multi-Level Referrals)
-- ============================================================================

INSERT INTO public.users (
    id,
    mobile_number,
    role,
    referral_code,
    referred_by_id,
    is_onboarded,
    terms_accepted_at
) VALUES
    -- Super Admin (Root of referral tree)
    (
        '11111111-1111-4111-8111-111111111101',
        '+919822001001',
        'super_admin',
        'JPBSS-ADMIN1',
        NULL,
        true,
        now() - INTERVAL '90 days'
    ),
    -- Level 1 Member (Business User - Doctor in Miraj)
    (
        '11111111-1111-4111-8111-111111111102',
        '+919822001002',
        'business_user',
        'JPBSS-MAK02',
        '11111111-1111-4111-8111-111111111101',
        true,
        now() - INTERVAL '60 days'
    ),
    -- Level 2 Member (Business User - CA in Sangli)
    (
        '11111111-1111-4111-8111-111111111103',
        '+919822001003',
        'business_user',
        'JPBSS-SNE03',
        '11111111-1111-4111-8111-111111111102',
        true,
        now() - INTERVAL '45 days'
    ),
    -- Level 2 Member (Member - Advocate in Tasgaon)
    (
        '11111111-1111-4111-8111-111111111104',
        '+919822001004',
        'member',
        'JPBSS-PRA04',
        '11111111-1111-4111-8111-111111111102',
        true,
        now() - INTERVAL '30 days'
    ),
    -- Level 3 Member (Business User - Agro/Catering in Islampur)
    (
        '11111111-1111-4111-8111-111111111105',
        '+919822001005',
        'business_user',
        'JPBSS-VIN05',
        '11111111-1111-4111-8111-111111111103',
        true,
        now() - INTERVAL '20 days'
    ),
    -- Level 3 Member (Member - Student/Youth in Vita)
    (
        '11111111-1111-4111-8111-111111111106',
        '+919822001006',
        'member',
        'JPBSS-ANA06',
        '11111111-1111-4111-8111-111111111104',
        true,
        now() - INTERVAL '10 days'
    );

-- ============================================================================
-- 2. SANSTHA INFO
-- ============================================================================

INSERT INTO public.sanstha_info (
    id,
    name,
    logo_url,
    about_text,
    updated_by
) VALUES (
    '00000000-0000-4000-8000-000000000001',
    'Jai Parshuram Brahmin Seva Sanstha, District Sangli',
    'https://cdn.jaiparshuramsangli.org/assets/sanstha-logo.png',
    'Jai Parshuram Brahmin Seva Sanstha, District Sangli is a registered community welfare and cultural organization uniting Brahmin families across Sangli, Miraj, Kupwad, Islampur (Walwa), Tasgaon, Vita (Khanapur), Jat, Atpadi, Palus, Kadegaon, and Shirala talukas. Our mission encompasses educational scholarships, Vedic sanskar preservation, blood donation & medical aid, business networking, and multi-generational family directory services.',
    '11111111-1111-4111-8111-111111111101'
);

-- ============================================================================
-- 3. USER PROFILES (Various Shakhas, Gotras, Blood Groups & Sangli Talukas)
-- ============================================================================

INSERT INTO public.user_profiles (
    user_id,
    full_name,
    birth_date,
    shakha,
    gotra,
    blood_group,
    taluka_city,
    photo_url,
    privacy_settings
) VALUES
    (
        '11111111-1111-4111-8111-111111111101',
        'Shri Shridhar Vaman Joshi',
        '1966-05-12',
        'Rigveda (Shakal)',
        'Kashyap',
        'O+',
        'Sangli',
        'https://cdn.jaiparshuramsangli.org/avatars/shridhar-joshi.jpg',
        '{"show_mobile": "public", "show_dob": "public"}'::jsonb
    ),
    (
        '11111111-1111-4111-8111-111111111102',
        'Dr. Makarand Madhav Kulkarni',
        '1979-02-19',
        'Shukla Yajurveda (Madhyandina)',
        'Bharadwaj',
        'A+',
        'Miraj',
        'https://cdn.jaiparshuramsangli.org/avatars/makarand-kulkarni.jpg',
        '{"show_mobile": "public", "show_dob": "relatives_only"}'::jsonb
    ),
    (
        '11111111-1111-4111-8111-111111111103',
        'CA Sneha Milind Deshpande',
        '1987-09-25',
        'Krishna Yajurveda (Taittiriya)',
        'Vashistha',
        'B+',
        'Sangli',
        'https://cdn.jaiparshuramsangli.org/avatars/sneha-deshpande.jpg',
        '{"show_mobile": "relatives_only", "show_dob": "public"}'::jsonb
    ),
    (
        '11111111-1111-4111-8111-111111111104',
        'Adv. Pramod Dattatray Patwardhan',
        '1977-11-08',
        'Rigveda (Shakal)',
        'Jamadagni',
        'AB+',
        'Tasgaon',
        'https://cdn.jaiparshuramsangli.org/avatars/pramod-patwardhan.jpg',
        '{"show_mobile": "relatives_only", "show_dob": "public"}'::jsonb
    ),
    (
        '11111111-1111-4111-8111-111111111105',
        'Vinayak Narayan Gokhale',
        '1984-07-03',
        'Samaveda (Kauthuma)',
        'Gargya',
        'O-',
        'Islampur (Walwa)',
        'https://cdn.jaiparshuramsangli.org/avatars/vinayak-gokhale.jpg',
        '{"show_mobile": "public", "show_dob": "public"}'::jsonb
    ),
    (
        '11111111-1111-4111-8111-111111111106',
        'Ananya Pramod Patwardhan',
        '2004-04-21',
        'Rigveda (Shakal)',
        'Jamadagni',
        'B+',
        'Vita (Khanapur)',
        'https://cdn.jaiparshuramsangli.org/avatars/ananya-patwardhan.jpg',
        '{"show_mobile": "relatives_only", "show_dob": "relatives_only"}'::jsonb
    );

-- ============================================================================
-- 4. MULTI-GENERATION FAMILY TREE (3 Generations for Adv. Pramod Patwardhan)
-- ============================================================================

INSERT INTO public.family_and_ancestors (
    created_by_user_id,
    linked_user_id,
    relative_name,
    relation_type,
    mobile_number,
    birth_date,
    is_alive,
    invite_status
) VALUES
    -- Generation 1: Grandparents (Ancestors)
    (
        '11111111-1111-4111-8111-111111111104',
        NULL,
        'Late Keshav Ganesh Patwardhan',
        'Paternal Grandfather',
        NULL,
        '1930-08-14',
        false,
        'not_applicable'
    ),
    (
        '11111111-1111-4111-8111-111111111104',
        NULL,
        'Late Indumati Keshav Patwardhan',
        'Paternal Grandmother',
        NULL,
        '1935-03-22',
        false,
        'not_applicable'
    ),
    -- Generation 2: Parents & Spouse (Invited / Pending Signup)
    (
        '11111111-1111-4111-8111-111111111104',
        NULL,
        'Dattatray Keshav Patwardhan',
        'Father',
        '+919822009001',
        '1952-11-05',
        true,
        'link_sent'
    ),
    (
        '11111111-1111-4111-8111-111111111104',
        NULL,
        'Vasundhara Dattatray Patwardhan',
        'Mother',
        '+919822009002',
        '1957-06-18',
        true,
        'link_sent'
    ),
    (
        '11111111-1111-4111-8111-111111111104',
        NULL,
        'Medha Pramod Patwardhan',
        'Spouse',
        '+919822009003',
        '1981-09-10',
        true,
        'link_sent'
    ),
    -- Generation 3: Children (Daughter already joined, Son minor)
    (
        '11111111-1111-4111-8111-111111111104',
        '11111111-1111-4111-8111-111111111106',
        'Ananya Pramod Patwardhan',
        'Daughter',
        '+919822001006',
        '2004-04-21',
        true,
        'joined'
    ),
    (
        '11111111-1111-4111-8111-111111111104',
        NULL,
        'Atharva Pramod Patwardhan',
        'Son',
        NULL,
        '2009-12-03',
        true,
        'not_applicable'
    );

-- ============================================================================
-- 5. BUSINESS PROFILES (3 Businesses in Miraj, Sangli & Islampur)
-- ============================================================================

INSERT INTO public.business_profiles (
    id,
    user_id,
    category,
    business_name,
    description,
    business_phone,
    address
) VALUES
    (
        '22222222-2222-4222-8222-222222222201',
        '11111111-1111-4111-8111-111111111102',
        'doctor',
        'Parshuram Ayurved & Panchakarma Clinic',
        'Authentic Ayurvedic consultation, Nadi Parikshan, and classical Panchakarma therapies in Miraj. Special discount for Sanstha members.',
        '+912332221100',
        'Station Road, Near Mission Hospital, Miraj, Dist. Sangli 416410'
    ),
    (
        '22222222-2222-4222-8222-222222222202',
        '11111111-1111-4111-8111-111111111103',
        'ca',
        'Deshpande & Associates Chartered Accountants',
        'Tax planning, GST compliance, statutory audits, MSME loan project reports, and trust/NGO 12A-80G filings across Sangli district.',
        '+912332374455',
        '2nd Floor, Maruti Road, Rajwada Chowk, Sangli 416416'
    ),
    (
        '22222222-2222-4222-8222-222222222203',
        '11111111-1111-4111-8111-111111111105',
        'business',
        'Sahyadri A2 Gir Ghee & Satvik Catering',
        'Pure Bilona A2 Gir cow ghee, homemade festive faral, and traditional Brahmin satvik catering for Upanayan, Vivah, and Shraddha.',
        '+912342228899',
        'Main Bazaar Peth, Near Ganpati Mandir, Islampur, Tal. Walwa, Dist. Sangli 415409'
    );

-- ============================================================================
-- 6. BUSINESS THREADS (Advertisements & Requirements)
-- ============================================================================

INSERT INTO public.business_threads (
    business_id,
    thread_type,
    title,
    content
) VALUES
    (
        '22222222-2222-4222-8222-222222222201',
        'advertisement',
        'Monsoon & Winter Immunity Panchakarma Camp in Miraj',
        'Special 7-day Basti & Nasya wellness packages available for senior citizens of Jai Parshuram Sanstha with 20% concession.'
    ),
    (
        '22222222-2222-4222-8222-222222222202',
        'requirement',
        'Looking for Articled Clerks & B.Com Freshers in Sangli',
        'Seeking 2 sincere commerce graduates or CA Intermediate students from Sangli-Miraj-Kupwad for GST and Audit articleship.'
    ),
    (
        '22222222-2222-4222-8222-222222222203',
        'advertisement',
        'Fresh Batch of Bilona A2 Gir Cow Ghee Ready',
        'Direct delivery available across Sangli, Miraj, Tasgaon, and Islampur every Wednesday and Saturday. Pure lab-tested quality.'
    );

-- ============================================================================
-- 7. DAILY SCRATCH OFFERS & SAMPLE CLAIMED CARDS
-- ============================================================================

INSERT INTO public.daily_scratch_offers (
    id,
    business_id,
    offer_title,
    promo_code,
    reward_points,
    valid_date
) VALUES
    (
        '33333333-3333-4333-8333-333333333301',
        '22222222-2222-4222-8222-222222222201',
        'Free Nadi Parikshan + 15% Off Panchakarma Therapy',
        'PARSHURAM-AYU15',
        15,
        CURRENT_DATE
    ),
    (
        '33333333-3333-4333-8333-333333333302',
        '22222222-2222-4222-8222-222222222202',
        'Complimentary ITR & MSME Consultation Session',
        'SANGLI-CA25',
        20,
        CURRENT_DATE
    ),
    (
        '33333333-3333-4333-8333-333333333303',
        '22222222-2222-4222-8222-222222222203',
        'Flat Rs. 150 Off on 1 Litre A2 Gir Cow Ghee',
        'SAHYADRI-GHEE150',
        10,
        CURRENT_DATE
    );

INSERT INTO public.user_scratched_cards (
    user_id,
    offer_id
) VALUES
    (
        '11111111-1111-4111-8111-111111111104',
        '33333333-3333-4333-8333-333333333301'
    );

-- ============================================================================
-- 8. BUSINESS REVIEWS (Trigger auto-computes business_profiles.average_rating)
-- ============================================================================

INSERT INTO public.business_reviews (
    business_id,
    reviewer_user_id,
    rating,
    review_text,
    owner_reply
) VALUES
    (
        '22222222-2222-4222-8222-222222222201',
        '11111111-1111-4111-8111-111111111104',
        5,
        'Dr. Kulkarni treated my father''s joint pain with great care and genuine Ayurvedic medicines.',
        'Thank you Adv. Patwardhan ji! Wishing your father continued good health.'
    ),
    (
        '22222222-2222-4222-8222-222222222201',
        '11111111-1111-4111-8111-111111111103',
        4,
        'Very clean Panchakarma center near Miraj station with knowledgeable staff.',
        NULL
    ),
    (
        '22222222-2222-4222-8222-222222222202',
        '11111111-1111-4111-8111-111111111105',
        5,
        'Sneha madam guided us smoothly through GST registration and FSSAI compliance.',
        'Glad to support Sahyadri Catering! Always happy to assist community entrepreneurs.'
    ),
    (
        '22222222-2222-4222-8222-222222222203',
        '11111111-1111-4111-8111-111111111101',
        5,
        'Ordered catering for 250 guests at our Sangli event. Authentic Brahmin taste and pure ghee.',
        'Dhanyawad Shridhar Kaka! It was an honor to serve the Sanstha gathering.'
    );

-- ============================================================================
-- 9. BROADCASTS & EVENTS (News Flashes, Alerts, Community Events)
-- ============================================================================

INSERT INTO public.broadcasts_and_events (
    type,
    title,
    description,
    event_date,
    location,
    is_active
) VALUES
    (
        'news_flash',
        'Samuhik Upanayan Sanskar Registrations Open',
        'Jai Parshuram Brahmin Seva Sanstha invites applications from Sangli district families for the upcoming Samuhik Upanayan Sanskar ceremony. Financial assistance available for deserving families.',
        now() + INTERVAL '21 days',
        'Shri Ganpati Panchayatan Mandir Sabhamandap, Sangli',
        true
    ),
    (
        'alert',
        'Urgent Blood Requirement: O- Negative at Miraj',
        'Urgent requirement of 2 units of O- Negative blood at Wanless Mission Hospital, Miraj. Donors from Miraj/Sangli please contact Dr. Makarand Kulkarni or Sanstha helpline immediately.',
        now() + INTERVAL '1 day',
        'Wanless Mission Hospital, Miraj',
        true
    ),
    (
        'event',
        'Sangli District Brahmin Vyapar & Udyog Melava 2026',
        'Annual business networking conclave for entrepreneurs, doctors, lawyers, CAs, farmers, and young startups across all 10 talukas of Sangli district.',
        now() + INTERVAL '14 days',
        'Shantiniketan Cultural Hall, Vishrambag, Sangli',
        true
    ),
    (
        'event',
        'Vidyarthi Gun Gaurav & Scholarship Distribution',
        'Felicitation of 10th, 12th, and graduate merit students along with annual Sanstha educational scholarship disbursement.',
        now() + INTERVAL '35 days',
        'Bhave Natya Mandir, Sangli',
        true
    );

-- ============================================================================
-- 10. CREDIT POINTS LEDGER (Trigger auto-updates users.credit_balance)
-- ============================================================================

INSERT INTO public.credit_points_ledger (
    user_id,
    points,
    source_type,
    description
) VALUES
    (
        '11111111-1111-4111-8111-111111111101',
        100,
        'sanstha_reward',
        'Founding Super Admin onboarding reward'
    ),
    (
        '11111111-1111-4111-8111-111111111102',
        50,
        'referral_bonus',
        'Referred CA Sneha Deshpande and Adv. Pramod Patwardhan'
    ),
    (
        '11111111-1111-4111-8111-111111111103',
        10,
        'daily_login',
        'Daily community app check-in bonus'
    ),
    (
        '11111111-1111-4111-8111-111111111104',
        15,
        'scratch_offer',
        'Scratched Parshuram Ayurved & Panchakarma Clinic daily offer'
    ),
    (
        '11111111-1111-4111-8111-111111111104',
        25,
        'referral_bonus',
        'Family member Ananya Patwardhan joined via referral'
    ),
    (
        '11111111-1111-4111-8111-111111111106',
        20,
        'sanstha_reward',
        'Youth wing welcome bonus'
    );

COMMIT;
