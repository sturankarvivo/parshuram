import { INITIAL_SCHEMA_STORE, type LocalSchemaStore } from '@/data/seedPreviewData';
import { isSupabaseConfigured, supabase } from '@/lib/supabase';
import type {
  BroadcastAndEvent,
  BroadcastType,
  BusinessCategory,
  BusinessProfile,
  BusinessReview,
  BusinessThread,
  BusinessThreadType,
  CreditPointsLedgerEntry,
  CreditSourceType,
  DailyScratchOffer,
  DbUser,
  FamilyAndAncestor,
  PrivacySettings,
  ReferralCounts,
  SansthaInfo,
  UserProfile,
  UserRole,
  UserScratchedCard,
} from '@/types/database';

const STORE_KEY = 'jpbss-sangli-schema-v1';

export interface CommunityBootstrap {
  mode: 'supabase' | 'local_preview';
  sansthaInfo: SansthaInfo | null;
  currentUser: DbUser | null;
  currentProfile: UserProfile | null;
  directoryProfiles: UserProfile[];
  familyAndAncestors: FamilyAndAncestor[];
  businessProfiles: BusinessProfile[];
  businessThreads: BusinessThread[];
  dailyScratchOffers: DailyScratchOffer[];
  userScratchedCards: UserScratchedCard[];
  businessReviews: BusinessReview[];
  broadcastsAndEvents: BroadcastAndEvent[];
  creditLedger: CreditPointsLedgerEntry[];
  referralCounts: ReferralCounts;
  demoUsers: { user: DbUser; profile: UserProfile | null }[];
}

function readLocalStore(): LocalSchemaStore {
  try {
    const raw = localStorage.getItem(STORE_KEY);
    if (!raw) return structuredClone(INITIAL_SCHEMA_STORE);
    return JSON.parse(raw) as LocalSchemaStore;
  } catch {
    return structuredClone(INITIAL_SCHEMA_STORE);
  }
}

function writeLocalStore(store: LocalSchemaStore): void {
  try {
    localStorage.setItem(STORE_KEY, JSON.stringify(store));
  } catch {
    // Ignore storage quota / privacy mode errors
  }
}

function makeUuid(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, c => {
    const r = (Math.random() * 16) | 0;
    const v = c === 'x' ? r : (r & 0x3) | 0x8;
    return v.toString(16);
  });
}

function generateReferralCode(seedText: string): string {
  const prefix = seedText.replace(/[^A-Za-z0-9]/g, '').toUpperCase().slice(0, 4) || 'MEMB';
  const suffix = Math.random().toString(36).slice(2, 6).toUpperCase();
  return `JPBSS-${prefix}${suffix}`;
}

export function normalizeIndianMobile(raw: string): string {
  const digits = raw.replace(/\D/g, '');
  if (digits.length === 10) return `+91${digits}`;
  if (digits.length === 12 && digits.startsWith('91')) return `+${digits}`;
  return raw.startsWith('+') ? raw : `+${digits}`;
}

function recalculateBusinessRatingLocal(store: LocalSchemaStore, businessId: string): void {
  const matching = store.businessReviews.filter(r => r.business_id === businessId);
  const avg =
    matching.length === 0
      ? 0
      : Math.round((matching.reduce((s, r) => s + r.rating, 0) / matching.length) * 10) / 10;
  store.businessProfiles = store.businessProfiles.map(bp =>
    bp.id === businessId ? { ...bp, average_rating: avg } : bp
  );
}

function appendCreditLedgerLocal(
  store: LocalSchemaStore,
  userId: string,
  points: number,
  sourceType: CreditSourceType,
  description: string
): void {
  const entry: CreditPointsLedgerEntry = {
    id: makeUuid(),
    user_id: userId,
    points,
    source_type: sourceType,
    description,
    created_at: new Date().toISOString(),
  };
  store.creditPointsLedger = [entry, ...store.creditPointsLedger];
  store.users = store.users.map(u =>
    u.id === userId ? { ...u, credit_balance: u.credit_balance + points } : u
  );
}

function autoLinkRelativesLocal(store: LocalSchemaStore, newUser: DbUser): void {
  store.familyAndAncestors = store.familyAndAncestors.map(rel =>
    rel.mobile_number === newUser.mobile_number
      ? { ...rel, linked_user_id: newUser.id, invite_status: 'joined' }
      : rel
  );
}

function buildLocalBootstrap(store: LocalSchemaStore): CommunityBootstrap {
  const currentUser = store.users.find(u => u.id === store.activeUserId) ?? null;
  const currentProfile = currentUser
    ? store.userProfiles.find(p => p.user_id === currentUser.id) ?? null
    : null;
  const level1Ids = new Set(
    currentUser ? store.users.filter(u => u.referred_by_id === currentUser.id).map(u => u.id) : []
  );
  const level2Count = currentUser
    ? store.users.filter(u => u.referred_by_id && level1Ids.has(u.referred_by_id)).length
    : 0;

  return {
    mode: 'local_preview',
    sansthaInfo: store.sansthaInfo,
    currentUser,
    currentProfile,
    directoryProfiles: store.userProfiles,
    familyAndAncestors: currentUser
      ? store.familyAndAncestors.filter(
          f => f.created_by_user_id === currentUser.id || f.linked_user_id === currentUser.id
        )
      : [],
    businessProfiles: store.businessProfiles,
    businessThreads: [...store.businessThreads].sort((a, b) =>
      b.created_at.localeCompare(a.created_at)
    ),
    dailyScratchOffers: store.dailyScratchOffers,
    userScratchedCards: currentUser
      ? store.userScratchedCards.filter(c => c.user_id === currentUser.id)
      : [],
    businessReviews: [...store.businessReviews].sort((a, b) =>
      b.created_at.localeCompare(a.created_at)
    ),
    broadcastsAndEvents: store.broadcastsAndEvents.filter(
      b => b.is_active || currentUser?.role === 'super_admin'
    ),
    creditLedger: currentUser
      ? store.creditPointsLedger
          .filter(l => l.user_id === currentUser.id)
          .sort((a, b) => b.created_at.localeCompare(a.created_at))
      : [],
    referralCounts: {
      level1_count: level1Ids.size,
      level2_count: level2Count,
    },
    demoUsers: store.users.map(u => ({
      user: u,
      profile: store.userProfiles.find(p => p.user_id === u.id) ?? null,
    })),
  };
}

export async function loadCommunityBootstrap(): Promise<CommunityBootstrap> {
  if (!isSupabaseConfigured || !supabase) {
    return buildLocalBootstrap(readLocalStore());
  }

  const { data: sessionData } = await supabase.auth.getSession();
  const authUser = sessionData.session?.user ?? null;

  const [
    sansthaRes,
    businessRes,
    threadsRes,
    offersRes,
    reviewsRes,
    broadcastsRes,
  ] = await Promise.all([
    supabase.from('sanstha_info').select('*').limit(1).maybeSingle(),
    supabase.from('business_profiles').select('*').order('average_rating', { ascending: false }),
    supabase
      .from('business_threads')
      .select('*, business_profiles(business_name, category)')
      .order('created_at', { ascending: false }),
    supabase
      .from('daily_scratch_offers')
      .select('*, business_profiles(business_name, category)')
      .order('valid_date', { ascending: false }),
    supabase.from('business_reviews').select('*').order('created_at', { ascending: false }),
    supabase.from('broadcasts_and_events').select('*').order('event_date', { ascending: true }),
  ]);

  let currentUser: DbUser | null = null;
  let currentProfile: UserProfile | null = null;
  let directoryProfiles: UserProfile[] = [];
  let familyAndAncestors: FamilyAndAncestor[] = [];
  let userScratchedCards: UserScratchedCard[] = [];
  let creditLedger: CreditPointsLedgerEntry[] = [];
  let referralCounts: ReferralCounts = { level1_count: 0, level2_count: 0 };

  if (authUser) {
    const [userRes, myProfileRes, dirRes, familyRes, scratchedRes, ledgerRes, refRes] =
      await Promise.all([
        supabase.from('users').select('*').eq('id', authUser.id).maybeSingle(),
        supabase.from('user_profiles').select('*').eq('user_id', authUser.id).maybeSingle(),
        supabase.from('user_profiles').select('*').order('full_name', { ascending: true }),
        supabase
          .from('family_and_ancestors')
          .select('*')
          .or(`created_by_user_id.eq.${authUser.id},linked_user_id.eq.${authUser.id}`),
        supabase.from('user_scratched_cards').select('*').eq('user_id', authUser.id),
        supabase
          .from('credit_points_ledger')
          .select('*')
          .eq('user_id', authUser.id)
          .order('created_at', { ascending: false }),
        supabase.rpc('get_my_referral_counts'),
      ]);

    currentUser = (userRes.data as DbUser | null) ?? null;
    currentProfile = (myProfileRes.data as UserProfile | null) ?? null;
    directoryProfiles = (dirRes.data as UserProfile[] | null) ?? [];
    familyAndAncestors = (familyRes.data as FamilyAndAncestor[] | null) ?? [];
    userScratchedCards = (scratchedRes.data as UserScratchedCard[] | null) ?? [];
    creditLedger = (ledgerRes.data as CreditPointsLedgerEntry[] | null) ?? [];
    if (refRes.data && typeof refRes.data === 'object') {
      referralCounts = refRes.data as ReferralCounts;
    }
  }

  return {
    mode: 'supabase',
    sansthaInfo: (sansthaRes.data as SansthaInfo | null) ?? null,
    currentUser,
    currentProfile,
    directoryProfiles,
    familyAndAncestors,
    businessProfiles: (businessRes.data as BusinessProfile[] | null) ?? [],
    businessThreads: (threadsRes.data as BusinessThread[] | null) ?? [],
    dailyScratchOffers: (offersRes.data as DailyScratchOffer[] | null) ?? [],
    userScratchedCards,
    businessReviews: (reviewsRes.data as BusinessReview[] | null) ?? [],
    broadcastsAndEvents: (broadcastsRes.data as BroadcastAndEvent[] | null) ?? [],
    creditLedger,
    referralCounts,
    demoUsers: [],
  };
}

export async function switchLocalDemoUser(userId: string): Promise<void> {
  const store = readLocalStore();
  store.activeUserId = userId;
  writeLocalStore(store);
}

export async function sendMobileOtp(mobile: string): Promise<void> {
  const normalized = normalizeIndianMobile(mobile);
  if (!isSupabaseConfigured || !supabase) return;
  const { error } = await supabase.auth.signInWithOtp({ phone: normalized });
  if (error) throw error;
}

export async function verifyMobileOtp(
  mobile: string,
  otpCode: string,
  referralInput?: string
): Promise<DbUser | null> {
  const normalized = normalizeIndianMobile(mobile);

  if (!isSupabaseConfigured || !supabase) {
    const store = readLocalStore();
    let user = store.users.find(u => u.mobile_number === normalized);
    if (!user) {
      const referrer = referralInput
        ? store.users.find(
            u =>
              u.referral_code.toUpperCase() === referralInput.trim().toUpperCase() ||
              u.mobile_number === normalizeIndianMobile(referralInput)
          )
        : undefined;

      user = {
        id: makeUuid(),
        mobile_number: normalized,
        role: 'member',
        referral_code: generateReferralCode(normalized.slice(-4)),
        referred_by_id: referrer?.id ?? null,
        is_onboarded: true,
        terms_accepted_at: new Date().toISOString(),
        credit_balance: 0,
        created_at: new Date().toISOString(),
      };
      store.users = [...store.users, user];
      store.userProfiles = [
        ...store.userProfiles,
        {
          id: makeUuid(),
          user_id: user.id,
          full_name: 'New Sangli Member',
          birth_date: null,
          shakha: 'Rigveda (Shakal)',
          gotra: 'Kashyap',
          blood_group: 'O+',
          taluka_city: 'Sangli',
          photo_url: null,
          privacy_settings: { show_mobile: 'relatives_only', show_dob: 'public' },
        },
      ];
      autoLinkRelativesLocal(store, user);
      appendCreditLedgerLocal(store, user.id, 100, 'sanstha_reward', 'Welcome community reward');
      if (referrer) {
        appendCreditLedgerLocal(
          store,
          referrer.id,
          25,
          'referral_bonus',
          'Community member joined via your referral'
        );
      }
    }
    store.activeUserId = user.id;
    writeLocalStore(store);
    return user;
  }

  const { data, error } = await supabase.auth.verifyOtp({
    phone: normalized,
    token: otpCode,
    type: 'sms',
  });
  if (error) throw error;
  const authUser = data.user;
  if (!authUser) return null;

  const { data: existing } = await supabase
    .from('users')
    .select('*')
    .eq('id', authUser.id)
    .maybeSingle();

  if (!existing) {
    const newUserPayload = {
      id: authUser.id,
      mobile_number: normalized,
      role: 'member' as UserRole,
      referral_code: generateReferralCode(normalized.slice(-4)),
      is_onboarded: true,
      terms_accepted_at: new Date().toISOString(),
    };
    const { error: insertErr } = await supabase.from('users').insert(newUserPayload);
    if (insertErr) throw insertErr;

    await supabase.from('user_profiles').insert({
      user_id: authUser.id,
      full_name: 'Sangli Community Member',
      taluka_city: 'Sangli',
    });

    if (referralInput?.trim()) {
      await supabase.rpc('apply_referral_code', { p_code_or_mobile: referralInput.trim() });
    }
  }

  const { data: finalUser } = await supabase
    .from('users')
    .select('*')
    .eq('id', authUser.id)
    .maybeSingle();
  return (finalUser as DbUser | null) ?? null;
}

export async function signOutSession(): Promise<void> {
  if (isSupabaseConfigured && supabase) {
    await supabase.auth.signOut();
  }
}

export async function completeOnboarding(
  userId: string,
  referralInput?: string
): Promise<void> {
  if (!isSupabaseConfigured || !supabase) {
    const store = readLocalStore();
    const referrer = referralInput
      ? store.users.find(
          u =>
            u.id !== userId &&
            (u.referral_code.toUpperCase() === referralInput.trim().toUpperCase() ||
              u.mobile_number === normalizeIndianMobile(referralInput))
        )
      : undefined;
    store.users = store.users.map(u =>
      u.id === userId
        ? {
            ...u,
            is_onboarded: true,
            terms_accepted_at: u.terms_accepted_at ?? new Date().toISOString(),
            referred_by_id: u.referred_by_id ?? referrer?.id ?? null,
          }
        : u
    );
    if (referrer) {
      appendCreditLedgerLocal(
        store,
        referrer.id,
        25,
        'referral_bonus',
        'Community member joined via your referral'
      );
    }
    writeLocalStore(store);
    return;
  }

  const { error } = await supabase
    .from('users')
    .update({
      is_onboarded: true,
      terms_accepted_at: new Date().toISOString(),
    })
    .eq('id', userId);
  if (error) throw error;

  if (referralInput?.trim()) {
    await supabase.rpc('apply_referral_code', { p_code_or_mobile: referralInput.trim() });
  }
}

export async function saveUserProfileAndMobile(params: {
  userId: string;
  mobileNumber: string;
  fullName: string;
  birthDate: string | null;
  shakha: string | null;
  gotra: string | null;
  bloodGroup: string | null;
  talukaCity: string | null;
  photoUrl: string | null;
  privacySettings: PrivacySettings;
}): Promise<void> {
  const normalizedPhone = normalizeIndianMobile(params.mobileNumber);

  if (!isSupabaseConfigured || !supabase) {
    const store = readLocalStore();
    store.users = store.users.map(u =>
      u.id === params.userId ? { ...u, mobile_number: normalizedPhone } : u
    );
    const exists = store.userProfiles.some(p => p.user_id === params.userId);
    const nextProfile: UserProfile = {
      id:
        store.userProfiles.find(p => p.user_id === params.userId)?.id ?? makeUuid(),
      user_id: params.userId,
      full_name: params.fullName,
      birth_date: params.birthDate || null,
      shakha: params.shakha || null,
      gotra: params.gotra || null,
      blood_group: params.bloodGroup || null,
      taluka_city: params.talukaCity || null,
      photo_url: params.photoUrl,
      privacy_settings: params.privacySettings,
    };
    store.userProfiles = exists
      ? store.userProfiles.map(p => (p.user_id === params.userId ? nextProfile : p))
      : [...store.userProfiles, nextProfile];
    writeLocalStore(store);
    return;
  }

  const { error: userErr } = await supabase
    .from('users')
    .update({ mobile_number: normalizedPhone })
    .eq('id', params.userId);
  if (userErr) throw userErr;

  const { error: profErr } = await supabase.from('user_profiles').upsert(
    {
      user_id: params.userId,
      full_name: params.fullName,
      birth_date: params.birthDate || null,
      shakha: params.shakha || null,
      gotra: params.gotra || null,
      blood_group: params.bloodGroup || null,
      taluka_city: params.talukaCity || null,
      photo_url: params.photoUrl,
      privacy_settings: params.privacySettings,
    },
    { onConflict: 'user_id' }
  );
  if (profErr) throw profErr;
}

export async function upsertOwnBusinessProfile(params: {
  userId: string;
  category: BusinessCategory;
  businessName: string;
  description: string;
  businessPhone: string;
  address: string;
}): Promise<void> {
  if (!isSupabaseConfigured || !supabase) {
    const store = readLocalStore();
    store.users = store.users.map(u =>
      u.id === params.userId && u.role === 'member' ? { ...u, role: 'business_user' } : u
    );
    const existing = store.businessProfiles.find(b => b.user_id === params.userId);
    const next: BusinessProfile = {
      id: existing?.id ?? makeUuid(),
      user_id: params.userId,
      category: params.category,
      business_name: params.businessName,
      description: params.description || null,
      business_phone: params.businessPhone || null,
      address: params.address || null,
      average_rating: existing?.average_rating ?? 0,
    };
    store.businessProfiles = existing
      ? store.businessProfiles.map(b => (b.user_id === params.userId ? next : b))
      : [...store.businessProfiles, next];
    writeLocalStore(store);
    return;
  }

  const { error: roleErr } = await supabase
    .from('users')
    .update({ role: 'business_user' })
    .eq('id', params.userId)
    .eq('role', 'member');
  if (roleErr) throw roleErr;

  const { error } = await supabase.from('business_profiles').upsert(
    {
      user_id: params.userId,
      category: params.category,
      business_name: params.businessName,
      description: params.description || null,
      business_phone: params.businessPhone || null,
      address: params.address || null,
    },
    { onConflict: 'user_id' }
  );
  if (error) throw error;
}

export async function addFamilyRelative(params: {
  createdByUserId: string;
  relativeName: string;
  relationType: string;
  mobileNumber: string;
  birthDate: string;
  isAlive: boolean;
}): Promise<void> {
  const cleanPhone = params.mobileNumber.trim()
    ? normalizeIndianMobile(params.mobileNumber)
    : null;

  if (!isSupabaseConfigured || !supabase) {
    const store = readLocalStore();
    const matchedUser = cleanPhone
      ? store.users.find(u => u.mobile_number === cleanPhone)
      : undefined;
    const row: FamilyAndAncestor = {
      id: makeUuid(),
      created_by_user_id: params.createdByUserId,
      linked_user_id: matchedUser?.id ?? null,
      relative_name: params.relativeName,
      relation_type: params.relationType,
      mobile_number: cleanPhone,
      birth_date: params.birthDate || null,
      is_alive: params.isAlive,
      invite_status: matchedUser ? 'joined' : cleanPhone ? 'link_sent' : 'not_applicable',
    };
    store.familyAndAncestors = [...store.familyAndAncestors, row];
    writeLocalStore(store);
    return;
  }

  const { error } = await supabase.from('family_and_ancestors').insert({
    created_by_user_id: params.createdByUserId,
    relative_name: params.relativeName,
    relation_type: params.relationType,
    mobile_number: cleanPhone,
    birth_date: params.birthDate || null,
    is_alive: params.isAlive,
    invite_status: cleanPhone ? 'link_sent' : 'not_applicable',
  });
  if (error) throw error;
}

export async function updateFamilyRelative(params: {
  id: string;
  relativeName: string;
  relationType: string;
  mobileNumber: string;
  birthDate: string;
  isAlive: boolean;
}): Promise<void> {
  const cleanPhone = params.mobileNumber.trim()
    ? normalizeIndianMobile(params.mobileNumber)
    : null;

  if (!isSupabaseConfigured || !supabase) {
    const store = readLocalStore();
    const matchedUser = cleanPhone
      ? store.users.find(u => u.mobile_number === cleanPhone)
      : undefined;
    store.familyAndAncestors = store.familyAndAncestors.map(rel =>
      rel.id === params.id
        ? {
            ...rel,
            relative_name: params.relativeName,
            relation_type: params.relationType,
            mobile_number: cleanPhone,
            birth_date: params.birthDate || null,
            is_alive: params.isAlive,
            linked_user_id: matchedUser?.id ?? (cleanPhone ? rel.linked_user_id : null),
            invite_status: matchedUser
              ? 'joined'
              : cleanPhone
                ? 'link_sent'
                : 'not_applicable',
          }
        : rel
    );
    writeLocalStore(store);
    return;
  }

  const { error } = await supabase
    .from('family_and_ancestors')
    .update({
      relative_name: params.relativeName,
      relation_type: params.relationType,
      mobile_number: cleanPhone,
      birth_date: params.birthDate || null,
      is_alive: params.isAlive,
      invite_status: cleanPhone ? 'link_sent' : 'not_applicable',
    })
    .eq('id', params.id);
  if (error) throw error;
}

export async function deleteFamilyRelative(id: string): Promise<void> {
  if (!isSupabaseConfigured || !supabase) {
    const store = readLocalStore();
    store.familyAndAncestors = store.familyAndAncestors.filter(rel => rel.id !== id);
    writeLocalStore(store);
    return;
  }

  const { error } = await supabase.from('family_and_ancestors').delete().eq('id', id);
  if (error) throw error;
}

export async function publishBusinessThread(params: {
  businessId: string;
  threadType: BusinessThreadType;
  title: string;
  content: string;
}): Promise<void> {
  if (!isSupabaseConfigured || !supabase) {
    const store = readLocalStore();
    const bp = store.businessProfiles.find(b => b.id === params.businessId);
    const thread: BusinessThread = {
      id: makeUuid(),
      business_id: params.businessId,
      thread_type: params.threadType,
      title: params.title,
      content: params.content,
      created_at: new Date().toISOString(),
      business_profiles: bp ? { business_name: bp.business_name, category: bp.category } : null,
    };
    store.businessThreads = [thread, ...store.businessThreads];
    writeLocalStore(store);
    return;
  }

  const { error } = await supabase.from('business_threads').insert({
    business_id: params.businessId,
    thread_type: params.threadType,
    title: params.title,
    content: params.content,
  });
  if (error) throw error;
}

export async function createScratchOffer(params: {
  businessId: string;
  offerTitle: string;
  promoCode: string;
  rewardPoints: number;
  validDate: string;
}): Promise<void> {
  if (!isSupabaseConfigured || !supabase) {
    const store = readLocalStore();
    const bp = store.businessProfiles.find(b => b.id === params.businessId);
    store.dailyScratchOffers = [
      {
        id: makeUuid(),
        business_id: params.businessId,
        offer_title: params.offerTitle,
        promo_code: params.promoCode.toUpperCase(),
        reward_points: params.rewardPoints,
        valid_date: params.validDate,
        business_profiles: bp ? { business_name: bp.business_name, category: bp.category } : null,
      },
      ...store.dailyScratchOffers,
    ];
    writeLocalStore(store);
    return;
  }

  const { error } = await supabase.from('daily_scratch_offers').insert({
    business_id: params.businessId,
    offer_title: params.offerTitle,
    promo_code: params.promoCode.toUpperCase(),
    reward_points: params.rewardPoints,
    valid_date: params.validDate,
  });
  if (error) throw error;
}

export async function claimScratchCardOffer(
  userId: string,
  offer: DailyScratchOffer
): Promise<{ claimedNow: boolean; rewardPoints: number }> {
  if (!isSupabaseConfigured || !supabase) {
    const store = readLocalStore();
    const already = store.userScratchedCards.some(
      c => c.user_id === userId && c.offer_id === offer.id
    );
    if (already) return { claimedNow: false, rewardPoints: 0 };
    store.userScratchedCards = [
      ...store.userScratchedCards,
      {
        id: makeUuid(),
        user_id: userId,
        offer_id: offer.id,
        scratched_at: new Date().toISOString(),
      },
    ];
    appendCreditLedgerLocal(
      store,
      userId,
      offer.reward_points,
      'scratch_offer',
      `Scratched offer: ${offer.offer_title}`
    );
    writeLocalStore(store);
    return { claimedNow: true, rewardPoints: offer.reward_points };
  }

  const { data, error } = await supabase.rpc('claim_scratch_offer', { p_offer_id: offer.id });
  if (error) throw error;
  return {
    claimedNow: Boolean(data?.claimed_now),
    rewardPoints: Number(data?.reward_points ?? 0),
  };
}

export async function claimDailyCheckinPoints(
  userId: string
): Promise<{ awarded: boolean; points: number }> {
  if (!isSupabaseConfigured || !supabase) {
    const store = readLocalStore();
    const today = new Date().toISOString().slice(0, 10);
    const already = store.creditPointsLedger.some(
      l =>
        l.user_id === userId &&
        l.source_type === 'daily_login' &&
        l.created_at.slice(0, 10) === today
    );
    if (already) return { awarded: false, points: 0 };
    appendCreditLedgerLocal(store, userId, 10, 'daily_login', 'Daily community check-in bonus');
    writeLocalStore(store);
    return { awarded: true, points: 10 };
  }

  const { data, error } = await supabase.rpc('claim_daily_checkin');
  if (error) throw error;
  return {
    awarded: Boolean(data?.awarded),
    points: Number(data?.points ?? 0),
  };
}

export async function submitBusinessReview(params: {
  businessId: string;
  reviewerUserId: string;
  rating: number;
  reviewText: string;
}): Promise<void> {
  if (!isSupabaseConfigured || !supabase) {
    const store = readLocalStore();
    const review: BusinessReview = {
      id: makeUuid(),
      business_id: params.businessId,
      reviewer_user_id: params.reviewerUserId,
      rating: params.rating,
      review_text: params.reviewText,
      owner_reply: null,
      created_at: new Date().toISOString(),
    };
    store.businessReviews = [review, ...store.businessReviews];
    recalculateBusinessRatingLocal(store, params.businessId);
    writeLocalStore(store);
    return;
  }

  const { error } = await supabase.from('business_reviews').insert({
    business_id: params.businessId,
    reviewer_user_id: params.reviewerUserId,
    rating: params.rating,
    review_text: params.reviewText,
  });
  if (error) throw error;
}

export async function replyToBusinessReview(reviewId: string, reply: string): Promise<void> {
  if (!isSupabaseConfigured || !supabase) {
    const store = readLocalStore();
    store.businessReviews = store.businessReviews.map(r =>
      r.id === reviewId ? { ...r, owner_reply: reply } : r
    );
    writeLocalStore(store);
    return;
  }

  const { error } = await supabase
    .from('business_reviews')
    .update({ owner_reply: reply })
    .eq('id', reviewId);
  if (error) throw error;
}

export async function adminUpdateSansthaInfo(params: {
  id: string;
  name: string;
  aboutText: string;
  updatedBy: string;
}): Promise<void> {
  if (!isSupabaseConfigured || !supabase) {
    const store = readLocalStore();
    store.sansthaInfo = {
      ...store.sansthaInfo,
      name: params.name,
      about_text: params.aboutText,
      updated_by: params.updatedBy,
      updated_at: new Date().toISOString(),
    };
    writeLocalStore(store);
    return;
  }

  const { error } = await supabase
    .from('sanstha_info')
    .update({
      name: params.name,
      about_text: params.aboutText,
      updated_by: params.updatedBy,
    })
    .eq('id', params.id);
  if (error) throw error;
}

export async function adminPublishBroadcast(params: {
  type: BroadcastType;
  title: string;
  description: string;
  eventDate: string | null;
  location: string | null;
}): Promise<void> {
  if (!isSupabaseConfigured || !supabase) {
    const store = readLocalStore();
    store.broadcastsAndEvents = [
      {
        id: makeUuid(),
        type: params.type,
        title: params.title,
        description: params.description,
        event_date: params.eventDate,
        location: params.location,
        is_active: true,
        created_at: new Date().toISOString(),
      },
      ...store.broadcastsAndEvents,
    ];
    writeLocalStore(store);
    return;
  }

  const { error } = await supabase.from('broadcasts_and_events').insert({
    type: params.type,
    title: params.title,
    description: params.description,
    event_date: params.eventDate,
    location: params.location,
    is_active: true,
  });
  if (error) throw error;
}

export async function adminAwardSansthaPoints(params: {
  targetUserId: string;
  points: number;
  description: string;
}): Promise<void> {
  if (!isSupabaseConfigured || !supabase) {
    const store = readLocalStore();
    appendCreditLedgerLocal(
      store,
      params.targetUserId,
      params.points,
      'sanstha_reward',
      params.description || 'Sanstha community reward'
    );
    writeLocalStore(store);
    return;
  }

  const { error } = await supabase.from('credit_points_ledger').insert({
    user_id: params.targetUserId,
    points: params.points,
    source_type: 'sanstha_reward',
    description: params.description || 'Sanstha community reward',
  });
  if (error) throw error;
}
