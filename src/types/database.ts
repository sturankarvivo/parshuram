export type UserRole = 'super_admin' | 'member' | 'business_user';
export type InviteStatus = 'not_applicable' | 'link_sent' | 'joined';
export type BusinessCategory = 'farmer' | 'business' | 'salaried' | 'doctor' | 'lawyer' | 'ca' | 'cs' | 'other';
export type BusinessThreadType = 'advertisement' | 'requirement';
export type BroadcastType = 'news_flash' | 'alert' | 'event';
export type CreditSourceType = 'daily_login' | 'referral_bonus' | 'scratch_offer' | 'sanstha_reward';
export type PrivacyVisibility = 'public' | 'relatives_only';

export interface PrivacySettings {
  show_mobile: PrivacyVisibility;
  show_dob: PrivacyVisibility;
}

export interface SansthaInfo {
  id: string;
  name: string;
  logo_url: string | null;
  about_text: string | null;
  updated_by: string | null;
  updated_at: string;
}

export interface DbUser {
  id: string;
  mobile_number: string;
  role: UserRole;
  referral_code: string;
  referred_by_id: string | null;
  is_onboarded: boolean;
  terms_accepted_at: string | null;
  credit_balance: number;
  created_at: string;
}

export interface UserProfile {
  id: string;
  user_id: string;
  full_name: string;
  birth_date: string | null;
  shakha: string | null;
  gotra: string | null;
  blood_group: string | null;
  taluka_city: string | null;
  photo_url: string | null;
  privacy_settings: PrivacySettings;
}

export interface FamilyAndAncestor {
  id: string;
  created_by_user_id: string;
  linked_user_id: string | null;
  relative_name: string;
  relation_type: string;
  mobile_number: string | null;
  birth_date: string | null;
  is_alive: boolean;
  invite_status: InviteStatus;
}

export interface BusinessProfile {
  id: string;
  user_id: string;
  category: BusinessCategory;
  business_name: string;
  description: string | null;
  business_phone: string | null;
  address: string | null;
  average_rating: number;
}

export interface BusinessThread {
  id: string;
  business_id: string;
  thread_type: BusinessThreadType;
  title: string;
  content: string;
  created_at: string;
  business_profiles?: {
    business_name: string;
    category: BusinessCategory;
  } | null;
}

export interface DailyScratchOffer {
  id: string;
  business_id: string;
  offer_title: string;
  promo_code: string;
  reward_points: number;
  valid_date: string;
  business_profiles?: {
    business_name: string;
    category: BusinessCategory;
  } | null;
}

export interface UserScratchedCard {
  id: string;
  user_id: string;
  offer_id: string;
  scratched_at: string;
}

export interface BusinessReview {
  id: string;
  business_id: string;
  reviewer_user_id: string;
  rating: number;
  review_text: string | null;
  owner_reply: string | null;
  created_at: string;
}

export interface BroadcastAndEvent {
  id: string;
  type: BroadcastType;
  title: string;
  description: string;
  event_date: string | null;
  location: string | null;
  is_active: boolean;
  created_at: string;
}

export interface CreditPointsLedgerEntry {
  id: string;
  user_id: string;
  points: number;
  source_type: CreditSourceType;
  description: string | null;
  created_at: string;
}

export interface ReferralCounts {
  level1_count: number;
  level2_count: number;
}
