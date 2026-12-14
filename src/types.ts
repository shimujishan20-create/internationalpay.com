export interface Timestamp {
  seconds: number;
  nanoseconds: number;
  toMillis: () => number;
  toDate: () => Date;
}

export function makeTimestamp(ms: number | null | undefined): Timestamp | null {
  if (typeof ms !== 'number' || !Number.isFinite(ms)) return null;
  const seconds = Math.floor(ms / 1000);
  const nanoseconds = (ms - seconds * 1000) * 1_000_000;
  return {
    seconds,
    nanoseconds,
    toMillis: () => ms,
    toDate: () => new Date(ms),
  };
}

export interface AuthUser {
  uid: string;
  email: string;
  emailVerified: boolean;
  isAdmin: boolean;
}

export type Language = 'bn' | 'en';

export type MainTab = 'home' | 'buy' | 'wallet' | 'me';

export type AuthScreenMode = 'onboarding' | 'register' | 'login' | 'verify_email';

export type TransactionType = 'deposit' | 'withdraw' | 'bonus' | 'buy_usd';

export type TransactionStatus = 'awaiting_payment' | 'pending' | 'completed' | 'cancelled';

export type OrderCategory = 'usdt_task' | 'usdt';

export type OrderRangeKey = '1-9' | '10-49' | '50-99' | '100-249' | '250-999';

export type OrderStatus = 'awaiting_payment' | 'submitted' | 'completed' | 'cancelled';

export type BuyNetwork = string;

export type PaymentProvider = string;

export type SupportSender = 'user' | 'support';

export type ReviewKind = 'deposit' | 'withdraw' | 'buy_usd';

export type ReviewStatus = 'pending' | 'approved' | 'rejected' | 'cancelled';

export type AccountStatus = 'active' | 'suspended';

export type NotificationKind = 'info' | 'bonus' | 'order' | 'warning';

export type HeroSlideAction = 'buy' | 'rewards' | 'team' | 'deposit';

export type RewardCategory =
  | 'task_complete'
  | 'refer_complete'
  | 'deposit_bonus'
  | 'package_bonus'
  | 'milestone'
  | 'promo';

export type RewardFrequency = 'once' | 'daily' | 'unlimited';

export interface PlatformReward {
  id: string;
  title: string;
  description: string;
  category: RewardCategory;
  rewardAmount: number;
  bonusPercent: number;
  minDepositRequired: number;
  minOrdersRequired: number;
  minReferralsRequired?: number;
  frequency: RewardFrequency;
  badgeText: string;
  enabled: boolean;
  sortOrder: number;
  createdAt?: Timestamp | null;
  updatedAt?: Timestamp | null;
}

export interface RewardClaimSummary {
  claimCount: number;
  lastClaimedDate: string;
}

export interface PaymentChannelConfig {
  id: string;
  name: string;
  accountAddress: string;
  instruction: string;
  allowDeposit: boolean;
  allowWithdraw: boolean;
  allowBuy: boolean;
  minAmount: number;
  feePercent: number;
  enabled: boolean;
}

export interface HeroSlideConfig {
  id: string;
  headline: string;
  sub: string;
  cta: string;
  action: HeroSlideAction;
  imageUrl: string;
}

export interface ReferralLevelConfig {
  level: number;
  label: string;
  percent: number;
}

export interface FaqEntry {
  id: string;
  q: string;
  a: string;
}

export interface AdminAnalyticsSummary {
  totalUsers: number;
  verifiedUsers: number;
  suspendedUsers: number;
  totalUserBalance: number;
  totalDepositApproved: number;
  totalWithdrawApproved: number;
  totalOrdersVolume: number;
  totalOrdersProfit: number;
  totalReferralPaid: number;
  todayDepositApproved: number;
  todayWithdrawApproved: number;
  todayOrdersCount: number;
  openSupportThreads: number;
  pendingReviewsCount: number;
}

export interface PlatformConfig {
  siteName: string;
  logoText: string;
  logoUrl: string;
  announcementEnabled: boolean;
  announcementText: string;
  maintenanceMode: boolean;
  maintenanceMessage: string;
  supportUrl: string;
  officialTelegramHandle: string;
  usdtRate: number;
  defaultBonusRate: number;
  minDeposit: number;
  maxDeposit: number;
  minWithdraw: number;
  maxWithdraw: number;
  orderExpiryMinutes: number;
  welcomeBonus: number;
  dailyCheckInBonus: number;
  registrationEnabled: boolean;
  depositEnabled: boolean;
  withdrawEnabled: boolean;
  planPurchaseEnabled: boolean;
  dailyCheckInEnabled: boolean;
  showTotalUsersOnHome: boolean;
  totalUsersDisplayOffset: number;
  defaultLanguage: Language;
  referralEnabled: boolean;
  referralOfferText: string;
  referralLevels: ReferralLevelConfig[];
  heroSlides: HeroSlideConfig[];
  paymentMethodsConfig: PaymentChannelConfig[];
  channels: Record<string, string>;
  founderNameBn: string;
  founderNameEn: string;
  founderTitle: string;
  policyStatementBn: string;
  policyStatementEn: string;
  supportWelcomeBn: string;
  supportWelcomeEn: string;
  supportAutoReplyBn: string;
  supportAutoReplyEn: string;
  quickSupportTopicsBn: string[];
  quickSupportTopicsEn: string[];
  faqItemsBn: FaqEntry[];
  faqItemsEn: FaqEntry[];
  buyGuideStepsBn: string[];
  buyGuideStepsEn: string[];
  withdrawGuideStepsBn: string[];
  withdrawGuideStepsEn: string[];
  updatedAt: Timestamp | null;
}

export interface PlatformPackage {
  id: string;
  category: OrderCategory;
  rangeKey: OrderRangeKey;
  provider: 'Binance' | 'OKX' | 'Bybit';
  amount: number;
  profit: number;
  rewardRate: number;
  settlementMins: number;
  verifiedMerchant: string;
  viewCount: number;
  enabled: boolean;
  sortOrder: number;
  updatedAt?: Timestamp | null;
}

export interface AppNotification {
  id: string;
  targetUserId: string; // 'ALL' for broadcast or specific uid
  title: string;
  body: string;
  kind: NotificationKind;
  createdAt: Timestamp | null;
}

export interface TeamMember {
  uid: string;
  shortCode: string;
  emailMasked: string;
  displayName: string;
  totalDeposit: number;
  totalIncome: number;
  commissionEarned: number;
  createdAt: Timestamp | null;
}

export interface AdminVaultRecord {
  username: string;
  updatedBy: string;
  updatedAt: Timestamp | null;
  envManaged?: boolean;
}

export interface AdminMemberRecord {
  uid: string;
  email: string;
  displayName: string;
  addedBy: string;
  createdAt: Timestamp | null;
}

export interface PendingReview {
  id: string;
  userId: string;
  userShortCode: string;
  userEmailMasked: string;
  kind: ReviewKind;
  txId: string;
  orderId: string;
  amount: number;
  bonusAmount: number;
  rewardRate: number;
  method: string;
  senderAccount: string;
  reference: string;
  status: ReviewStatus;
  adminNote: string;
  createdAt: Timestamp | null;
  updatedAt: Timestamp | null;
}

export interface UserProfile {
  uid: string;
  shortCode: string;
  email: string;
  displayName: string;
  emailVerified?: boolean;
  accountStatus?: AccountStatus;
  balance: number;
  totalDeposit: number;
  totalWithdraw: number;
  totalIncome: number;
  todayDate?: string;
  todayDeposit: number;
  todayDepositCount: number;
  todayWithdraw: number;
  todayWithdrawCount: number;
  todayIncome: number;
  usdtRate: number;
  usdtBonusRate: number;
  referralCode: string;
  referredBy: string;
  language: Language;
  welcomeBonusClaimed: boolean;
  dailyCheckInDate: string;
  createdAt: Timestamp | null;
  updatedAt: Timestamp | null;
}

export interface WalletTransaction {
  id: string;
  userId: string;
  type: TransactionType;
  title: string;
  amount: number;
  bonusAmount: number;
  status: TransactionStatus;
  method: string;
  senderAccount?: string;
  reference: string;
  orderId?: string;
  rewardRate: number;
  createdAt: Timestamp | null;
  updatedAt: Timestamp | null;
}

export interface AdminTransactionRow extends WalletTransaction {
  userEmail?: string;
  userShortCode?: string;
}

export interface UsdtOrder {
  id: string;
  userId: string;
  category: OrderCategory;
  rangeKey: OrderRangeKey;
  provider: string;
  network?: BuyNetwork;
  receiverAddress?: string;
  amount: number;
  profit: number;
  rewardRate: number;
  status: OrderStatus | 'active';
  txId: string;
  txHash?: string;
  senderAccount?: string;
  expiresAt?: Timestamp | null;
  createdAt: Timestamp | null;
  updatedAt: Timestamp | null;
}

export interface AdminOrderRow extends UsdtOrder {
  userEmail?: string;
  userShortCode?: string;
}

export interface PaymentMethod {
  id: string;
  userId: string;
  provider: PaymentProvider;
  label: string;
  accountNumber: string;
  accountHolder: string;
  isDefault: boolean;
  createdAt: Timestamp | null;
  updatedAt: Timestamp | null;
}

export interface SupportMessage {
  id: string;
  userId: string;
  sender: SupportSender;
  text: string;
  createdAt: Timestamp | null;
}

export interface AdminSupportThread {
  uid: string;
  email: string;
  displayName: string;
  shortCode: string;
  messages: SupportMessage[];
  lastMessageAt: Timestamp | null;
  needsReply: boolean;
}

export interface UsdtOffer {
  id: string;
  category: OrderCategory;
  rangeKey: OrderRangeKey;
  provider: 'Binance' | 'OKX' | 'Bybit';
  amount: number;
  profit: number;
  rewardRate: number;
  settlementMins: number;
  verifiedMerchant: string;
  viewCount?: number;
}

export const ADMIN_EMAIL = 'shimujishan20@gmail.com';

export const DEFAULT_PAYMENT_METHODS_CONFIG: PaymentChannelConfig[] = [
  {
    id: 'ch_bkash',
    name: 'bKash',
    accountAddress: '01711-004829',
    instruction: 'Personal Send Money করে TrxID ও আপনার নম্বর জমা দিন।',
    allowDeposit: true,
    allowWithdraw: true,
    allowBuy: false,
    minAmount: 1,
    feePercent: 0,
    enabled: true,
  },
  {
    id: 'ch_nagad',
    name: 'Nagad',
    accountAddress: '01819-006214',
    instruction: 'Personal Send Money করে TrxID ও আপনার নম্বর জমা দিন।',
    allowDeposit: true,
    allowWithdraw: true,
    allowBuy: false,
    minAmount: 1,
    feePercent: 0,
    enabled: true,
  },
  {
    id: 'ch_rocket',
    name: 'Rocket',
    accountAddress: '01912-0083417',
    instruction: 'Rocket Send Money করে TrxID ও আপনার নম্বর দিন।',
    allowDeposit: true,
    allowWithdraw: true,
    allowBuy: false,
    minAmount: 1,
    feePercent: 0,
    enabled: true,
  },
  {
    id: 'ch_binance_pay',
    name: 'Binance Pay',
    accountAddress: '482910443',
    instruction: 'শুধুমাত্র Binance Pay ID-তে সঠিক পরিমাণ পাঠিয়ে Order ID দিন।',
    allowDeposit: true,
    allowWithdraw: true,
    allowBuy: true,
    minAmount: 1,
    feePercent: 0,
    enabled: true,
  },
  {
    id: 'ch_usdt_trc20',
    name: 'USDT TRC20',
    accountAddress: 'TQn9Y2khEsLJW1ChVWFMSMeRDow5KcbLSE',
    instruction: 'শুধুমাত্র TRON (TRC20) নেটওয়ার্ক ব্যবহার করুন এবং TxHash দিন।',
    allowDeposit: true,
    allowWithdraw: true,
    allowBuy: true,
    minAmount: 5,
    feePercent: 0,
    enabled: true,
  },
  {
    id: 'ch_usdt_bep20',
    name: 'USDT BEP20',
    accountAddress: '0x71C7656EC7ab88b098defB751B7401B5f6d8976F',
    instruction: 'শুধুমাত্র BNB Smart Chain (BEP20) নেটওয়ার্ক ব্যবহার করুন।',
    allowDeposit: true,
    allowWithdraw: true,
    allowBuy: true,
    minAmount: 5,
    feePercent: 0,
    enabled: true,
  },
];

export const DEFAULT_CHANNELS: Record<string, string> = Object.fromEntries(
  DEFAULT_PAYMENT_METHODS_CONFIG.map((c) => [c.name, c.accountAddress])
);

export const DEFAULT_REFERRAL_LEVELS: ReferralLevelConfig[] = [
  { level: 1, label: 'Level 1', percent: 5 },
  { level: 2, label: 'Level 2', percent: 2 },
  { level: 3, label: 'Level 3', percent: 1 },
];

export const DEFAULT_BUY_GUIDE_STEPS_BN: string[] = [
  '১. "কিনুন" ট্যাবে গিয়ে USDT Task বিভাগ থেকে আপনার পছন্দের প্ল্যান নির্বাচন করুন।',
  '২. প্রথমে ওয়ালেটে পর্যাপ্ত ব্যালেন্স নিশ্চিত করুন (প্রয়োজনে "জমা দিন" থেকে bKash, Nagad, Rocket বা Binance দিয়ে ব্যালেন্স যোগ করুন)।',
  '৩. পছন্দের কার্ডে "ক্রয় অর্ডার নিন" ট্যাপ করুন এবং কনফার্মেশন পপআপে "প্ল্যান ক্রয় করুন" বাটনে চাপ দিন।',
  '৪. ব্যালেন্স থেকে মূল্য কেটে নিয়ে অর্ডারটি সফলভাবে জমা হবে এবং অ্যাডমিন যাচাইয়ের পর মূল USD ও মুনাফা আপনার ওয়ালেটে যোগ হবে।',
];

export const DEFAULT_BUY_GUIDE_STEPS_EN: string[] = [
  '1. Go to the Buy tab and choose a plan under USDT Task.',
  '2. Make sure your wallet has sufficient balance (or use Deposit via bKash, Nagad, Rocket, or Binance).',
  '3. Tap Take Buy Order on a plan and confirm by pressing Purchase Plan.',
  '4. The plan price is deducted from your wallet and once verified by admin, both principal and profit are credited.',
];

export const DEFAULT_WITHDRAW_GUIDE_STEPS_BN: string[] = [
  '১. "আমার > পেমেন্ট মাধ্যম ও নীতিমালা" থেকে আপনার bKash, Nagad, Rocket, Binance Pay বা USDT ঠিকানা যুক্ত করুন।',
  '২. ওয়ালেট থেকে "উত্তোলন" বাটনে ট্যাপ করুন এবং নির্ধারিত সীমার মধ্যে পরিমাণ লিখুন।',
  '৩. অনুরোধ পাঠালে অ্যাডমিন যাচাই করে আপনার মাধ্যমে পাঠিয়ে দেবেন। যাচাইয়ের আগে চাইলে বাতিল করে ব্যালেন্স ফেরত নিতে পারবেন।',
];

export const DEFAULT_WITHDRAW_GUIDE_STEPS_EN: string[] = [
  '1. Save your bKash, Nagad, Rocket, Binance Pay, or USDT wallet address under Me > Payment Methods.',
  '2. Tap Withdraw from Wallet or Me and enter an amount within the active limit.',
  '3. Once submitted, an admin verifies and processes your payout. You may cancel pending withdrawals for a refund.',
];

export const DEFAULT_FAQ_BN: FaqEntry[] = [
  {
    id: 'faq_bn_1',
    q: 'প্ল্যান / ক্রয় অর্ডার নিলে ব্যালেন্স থেকে টাকা ও লাভ কিভাবে কাজ করে?',
    a: '"কিনুন" ট্যাবে পছন্দের প্ল্যানে "ক্রয় অর্ডার নিন" ট্যাপ করুন। আপনার একাউন্ট ব্যালেন্সে পর্যাপ্ত USD থাকলে মূল পরিমাণ কেটে নিয়ে অর্ডারটি সফলভাবে সাবমিট হবে এবং নোটিফিকেশন পাবেন। অ্যাডমিন যাচাই সম্পন্ন করলে মূল USD ও নির্ধারিত মুনাফা আপনার ওয়ালেটে যুক্ত হবে।',
  },
  {
    id: 'faq_bn_2',
    q: 'কিভাবে নতুন একাউন্টে ওয়েলকাম বোনাস পাব?',
    a: 'ইমেইল ও পাসওয়ার্ড দিয়ে নিবন্ধন এবং ইমেইল যাচাই সম্পন্ন করলেই স্বয়ংক্রিয়ভাবে নির্ধারিত ওয়েলকাম বোনাস আপনার ওয়ালেটে যুক্ত হয়ে যায়।',
  },
  {
    id: 'faq_bn_3',
    q: 'আমার একাউন্টে ব্যালেন্স যোগ (Deposit) করব কিভাবে?',
    a: 'ওয়ালেট বা "কিনুন > USDT" থেকে bKash, Nagad, Rocket বা Binance-এর প্রদত্ত নম্বরে পেমেন্ট করে আপনার প্রেরক নম্বর ও TrxID/TxHash জমা দিন। অ্যাডমিন অনুমোদন করলে ব্যালেন্স ও বোনাস যুক্ত হবে।',
  },
  {
    id: 'faq_bn_4',
    q: 'কিভাবে টাকা উত্তোলন (Withdraw) করব?',
    a: 'প্রথমে "আমার > পেমেন্ট মাধ্যম ও নীতিমালা" থেকে আপনার bKash, Nagad, Rocket, Binance Pay বা USDT ঠিকানা যুক্ত করুন। এরপর ওয়ালেট থেকে উত্তোলন অনুরোধ পাঠালে অ্যাডমিন যাচাই করে পাঠিয়ে দেবেন।',
  },
  {
    id: 'faq_bn_5',
    q: 'আমার টিম রেফারেল কোড কিভাবে ব্যবহার করব?',
    a: '"আমার > আমার টিম" থেকে আপনার ইউনিক কোড, লিংক বা QR কোড শেয়ার করুন। তারা নিবন্ধনের সময় কোডটি বসালে আপনি লেভেল অনুযায়ী রেফার কমিশন পাবেন।',
  },
];

export const DEFAULT_FAQ_EN: FaqEntry[] = [
  {
    id: 'faq_en_1',
    q: 'How do plan orders and profits work?',
    a: 'In the Buy tab, tap Take Buy Order on any plan. If your wallet balance covers the plan price, the amount is deducted cleanly and your order is submitted with a confirmation notification. Once verified by admin, both principal and profit are credited.',
  },
  {
    id: 'faq_en_2',
    q: 'How do I receive the welcome bonus?',
    a: 'Registering for the first time and completing email verification automatically credits the configured welcome bonus to your available balance.',
  },
  {
    id: 'faq_en_3',
    q: 'How do I deposit funds into my wallet?',
    a: 'Open Deposit from Wallet or Buy > USDT, send the amount to the shown bKash, Nagad, Rocket, or Binance address, and submit your sender account and TrxID/TxHash for quick approval.',
  },
  {
    id: 'faq_en_4',
    q: 'How do withdrawals work?',
    a: 'Save your bKash, Nagad, Rocket, Binance Pay, or USDT address under Me > Payment Methods, then submit a withdrawal request from the Wallet tab. Pending withdrawals can be cancelled for a refund prior to approval.',
  },
  {
    id: 'faq_en_5',
    q: 'How does MyTeam referral tracking work?',
    a: 'Copy your invite code or shareable link from Me > MyTeam. When new members register with your code, your team count grows and multi-level commissions apply automatically.',
  },
];

export const DEFAULT_QUICK_TOPICS_BN = [
  'আমার USDT অর্ডার এখনো অপেক্ষমান',
  'জমা (Deposit) ভেরিফাই করতে চাই',
  'উত্তোলন (Withdraw) সময় কতক্ষণ?',
];

export const DEFAULT_QUICK_TOPICS_EN = [
  'My USDT order is still pending',
  'Please verify my deposit request',
  'How long do withdrawals take?',
];

export function normalizeTelegramHandle(raw: string | undefined | null): string {
  const cleaned = String(raw ?? '')
    .trim()
    .replace(/^https?:\/\/(t\.me|telegram\.me)\//i, '')
    .replace(/^@+/, '')
    .replace(/[^a-zA-Z0-9_]/g, '')
    .slice(0, 64);
  if (cleaned.length < 3) return '@International_Earning_Pay';
  return `@${cleaned}`;
}

export function getTelegramUrl(handle: string | undefined | null): string {
  const normalized = normalizeTelegramHandle(handle);
  return `https://t.me/${normalized.slice(1)}`;
}

export const DEFAULT_PLATFORM_CONFIG: PlatformConfig = {
  siteName: 'International Earning Pay',
  logoText: 'IEP',
  logoUrl: '/assets/aistudio/photo_2026-12-12_20-18-24_4ae191a5.jpg',
  announcementEnabled: false,
  announcementText: '',
  maintenanceMode: false,
  maintenanceMessage: '',
  supportUrl: '',
  officialTelegramHandle: '@International_Earning_Pay',
  usdtRate: 120,
  defaultBonusRate: 0,
  minDeposit: 1,
  maxDeposit: 100000,
  minWithdraw: 5,
  maxWithdraw: 100000,
  orderExpiryMinutes: 15,
  welcomeBonus: 5.5,
  dailyCheckInBonus: 0.25,
  registrationEnabled: true,
  depositEnabled: true,
  withdrawEnabled: true,
  planPurchaseEnabled: true,
  dailyCheckInEnabled: true,
  showTotalUsersOnHome: true,
  totalUsersDisplayOffset: 0,
  defaultLanguage: 'bn',
  referralEnabled: true,
  referralOfferText: '',
  referralLevels: DEFAULT_REFERRAL_LEVELS,
  heroSlides: [],
  paymentMethodsConfig: DEFAULT_PAYMENT_METHODS_CONFIG,
  channels: DEFAULT_CHANNELS,
  founderNameBn: 'ক্যাপ্টেন ডিএম মোঃ হাবিবুর রহমান',
  founderNameEn: 'Captain DM Md. Habibur Rahman',
  founderTitle: 'Founder & CEO',
  policyStatementBn:
    'International Earning Pay সর্বদা শতভাগ সততা ও স্বচ্ছতার সাথে প্রতিটি লেনদেন সম্পন্ন করে। আমাদের প্রতিষ্ঠানটি আন্তর্জাতিকভাবে বাইনান্স (Binance) কর্তৃপক্ষ এবং বাংলাদেশের বিকাশ (bKash), নগদ (Nagad), রকেট (Rocket) ও ব্যাংক ট্রান্সফার ব্যবস্থার প্রচলিত নিয়মকানুন ও নির্দেশনা যথাযথভাবে অনুসরণ করে পরিচালিত হয়। তাই আপনারা কোনো ধরনের দুশ্চিন্তা ছাড়াই সম্পূর্ণ নিরাপদে আপনাদের লেনদেন সম্পন্ন করতে পারবেন।',
  policyStatementEn:
    'International Earning Pay always completes every transaction with 100% honesty and transparency. Our organization operates in strict compliance with international Binance standards as well as the established rules and guidelines of Bangladesh’s bKash, Nagad, Rocket, and bank transfer systems—so you can transact safely with complete peace of mind.',
  supportWelcomeBn:
    'হ্যালো! আমি IEP সাপোর্ট ডেস্ক। জমা, উত্তোলন বা USDT অর্ডার নিয়ে যেকোনো প্রশ্ন লিখুন।',
  supportWelcomeEn:
    'Hello! Welcome to IEP Support Desk. Ask anything about deposits, withdrawals, or USDT orders.',
  supportAutoReplyBn:
    'আপনার বার্তাটি সাপোর্ট টিম পেয়েছে। আমাদের সাপোর্ট এজেন্ট দ্রুত উত্তর দেবেন।',
  supportAutoReplyEn:
    'Thanks for contacting IEP Support. An agent will review your wallet request and reply shortly.',
  quickSupportTopicsBn: DEFAULT_QUICK_TOPICS_BN,
  quickSupportTopicsEn: DEFAULT_QUICK_TOPICS_EN,
  faqItemsBn: DEFAULT_FAQ_BN,
  faqItemsEn: DEFAULT_FAQ_EN,
  buyGuideStepsBn: DEFAULT_BUY_GUIDE_STEPS_BN,
  buyGuideStepsEn: DEFAULT_BUY_GUIDE_STEPS_EN,
  withdrawGuideStepsBn: DEFAULT_WITHDRAW_GUIDE_STEPS_BN,
  withdrawGuideStepsEn: DEFAULT_WITHDRAW_GUIDE_STEPS_EN,
  updatedAt: null,
};

function normalizeStringArray(val: unknown, fallback: string[]): string[] {
  if (!Array.isArray(val)) return fallback;
  const cleaned = val.map((item) => String(item ?? '').trim()).filter(Boolean);
  return cleaned.length > 0 ? cleaned : fallback;
}

function normalizeFaqArray(val: unknown, fallback: FaqEntry[], prefix: string): FaqEntry[] {
  if (!Array.isArray(val)) return fallback;
  const cleaned = val
    .map((item, idx) => {
      if (!item || typeof item !== 'object') return null;
      const obj = item as Partial<FaqEntry>;
      const q = String(obj.q ?? '').trim();
      const a = String(obj.a ?? '').trim();
      if (!q || !a) return null;
      return {
        id: String(obj.id || `${prefix}_${idx + 1}`).trim() || `${prefix}_${idx + 1}`,
        q,
        a,
      };
    })
    .filter((entry): entry is FaqEntry => entry !== null);
  return cleaned.length > 0 ? cleaned : fallback;
}

export function normalizePlatformConfig(raw?: Partial<PlatformConfig> | null): PlatformConfig {
  const incomingMethods =
    Array.isArray(raw?.paymentMethodsConfig) && raw.paymentMethodsConfig.length > 0
      ? raw.paymentMethodsConfig
      : DEFAULT_PAYMENT_METHODS_CONFIG.map((m) => ({
          ...m,
          accountAddress: raw?.channels?.[m.name] ?? m.accountAddress,
        }));

  const syncedChannels: Record<string, string> = {
    ...(raw?.channels ?? {}),
  };
  for (const m of incomingMethods) {
    if (m.name) syncedChannels[m.name] = m.accountAddress;
  }

  const minDeposit =
    typeof raw?.minDeposit === 'number' && Number.isFinite(raw.minDeposit)
      ? Math.max(0.5, raw.minDeposit)
      : DEFAULT_PLATFORM_CONFIG.minDeposit;
  const maxDeposit =
    typeof raw?.maxDeposit === 'number' && Number.isFinite(raw.maxDeposit)
      ? Math.max(minDeposit, Math.min(100000, raw.maxDeposit))
      : DEFAULT_PLATFORM_CONFIG.maxDeposit;
  const minWithdraw =
    typeof raw?.minWithdraw === 'number' && Number.isFinite(raw.minWithdraw)
      ? Math.max(0.5, raw.minWithdraw)
      : DEFAULT_PLATFORM_CONFIG.minWithdraw;
  const maxWithdraw =
    typeof raw?.maxWithdraw === 'number' && Number.isFinite(raw.maxWithdraw)
      ? Math.max(minWithdraw, Math.min(100000, raw.maxWithdraw))
      : DEFAULT_PLATFORM_CONFIG.maxWithdraw;

  return {
    ...DEFAULT_PLATFORM_CONFIG,
    ...(raw ?? {}),
    siteName: raw?.siteName?.trim() || DEFAULT_PLATFORM_CONFIG.siteName,
    logoText: (raw?.logoText?.trim() || DEFAULT_PLATFORM_CONFIG.logoText).slice(0, 4).toUpperCase(),
    logoUrl: raw?.logoUrl?.trim() || DEFAULT_PLATFORM_CONFIG.logoUrl,
    announcementEnabled: Boolean(raw?.announcementEnabled),
    announcementText: raw?.announcementText ?? '',
    maintenanceMode: Boolean(raw?.maintenanceMode),
    maintenanceMessage: raw?.maintenanceMessage ?? '',
    supportUrl: raw?.supportUrl?.trim() ?? '',
    officialTelegramHandle: normalizeTelegramHandle(raw?.officialTelegramHandle),
    minDeposit,
    maxDeposit,
    minWithdraw,
    maxWithdraw,
    welcomeBonus:
      typeof raw?.welcomeBonus === 'number' && Number.isFinite(raw.welcomeBonus)
        ? raw.welcomeBonus
        : 5.5,
    dailyCheckInBonus:
      typeof raw?.dailyCheckInBonus === 'number' && Number.isFinite(raw.dailyCheckInBonus)
        ? raw.dailyCheckInBonus
        : 0.25,
    registrationEnabled: raw?.registrationEnabled !== false,
    depositEnabled: raw?.depositEnabled !== false,
    withdrawEnabled: raw?.withdrawEnabled !== false,
    planPurchaseEnabled: raw?.planPurchaseEnabled !== false,
    dailyCheckInEnabled: raw?.dailyCheckInEnabled !== false,
    showTotalUsersOnHome: raw?.showTotalUsersOnHome !== false,
    totalUsersDisplayOffset:
      typeof raw?.totalUsersDisplayOffset === 'number' && Number.isFinite(raw.totalUsersDisplayOffset)
        ? Math.max(0, Math.min(10000000, Math.round(raw.totalUsersDisplayOffset)))
        : 0,
    defaultLanguage: raw?.defaultLanguage === 'en' ? 'en' : 'bn',
    referralEnabled: raw?.referralEnabled !== false,
    referralOfferText: String(raw?.referralOfferText ?? '').trim(),
    referralLevels: Array.isArray(raw?.referralLevels)
      ? raw.referralLevels
      : DEFAULT_REFERRAL_LEVELS,
    heroSlides: Array.isArray(raw?.heroSlides) ? raw.heroSlides : [],
    paymentMethodsConfig: incomingMethods,
    channels: syncedChannels,
    founderNameBn:
      String(raw?.founderNameBn ?? '').trim() || DEFAULT_PLATFORM_CONFIG.founderNameBn,
    founderNameEn:
      String(raw?.founderNameEn ?? '').trim() || DEFAULT_PLATFORM_CONFIG.founderNameEn,
    founderTitle: String(raw?.founderTitle ?? '').trim() || DEFAULT_PLATFORM_CONFIG.founderTitle,
    policyStatementBn:
      String(raw?.policyStatementBn ?? '').trim() || DEFAULT_PLATFORM_CONFIG.policyStatementBn,
    policyStatementEn:
      String(raw?.policyStatementEn ?? '').trim() || DEFAULT_PLATFORM_CONFIG.policyStatementEn,
    supportWelcomeBn:
      String(raw?.supportWelcomeBn ?? '').trim() || DEFAULT_PLATFORM_CONFIG.supportWelcomeBn,
    supportWelcomeEn:
      String(raw?.supportWelcomeEn ?? '').trim() || DEFAULT_PLATFORM_CONFIG.supportWelcomeEn,
    supportAutoReplyBn:
      String(raw?.supportAutoReplyBn ?? '').trim() || DEFAULT_PLATFORM_CONFIG.supportAutoReplyBn,
    supportAutoReplyEn:
      String(raw?.supportAutoReplyEn ?? '').trim() || DEFAULT_PLATFORM_CONFIG.supportAutoReplyEn,
    quickSupportTopicsBn: normalizeStringArray(
      raw?.quickSupportTopicsBn,
      DEFAULT_QUICK_TOPICS_BN
    ),
    quickSupportTopicsEn: normalizeStringArray(
      raw?.quickSupportTopicsEn,
      DEFAULT_QUICK_TOPICS_EN
    ),
    faqItemsBn: normalizeFaqArray(raw?.faqItemsBn, DEFAULT_FAQ_BN, 'faq_bn'),
    faqItemsEn: normalizeFaqArray(raw?.faqItemsEn, DEFAULT_FAQ_EN, 'faq_en'),
    buyGuideStepsBn: normalizeStringArray(raw?.buyGuideStepsBn, DEFAULT_BUY_GUIDE_STEPS_BN),
    buyGuideStepsEn: normalizeStringArray(raw?.buyGuideStepsEn, DEFAULT_BUY_GUIDE_STEPS_EN),
    withdrawGuideStepsBn: normalizeStringArray(
      raw?.withdrawGuideStepsBn,
      DEFAULT_WITHDRAW_GUIDE_STEPS_BN
    ),
    withdrawGuideStepsEn: normalizeStringArray(
      raw?.withdrawGuideStepsEn,
      DEFAULT_WITHDRAW_GUIDE_STEPS_EN
    ),
  };
}

export function isSafeHttpsUrl(raw: string | undefined | null): boolean {
  if (!raw) return false;
  const trimmed = raw.trim();
  if (!trimmed || trimmed.length > 500) return false;
  try {
    const parsed = new URL(trimmed);
    return parsed.protocol === 'https:';
  } catch {
    return false;
  }
}

export function isSafeImageUrl(raw: string | undefined | null): boolean {
  if (!raw) return false;
  const trimmed = raw.trim();
  if (!trimmed || trimmed.length > 500) return false;
  if (trimmed.startsWith('/')) {
    return !trimmed.startsWith('//') && !/[\s<>"'`\\]/.test(trimmed);
  }
  return isSafeHttpsUrl(trimmed);
}

export function deriveRangeKey(amount: number): OrderRangeKey {
  if (amount < 10) return '1-9';
  if (amount < 50) return '10-49';
  if (amount < 100) return '50-99';
  if (amount < 250) return '100-249';
  return '250-999';
}

export const VALIDATION_LIMITS = {
  idPattern: /^[a-zA-Z0-9_-]+$/,
  codePattern: /^[A-Z0-9]+$/,
  displayNameMax: 80,
  titleMax: 80,
  methodMax: 60,
  senderAccountMin: 3,
  senderAccountMax: 100,
  referenceMin: 6,
  referenceMax: 120,
  labelMax: 60,
  accountNumberMin: 4,
  accountNumberMax: 100,
  accountHolderMax: 80,
  referralCodeMin: 4,
  referralCodeMax: 20,
  supportTextMax: 600,
  adminNoteMax: 200,
  maxAmount: 100000,
  maxUsdtRate: 10000,
} as const;

export function maskEmail(email: string): string {
  const parts = email.split('@');
  if (parts.length !== 2) return email;
  const [local, domain] = parts;
  const visible = local.slice(0, Math.min(4, local.length));
  const tld = domain.includes('.') ? domain.slice(domain.lastIndexOf('.') + 1) : domain;
  return `${visible}****${tld}`;
}

export function formatUsd(value: number): string {
  return Number.isFinite(value) ? value.toFixed(2) : '0.00';
}

export function roundMoney(value: number): number {
  return Math.round(value * 100) / 100;
}

export function formatTimestamp(ts: Timestamp | null | undefined, lang: Language): string {
  if (!ts) return lang === 'bn' ? 'এইমাত্র' : 'Just now';
  const d = ts.toDate();
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${pad(d.getDate())}/${pad(d.getMonth() + 1)}/${d.getFullYear()}, ${pad(d.getHours())}:${pad(d.getMinutes())}:${pad(d.getSeconds())}`;
}

export function formatCountdown(remainingMs: number): string {
  const clamped = Math.max(0, Math.floor(remainingMs / 1000));
  const mins = Math.floor(clamped / 60);
  const secs = clamped % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

export function getTodayIsoDate(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function createEntityId(prefix: string): string {
  const randomPart =
    typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function'
      ? crypto.randomUUID().replace(/-/g, '').slice(0, 14)
      : Math.random().toString(36).slice(2, 14);
  return `${prefix}_${Date.now().toString(36)}_${randomPart}`;
}
