import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  addFamilyRelative,
  adminAwardSansthaPoints,
  adminPublishBroadcast,
  adminUpdateSansthaInfo,
  claimDailyCheckinPoints,
  claimScratchCardOffer,
  completeOnboarding,
  createScratchOffer,
  deleteFamilyRelative,
  loadCommunityBootstrap,
  publishBusinessThread,
  replyToBusinessReview,
  saveUserProfileAndMobile,
  sendMobileOtp,
  signOutSession,
  submitBusinessReview,
  switchLocalDemoUser,
  updateFamilyRelative,
  upsertOwnBusinessProfile,
  verifyMobileOtp,
  type CommunityBootstrap,
} from '@/lib/communityApi';
import { isSupabaseConfigured, supabase } from '@/lib/supabase';
import type {
  BroadcastType,
  BusinessCategory,
  BusinessProfile,
  BusinessThreadType,
  DailyScratchOffer,
  FamilyAndAncestor,
} from '@/types/database';

type IconName =
  | 'home'
  | 'grid'
  | 'tree'
  | 'calendar'
  | 'user'
  | 'search'
  | 'bell'
  | 'arrow'
  | 'gift'
  | 'wallet'
  | 'chat'
  | 'plus'
  | 'close'
  | 'pin'
  | 'check'
  | 'heart'
  | 'logout'
  | 'star'
  | 'share';

function Icon({ name, className = '' }: { name: IconName; className?: string }) {
  const paths: Record<IconName, React.ReactNode> = {
    home: <path d="m3 10 9-7 9 7v11h-6v-7H9v7H3z" />,
    grid: (
      <>
        <rect x="3" y="3" width="7" height="7" rx="1" />
        <rect x="14" y="3" width="7" height="7" rx="1" />
        <rect x="3" y="14" width="7" height="7" rx="1" />
        <rect x="14" y="14" width="7" height="7" rx="1" />
      </>
    ),
    tree: (
      <>
        <rect x="9" y="2" width="6" height="5" rx="1" />
        <path d="M12 7v5M5 16v-4h14v4" />
        <rect x="2" y="16" width="6" height="5" rx="1" />
        <rect x="9" y="16" width="6" height="5" rx="1" />
        <rect x="16" y="16" width="6" height="5" rx="1" />
        <path d="M12 12v4" />
      </>
    ),
    calendar: (
      <>
        <rect x="3" y="5" width="18" height="16" rx="2" />
        <path d="M7 2v6m10-6v6M3 11h18m-13 5h2m4 0h2" />
      </>
    ),
    user: (
      <>
        <circle cx="12" cy="7" r="4" />
        <path d="M4 22v-3a8 8 0 0 1 16 0v3" />
      </>
    ),
    search: (
      <>
        <circle cx="10" cy="10" r="6" />
        <path d="m15 15 6 6" />
      </>
    ),
    bell: <path d="M5 16V9a7 7 0 0 1 14 0v7l2 3H3zm5 6h4" />,
    arrow: <path d="M4 12h16m-6-6 6 6-6 6" />,
    gift: (
      <>
        <rect x="3" y="8" width="18" height="5" rx="1" />
        <path d="M5 13v8h14v-8M12 8v13" />
        <path d="M12 8C1 8 6-2 12 8c6-10 11 0 0 0" />
      </>
    ),
    wallet: (
      <>
        <rect x="3" y="5" width="18" height="16" rx="2" />
        <path d="M3 7V4l15-2v3m3 7h-6v5h6m-3-3h.1" />
      </>
    ),
    chat: (
      <>
        <path d="M21 11a9 9 0 0 1-9 9H3l2-5a9 9 0 1 1 16-4Z" />
        <path d="M8 10h8m-8 4h5" />
      </>
    ),
    plus: <path d="M12 4v16M4 12h16" />,
    close: <path d="m6 6 12 12M6 18 18 6" />,
    pin: (
      <>
        <path d="M19 9c0 5-7 12-7 12S5 14 5 9a7 7 0 1 1 14 0Z" />
        <circle cx="12" cy="9" r="2" />
      </>
    ),
    check: <path d="m5 12 4 4L20 5" />,
    heart: <path d="M12 21S2 15 2 8a5 5 0 0 1 10-2 5 5 0 0 1 10 2c0 7-10 13-10 13Z" />,
    logout: <path d="M9 3H3v18h6m5-15 6 6-6 6m-7-6h13" />,
    star: <path d="m12 2 3 6 7 1-5 5 1 7-6-3-6 3 1-7-5-5 7-1Z" />,
    share: (
      <>
        <circle cx="18" cy="4" r="3" />
        <circle cx="5" cy="12" r="3" />
        <circle cx="18" cy="20" r="3" />
        <path d="m8 10 7-4M8 14l7 4" />
      </>
    ),
  };
  return (
    <svg
      className={`h-5 w-5 shrink-0 ${className}`}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.65"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      {paths[name]}
    </svg>
  );
}

const nav: { label: string; icon: IconName; short: string }[] = [
  { label: 'Home & Offers', icon: 'home', short: 'Home' },
  { label: 'Directory & Threads', icon: 'grid', short: 'Directory' },
  { label: 'Family Tree', icon: 'tree', short: 'Family' },
  { label: 'Events & Alerts', icon: 'calendar', short: 'Events' },
  { label: 'My Profile', icon: 'user', short: 'Profile' },
];

const CATEGORY_LABELS: Record<BusinessCategory, string> = {
  doctor: 'Doctor',
  ca: 'Chartered Accountant',
  cs: 'Company Secretary',
  lawyer: 'Lawyer',
  farmer: 'Farmer',
  business: 'Business Owner',
  salaried: 'Salaried',
  other: 'Other',
};

const CATEGORY_STYLES: Record<BusinessCategory, { color: string; offerBg: string; offerInk: string; mark: string }> = {
  doctor: { color: 'bg-rose-100 text-rose-800', offerBg: 'bg-[#fff0df]', offerInk: 'text-[#92451d]', mark: '⚕' },
  ca: { color: 'bg-blue-100 text-blue-800', offerBg: 'bg-[#e9edf5]', offerInk: 'text-[#3b4f76]', mark: '◎' },
  cs: { color: 'bg-indigo-100 text-indigo-800', offerBg: 'bg-[#ece9f5]', offerInk: 'text-[#433b76]', mark: '§' },
  lawyer: { color: 'bg-amber-100 text-amber-900', offerBg: 'bg-[#f6efe2]', offerInk: 'text-[#6c4f1d]', mark: '⚖' },
  farmer: { color: 'bg-green-100 text-green-800', offerBg: 'bg-[#eaf0e6]', offerInk: 'text-[#3a5639]', mark: '❧' },
  business: { color: 'bg-orange-100 text-orange-800', offerBg: 'bg-[#fff0df]', offerInk: 'text-[#92451d]', mark: '♨' },
  salaried: { color: 'bg-stone-100 text-stone-800', offerBg: 'bg-[#f1efe9]', offerInk: 'text-[#4d4a44]', mark: '◈' },
  other: { color: 'bg-stone-100 text-stone-800', offerBg: 'bg-[#f1efe9]', offerInk: 'text-[#4d4a44]', mark: '✦' },
};

const SHAKHA_OPTIONS = [
  'Rigveda (Shakal)',
  'Shukla Yajurveda (Madhyandina)',
  'Krishna Yajurveda (Taittiriya)',
  'Samaveda (Kauthuma)',
  'Atharvaveda',
  'Other',
];

const BLOOD_GROUPS = ['O+', 'O-', 'A+', 'A-', 'B+', 'B-', 'AB+', 'AB-'];

const button =
  'inline-flex min-h-11 items-center justify-center gap-2 rounded-xl px-4 text-sm font-semibold transition hover:brightness-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-orange-600 focus-visible:ring-offset-2';
const input =
  'mt-2 min-h-11 w-full rounded-xl border border-stone-200 bg-white px-3 text-sm outline-none focus:ring-2 focus:ring-orange-500';

function getInitials(name: string): string {
  return name
    .replace(/^(Dr\.|CA|Adv\.|Shri|Late)\s+/i, '')
    .split(/\s+/)
    .filter(Boolean)
    .map(part => part[0])
    .slice(0, 2)
    .join('')
    .toUpperCase();
}

function formatEventDayMonth(isoDate: string | null): { day: string; month: string; fullTime: string } {
  if (!isoDate) return { day: '--', month: 'TBD', fullTime: 'Schedule to be announced' };
  const d = new Date(isoDate);
  if (Number.isNaN(d.getTime())) return { day: '--', month: 'TBD', fullTime: 'Schedule to be announced' };
  return {
    day: String(d.getDate()).padStart(2, '0'),
    month: d.toLocaleString('en-US', { month: 'short' }).toUpperCase(),
    fullTime: d.toLocaleString('en-IN', {
      weekday: 'short',
      day: 'numeric',
      month: 'short',
      hour: 'numeric',
      minute: '2-digit',
    }),
  };
}

function Modal({ title, children, close }: { title: string; children: React.ReactNode; close: () => void }) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const previous = document.activeElement as HTMLElement | null;
    ref.current?.focus();
    function key(e: KeyboardEvent) {
      if (e.key === 'Escape') close();
      if (e.key === 'Tab') {
        const nodes = ref.current?.querySelectorAll<HTMLElement>(
          'button, input, select, textarea, a[href], [tabindex="0"]'
        );
        if (!nodes?.length) return;
        const first = nodes[0];
        const last = nodes[nodes.length - 1];
        if (e.shiftKey && (document.activeElement === first || document.activeElement === ref.current)) {
          e.preventDefault();
          last.focus();
        } else if (!e.shiftKey && document.activeElement === last) {
          e.preventDefault();
          first.focus();
        }
      }
    }
    document.addEventListener('keydown', key);
    return () => {
      document.removeEventListener('keydown', key);
      previous?.focus();
    };
  }, [close]);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/40 p-4 backdrop-blur-sm">
      <div
        ref={ref}
        tabIndex={-1}
        role="dialog"
        aria-modal="true"
        aria-labelledby="dialog-title"
        className="max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-3xl bg-[#fffcf8] p-6 shadow-2xl outline-none"
      >
        <div className="mb-5 flex items-center justify-between gap-3">
          <h2 id="dialog-title" className="font-serif text-2xl font-semibold">
            {title}
          </h2>
          <button className={button} aria-label="Close dialog" onClick={close}>
            <Icon name="close" />
          </button>
        </div>
        {children}
      </div>
    </div>
  );
}

function ScratchCard({
  offer,
  claimed,
  claim,
}: {
  offer: DailyScratchOffer;
  claimed: boolean;
  claim: () => void;
}) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const moves = useRef(0);
  const cat = offer.business_profiles?.category ?? 'business';
  const style = CATEGORY_STYLES[cat];
  const brandName = (offer.business_profiles?.business_name ?? 'SANSTHA PARTNER').toUpperCase();

  useEffect(() => {
    if (claimed) return;
    const ctx = canvas.current?.getContext('2d');
    if (ctx) {
      ctx.globalCompositeOperation = 'source-over';
      ctx.fillStyle = '#f5eee4';
      ctx.fillRect(0, 0, 500, 90);
      ctx.fillStyle = '#7c6750';
      ctx.font = '15px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('✦  Scratch to reveal your offer  ✦', 250, 51);
    }
  }, [claimed]);

  return (
    <article className="overflow-hidden rounded-2xl border border-stone-200 bg-white">
      <div className={`${style.offerBg} ${style.offerInk} relative h-44 overflow-hidden p-5`}>
        <p className="relative z-10 line-clamp-1 text-xs font-bold tracking-[.12em]">{brandName}</p>
        <div className="relative z-10 mt-4 max-w-52 font-serif text-xl font-semibold leading-snug">
          {offer.offer_title}
        </div>
        <p className="relative z-10 mt-2 text-xs leading-relaxed">Valid {offer.valid_date}</p>
        <span className="absolute -right-1 bottom-0 text-[105px] leading-none opacity-20" aria-hidden="true">
          {style.mark}
        </span>
      </div>
      <div className="p-3">
        <div className="relative flex h-16 items-center justify-center overflow-hidden rounded-lg border border-dashed border-stone-300 bg-[#fffbf5]">
          {claimed ? (
            <div className="text-center">
              <b className="text-orange-700">{offer.promo_code}</b>
              <p className="text-xs">Promo unlocked · +{offer.reward_points} points</p>
            </div>
          ) : (
            <>
              <span className="text-sm font-bold">{offer.promo_code}</span>
              <canvas
                ref={canvas}
                width={500}
                height={90}
                aria-hidden="true"
                className="absolute inset-0 h-full w-full touch-none"
                onPointerDown={e => {
                  e.currentTarget.setPointerCapture(e.pointerId);
                  moves.current = 1;
                }}
                onPointerMove={e => {
                  if (!e.buttons) return;
                  const r = e.currentTarget.getBoundingClientRect();
                  const ctx = canvas.current?.getContext('2d');
                  if (ctx) {
                    ctx.globalCompositeOperation = 'destination-out';
                    ctx.beginPath();
                    ctx.arc(((e.clientX - r.left) * 500) / r.width, ((e.clientY - r.top) * 90) / r.height, 23, 0, Math.PI * 2);
                    ctx.fill();
                  }
                  if (++moves.current > 12) claim();
                }}
              />
              <button
                onClick={claim}
                className="pointer-events-none absolute inset-0 min-h-11 text-sm font-medium text-stone-700 focus-visible:ring-2 focus-visible:ring-orange-600"
                onKeyDown={e => {
                  if (e.key === 'Enter' || e.key === ' ') claim();
                }}
                aria-label={`Reveal ${brandName} offer`}
              >
                <span className="sr-only">Reveal offer</span>
              </button>
            </>
          )}
        </div>
        <div className="mt-3 flex items-center justify-between text-xs text-slate-600">
          <span>{CATEGORY_LABELS[cat]}</span>
          <span className="flex items-center gap-1 text-orange-800">
            <Icon name="gift" className="!h-3.5 !w-3.5" /> +{offer.reward_points} points
          </span>
        </div>
        {!claimed && (
          <button onClick={claim} className="mt-1 min-h-11 w-full text-xs font-semibold text-stone-600">
            Tap to reveal
          </button>
        )}
      </div>
    </article>
  );
}

export default function App() {
  useEffect(() => {
    document.title = 'Jai Parshuram Brahmin Seva Sanstha · Sangli';
    const manifest = document.createElement('link');
    manifest.rel = 'manifest';
    manifest.href = '/manifest.webmanifest';
    document.head.appendChild(manifest);
    const theme = document.createElement('meta');
    theme.name = 'theme-color';
    theme.content = '#7f2826';
    document.head.appendChild(theme);
    if ('serviceWorker' in navigator) navigator.serviceWorker.register('/sw.js').catch(() => {});
    return () => {
      manifest.remove();
      theme.remove();
    };
  }, []);

  const [data, setData] = useState<CommunityBootstrap | null>(null);
  const [loading, setLoading] = useState(true);
  const [view, setView] = useState('Home & Offers');
  const [modal, setModal] = useState('');
  const [query, setQuery] = useState('');
  const [category, setCategory] = useState('All');
  const [rsvps, setRsvps] = useState<string[]>(() => {
    try {
      const saved = localStorage.getItem('jp-rsvps');
      return saved ? (JSON.parse(saved) as string[]) : [];
    } catch {
      return [];
    }
  });
  useEffect(() => {
    try {
      localStorage.setItem('jp-rsvps', JSON.stringify(rsvps));
    } catch {
      // Ignore storage errors
    }
  }, [rsvps]);

  const [agreed, setAgreed] = useState(false);
  const [referralInput, setReferralInput] = useState('');
  const [authStep, setAuthStep] = useState<0 | 1>(0);
  const [authMobile, setAuthMobile] = useState('');
  const [authOtp, setAuthOtp] = useState('');
  const [showWelcome, setShowWelcome] = useState(false);
  const [treeTab, setTreeTab] = useState<'Family tree' | 'Referral network'>('Family tree');
  const [chat, setChat] = useState([
    {
      from: 'assistant',
      text: 'नमस्कार! I’m Seva, your community assistant. Ask me about Sangli businesses, gotra/shakha directory, today’s scratch offers, or upcoming events.',
    },
  ]);
  const [chatInput, setChatInput] = useState('');
  const [selectedBusinessId, setSelectedBusinessId] = useState<string | null>(null);
  const [editingRelative, setEditingRelative] = useState<FamilyAndAncestor | null>(null);
  const [notice, setNotice] = useState('');
  const [photoDraft, setPhotoDraft] = useState<string | null>(null);

  const toast = useCallback((text: string) => {
    setNotice(text);
    window.setTimeout(() => setNotice(''), 4500);
  }, []);

  const refreshData = useCallback(async () => {
    try {
      const boot = await loadCommunityBootstrap();
      setData(boot);
    } catch (err) {
      toast(err instanceof Error ? err.message : 'Unable to load community records.');
    } finally {
      setLoading(false);
    }
  }, [toast]);

  useEffect(() => {
    void refreshData();
    if (isSupabaseConfigured && supabase) {
      const { data: listener } = supabase.auth.onAuthStateChange(() => {
        void refreshData();
      });
      return () => {
        listener.subscription.unsubscribe();
      };
    }
  }, [refreshData]);

  const sanstha = data?.sansthaInfo ?? null;
  const currentUser = data?.currentUser ?? null;
  const currentProfile = data?.currentProfile ?? null;
  const businesses = data?.businessProfiles ?? [];
  const offers = data?.dailyScratchOffers ?? [];
  const scratchedIds = useMemo(
    () => new Set((data?.userScratchedCards ?? []).map(c => c.offer_id)),
    [data?.userScratchedCards]
  );
  const threads = data?.businessThreads ?? [];
  const reviews = data?.businessReviews ?? [];
  const relatives = data?.familyAndAncestors ?? [];
  const broadcasts = data?.broadcastsAndEvents ?? [];
  const ledger = data?.creditLedger ?? [];
  const directoryProfiles = data?.directoryProfiles ?? [];

  const ownBusiness = useMemo(
    () => (currentUser ? businesses.find(b => b.user_id === currentUser.id) ?? null : null),
    [businesses, currentUser]
  );

  const selectedBusiness: BusinessProfile | null = useMemo(() => {
    if (selectedBusinessId) {
      return businesses.find(b => b.id === selectedBusinessId) ?? businesses[0] ?? null;
    }
    return businesses[0] ?? null;
  }, [businesses, selectedBusinessId]);

  const newsFlashes = broadcasts.filter(b => b.type === 'news_flash' && b.is_active);
  const alerts = broadcasts.filter(b => b.type === 'alert' && b.is_active);
  const events = broadcasts.filter(b => b.type === 'event' && b.is_active);

  const points = currentUser?.credit_balance ?? 0;
  const todayIso = new Date().toISOString().slice(0, 10);
  const checkedInToday = ledger.some(
    l => l.source_type === 'daily_login' && l.created_at.slice(0, 10) === todayIso
  );

  const displayName = currentProfile?.full_name || 'Guest Member';
  const displayPhoto = photoDraft ?? currentProfile?.photo_url ?? '';
  const referralCode = currentUser?.referral_code || 'JPBSS-GUEST';
  const isSuperAdmin = currentUser?.role === 'super_admin';

  async function handleClaimOffer(offer: DailyScratchOffer) {
    if (!currentUser) {
      setModal('login');
      toast('Please sign in first to claim scratch card rewards.');
      return;
    }
    if (scratchedIds.has(offer.id)) return;
    try {
      const res = await claimScratchCardOffer(currentUser.id, offer);
      await refreshData();
      if (res.claimedNow) {
        toast(`Offer unlocked (${offer.promo_code})! +${res.rewardPoints} points added to your wallet.`);
      }
    } catch (err) {
      toast(err instanceof Error ? err.message : 'Could not claim offer.');
    }
  }

  async function handleCheckin() {
    if (!currentUser) {
      setModal('login');
      toast('Sign in to earn daily check-in points.');
      return;
    }
    try {
      const res = await claimDailyCheckinPoints(currentUser.id);
      await refreshData();
      if (res.awarded) {
        toast(`Welcome back! +${res.points} daily login points credited.`);
      } else {
        toast('You have already checked in today. Come back tomorrow!');
      }
    } catch (err) {
      toast(err instanceof Error ? err.message : 'Check-in failed.');
    }
  }

  function askSeva(text: string) {
    if (!text.trim()) return;
    const q = text.toLowerCase();
    let answer =
      'Try asking about "doctors", "CA", "offers", "gotra" / "shakha", "threads", or "events" in District Sangli.';
    if (/doctor|account|ca\b|cs\b|lawyer|business|farmer|clinic|ghee/.test(q)) {
      const matches = businesses.filter(b => {
        if (q.includes('doctor') || q.includes('clinic')) return b.category === 'doctor';
        if (/account|\bca\b/.test(q)) return b.category === 'ca';
        if (q.includes('farmer')) return b.category === 'farmer';
        return true;
      });
      answer = matches.length
        ? matches
            .map(
              b =>
                `${b.business_name} (${CATEGORY_LABELS[b.category]}) — ${b.address ?? 'Sangli District'}. Rating ${b.average_rating}/5.`
            )
            .join('\n')
        : 'No matching businesses found.';
    } else if (/offer|discount|scratch|promo/.test(q)) {
      answer = offers.length
        ? offers
            .map(
              o =>
                `${o.business_profiles?.business_name ?? 'Partner'}: ${o.offer_title} (+${o.reward_points} pts). Scratch on Home to reveal!`
            )
            .join('\n')
        : 'No active scratch offers today.';
    } else if (/event|next|gather|alert|blood|news/.test(q)) {
      answer = broadcasts.length
        ? broadcasts
            .map(b => `[${b.type.toUpperCase()}] ${b.title} — ${b.location ?? 'Sangli'}`)
            .join('\n')
        : 'No active events or alerts.';
    } else if (/gotra|shakha|lineage|member|family|blood/.test(q)) {
      const memberMatches = directoryProfiles.filter(
        p =>
          !q.includes('kashyap') && !q.includes('bharadwaj') && !q.includes('jamadagni')
            ? true
            : `${p.gotra ?? ''} ${p.shakha ?? ''} ${p.full_name}`.toLowerCase().includes(
                q.includes('kashyap') ? 'kashyap' : q.includes('bharadwaj') ? 'bharadwaj' : 'jamadagni'
              )
      );
      const relSummary = relatives.length
        ? `\nFamily tree (${relatives.length}): ${relatives.map(r => `${r.relative_name} (${r.relation_type}, ${r.invite_status})`).join(', ')}`
        : '';
      answer =
        (memberMatches.length
          ? `Directory members: ${memberMatches.map(m => `${m.full_name} (${m.gotra ?? 'Gotra N/A'}, ${m.taluka_city ?? 'Sangli'})`).join('; ')}`
          : 'No matching directory members found.') + relSummary;
    } else if (/thread|requirement|ad/.test(q)) {
      answer = threads.length
        ? threads.map(t => `[${t.thread_type}] ${t.title} — ${t.business_profiles?.business_name ?? ''}`).join('\n')
        : 'No active business threads.';
    }

    setChat(c => [...c, { from: 'you', text }, { from: 'assistant', text: answer }]);
    setChatInput('');
  }

  function handlePhotoUpload(file?: File) {
    if (!file) return;
    if (!file.type.startsWith('image/') || file.size > 3_000_000) {
      toast('Please choose an image smaller than 3 MB.');
      return;
    }
    const reader = new FileReader();
    reader.onload = () => setPhotoDraft(String(reader.result));
    reader.readAsDataURL(file);
  }

  const filteredBusinesses = businesses.filter(
    b =>
      (category === 'All' || b.category === category) &&
      `${b.business_name} ${CATEGORY_LABELS[b.category]} ${b.address ?? ''} ${b.description ?? ''}`
        .toLowerCase()
        .includes(query.toLowerCase())
  );

  const filteredMembers = directoryProfiles.filter(p =>
    `${p.full_name} ${p.shakha ?? ''} ${p.gotra ?? ''} ${p.taluka_city ?? ''} ${p.blood_group ?? ''}`
      .toLowerCase()
      .includes(query.toLowerCase())
  );

  const title = view === 'Home & Offers' ? 'A community that grows together.' : view;

  if (loading && !data) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#fbf9f5] font-serif text-xl text-[#7f2826]">
        Loading Jai Parshuram Sangli community…
      </div>
    );
  }

  return (
    <div className="min-h-screen overflow-x-hidden bg-[#fbf9f5] font-sans text-slate-800">
      <aside className="fixed inset-y-0 left-0 z-30 hidden w-64 flex-col border-r border-[#eee6dc] bg-[#fffdf9] lg:flex">
        <div className="flex items-center gap-3 px-6 pb-7 pt-8">
          <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full border border-orange-300 bg-orange-50 font-serif text-3xl text-orange-700">
            ॐ
          </div>
          <div>
            <h1 className="font-serif text-lg font-bold leading-tight text-[#7f1d1d]">Jai Parshuram</h1>
            <p className="mt-1 text-xs text-stone-600">Brahmin Seva Sanstha</p>
            <p className="mt-1 text-xs font-medium tracking-wider text-orange-800">DISTRICT SANGLI</p>
          </div>
        </div>
        <div className="mx-5 mb-6 flex items-center gap-2 rounded-lg bg-[#f8f2e9] px-3 py-2.5 text-xs text-stone-700">
          <span className="h-1.5 w-1.5 rounded-full bg-orange-600" />
          सर्वशाखीय ब्राह्मण समाज
          <span className="ml-auto text-orange-800">एकत्र.</span>
        </div>
        <nav className="space-y-2 px-4" aria-label="Main navigation">
          {nav.map(n => (
            <button
              key={n.label}
              onClick={() => {
                setView(n.label);
                setQuery('');
              }}
              className={`flex min-h-12 w-full items-center gap-3 rounded-xl px-4 text-left text-sm font-medium transition focus-visible:ring-2 focus-visible:ring-orange-600 ${
                view === n.label ? 'bg-orange-50 text-orange-800' : 'text-stone-600 hover:bg-stone-100'
              }`}
            >
              <Icon name={n.icon} />
              {n.label}
              {view === n.label && <span className="ml-auto h-1.5 w-1.5 rounded-full bg-orange-600" />}
            </button>
          ))}
        </nav>
        <div className="mx-6 my-6 border-t border-stone-200" />
        <p className="px-8 text-xs font-semibold tracking-[.15em] text-stone-600">YOUR COMMUNITY</p>
        <div className="mt-3 space-y-1 px-4">
          <button
            className={`${button} w-full !justify-start text-stone-600`}
            onClick={() => setModal('wallet')}
          >
            <Icon name="wallet" />
            Credit wallet
            <span className="ml-auto rounded-md bg-amber-100 px-2 py-1 text-xs text-amber-900">{points}</span>
          </button>
          <button
            className={`${button} w-full !justify-start text-stone-600`}
            onClick={() => {
              setView('Family Tree');
              setTreeTab('Referral network');
            }}
          >
            <Icon name="share" />
            Invite your people
          </button>
          <button
            className={`${button} w-full !justify-start text-stone-600`}
            onClick={() => setView('Seva Assistant')}
          >
            <Icon name="chat" />
            Seva assistant
            <span className="ml-auto rounded bg-green-100 px-1.5 text-xs text-green-800">LIVE</span>
          </button>
        </div>
        <div className="mx-5 mb-5 mt-auto rounded-xl border border-orange-100 bg-[#fff7ec] p-4">
          <Icon name="heart" className="mb-2 text-orange-700" />
          <p className="font-serif text-base font-semibold text-[#7f1d1d]">
            Rooted in tradition.
            <br />
            Connected for tomorrow.
          </p>
          <p className="mt-2 text-xs leading-5 text-stone-600">One community. Endless possibilities.</p>
          <button onClick={() => setModal('about')} className="min-h-11 text-xs font-semibold text-orange-800">
            About our Sanstha →
          </button>
        </div>
        <button
          onClick={() => setView('My Profile')}
          className="flex min-h-20 items-center gap-3 border-t border-stone-200 px-6 text-left"
        >
          <Avatar name={displayName} photo={displayPhoto} />
          <span className="min-w-0">
            <b className="block truncate text-sm">{displayName}</b>
            <span className="text-xs capitalize text-stone-600">
              {currentUser?.role.replace('_', ' ') ?? 'Guest'}
            </span>
          </span>
          <Icon name="arrow" className="ml-auto !h-4 !w-4" />
        </button>
      </aside>

      <div className="lg:ml-64">
        <header className="flex h-20 items-center justify-between gap-4 border-b border-stone-200 bg-[#fffdf9] px-5 md:px-9">
          <div className="flex items-center gap-2 text-sm">
            <span className="font-serif text-lg font-semibold text-[#7f1d1d] lg:hidden">ॐ Jai Parshuram</span>
            <span className="hidden text-stone-600 lg:inline">
              {sanstha?.name ?? 'Jai Parshuram Brahmin Seva Sanstha, District Sangli'}
            </span>
            <span className="hidden h-4 border-l border-stone-300 sm:block" />
            <span className="hidden items-center gap-1 text-xs text-stone-600 sm:flex">
              <Icon name="pin" className="!h-3.5 !w-3.5" />
              {currentProfile?.taluka_city ?? 'Sangli'}, Maharashtra
            </span>
          </div>
          <div className="flex items-center gap-2 md:gap-4">
            <span
              className={`hidden rounded-full px-2.5 py-1 text-xs font-medium sm:inline-flex ${
                data?.mode === 'supabase' ? 'bg-green-100 text-green-800' : 'bg-amber-100 text-amber-900'
              }`}
            >
              {data?.mode === 'supabase' ? 'Supabase Live' : 'Schema Preview'}
            </span>
            <button
              onClick={() => setModal('wallet')}
              className="flex min-h-11 items-center gap-2 rounded-full border border-amber-200 bg-amber-50 px-3 text-sm font-semibold text-amber-900"
            >
              <span>✧</span>
              {points}
              <span className="hidden text-xs font-normal sm:inline">points</span>
            </button>
            <button
              aria-label="View community alerts"
              onClick={() => setView('Events & Alerts')}
              className="relative flex h-11 w-11 items-center justify-center"
            >
              <Icon name="bell" />
              {alerts.length > 0 && <span className="absolute right-2 top-2 h-1.5 w-1.5 rounded-full bg-orange-600" />}
            </button>
            <button aria-label="Open profile" onClick={() => setView('My Profile')}>
              <Avatar name={displayName} photo={displayPhoto} />
            </button>
          </div>
        </header>

        <div className="flex min-h-10 items-center gap-3 overflow-hidden border-b border-orange-100 bg-[#fff3e4] px-5 text-xs text-[#875027] md:px-9">
          <span className="flex shrink-0 items-center gap-1.5 font-bold tracking-wide text-orange-800">
            <Icon name="bell" className="!h-3.5 !w-3.5" /> NEWS FLASH
          </span>
          <span className="truncate">
            {newsFlashes[0]?.title ?? 'Welcome to Jai Parshuram Brahmin Seva Sanstha, District Sangli.'}
          </span>
          <button onClick={() => setView('Events & Alerts')} className="ml-auto min-h-10 shrink-0 font-semibold">
            Read more →
          </button>
        </div>

        <main className="mx-auto max-w-[1510px] px-5 pb-28 pt-7 md:px-9 lg:pb-10">
          <div className="mb-6 flex items-end justify-between gap-4">
            <div>
              <p className="mb-2 text-sm text-stone-600">
                नमस्कार, {displayName.split(' ')[0]} <span className="text-orange-700">☀</span>
              </p>
              <h2 className="font-serif text-[28px] font-semibold leading-tight tracking-tight md:text-[32px]">
                {title}
              </h2>
              <p className="mt-2 text-sm text-stone-600">
                {view === 'Home & Offers'
                  ? 'Discover, connect, and celebrate the strength of our people.'
                  : 'Our roots connect us. Our community moves us forward.'}
              </p>
            </div>
            <button
              onClick={handleCheckin}
              className={`${button} hidden shrink-0 border border-stone-200 bg-white text-stone-700 md:flex`}
            >
              <span className="text-orange-700">✧</span>
              {checkedInToday ? 'Checked in · +10 pts' : 'Daily check-in'}
              <span className="text-xs text-stone-600">+10 pts</span>
            </button>
          </div>

          {view === 'Home & Offers' && (
            <>
              <section className="relative mb-6 overflow-hidden rounded-2xl bg-[#7f2826] px-6 py-7 text-[#fff9ed] md:px-8">
                <div className="relative z-10 max-w-lg">
                  <span className="inline-flex rounded-full border border-[#bc7770] bg-[#8f3932] px-3 py-1 text-xs tracking-wide">
                    OUR ROOTS. OUR PEOPLE. OUR FUTURE.
                  </span>
                  <h3 className="mt-4 font-serif text-3xl leading-tight md:text-[36px]">
                    Stronger bonds.
                    <br />
                    Brighter possibilities.
                  </h3>
                  <p className="mt-3 max-w-sm text-sm leading-6 text-orange-100">
                    From shared roots to new opportunities, find your people
                    <br className="hidden md:block" /> and grow with the Brahmin community of Sangli.
                  </p>
                  <button
                    onClick={() => {
                      setView('Directory & Threads');
                      setQuery('');
                    }}
                    className={`${button} mt-5 bg-[#fff8ec] text-[#7f2826]`}
                  >
                    Explore our community
                    <Icon name="arrow" className="!h-4 !w-4" />
                  </button>
                </div>
                <div
                  aria-hidden="true"
                  className="absolute -right-16 -top-20 flex h-[420px] w-[420px] items-center justify-center rounded-full border border-[#ad5d48] md:right-1"
                >
                  <div className="flex h-[350px] w-[350px] items-center justify-center rounded-full border border-[#ad5d48]">
                    <div className="flex h-[280px] w-[280px] rotate-45 items-center justify-center border border-[#ad5d48]">
                      <div className="flex h-[235px] w-[235px] -rotate-45 items-center justify-center rounded-full border border-[#ad5d48] font-serif text-[115px] text-[#b86a4c]">
                        ॐ
                      </div>
                    </div>
                  </div>
                </div>
                <div className="absolute inset-0 bg-gradient-to-r from-[#7f2826] via-[#7f2826]/85 to-transparent md:via-transparent" />
              </section>

              <section className="mb-7 grid grid-cols-2 gap-3 md:grid-cols-4">
                {[
                  { label: 'One connected community', value: 'सर्वशाखीय', icon: 'tree' as IconName },
                  { label: 'Trusted local businesses', value: `${businesses.length} businesses`, icon: 'grid' as IconName },
                  { label: 'Good things, every day', value: `${offers.length} exclusive offers`, icon: 'gift' as IconName },
                  { label: 'More than just points', value: `${points} credit points`, icon: 'wallet' as IconName },
                ].map((s, i) => (
                  <button
                    key={s.label}
                    onClick={() =>
                      i === 3
                        ? setModal('wallet')
                        : setView(i === 0 ? 'Family Tree' : i === 1 ? 'Directory & Threads' : 'Home & Offers')
                    }
                    className="flex min-h-24 items-center gap-3 rounded-xl border border-stone-200 bg-[#fffdfa] p-4 text-left transition hover:border-orange-300"
                  >
                    <span
                      className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${
                        [
                          'bg-orange-50 text-orange-700',
                          'bg-green-50 text-green-800',
                          'bg-rose-50 text-rose-800',
                          'bg-amber-50 text-amber-800',
                        ][i]
                      }`}
                    >
                      <Icon name={s.icon} />
                    </span>
                    <span>
                      <b className="text-sm font-semibold">{s.value}</b>
                      <span className="mt-1 block text-xs text-stone-600">{s.label}</span>
                    </span>
                  </button>
                ))}
              </section>

              <section className="mb-7 rounded-2xl border border-stone-200 bg-white p-4 md:p-5">
                <div className="mb-3 flex items-center gap-2">
                  <Icon name="search" className="!h-4 !w-4 text-orange-700" />
                  <h3 className="text-sm font-semibold">Find the right people. Discover new possibilities.</h3>
                  <span className="ml-auto hidden rounded bg-orange-50 px-2 py-1 text-xs text-orange-800 sm:block">
                    SMART SEARCH
                  </span>
                </div>
                <form
                  onSubmit={e => {
                    e.preventDefault();
                    setView('Directory & Threads');
                  }}
                  className="flex gap-2"
                >
                  <input
                    aria-label="Search community"
                    className={`${input} !mt-0 bg-[#fcfbf8]`}
                    placeholder="Try “Chartered Accountant in Sangli” or a name, business, gotra…"
                    value={query}
                    onChange={e => setQuery(e.target.value)}
                  />
                  <button className={`${button} bg-[#e65e17] text-white`}>
                    <Icon name="search" />
                    <span className="hidden sm:inline">Search</span>
                  </button>
                </form>
                <div className="mt-3 flex flex-wrap items-center gap-2 text-xs text-stone-600">
                  <span>Popular:</span>
                  {[
                    { label: 'Doctors', cat: 'doctor' },
                    { label: 'Chartered Accountants', cat: 'ca' },
                    { label: 'Entrepreneurs', cat: 'business' },
                    { label: 'Gotra & Members', cat: 'Members' },
                  ].map(x => (
                    <button
                      key={x.label}
                      className="min-h-8 rounded-full border border-stone-200 px-3 hover:bg-orange-50"
                      onClick={() => {
                        setQuery('');
                        setCategory(x.cat);
                        setView('Directory & Threads');
                      }}
                    >
                      {x.label}
                    </button>
                  ))}
                </div>
              </section>

              <div className="grid min-w-0 gap-7 xl:grid-cols-[minmax(0,1fr)_300px]">
                <div className="min-w-0">
                  <SectionHeading
                    title="A little scratch. A happy surprise."
                    subtitle="Exclusive offers from businesses in your community."
                    action="View all offers"
                    onClick={() => setModal('offers')}
                  />
                  <div className="grid gap-4 sm:grid-cols-3">
                    {offers.slice(0, 3).map(o => (
                      <ScratchCard
                        key={o.id}
                        offer={o}
                        claimed={scratchedIds.has(o.id)}
                        claim={() => handleClaimOffer(o)}
                      />
                    ))}
                  </div>
                  <p className="mt-3 flex items-center gap-1.5 text-xs text-stone-600">
                    <Icon name="gift" className="!h-3.5 !w-3.5 text-orange-700" />
                    Scratch. Discover. Support local. Earn points along the way.
                  </p>
                  <div className="mt-7">
                    <SectionHeading
                      title="Good people. Great businesses."
                      subtitle="Discover trusted professionals, right here at home."
                      action="Explore directory"
                      onClick={() => setView('Directory & Threads')}
                    />
                    <div className="grid gap-3 md:grid-cols-2">
                      {businesses.slice(0, 2).map(b => (
                        <BusinessCard
                          key={b.id}
                          business={b}
                          open={() => {
                            setSelectedBusinessId(b.id);
                            setModal('business');
                          }}
                        />
                      ))}
                    </div>
                  </div>
                </div>

                <div>
                  <SectionHeading title="Coming together" subtitle="Make space for meaningful connections." action="" onClick={() => {}} />
                  <div className="rounded-2xl border border-stone-200 bg-white p-4">
                    {events.slice(0, 2).map(e => {
                      const dt = formatEventDayMonth(e.event_date);
                      return (
                        <div key={e.id} className="mb-4 border-b border-stone-100 pb-4 last:mb-0 last:border-0 last:pb-0">
                          <div className="mb-3 flex items-center gap-3">
                            <div className="rounded-lg bg-orange-50 px-3 py-2 text-center text-orange-800">
                              <b className="block font-serif text-2xl">{dt.day}</b>
                              <span className="text-xs">{dt.month}</span>
                            </div>
                            <div>
                              <span className="text-xs uppercase text-orange-800">{e.type}</span>
                              <h4 className="mt-1 text-sm font-semibold">{e.title}</h4>
                            </div>
                          </div>
                          <p className="mb-1 flex items-center gap-1.5 text-xs text-stone-600">
                            <Icon name="pin" className="!h-3.5 !w-3.5" />
                            {e.location ?? 'Sangli District'}
                          </p>
                          <p className="ml-5 text-xs text-stone-600">{dt.fullTime}</p>
                          <button
                            onClick={() =>
                              setRsvps(r => (r.includes(e.id) ? r.filter(id => id !== e.id) : [...r, e.id]))
                            }
                            className={`${button} mt-3 w-full border border-orange-200 bg-orange-50 text-orange-800`}
                          >
                            {rsvps.includes(e.id) ? '✓ You’re attending' : 'I’m interested'}
                            <Icon name="arrow" className="!h-4 !w-4" />
                          </button>
                        </div>
                      );
                    })}
                  </div>
                  <button
                    onClick={() => setView('Events & Alerts')}
                    className="min-h-11 w-full text-xs font-semibold text-orange-800"
                  >
                    View all events →
                  </button>
                  <div className="mt-3 rounded-xl bg-[#f0f3e9] p-4">
                    <div className="flex items-center gap-2 text-sm font-semibold text-green-900">
                      <Icon name="heart" />A small act. A big difference.
                    </div>
                    <p className="mt-2 text-xs leading-5 text-stone-600">
                      Your connections can help someone find their next opportunity.
                    </p>
                    <button onClick={() => setModal('invite')} className="mt-2 min-h-11 text-xs font-bold text-green-900">
                      Invite your family & friends →
                    </button>
                  </div>
                </div>
              </div>
            </>
          )}

          {view === 'Directory & Threads' && (
            <>
              <div className="mb-5 flex flex-wrap gap-2" role="tablist">
                {[
                  { key: 'All', label: 'All' },
                  { key: 'doctor', label: 'Doctor' },
                  { key: 'ca', label: 'CA' },
                  { key: 'farmer', label: 'Farmer' },
                  { key: 'business', label: 'Business' },
                  { key: 'lawyer', label: 'Lawyer' },
                  { key: 'Members', label: 'Members Directory' },
                  { key: 'Threads', label: 'Threads' },
                ].map(c => (
                  <button
                    role="tab"
                    aria-selected={category === c.key}
                    key={c.key}
                    onClick={() => setCategory(c.key)}
                    className={`${button} ${
                      category === c.key ? 'bg-[#7f2826] text-white' : 'border border-stone-200 bg-white'
                    } !px-3`}
                  >
                    {c.label}
                  </button>
                ))}
              </div>
              <div className="mb-6 flex flex-wrap gap-3">
                <input
                  className={`${input} !mt-0 min-w-[220px] flex-1`}
                  aria-label="Search businesses or members"
                  placeholder={
                    category === 'Members'
                      ? 'Search member name, shakha, gotra, taluka, blood group…'
                      : 'Search business name, category, or Sangli address…'
                  }
                  value={query}
                  onChange={e => setQuery(e.target.value)}
                />
                <button
                  className={`${button} shrink-0 bg-orange-600 text-white`}
                  onClick={() => setModal(ownBusiness ? 'thread' : 'unlock')}
                >
                  <Icon name="plus" />
                  {ownBusiness ? 'Post thread' : 'Register business'}
                </button>
                {ownBusiness && (
                  <button
                    className={`${button} shrink-0 border border-orange-300 bg-orange-50 text-orange-900`}
                    onClick={() => setModal('create_offer')}
                  >
                    <Icon name="gift" />
                    Create scratch offer
                  </button>
                )}
              </div>

              {category === 'Threads' ? (
                <div className="space-y-4">
                  {threads.map(t => (
                    <article key={t.id} className="rounded-2xl border border-stone-200 bg-white p-6">
                      <p className="text-xs font-medium uppercase tracking-wide text-orange-800">
                        {t.business_profiles?.business_name ?? 'Member Business'} · {t.thread_type}
                      </p>
                      <h3 className="mt-2 text-lg font-semibold">{t.title}</h3>
                      <p className="my-3 text-sm leading-relaxed text-stone-600">{t.content}</p>
                      <p className="text-xs text-stone-500">
                        Posted {new Date(t.created_at).toLocaleDateString('en-IN')}
                      </p>
                    </article>
                  ))}
                  {!threads.length && (
                    <p className="py-10 text-sm text-stone-600">No business threads published yet.</p>
                  )}
                </div>
              ) : category === 'Members' ? (
                <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
                  {filteredMembers.map(m => (
                    <article key={m.id} className="rounded-2xl border border-stone-200 bg-white p-5">
                      <div className="flex items-center gap-3">
                        <Avatar name={m.full_name} photo={m.photo_url ?? ''} />
                        <div className="min-w-0">
                          <h3 className="truncate text-sm font-semibold">{m.full_name}</h3>
                          <p className="text-xs text-stone-600">{m.taluka_city ?? 'Sangli District'}</p>
                        </div>
                        {m.blood_group && (
                          <span className="ml-auto rounded-full bg-red-50 px-2.5 py-1 text-xs font-semibold text-red-800">
                            {m.blood_group}
                          </span>
                        )}
                      </div>
                      <dl className="mt-4 space-y-1 text-xs text-stone-600">
                        <div className="flex justify-between">
                          <dt>Shakha:</dt>
                          <dd className="font-medium text-stone-800">{m.shakha ?? 'Not specified'}</dd>
                        </div>
                        <div className="flex justify-between">
                          <dt>Gotra:</dt>
                          <dd className="font-medium text-stone-800">{m.gotra ?? 'Not specified'}</dd>
                        </div>
                        {m.birth_date && m.privacy_settings?.show_dob === 'public' && (
                          <div className="flex justify-between">
                            <dt>Birth date:</dt>
                            <dd className="font-medium text-stone-800">{m.birth_date}</dd>
                          </div>
                        )}
                      </dl>
                    </article>
                  ))}
                  {!filteredMembers.length && (
                    <p className="py-10 text-sm text-stone-600">No matching members found.</p>
                  )}
                </div>
              ) : (
                <div className="grid gap-4 md:grid-cols-2">
                  {filteredBusinesses.map(b => (
                    <BusinessCard
                      key={b.id}
                      business={b}
                      open={() => {
                        setSelectedBusinessId(b.id);
                        setModal('business');
                      }}
                    />
                  ))}
                  {!filteredBusinesses.length && (
                    <p className="py-10 text-sm text-stone-600">
                      No matching businesses. Try another name or category.
                    </p>
                  )}
                </div>
              )}
            </>
          )}

          {view === 'Family Tree' && (
            <>
              <div className="mb-6 flex flex-wrap gap-3">
                {(['Family tree', 'Referral network'] as const).map(t => (
                  <button
                    key={t}
                    className={`${button} ${treeTab === t ? 'bg-[#7f2826] text-white' : 'bg-white'}`}
                    onClick={() => setTreeTab(t)}
                  >
                    {t}
                  </button>
                ))}
                <button
                  className={`${button} ml-auto bg-orange-600 text-white`}
                  onClick={() => {
                    if (treeTab === 'Family tree') {
                      setEditingRelative(null);
                      setModal('relative');
                    } else {
                      setModal('invite');
                    }
                  }}
                >
                  <Icon name="plus" />
                  {treeTab === 'Family tree' ? 'Add family member' : 'Invite family'}
                </button>
              </div>
              {treeTab === 'Family tree' ? (
                <section className="rounded-2xl border border-stone-200 bg-white p-5 md:p-10">
                  <div className="mb-8 flex flex-wrap items-center justify-between gap-4">
                    <div>
                      <h3 className="font-serif text-2xl">आपली वंशावळ</h3>
                      <p className="mt-1 text-sm text-stone-600">
                        {currentProfile?.gotra ?? 'Sangli'} Gotra · {relatives.length + 1} family members
                      </p>
                    </div>
                    <input
                      aria-label="Search family by name or relation"
                      className={`${input} max-w-xs`}
                      value={query}
                      onChange={e => setQuery(e.target.value)}
                      placeholder="Search relative or relation…"
                    />
                  </div>
                  <div className="flex flex-wrap justify-center gap-5">
                    {relatives
                      .filter(r =>
                        `${r.relative_name} ${r.relation_type}`.toLowerCase().includes(query.toLowerCase())
                      )
                      .map(r => (
                        <div
                          key={r.id}
                          className="w-56 rounded-2xl border border-orange-200 bg-[#fffbf5] p-5 text-center"
                        >
                          <span className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-orange-100 font-serif text-xl text-orange-900">
                            {getInitials(r.relative_name)}
                          </span>
                          <b className="mt-3 block text-sm">{r.relative_name}</b>
                          <p className="mt-1 text-xs text-stone-600">{r.relation_type}</p>
                          <div className="mt-3 flex flex-wrap justify-center gap-1.5">
                            <span
                              className={`inline-block rounded-full px-2 py-1 text-xs ${
                                r.is_alive ? 'bg-green-50 text-green-800' : 'bg-stone-100 text-stone-700'
                              }`}
                            >
                              {r.is_alive ? 'हयात · Living' : 'स्वर्गवासी · Ancestor'}
                            </span>
                            <span
                              className={`inline-block rounded-full px-2 py-1 text-xs ${
                                r.invite_status === 'joined'
                                  ? 'bg-orange-100 text-orange-900'
                                  : r.invite_status === 'link_sent'
                                    ? 'bg-amber-50 text-amber-800'
                                    : 'bg-stone-100 text-stone-600'
                              }`}
                            >
                              {r.invite_status === 'joined'
                                ? '✓ Joined'
                                : r.invite_status === 'link_sent'
                                  ? 'Invite sent'
                                  : 'Offline entry'}
                            </span>
                          </div>
                          {(currentUser?.id === r.created_by_user_id || isSuperAdmin) && (
                            <button
                              type="button"
                              onClick={() => {
                                setEditingRelative(r);
                                setModal('relative');
                              }}
                              className="mt-3 inline-flex min-h-9 w-full items-center justify-center rounded-xl border border-orange-200 bg-white px-3 text-xs font-semibold text-orange-900 transition hover:bg-orange-50"
                            >
                              Edit details
                            </button>
                          )}
                        </div>
                      ))}
                  </div>
                  <div className="mx-auto h-12 w-px bg-orange-300" />
                  <div className="mx-auto max-w-60 rounded-2xl border-2 border-orange-500 bg-orange-50 p-5 text-center">
                    <Avatar name={displayName} photo={displayPhoto} />
                    <b className="mt-2 block text-sm">{displayName}</b>
                    <p className="mt-1 text-xs text-stone-600">
                      You · {currentProfile?.gotra ?? 'Gotra not set'}
                    </p>
                  </div>
                </section>
              ) : (
                <div className="rounded-2xl border border-stone-200 bg-white p-8 text-center">
                  <Icon name="tree" className="mx-auto !h-12 !w-12 text-orange-700" />
                  <h3 className="mt-4 font-serif text-2xl">Your circle starts with you.</h3>
                  <p className="mx-auto mt-3 max-w-md text-sm leading-6 text-stone-600">
                    Level 1 joined: <b>{data?.referralCounts.level1_count ?? 0}</b> · Level 2 joined:{' '}
                    <b>{data?.referralCounts.level2_count ?? 0}</b>. Your referral code is{' '}
                    <b>{referralCode}</b>.
                  </p>
                  <button onClick={() => setModal('invite')} className={`${button} mt-5 bg-orange-600 text-white`}>
                    Share your invitation
                  </button>
                </div>
              )}
            </>
          )}

          {view === 'Events & Alerts' && (
            <>
              {alerts.map(alert => (
                <div key={alert.id} className="mb-6 rounded-2xl border border-red-200 bg-red-50 p-5">
                  <span className="flex items-center gap-2 text-sm font-bold text-red-800">
                    <Icon name="heart" />
                    COMMUNITY ALERT
                  </span>
                  <h3 className="mt-3 text-lg font-semibold">{alert.title}</h3>
                  <p className="mt-2 text-sm text-stone-700">{alert.description}</p>
                  {alert.location && (
                    <p className="mt-2 text-xs font-medium text-red-900">Location: {alert.location}</p>
                  )}
                  <button
                    onClick={() => toast('Thank you! Your availability has been noted.')}
                    className={`${button} mt-4 bg-red-100 text-red-900`}
                  >
                    I’m available to help
                  </button>
                </div>
              ))}
              {newsFlashes.length > 0 && (
                <div className="mb-6 space-y-3">
                  {newsFlashes.map(nf => (
                    <div key={nf.id} className="rounded-2xl border border-orange-200 bg-[#fff7ec] p-5">
                      <span className="text-xs font-bold tracking-wider text-orange-800">NEWS FLASH</span>
                      <h3 className="mt-1 text-base font-semibold">{nf.title}</h3>
                      <p className="mt-1 text-sm text-stone-700">{nf.description}</p>
                    </div>
                  ))}
                </div>
              )}
              <div className="grid gap-5 md:grid-cols-2">
                {events.map(e => {
                  const dt = formatEventDayMonth(e.event_date);
                  return (
                    <article key={e.id} className="rounded-2xl border border-stone-200 bg-white p-6">
                      <span className="text-xs font-bold tracking-widest text-orange-800">
                        {dt.day} {dt.month} · EVENT
                      </span>
                      <h3 className="mt-4 font-serif text-2xl">{e.title}</h3>
                      <p className="my-2 text-sm text-stone-600">{e.description}</p>
                      <p className="mt-4 text-sm">
                        {e.location ?? 'Sangli'} · {dt.fullTime}
                      </p>
                      <button
                        onClick={() =>
                          setRsvps(r => (r.includes(e.id) ? r.filter(id => id !== e.id) : [...r, e.id]))
                        }
                        className={`${button} mt-5 ${
                          rsvps.includes(e.id) ? 'bg-green-100 text-green-900' : 'bg-orange-600 text-white'
                        }`}
                      >
                        {rsvps.includes(e.id) ? '✓ Attending · Cancel RSVP' : 'RSVP for this event'}
                      </button>
                    </article>
                  );
                })}
              </div>
            </>
          )}

          {view === 'My Profile' && (
            <section className="max-w-3xl rounded-2xl border border-stone-200 bg-white p-6 md:p-8">
              <div className="mb-7 flex flex-wrap items-center gap-4">
                <Avatar name={displayName} photo={displayPhoto} />
                <div>
                  <h3 className="text-lg font-semibold">Your profile. Your story.</h3>
                  <p className="text-sm text-stone-600">
                    {data?.mode === 'supabase'
                      ? 'Synced with Supabase PostgreSQL.'
                      : 'Running in Local Schema Preview mode.'}{' '}
                    Referral code: <b>{referralCode}</b>
                  </p>
                </div>
                <label className={`${button} cursor-pointer border border-stone-200`}>
                  Upload photo
                  <input
                    type="file"
                    accept="image/*"
                    className="sr-only"
                    onChange={e => handlePhotoUpload(e.target.files?.[0])}
                  />
                </label>
              </div>

              {data?.mode === 'local_preview' && data.demoUsers.length > 0 && (
                <div className="mb-6 rounded-xl border border-orange-200 bg-orange-50/70 p-4">
                  <label className="block text-xs font-semibold uppercase tracking-wide text-orange-900">
                    Preview Persona Switcher (Test Roles & Seed Data)
                    <select
                      className={`${input} !mt-2`}
                      value={currentUser?.id ?? ''}
                      onChange={async e => {
                        setPhotoDraft(null);
                        await switchLocalDemoUser(e.target.value);
                        await refreshData();
                        toast('Switched active preview account.');
                      }}
                    >
                      {data.demoUsers.map(item => (
                        <option key={item.user.id} value={item.user.id}>
                          {item.profile?.full_name ?? item.user.mobile_number} — {item.user.role} (
                          {item.user.credit_balance} pts)
                        </option>
                      ))}
                    </select>
                  </label>
                </div>
              )}

              {currentUser ? (
                <form
                  key={currentUser.id}
                  onSubmit={async e => {
                    e.preventDefault();
                    const fd = new FormData(e.currentTarget);
                    try {
                      await saveUserProfileAndMobile({
                        userId: currentUser.id,
                        mobileNumber: String(fd.get('mobile_number')),
                        fullName: String(fd.get('full_name')),
                        birthDate: String(fd.get('birth_date')) || null,
                        shakha: String(fd.get('shakha')) || null,
                        gotra: String(fd.get('gotra')) || null,
                        bloodGroup: String(fd.get('blood_group')) || null,
                        talukaCity: String(fd.get('taluka_city')) || null,
                        photoUrl: photoDraft ?? currentProfile?.photo_url ?? null,
                        privacySettings: {
                          show_mobile: fd.get('show_mobile') ? 'public' : 'relatives_only',
                          show_dob: fd.get('show_dob') ? 'public' : 'relatives_only',
                        },
                      });
                      setPhotoDraft(null);
                      await refreshData();
                      toast('Profile and privacy settings saved.');
                    } catch (err) {
                      toast(err instanceof Error ? err.message : 'Unable to save profile.');
                    }
                  }}
                >
                  <div className="grid gap-5 sm:grid-cols-2">
                    <label className="text-sm font-medium">
                      Full name
                      <input
                        required
                        name="full_name"
                        className={input}
                        defaultValue={currentProfile?.full_name ?? ''}
                      />
                    </label>
                    <label className="text-sm font-medium">
                      Birth date
                      <input
                        name="birth_date"
                        type="date"
                        className={input}
                        defaultValue={currentProfile?.birth_date ?? ''}
                      />
                    </label>
                    <label className="text-sm font-medium">
                      Mobile number
                      <input
                        required
                        name="mobile_number"
                        type="tel"
                        className={input}
                        defaultValue={currentUser.mobile_number}
                      />
                    </label>
                    <label className="text-sm font-medium">
                      Taluka / City
                      <input
                        name="taluka_city"
                        className={input}
                        defaultValue={currentProfile?.taluka_city ?? 'Sangli'}
                      />
                    </label>
                    <label className="text-sm font-medium">
                      Gotra · गोत्र
                      <input name="gotra" className={input} defaultValue={currentProfile?.gotra ?? ''} />
                    </label>
                    <label className="text-sm font-medium">
                      Shakha · शाखा
                      <select name="shakha" className={input} defaultValue={currentProfile?.shakha ?? SHAKHA_OPTIONS[0]}>
                        {SHAKHA_OPTIONS.map(x => (
                          <option key={x} value={x}>
                            {x}
                          </option>
                        ))}
                      </select>
                    </label>
                    <label className="text-sm font-medium">
                      Blood group
                      <select
                        name="blood_group"
                        className={input}
                        defaultValue={currentProfile?.blood_group ?? 'O+'}
                      >
                        {BLOOD_GROUPS.map(x => (
                          <option key={x} value={x}>
                            {x}
                          </option>
                        ))}
                      </select>
                    </label>
                  </div>

                  <h4 className="mb-4 mt-8 text-base font-semibold">Privacy comes first</h4>
                  <label className="mb-4 flex cursor-pointer items-center justify-between gap-4 rounded-xl bg-stone-50 p-4">
                    <span className="text-sm">
                      Show mobile number publicly
                      <span className="mt-1 block text-xs text-stone-600">
                        Unchecked restricts visibility to relatives only
                      </span>
                    </span>
                    <input
                      type="checkbox"
                      name="show_mobile"
                      className="h-5 w-5 accent-orange-600"
                      defaultChecked={currentProfile?.privacy_settings?.show_mobile === 'public'}
                    />
                  </label>
                  <label className="mb-5 flex cursor-pointer items-center justify-between gap-4 rounded-xl bg-stone-50 p-4">
                    <span className="text-sm">
                      Show birth date publicly
                      <span className="mt-1 block text-xs text-stone-600">
                        Visible in the community directory when checked
                      </span>
                    </span>
                    <input
                      type="checkbox"
                      name="show_dob"
                      className="h-5 w-5 accent-orange-600"
                      defaultChecked={currentProfile?.privacy_settings?.show_dob !== 'relatives_only'}
                    />
                  </label>
                  <button className={`${button} bg-orange-600 text-white`}>Save profile settings</button>
                </form>
              ) : (
                <button className={`${button} bg-orange-600 text-white`} onClick={() => setModal('login')}>
                  Sign in with Mobile OTP
                </button>
              )}

              <div className="mt-6 flex flex-wrap gap-3 border-t border-stone-200 pt-5">
                <button className={button} onClick={() => setModal('unlock')}>
                  {ownBusiness ? 'Edit business profile' : 'Register business profile'}
                </button>
                <button className={button} onClick={() => setModal('login')}>
                  Mobile OTP login
                </button>
                {isSuperAdmin && (
                  <button className={`${button} bg-amber-100 text-amber-950`} onClick={() => setModal('admin')}>
                    Super Admin console
                  </button>
                )}
                {isSupabaseConfigured && currentUser && (
                  <button
                    className={button}
                    onClick={async () => {
                      await signOutSession();
                      await refreshData();
                      toast('Signed out.');
                    }}
                  >
                    <Icon name="logout" />
                    Sign out
                  </button>
                )}
              </div>
            </section>
          )}

          {view === 'Seva Assistant' && (
            <section className="mx-auto max-w-3xl rounded-2xl border border-stone-200 bg-white p-5">
              <div className="mb-5 flex items-center gap-3 border-b border-stone-100 pb-4">
                <span className="rounded-xl bg-orange-50 p-3 text-orange-800">
                  <Icon name="chat" />
                </span>
                <div>
                  <h3 className="font-semibold">Seva · Your community companion</h3>
                  <p className="text-xs text-stone-600">
                    Queries live {data?.mode === 'supabase' ? 'Supabase' : 'schema-seeded'} Sangli records
                  </p>
                </div>
              </div>
              <div className="max-h-[480px] space-y-4 overflow-y-auto" aria-live="polite">
                {chat.map((m, i) => (
                  <div
                    key={i}
                    className={`max-w-[90%] whitespace-pre-line rounded-2xl p-4 text-sm leading-6 ${
                      m.from === 'you' ? 'ml-auto bg-[#7f2826] text-white' : 'bg-[#f8f4ed]'
                    }`}
                  >
                    {m.text}
                  </div>
                ))}
              </div>
              <div className="my-4 flex flex-wrap gap-2">
                {['Find doctors', 'Today’s offers', 'Next event', 'Kashyap gotra', 'Threads'].map(q => (
                  <button key={q} onClick={() => askSeva(q)} className={`${button} border border-stone-200 text-xs`}>
                    {q}
                  </button>
                ))}
              </div>
              <form
                onSubmit={e => {
                  e.preventDefault();
                  askSeva(chatInput);
                }}
                className="flex gap-2"
              >
                <input
                  className={`${input} !mt-0`}
                  aria-label="Ask Seva"
                  value={chatInput}
                  onChange={e => setChatInput(e.target.value)}
                  placeholder="How can I help you connect?"
                />
                <button className={`${button} bg-orange-600 text-white`} aria-label="Send message">
                  <Icon name="arrow" />
                </button>
              </form>
            </section>
          )}

          <footer className="mt-10 flex flex-wrap justify-between gap-3 border-t border-stone-200 pt-5 text-xs text-stone-600">
            <p>
              स्नेह. सेवा. संस्कार. <span className="ml-2">Built for our community, with care.</span>
            </p>
            <p>
              {data?.mode === 'supabase'
                ? 'Connected to Supabase PostgreSQL · RLS Enabled'
                : 'Local Schema Preview · Configure .env.local for live Supabase'}
            </p>
          </footer>
        </main>
      </div>

      <button
        onClick={() => setView('Seva Assistant')}
        className="fixed bottom-24 right-5 z-30 flex min-h-12 items-center gap-2 rounded-full bg-[#7f2826] px-4 text-sm font-semibold text-white shadow-lg lg:bottom-6"
      >
        <Icon name="chat" />
        <span>Ask Seva</span>
        <span className="h-1.5 w-1.5 rounded-full bg-orange-200" />
      </button>

      <nav
        aria-label="Mobile navigation"
        className="fixed inset-x-0 bottom-0 z-40 grid grid-cols-5 border-t border-stone-200 bg-[#fffdf9] px-1 pb-[env(safe-area-inset-bottom)] lg:hidden"
      >
        {nav.map(n => (
          <button
            key={n.label}
            onClick={() => {
              setView(n.label);
              setQuery('');
            }}
            className={`flex min-h-20 flex-col items-center justify-center gap-1 text-xs focus-visible:ring-2 focus-visible:ring-orange-600 ${
              view === n.label ? 'text-orange-800' : 'text-stone-600'
            }`}
          >
            <Icon name={n.icon} />
            {n.short}
          </button>
        ))}
      </nav>

      {notice && (
        <div
          role="status"
          className="fixed left-1/2 top-5 z-[70] w-[90%] max-w-md -translate-x-1/2 rounded-xl bg-slate-800 px-5 py-4 text-sm text-white shadow-xl"
        >
          {notice}
        </div>
      )}

      {currentUser && !currentUser.is_onboarded && !showWelcome && (
        <div className="fixed bottom-24 left-5 z-40 max-w-xs rounded-2xl border border-orange-200 bg-[#fffdf9] p-4 shadow-lg lg:bottom-6 lg:left-[280px]">
          <p className="font-serif text-lg font-semibold text-[#7f1d1d]">Welcome to your community.</p>
          <p className="mt-1 text-xs leading-5 text-stone-600">
            Accept community terms and link your referrer to complete onboarding.
          </p>
          <button className={`${button} mt-2 bg-orange-600 text-white`} onClick={() => setShowWelcome(true)}>
            Complete onboarding
            <Icon name="arrow" className="!h-4 !w-4" />
          </button>
        </div>
      )}

      {(modal || showWelcome) && (
        <Modal
          title={
            showWelcome
              ? 'एकत्र येऊया. पुढे जाऊया.'
              : {
                  wallet: 'Your credit wallet',
                  about: sanstha?.name ?? 'About our Sanstha',
                  offers: 'Today’s community offers',
                  invite: 'Invite your people',
                  relative: editingRelative ? 'Edit family member' : 'Add to your family tree',
                  business: selectedBusiness?.business_name ?? 'Business profile',
                  login: 'Welcome to your community',
                  admin: 'Super Admin · Sanstha console',
                  thread: 'Start a business conversation',
                  create_offer: 'Create daily scratch offer',
                  unlock: ownBusiness ? 'Edit your business profile' : 'Register your business',
                }[modal] || 'Your community'
          }
          close={() => {
            setModal('');
            setShowWelcome(false);
            setEditingRelative(null);
          }}
        >
          {showWelcome && currentUser && (
            <div>
              <p className="text-sm leading-7 text-stone-600">{sanstha?.about_text}</p>
              <label className="mt-4 flex min-h-11 items-center gap-3 text-sm">
                <input
                  type="checkbox"
                  checked={agreed}
                  onChange={e => setAgreed(e.target.checked)}
                  className="h-5 w-5 accent-orange-600"
                />
                I agree to the Terms & Conditions
              </label>
              {agreed && (
                <label className="mt-3 block text-sm">
                  Referral code / Referrer mobile number (optional)
                  <input
                    className={input}
                    value={referralInput}
                    onChange={e => setReferralInput(e.target.value)}
                    placeholder="e.g. JPBSS-MAK02"
                  />
                </label>
              )}
              <button
                disabled={!agreed}
                className={`${button} mt-5 w-full bg-orange-600 text-white disabled:bg-stone-300 disabled:text-stone-700`}
                onClick={async () => {
                  await completeOnboarding(currentUser.id, referralInput);
                  await refreshData();
                  setShowWelcome(false);
                  toast('Onboarding complete!');
                }}
              >
                Continue
              </button>
            </div>
          )}

          {modal === 'about' && (
            <>
              <div className="mb-5 text-center font-serif text-6xl text-orange-700">ॐ</div>
              <p className="text-sm leading-7 text-stone-600">
                {sanstha?.about_text ??
                  'Jai Parshuram Brahmin Seva Sanstha, District Sangli connects all Brahmin sub-sects.'}
              </p>
              <p className="mt-4 font-serif text-xl text-[#7f1d1d]">स्नेह. सेवा. संस्कार.</p>
            </>
          )}

          {modal === 'wallet' && (
            <>
              <div className="rounded-2xl bg-[#7f2826] p-6 text-white">
                <p className="text-sm text-orange-100">Your community credit balance</p>
                <p className="mt-2 font-serif text-5xl">
                  {points} <span className="text-base">points</span>
                </p>
              </div>
              <h3 className="my-5 font-semibold">Credit points ledger</h3>
              {ledger.map(entry => (
                <div key={entry.id} className="flex justify-between gap-4 border-b border-stone-100 py-3">
                  <div>
                    <p className="text-sm">{entry.description ?? entry.source_type}</p>
                    <p className="mt-1 text-xs text-stone-600">
                      {entry.source_type} · {new Date(entry.created_at).toLocaleString('en-IN')}
                    </p>
                  </div>
                  <b className="text-sm text-green-800">+{entry.points}</b>
                </div>
              ))}
              {!ledger.length && <p className="text-sm text-stone-600">No credit transactions recorded yet.</p>}
            </>
          )}

          {modal === 'offers' && (
            <div className="space-y-5">
              {offers.map(o => (
                <ScratchCard
                  key={o.id}
                  offer={o}
                  claimed={scratchedIds.has(o.id)}
                  claim={() => handleClaimOffer(o)}
                />
              ))}
            </div>
          )}

          {modal === 'invite' && (
            <>
              <p className="text-sm leading-6 text-stone-600">
                A stronger community starts with one connection. Your referral code is <b>{referralCode}</b>.
              </p>
              <input
                readOnly
                aria-label="Referral invitation link"
                className={`${input} my-5`}
                value={`${window.location.origin}/?ref=${referralCode}`}
              />
              <div className="flex flex-wrap gap-3">
                <a
                  className={`${button} bg-green-700 text-white`}
                  target="_blank"
                  rel="noreferrer"
                  href={`https://wa.me/?text=${encodeURIComponent(
                    `Join Jai Parshuram Brahmin Seva Sanstha, Sangli using code ${referralCode}: ${window.location.origin}/?ref=${referralCode}`
                  )}`}
                >
                  Share via WhatsApp
                </a>
                <button
                  className={`${button} border border-stone-200`}
                  onClick={() => {
                    navigator.clipboard
                      ?.writeText(`${window.location.origin}/?ref=${referralCode}`)
                      .then(() => toast('Invitation link copied.'))
                      .catch(() => toast('Select and copy the link above.'));
                  }}
                >
                  Copy link
                </button>
              </div>
            </>
          )}

          {modal === 'relative' && currentUser && (
            <form
              key={editingRelative?.id ?? 'new-relative'}
              onSubmit={async e => {
                e.preventDefault();
                const d = new FormData(e.currentTarget);
                try {
                  if (editingRelative) {
                    await updateFamilyRelative({
                      id: editingRelative.id,
                      relativeName: String(d.get('relative_name')),
                      relationType: String(d.get('relation_type')),
                      mobileNumber: String(d.get('mobile_number') ?? ''),
                      birthDate: String(d.get('birth_date') ?? ''),
                      isAlive: d.get('is_alive') === 'true',
                    });
                    toast('Family member updated.');
                  } else {
                    await addFamilyRelative({
                      createdByUserId: currentUser.id,
                      relativeName: String(d.get('relative_name')),
                      relationType: String(d.get('relation_type')),
                      mobileNumber: String(d.get('mobile_number') ?? ''),
                      birthDate: String(d.get('birth_date') ?? ''),
                      isAlive: d.get('is_alive') === 'true',
                    });
                    toast('Family member saved to family_and_ancestors.');
                  }
                  await refreshData();
                  setEditingRelative(null);
                  setModal('');
                } catch (err) {
                  toast(err instanceof Error ? err.message : 'Unable to save family member.');
                }
              }}
              className="space-y-4"
            >
              <label className="block text-sm">
                Full name
                <input
                  required
                  name="relative_name"
                  defaultValue={editingRelative?.relative_name ?? ''}
                  className={input}
                />
              </label>
              <label className="block text-sm">
                Relation (Father, Grandmother, Spouse, Daughter…)
                <input
                  required
                  name="relation_type"
                  defaultValue={editingRelative?.relation_type ?? ''}
                  className={input}
                />
              </label>
              <label className="block text-sm">
                Mobile number (optional — auto-links when they sign up!)
                <input
                  name="mobile_number"
                  type="tel"
                  defaultValue={editingRelative?.mobile_number ?? ''}
                  className={input}
                  placeholder="+919822009001"
                />
              </label>
              <label className="block text-sm">
                Birth date (optional)
                <input
                  name="birth_date"
                  type="date"
                  defaultValue={editingRelative?.birth_date ?? ''}
                  className={input}
                />
              </label>
              <label className="block text-sm">
                Status
                <select
                  required
                  name="is_alive"
                  defaultValue={editingRelative ? String(editingRelative.is_alive) : 'true'}
                  className={input}
                >
                  <option value="true">Living · हयात</option>
                  <option value="false">Deceased · स्वर्गवासी</option>
                </select>
              </label>
              <div className="flex flex-wrap gap-3">
                <button className={`${button} flex-1 bg-orange-600 text-white`}>
                  {editingRelative ? 'Save changes' : 'Add family member'}
                </button>
                {editingRelative && (
                  <button
                    type="button"
                    className={`${button} border border-red-200 bg-red-50 text-red-800`}
                    onClick={async () => {
                      try {
                        await deleteFamilyRelative(editingRelative.id);
                        await refreshData();
                        setEditingRelative(null);
                        setModal('');
                        toast('Family member removed.');
                      } catch (err) {
                        toast(err instanceof Error ? err.message : 'Unable to remove family member.');
                      }
                    }}
                  >
                    Remove
                  </button>
                )}
              </div>
            </form>
          )}

          {modal === 'login' && (
            <form
              onSubmit={async e => {
                e.preventDefault();
                try {
                  if (authStep === 0) {
                    await sendMobileOtp(authMobile);
                    setAuthStep(1);
                  } else {
                    await verifyMobileOtp(authMobile, authOtp, referralInput);
                    await refreshData();
                    setAuthStep(0);
                    setAuthOtp('');
                    setModal('');
                    toast('Signed in! Matching family invites are auto-linked.');
                  }
                } catch (err) {
                  toast(err instanceof Error ? err.message : 'Authentication failed.');
                }
              }}
            >
              <p className="mb-5 text-sm leading-6 text-stone-600">
                {authStep === 1
                  ? isSupabaseConfigured
                    ? 'Enter the 6-digit SMS OTP sent to your mobile number.'
                    : 'Preview mode: enter any 6-digit code (e.g. 123456). Try +919822009001 to test relative auto-linking!'
                  : 'Enter your mobile number to sign in or register.'}
              </p>
              {authStep === 0 ? (
                <>
                  <label className="block text-sm">
                    Mobile number
                    <input
                      required
                      className={input}
                      type="tel"
                      value={authMobile}
                      onChange={e => setAuthMobile(e.target.value)}
                      placeholder="+919822001004"
                    />
                  </label>
                  <label className="mt-3 block text-sm">
                    Referral code (optional for new members)
                    <input
                      className={input}
                      value={referralInput}
                      onChange={e => setReferralInput(e.target.value)}
                      placeholder="JPBSS-MAK02"
                    />
                  </label>
                </>
              ) : (
                <label className="block text-sm">
                  6-digit verification code
                  <input
                    required
                    className={input}
                    type="text"
                    maxLength={6}
                    value={authOtp}
                    onChange={e => setAuthOtp(e.target.value)}
                    placeholder="123456"
                  />
                </label>
              )}
              <button className={`${button} mt-5 w-full bg-orange-600 text-white`}>
                {authStep === 1 ? 'Verify OTP' : 'Send OTP'}
              </button>
            </form>
          )}

          {modal === 'unlock' && currentUser && (
            <form
              className="space-y-4"
              onSubmit={async e => {
                e.preventDefault();
                const d = new FormData(e.currentTarget);
                try {
                  await upsertOwnBusinessProfile({
                    userId: currentUser.id,
                    category: String(d.get('category')) as BusinessCategory,
                    businessName: String(d.get('business_name')),
                    description: String(d.get('description') ?? ''),
                    businessPhone: String(d.get('business_phone') ?? ''),
                    address: String(d.get('address') ?? ''),
                  });
                  await refreshData();
                  setModal('');
                  toast('Business profile saved!');
                } catch (err) {
                  toast(err instanceof Error ? err.message : 'Unable to save business profile.');
                }
              }}
            >
              <label className="block text-sm">
                Category
                <select name="category" className={input} defaultValue={ownBusiness?.category ?? 'business'}>
                  {(Object.keys(CATEGORY_LABELS) as BusinessCategory[]).map(c => (
                    <option key={c} value={c}>
                      {CATEGORY_LABELS[c]}
                    </option>
                  ))}
                </select>
              </label>
              <label className="block text-sm">
                Business / Practice name
                <input required name="business_name" className={input} defaultValue={ownBusiness?.business_name ?? ''} />
              </label>
              <label className="block text-sm">
                Business phone
                <input name="business_phone" className={input} defaultValue={ownBusiness?.business_phone ?? ''} />
              </label>
              <label className="block text-sm">
                Address (Sangli District)
                <input name="address" className={input} defaultValue={ownBusiness?.address ?? ''} />
              </label>
              <label className="block text-sm">
                Description
                <textarea
                  name="description"
                  rows={3}
                  className={`${input} py-3`}
                  defaultValue={ownBusiness?.description ?? ''}
                />
              </label>
              <button className={`${button} w-full bg-orange-600 text-white`}>Save business profile</button>
            </form>
          )}

          {modal === 'thread' && ownBusiness && (
            <form
              className="space-y-4"
              onSubmit={async e => {
                e.preventDefault();
                const d = new FormData(e.currentTarget);
                try {
                  await publishBusinessThread({
                    businessId: ownBusiness.id,
                    threadType: String(d.get('thread_type')) as BusinessThreadType,
                    title: String(d.get('title')),
                    content: String(d.get('content')),
                  });
                  await refreshData();
                  setCategory('Threads');
                  setModal('');
                  toast('Business thread published!');
                } catch (err) {
                  toast(err instanceof Error ? err.message : 'Could not publish thread.');
                }
              }}
            >
              <label className="block text-sm">
                Thread type
                <select name="thread_type" className={input}>
                  <option value="advertisement">Advertisement</option>
                  <option value="requirement">Requirement</option>
                </select>
              </label>
              <label className="block text-sm">
                Title
                <input required name="title" className={input} placeholder="What are you offering or looking for?" />
              </label>
              <label className="block text-sm">
                Content
                <textarea required name="content" className={`${input} py-3`} rows={4} />
              </label>
              <button className={`${button} bg-orange-600 text-white`}>Publish thread</button>
            </form>
          )}

          {modal === 'create_offer' && ownBusiness && (
            <form
              className="space-y-4"
              onSubmit={async e => {
                e.preventDefault();
                const d = new FormData(e.currentTarget);
                try {
                  await createScratchOffer({
                    businessId: ownBusiness.id,
                    offerTitle: String(d.get('offer_title')),
                    promoCode: String(d.get('promo_code')),
                    rewardPoints: Number(d.get('reward_points') ?? 10),
                    validDate: String(d.get('valid_date')),
                  });
                  await refreshData();
                  setModal('');
                  toast('Daily scratch offer created!');
                } catch (err) {
                  toast(err instanceof Error ? err.message : 'Could not create offer.');
                }
              }}
            >
              <label className="block text-sm">
                Offer title
                <input required name="offer_title" className={input} placeholder="e.g. 15% Off on Consultation" />
              </label>
              <label className="block text-sm">
                Promo code
                <input required name="promo_code" className={input} placeholder="SANGLI15" />
              </label>
              <label className="block text-sm">
                Reward points
                <input required name="reward_points" type="number" min="5" max="100" defaultValue="15" className={input} />
              </label>
              <label className="block text-sm">
                Valid date
                <input required name="valid_date" type="date" defaultValue={todayIso} className={input} />
              </label>
              <button className={`${button} bg-orange-600 text-white`}>Publish offer</button>
            </form>
          )}

          {modal === 'business' && selectedBusiness && (
            <>
              <p className="text-sm text-orange-800">
                {CATEGORY_LABELS[selectedBusiness.category]} · {selectedBusiness.address ?? 'Sangli District'}
              </p>
              <p className="my-3 text-sm text-stone-600">{selectedBusiness.description}</p>
              {selectedBusiness.business_phone && (
                <p className="mb-3 text-xs font-medium text-stone-700">Phone: {selectedBusiness.business_phone}</p>
              )}
              <div className="rounded-xl bg-amber-50 p-4 text-sm text-amber-900">
                ★ {Number(selectedBusiness.average_rating).toFixed(1)} / 5 · Auto-calculated rating
              </div>
              <h3 className="my-5 font-semibold">Community reviews</h3>
              <div className="space-y-3">
                {reviews
                  .filter(r => r.business_id === selectedBusiness.id)
                  .map(r => (
                    <div key={r.id} className="rounded-xl bg-stone-50 p-4 text-sm">
                      <div>{'★'.repeat(r.rating)}</div>
                      {r.review_text && <p className="mt-1">{r.review_text}</p>}
                      {r.owner_reply && (
                        <p className="mt-2 rounded-lg bg-white p-2.5 text-xs text-stone-700">
                          <b>Owner reply:</b> {r.owner_reply}
                        </p>
                      )}
                      {!r.owner_reply && currentUser?.id === selectedBusiness.user_id && (
                        <form
                          className="mt-2 flex gap-2"
                          onSubmit={async e => {
                            e.preventDefault();
                            const fd = new FormData(e.currentTarget);
                            await replyToBusinessReview(r.id, String(fd.get('reply')));
                            await refreshData();
                            toast('Owner reply posted.');
                          }}
                        >
                          <input required name="reply" placeholder="Write owner reply…" className={`${input} !mt-0`} />
                          <button className={`${button} bg-orange-100 text-orange-900`}>Reply</button>
                        </form>
                      )}
                    </div>
                  ))}
              </div>
              {currentUser && (
                <form
                  className="mt-5"
                  onSubmit={async e => {
                    e.preventDefault();
                    const d = new FormData(e.currentTarget);
                    try {
                      await submitBusinessReview({
                        businessId: selectedBusiness.id,
                        reviewerUserId: currentUser.id,
                        rating: Number(d.get('rating')),
                        reviewText: String(d.get('review_text')),
                      });
                      e.currentTarget.reset();
                      await refreshData();
                      toast('Review submitted! Business average rating updated.');
                    } catch (err) {
                      toast(err instanceof Error ? err.message : 'Unable to post review.');
                    }
                  }}
                >
                  <label className="text-sm">
                    Your rating
                    <select name="rating" className={input}>
                      {[5, 4, 3, 2, 1].map(n => (
                        <option key={n} value={n}>
                          {n} stars
                        </option>
                      ))}
                    </select>
                  </label>
                  <textarea
                    required
                    name="review_text"
                    aria-label="Write a review"
                    placeholder="Share your experience…"
                    className={`${input} py-3`}
                    rows={3}
                  />
                  <button className={`${button} mt-3 bg-orange-600 text-white`}>Post review</button>
                </form>
              )}
            </>
          )}

          {modal === 'admin' && isSuperAdmin && sanstha && currentUser && (
            <div className="space-y-6">
              <form
                className="space-y-3"
                onSubmit={async e => {
                  e.preventDefault();
                  const d = new FormData(e.currentTarget);
                  try {
                    await adminUpdateSansthaInfo({
                      id: sanstha.id,
                      name: String(d.get('sanstha_name')),
                      aboutText: String(d.get('about_text')),
                      updatedBy: currentUser.id,
                    });
                    await refreshData();
                    toast('Sanstha info updated.');
                  } catch (err) {
                    toast(err instanceof Error ? err.message : 'Update failed.');
                  }
                }}
              >
                <h3 className="font-semibold">Sanstha Info</h3>
                <label className="block text-sm">
                  Sanstha Name
                  <input required name="sanstha_name" defaultValue={sanstha.name} className={input} />
                </label>
                <label className="block text-sm">
                  About Text
                  <textarea
                    required
                    name="about_text"
                    rows={3}
                    defaultValue={sanstha.about_text ?? ''}
                    className={`${input} py-2`}
                  />
                </label>
                <button className={`${button} bg-[#7f2826] text-white`}>Update Sanstha Info</button>
              </form>

              <form
                className="space-y-3 border-t border-stone-200 pt-5"
                onSubmit={async e => {
                  e.preventDefault();
                  const d = new FormData(e.currentTarget);
                  try {
                    await adminPublishBroadcast({
                      type: String(d.get('type')) as BroadcastType,
                      title: String(d.get('title')),
                      description: String(d.get('description')),
                      eventDate: String(d.get('event_date')) || null,
                      location: String(d.get('location')) || null,
                    });
                    e.currentTarget.reset();
                    await refreshData();
                    toast('Broadcast / event published.');
                  } catch (err) {
                    toast(err instanceof Error ? err.message : 'Broadcast failed.');
                  }
                }}
              >
                <h3 className="font-semibold">Publish Broadcast / Event</h3>
                <label className="block text-sm">
                  Type
                  <select name="type" className={input}>
                    <option value="news_flash">News Flash</option>
                    <option value="alert">Alert</option>
                    <option value="event">Event</option>
                  </select>
                </label>
                <label className="block text-sm">
                  Title
                  <input required name="title" className={input} />
                </label>
                <label className="block text-sm">
                  Description
                  <textarea required name="description" rows={2} className={`${input} py-2`} />
                </label>
                <label className="block text-sm">
                  Location (optional)
                  <input name="location" className={input} />
                </label>
                <label className="block text-sm">
                  Event date (optional)
                  <input name="event_date" type="datetime-local" className={input} />
                </label>
                <button className={`${button} bg-orange-600 text-white`}>Publish broadcast</button>
              </form>

              <form
                className="space-y-3 border-t border-stone-200 pt-5"
                onSubmit={async e => {
                  e.preventDefault();
                  const d = new FormData(e.currentTarget);
                  const pts = Number(d.get('points'));
                  if (pts > 0) {
                    await adminAwardSansthaPoints({
                      targetUserId: currentUser.id,
                      points: pts,
                      description: String(d.get('description') || 'Sanstha reward'),
                    });
                    await refreshData();
                    toast(`Awarded +${pts} Sanstha reward points.`);
                  }
                }}
              >
                <h3 className="font-semibold">Award Sanstha Reward Points</h3>
                <label className="block text-sm">
                  Points
                  <input name="points" type="number" min="1" max="1000" defaultValue="25" className={input} />
                </label>
                <label className="block text-sm">
                  Description
                  <input name="description" defaultValue="Sanstha volunteer recognition" className={input} />
                </label>
                <button className={`${button} border border-stone-300 bg-white`}>Credit points</button>
              </form>
            </div>
          )}
        </Modal>
      )}
    </div>
  );
}

function Avatar({ name, photo }: { name: string; photo: string }) {
  const [failed, setFailed] = useState(false);
  useEffect(() => setFailed(false), [photo]);
  return photo && !failed ? (
    <img
      src={photo}
      onError={() => setFailed(true)}
      alt={name}
      className="h-10 w-10 shrink-0 rounded-full object-cover"
    />
  ) : (
    <span className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-full border-2 border-white bg-[#ead9c4] font-serif text-sm font-bold text-[#75472e]">
      {getInitials(name)}
    </span>
  );
}

function SectionHeading({
  title,
  subtitle,
  action,
  onClick,
}: {
  title: string;
  subtitle: string;
  action: string;
  onClick: () => void;
}) {
  return (
    <div className="mb-4 flex min-h-12 items-start justify-between gap-3">
      <div>
        <h3 className="font-serif text-xl font-semibold tracking-tight">{title}</h3>
        <p className="mt-1 text-xs leading-5 text-stone-600">{subtitle}</p>
      </div>
      {action && (
        <button onClick={onClick} className="min-h-11 shrink-0 text-xs font-semibold text-orange-800">
          {action} <span aria-hidden="true">↗</span>
        </button>
      )}
    </div>
  );
}

function BusinessCard({ business: b, open }: { business: BusinessProfile; open: () => void }) {
  const style = CATEGORY_STYLES[b.category];
  return (
    <button
      onClick={open}
      className="flex min-w-0 items-start gap-3 rounded-xl border border-stone-200 bg-white p-4 text-left transition hover:border-orange-300 focus-visible:ring-2 focus-visible:ring-orange-600"
    >
      <span className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-xl font-serif text-lg ${style.color}`}>
        {getInitials(b.business_name)}
      </span>
      <span className="min-w-0">
        <span className="block text-sm font-semibold">
          {b.business_name} <span className="text-green-800">✓</span>
        </span>
        <span className="mt-1 line-clamp-2 block text-xs text-stone-600">
          {CATEGORY_LABELS[b.category]} · {b.description ?? ''}
        </span>
        <span className="mt-2 flex flex-wrap items-center gap-2 text-xs text-stone-600">
          <Icon name="pin" className="!h-3 !w-3" />
          <span className="truncate">{b.address ?? 'Sangli District'}</span>
          <span className="text-amber-800">★ {Number(b.average_rating).toFixed(1)}</span>
        </span>
      </span>
    </button>
  );
}
