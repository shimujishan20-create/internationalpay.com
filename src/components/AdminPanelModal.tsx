import { useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertCircle,
  ArrowDown,
  ArrowLeft,
  ArrowUp,
  BarChart3,
  Bell,
  Check,
  CheckCircle2,
  ChevronRight,
  ClipboardCheck,
  Copy,
  CreditCard,
  Download,
  Eye,
  EyeOff,
  FileText,
  Gift,
  Home,
  Image as ImageIcon,
  KeyRound,
  Layers,
  Loader2,
  Lock,
  Mail,
  Menu,
  MessageSquare,
  Package,
  Palette,
  Pencil,
  Plus,
  Receipt,
  RotateCcw,
  Search,
  Send,
  ShieldCheck,
  SlidersHorizontal,
  Trash2,
  UserCheck,
  UserPlus,
  Users,
  UserX,
  X,
} from 'lucide-react';
import { ORDER_RANGES, USDT_OFFERS } from '../data/catalog';
import { ApiError } from '../services/apiClient';
import {
  ADMIN_EMAIL,
  createEntityId,
  deriveRangeKey,
  formatTimestamp,
  formatUsd,
  isSafeHttpsUrl,
  isSafeImageUrl,
  normalizeTelegramHandle,
  roundMoney,
  type AccountStatus,
  type AdminAnalyticsSummary,
  type AdminMemberRecord,
  type AdminOrderRow,
  type AdminSupportThread,
  type AdminTransactionRow,
  type AdminVaultRecord,
  type AppNotification,
  type FaqEntry,
  type HeroSlideAction,
  type HeroSlideConfig,
  type Language,
  type NotificationKind,
  type OrderCategory,
  type OrderRangeKey,
  type PaymentChannelConfig,
  type PendingReview,
  type PlatformConfig,
  type PlatformPackage,
  type PlatformReward,
  type ReferralLevelConfig,
  type RewardCategory,
  type RewardFrequency,
  type UserProfile,
} from '../types';
import { MuktaEmblem } from './Illustrations';

type AdminTab =
  | 'overview'
  | 'reviews'
  | 'ledger'
  | 'users'
  | 'support'
  | 'packages'
  | 'rewards'
  | 'payments'
  | 'referrals'
  | 'controls'
  | 'content'
  | 'branding'
  | 'notifications'
  | 'access';

function escapeCsvCell(raw: unknown): string {
  let str = String(raw ?? '');
  if (/^[=+\-@\t\r]/.test(str)) {
    str = `'${str}`;
  }
  if (/[",\n\r]/.test(str)) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

function downloadCsvFile(filename: string, headers: string[], rows: unknown[][]): void {
  const csvLines = [
    headers.map(escapeCsvCell).join(','),
    ...rows.map((row) => row.map(escapeCsvCell).join(',')),
  ];
  const blob = new Blob([`\uFEFF${csvLines.join('\r\n')}`], {
    type: 'text/csv;charset=utf-8;',
  });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = filename;
  document.body.appendChild(anchor);
  anchor.click();
  document.body.removeChild(anchor);
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}

interface AdminPanelModalProps {
  open: boolean;
  onClose: () => void;
  onLockPanel: () => Promise<void> | void;
  onSessionExpired: () => void;
  lang: Language;
  currentUid: string;
  adminEmail: string;
  primaryAdminEmail: string;
  adminVault: AdminVaultRecord | null;
  adminMembers: AdminMemberRecord[];
  reviews: PendingReview[];
  users: UserProfile[];
  packages: PlatformPackage[];
  rewards: PlatformReward[];
  notifications: AppNotification[];
  supportThreads: AdminSupportThread[];
  transactions: AdminTransactionRow[];
  orders: AdminOrderRow[];
  analytics: AdminAnalyticsSummary;
  config: PlatformConfig;
  onCopyText: (val: string) => void;
  onResolveReview: (
    review: PendingReview,
    decision: 'approved' | 'rejected',
    adminNote: string
  ) => Promise<void>;
  onAdjustUserBalance: (
    target: UserProfile,
    direction: 'credit' | 'debit',
    amount: number,
    reason: string
  ) => Promise<void>;
  onSetUserStatus: (uid: string, status: AccountStatus) => Promise<void>;
  onVerifyUserEmail: (uid: string) => Promise<void>;
  onUpdateUserProfile: (
    uid: string,
    input: { displayName?: string; usdtRate?: number; usdtBonusRate?: number }
  ) => Promise<void>;
  onSavePackage: (pkg: Omit<PlatformPackage, 'updatedAt'>) => Promise<void>;
  onDeletePackage: (pkgId: string) => Promise<void>;
  onSeedDefaultPackages: () => Promise<void>;
  onSaveReward: (reward: Omit<PlatformReward, 'createdAt' | 'updatedAt'>) => Promise<void>;
  onDeleteReward: (rewardId: string) => Promise<void>;
  onSaveConfig: (next: Omit<PlatformConfig, 'updatedAt'>) => Promise<void>;
  onSendNotification: (input: {
    targetUserId: string;
    title: string;
    body: string;
    kind: NotificationKind;
  }) => Promise<void>;
  onDeleteNotification: (notifId: string) => Promise<void>;
  onUpdateVaultCredentials: (
    currentPassword: string,
    newUsername: string,
    newPassword: string
  ) => Promise<boolean>;
  onGrantAdminAccess: (target: UserProfile) => Promise<void>;
  onRevokeAdminAccess: (uid: string) => Promise<void>;
  onChangePrimaryAdminEmail: (newEmail: string, currentPassword: string) => Promise<boolean>;
  onReplySupport: (targetUid: string, text: string) => Promise<void>;
  onDeleteSupportThread: (targetUid: string) => Promise<void>;
}

function emptyPackageDraft(
  nextSort: number,
  category: OrderCategory = 'usdt_task'
): Omit<PlatformPackage, 'updatedAt'> {
  return {
    id: '',
    category,
    rangeKey: '10-49',
    provider: 'Binance',
    amount: 10,
    profit: 0.5,
    rewardRate: 5,
    settlementMins: 15,
    verifiedMerchant: 'Binance',
    viewCount: 0,
    enabled: true,
    sortOrder: nextSort,
  };
}

function emptyChannelDraft(): PaymentChannelConfig {
  return {
    id: createEntityId('ch'),
    name: '',
    accountAddress: '',
    instruction: '',
    allowDeposit: true,
    allowWithdraw: true,
    allowBuy: false,
    minAmount: 1,
    feePercent: 0,
    enabled: true,
  };
}

function emptyRewardDraft(nextSort: number): Omit<PlatformReward, 'createdAt' | 'updatedAt'> {
  return {
    id: '',
    title: '',
    description: '',
    category: 'task_complete',
    rewardAmount: 2,
    bonusPercent: 0,
    minDepositRequired: 0,
    minOrdersRequired: 0,
    minReferralsRequired: 0,
    frequency: 'once',
    badgeText: '',
    enabled: true,
    sortOrder: nextSort,
  };
}

function serializeConfigWithoutTimestamp(cfg: Omit<PlatformConfig, 'updatedAt'>): string {
  return JSON.stringify({
    siteName: cfg.siteName,
    logoText: cfg.logoText,
    logoUrl: cfg.logoUrl,
    announcementEnabled: cfg.announcementEnabled,
    announcementText: cfg.announcementText,
    maintenanceMode: cfg.maintenanceMode,
    maintenanceMessage: cfg.maintenanceMessage,
    supportUrl: cfg.supportUrl,
    officialTelegramHandle: cfg.officialTelegramHandle,
    usdtRate: cfg.usdtRate,
    defaultBonusRate: cfg.defaultBonusRate,
    minDeposit: cfg.minDeposit,
    maxDeposit: cfg.maxDeposit,
    minWithdraw: cfg.minWithdraw,
    maxWithdraw: cfg.maxWithdraw,
    orderExpiryMinutes: cfg.orderExpiryMinutes,
    welcomeBonus: cfg.welcomeBonus,
    dailyCheckInBonus: cfg.dailyCheckInBonus,
    registrationEnabled: cfg.registrationEnabled,
    depositEnabled: cfg.depositEnabled,
    withdrawEnabled: cfg.withdrawEnabled,
    planPurchaseEnabled: cfg.planPurchaseEnabled,
    dailyCheckInEnabled: cfg.dailyCheckInEnabled,
    showTotalUsersOnHome: cfg.showTotalUsersOnHome,
    totalUsersDisplayOffset: cfg.totalUsersDisplayOffset,
    defaultLanguage: cfg.defaultLanguage,
    referralEnabled: cfg.referralEnabled,
    referralOfferText: cfg.referralOfferText,
    referralLevels: cfg.referralLevels,
    heroSlides: cfg.heroSlides,
    paymentMethodsConfig: cfg.paymentMethodsConfig,
    founderNameBn: cfg.founderNameBn,
    founderNameEn: cfg.founderNameEn,
    founderTitle: cfg.founderTitle,
    policyStatementBn: cfg.policyStatementBn,
    policyStatementEn: cfg.policyStatementEn,
    supportWelcomeBn: cfg.supportWelcomeBn,
    supportWelcomeEn: cfg.supportWelcomeEn,
    supportAutoReplyBn: cfg.supportAutoReplyBn,
    supportAutoReplyEn: cfg.supportAutoReplyEn,
    quickSupportTopicsBn: cfg.quickSupportTopicsBn,
    quickSupportTopicsEn: cfg.quickSupportTopicsEn,
    faqItemsBn: cfg.faqItemsBn,
    faqItemsEn: cfg.faqItemsEn,
    buyGuideStepsBn: cfg.buyGuideStepsBn,
    buyGuideStepsEn: cfg.buyGuideStepsEn,
    withdrawGuideStepsBn: cfg.withdrawGuideStepsBn,
    withdrawGuideStepsEn: cfg.withdrawGuideStepsEn,
  });
}

export function AdminPanelModal({
  open,
  onClose,
  onLockPanel,
  onSessionExpired,
  lang,
  currentUid,
  adminEmail,
  primaryAdminEmail,
  adminVault,
  adminMembers,
  reviews,
  users,
  packages,
  rewards,
  notifications,
  supportThreads,
  transactions,
  orders,
  analytics,
  config,
  onCopyText,
  onResolveReview,
  onAdjustUserBalance,
  onSetUserStatus,
  onVerifyUserEmail,
  onUpdateUserProfile,
  onSavePackage,
  onDeletePackage,
  onSeedDefaultPackages,
  onSaveReward,
  onDeleteReward,
  onSaveConfig,
  onSendNotification,
  onDeleteNotification,
  onUpdateVaultCredentials,
  onGrantAdminAccess,
  onRevokeAdminAccess,
  onChangePrimaryAdminEmail,
  onReplySupport,
  onDeleteSupportThread,
}: AdminPanelModalProps) {
  const bn = lang === 'bn';
  const [tab, setTab] = useState<AdminTab>('overview');
  const [mobileNavOpen, setMobileNavOpen] = useState(false);
  
  useEffect(() => {
    if (open && typeof window !== 'undefined' && window.innerWidth < 1024) {
      setMobileNavOpen(true);
    }
  }, [open]);

  const [mobileChatView, setMobileChatView] = useState<'list' | 'chat'>('list');
  const [busyKey, setBusyKey] = useState<string | null>(null);
  const [panelError, setPanelError] = useState<string | null>(null);
  const [panelSuccess, setPanelSuccess] = useState<string | null>(null);
  const [pendingLeaveAction, setPendingLeaveAction] = useState<'lock' | 'exit' | null>(null);

  // Reviews state
  const [reviewFilter, setReviewFilter] = useState<'pending' | 'all'>('pending');
  const [reviewNotes, setReviewNotes] = useState<Record<string, string>>({});

  // Ledger state
  const [ledgerSubTab, setLedgerSubTab] = useState<'transactions' | 'orders'>('transactions');
  const [ledgerSearch, setLedgerSearch] = useState('');
  const [ledgerStatusFilter, setLedgerStatusFilter] = useState<string>('all');

  // Users state
  const [userSearch, setUserSearch] = useState('');
  const [userFilter, setUserFilter] = useState<'all' | 'active' | 'suspended'>('all');
  const [adjustUid, setAdjustUid] = useState<string | null>(null);
  const [adjustDir, setAdjustDir] = useState<'credit' | 'debit'>('credit');
  const [adjustAmount, setAdjustAmount] = useState('');
  const [adjustReason, setAdjustReason] = useState('');
  const [editUserUid, setEditUserUid] = useState<string | null>(null);
  const [editUserName, setEditUserName] = useState('');
  const [editUserRate, setEditUserRate] = useState('');
  const [editUserBonusRate, setEditUserBonusRate] = useState('');

  // Content CMS language switcher
  const [contentLang, setContentLang] = useState<Language>('bn');
  const [confirmDeleteChatUid, setConfirmDeleteChatUid] = useState<string | null>(null);

  // Packages state
  const [pkgCategoryFilter, setPkgCategoryFilter] = useState<OrderCategory>('usdt_task');
  const [editingPkg, setEditingPkg] = useState<Omit<PlatformPackage, 'updatedAt'> | null>(null);

  // Rewards state
  const [editingReward, setEditingReward] = useState<Omit<
    PlatformReward,
    'createdAt' | 'updatedAt'
  > | null>(null);

  // Unified config draft
  const [draft, setDraft] = useState<Omit<PlatformConfig, 'updatedAt'>>(() => {
    const { updatedAt: _u, ...rest } = config;
    return rest;
  });
  const [newChannel, setNewChannel] = useState<PaymentChannelConfig | null>(null);
  const [editingChannelId, setEditingChannelId] = useState<string | null>(null);
  const [previewSlideIdx, setPreviewSlideIdx] = useState(0);
  const [lastAddedSlideId, setLastAddedSlideId] = useState<string | null>(null);

  const savedSnapshot = useMemo(() => serializeConfigWithoutTimestamp(config), [config]);
  const draftSnapshot = useMemo(() => serializeConfigWithoutTimestamp(draft), [draft]);
  const isConfigDirty = draftSnapshot !== savedSnapshot;
  const lastSyncedSnapshotRef = useRef<string>(savedSnapshot);
  const forceSyncNextConfigRef = useRef<boolean>(false);

  // Notifications state
  const [notifTarget, setNotifTarget] = useState<string>('ALL');
  const [notifKind, setNotifKind] = useState<NotificationKind>('info');
  const [notifTitle, setNotifTitle] = useState('');
  const [notifBody, setNotifBody] = useState('');

  // Access & Password state
  const effectivePrimaryEmail = (primaryAdminEmail || ADMIN_EMAIL).trim().toLowerCase();
  const [vaultUserInput, setVaultUserInput] = useState(adminVault?.username ?? 'admin');
  const [currentPassInput, setCurrentPassInput] = useState('');
  const [newPassInput, setNewPassInput] = useState('');
  const [confirmPassInput, setConfirmPassInput] = useState('');
  const [showVaultPass, setShowVaultPass] = useState(false);
  const [accessError, setAccessError] = useState<string | null>(null);
  const [accessSuccess, setAccessSuccess] = useState<string | null>(null);
  const [selectedNewAdminUid, setSelectedNewAdminUid] = useState('');
  const [primaryEmailInput, setPrimaryEmailInput] = useState(effectivePrimaryEmail);
  const [emailCurrentPassInput, setEmailCurrentPassInput] = useState('');
  const [emailChangeError, setEmailChangeError] = useState<string | null>(null);
  const [emailChangeSuccess, setEmailChangeSuccess] = useState<string | null>(null);

  // Live Support Chat state
  const [supportSearch, setSupportSearch] = useState('');
  const [selectedSupportUid, setSelectedSupportUid] = useState<string>('');
  const [supportReplyDraft, setSupportReplyDraft] = useState('');
  const supportChatEndRef = useRef<HTMLDivElement | null>(null);

  const realUsersCount = Math.max(analytics.totalUsers, users.length);
  const currentHomeUsersDisplay =
    realUsersCount + Math.max(0, Math.round(draft.totalUsersDisplayOffset || 0));
  const [homeUserCountInput, setHomeUserCountInput] = useState<string>(() =>
    String(
      Math.max(analytics.totalUsers, users.length) +
        Math.max(0, Math.round(config.totalUsersDisplayOffset || 0))
    )
  );

  useEffect(() => {
    setHomeUserCountInput(
      String(
        Math.max(analytics.totalUsers, users.length) +
          Math.max(0, Math.round(config.totalUsersDisplayOffset || 0))
      )
    );
  }, [config.totalUsersDisplayOffset, analytics.totalUsers, users.length]);

  useEffect(() => {
    if (adminVault?.username) {
      setVaultUserInput(adminVault.username);
    }
  }, [adminVault?.username]);

  useEffect(() => {
    setPrimaryEmailInput(effectivePrimaryEmail);
  }, [effectivePrimaryEmail]);

  // Only sync incoming server config into draft when server data changes and user has no unsaved edits (or right after Save)
  useEffect(() => {
    if (lastSyncedSnapshotRef.current === savedSnapshot) {
      return;
    }
    if (forceSyncNextConfigRef.current || draftSnapshot === lastSyncedSnapshotRef.current) {
      forceSyncNextConfigRef.current = false;
      lastSyncedSnapshotRef.current = savedSnapshot;
      const { updatedAt: _u, ...rest } = config;
      setDraft(rest);
    }
  }, [config, savedSnapshot, draftSnapshot]);

  // Escape closes only inline editors/confirmations, never kicks the admin out of /admin
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== 'Escape') return;
      if (mobileNavOpen) {
        setMobileNavOpen(false);
      } else if (pendingLeaveAction) {
        setPendingLeaveAction(null);
      } else if (editingPkg) {
        setEditingPkg(null);
      } else if (editingReward) {
        setEditingReward(null);
      } else if (newChannel) {
        setNewChannel(null);
      } else if (editingChannelId) {
        setEditingChannelId(null);
      } else if (adjustUid) {
        setAdjustUid(null);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, mobileNavOpen, pendingLeaveAction, editingPkg, editingReward, newChannel, editingChannelId, adjustUid]);

  const pendingReviews = useMemo(
    () => reviews.filter((r) => r.status === 'pending'),
    [reviews]
  );

  const visibleReviews = reviewFilter === 'pending' ? pendingReviews : reviews;

  const filteredUsers = useMemo(() => {
    const q = userSearch.trim().toLowerCase();
    return users.filter((u) => {
      const st = u.accountStatus ?? 'active';
      if (userFilter !== 'all' && st !== userFilter) return false;
      if (!q) return true;
      return (
        u.email.toLowerCase().includes(q) ||
        u.displayName.toLowerCase().includes(q) ||
        u.shortCode.toLowerCase().includes(q) ||
        u.referralCode.toLowerCase().includes(q)
      );
    });
  }, [users, userSearch, userFilter]);

  const totalUserBalance = useMemo(
    () => users.reduce((sum, u) => sum + (Number.isFinite(u.balance) ? u.balance : 0), 0),
    [users]
  );

  const visiblePackages = useMemo(() => {
    return [...packages]
      .filter((p) => p.category === pkgCategoryFilter)
      .sort((a, b) => a.sortOrder - b.sortOrder || a.amount - b.amount);
  }, [packages, pkgCategoryFilter]);

  const userMapByCode = useMemo(() => {
    const map = new Map<string, UserProfile>();
    for (const u of users) map.set(u.uid, u);
    return map;
  }, [users]);

  const sortedRewards = useMemo(
    () => [...rewards].sort((a, b) => a.sortOrder - b.sortOrder || a.rewardAmount - b.rewardAmount),
    [rewards]
  );

  const waitingSupportCount = useMemo(
    () => supportThreads.filter((th) => th.needsReply).length,
    [supportThreads]
  );

  const filteredSupportThreads = useMemo(() => {
    const q = supportSearch.trim().toLowerCase();
    if (!q) return supportThreads;
    return supportThreads.filter(
      (th) =>
        th.email.toLowerCase().includes(q) ||
        th.displayName.toLowerCase().includes(q) ||
        th.shortCode.toLowerCase().includes(q) ||
        th.messages.some((m) => m.text.toLowerCase().includes(q))
    );
  }, [supportThreads, supportSearch]);

  const activeSupportThread = useMemo(() => {
    if (selectedSupportUid) {
      const match = supportThreads.find((th) => th.uid === selectedSupportUid);
      if (match) return match;
    }
    return filteredSupportThreads[0] ?? supportThreads[0] ?? null;
  }, [selectedSupportUid, supportThreads, filteredSupportThreads]);

  useEffect(() => {
    if (tab === 'support' && activeSupportThread) {
      supportChatEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    }
  }, [tab, activeSupportThread?.uid, activeSupportThread?.messages.length]);

  const filteredLedgerTxs = useMemo(() => {
    const q = ledgerSearch.trim().toLowerCase();
    return transactions.filter((tx) => {
      if (ledgerStatusFilter !== 'all' && tx.status !== ledgerStatusFilter) return false;
      if (!q) return true;
      return (
        (tx.userEmail ?? '').toLowerCase().includes(q) ||
        (tx.userShortCode ?? '').toLowerCase().includes(q) ||
        tx.method.toLowerCase().includes(q) ||
        tx.reference.toLowerCase().includes(q) ||
        tx.title.toLowerCase().includes(q) ||
        tx.id.toLowerCase().includes(q)
      );
    });
  }, [transactions, ledgerSearch, ledgerStatusFilter]);

  const filteredLedgerOrders = useMemo(() => {
    const q = ledgerSearch.trim().toLowerCase();
    return orders.filter((o) => {
      if (ledgerStatusFilter !== 'all' && o.status !== ledgerStatusFilter) return false;
      if (!q) return true;
      return (
        (o.userEmail ?? '').toLowerCase().includes(q) ||
        (o.userShortCode ?? '').toLowerCase().includes(q) ||
        o.provider.toLowerCase().includes(q) ||
        o.txId.toLowerCase().includes(q) ||
        o.id.toLowerCase().includes(q)
      );
    });
  }, [orders, ledgerSearch, ledgerStatusFilter]);

  if (!open) return null;

  const navItems: {
    key: AdminTab;
    label: string;
    shortLabel: string;
    desc: string;
    icon: typeof ClipboardCheck;
    badge?: number;
  }[] = [
    {
      key: 'overview',
      label: bn ? 'ওভারভিউ ও রিপোর্ট' : 'Overview & Reports',
      shortLabel: bn ? 'ওভারভিউ' : 'Overview',
      desc: bn ? 'আয়-ব্যয় পরিসংখ্যান ও CSV এক্সপোর্ট' : 'Financial metrics & CSV exports',
      icon: BarChart3,
    },
    {
      key: 'reviews',
      label: bn ? 'রিভিউ' : 'Reviews',
      shortLabel: bn ? 'রিভিউ' : 'Reviews',
      desc: bn ? 'জমা, উত্তোলন ও USD অর্ডার যাচাই' : 'Approve deposits, withdrawals & orders',
      icon: ClipboardCheck,
      badge: pendingReviews.length || undefined,
    },
    {
      key: 'ledger',
      label: bn ? 'লেনদেন ও অর্ডার' : 'Transactions & Orders',
      shortLabel: bn ? 'লেজার' : 'Ledger',
      desc: bn ? 'সকল লেনদেন ও অর্ডার রেকর্ড' : 'Full ledger of deposits, payouts & orders',
      icon: Receipt,
      badge: transactions.length || undefined,
    },
    {
      key: 'users',
      label: bn ? 'ইউজার' : 'Users',
      shortLabel: bn ? 'ইউজার' : 'Users',
      desc: bn ? 'সার্চ, ব্যালেন্স, রেট ও ভেরিফাই' : 'Search users, rates & verification',
      icon: Users,
      badge: users.length || undefined,
    },
    {
      key: 'support',
      label: bn ? 'লাইভ চ্যাট' : 'Live Chat',
      shortLabel: bn ? 'চ্যাট' : 'Chat',
      desc: bn ? 'ইউজারের সাপোর্ট মেসেজের উত্তর দিন' : 'Reply to user support threads',
      icon: MessageSquare,
      badge: waitingSupportCount || undefined,
    },
    {
      key: 'packages',
      label: bn ? 'প্যাকেজ' : 'Packages',
      shortLabel: bn ? 'প্যাকেজ' : 'Packages',
      desc: bn ? 'USD প্যাকেজ ও মুনাফার হার' : 'Manage USDT packages & profits',
      icon: Package,
    },
    {
      key: 'rewards',
      label: bn ? 'পুরস্কার ও বোনাস' : 'Rewards & Bonus',
      shortLabel: bn ? 'পুরস্কার' : 'Rewards',
      desc: bn ? 'ওয়েলকাম, দৈনিক ও কাস্টম পুরস্কার' : 'Global & custom bonus offers',
      icon: Gift,
      badge: rewards.filter((r) => r.enabled).length || undefined,
    },
    {
      key: 'payments',
      label: bn ? 'পেমেন্ট মাধ্যম' : 'Payments',
      shortLabel: bn ? 'পেমেন্ট' : 'Payments',
      desc: bn ? 'bKash, Nagad, Binance ও রেট' : 'Payment channels & USD rate',
      icon: CreditCard,
    },
    {
      key: 'referrals',
      label: bn ? 'রেফার লেভেল' : 'Referrals',
      shortLabel: bn ? 'রেফার' : 'Referrals',
      desc: bn ? 'লেভেল অনুযায়ী রেফার কমিশন (%)' : 'Multi-level referral commission %',
      icon: Layers,
    },
    {
      key: 'controls',
      label: bn ? 'সাইট কন্ট্রোলস' : 'Site Controls',
      shortLabel: bn ? 'কন্ট্রোলস' : 'Controls',
      desc: bn ? 'ফিচার সুইচ, মোট ইউজার, সীমা ও টেলিগ্রাম' : 'Feature switches, total users, limits & Telegram',
      icon: SlidersHorizontal,
    },
    {
      key: 'content',
      label: bn ? 'কনটেন্ট ও FAQ' : 'Content & FAQ',
      shortLabel: bn ? 'কনটেন্ট' : 'Content',
      desc: bn ? 'FAQ, গাইড, সাপোর্ট টেক্সট ও নীতি' : 'Edit FAQ, guides, policy & support copy',
      icon: FileText,
    },
    {
      key: 'branding',
      label: bn ? 'ব্র্যান্ড ও স্লাইডার' : 'Brand & Slider',
      shortLabel: bn ? 'ব্র্যান্ড' : 'Brand',
      desc: bn ? 'লোগো, নাম, নোটিশ ও ব্যানার' : 'Logo, notices & home slider',
      icon: Palette,
    },
    {
      key: 'notifications',
      label: bn ? 'নোটিফিকেশন' : 'Notifications',
      shortLabel: bn ? 'নোটিশ' : 'Alerts',
      desc: bn ? 'সবাইকে বা ইউজারকে মেসেজ পাঠান' : 'Send broadcast or direct alerts',
      icon: Bell,
    },
    {
      key: 'access',
      label: bn ? 'অ্যাক্সেস ও পাসওয়ার্ড' : 'Access & Password',
      shortLabel: bn ? 'অ্যাক্সেস' : 'Access',
      desc: bn ? 'পাসওয়ার্ড, অ্যাডমিন ইমেইল ও টিম' : 'Password, owner email & co-admins',
      icon: KeyRound,
    },
  ];

  const formatActionError = (err: unknown): string => {
    if (err instanceof ApiError) {
      switch (err.code) {
        case 'ADMIN_UNAUTHORIZED':
          return bn
            ? 'অ্যাডমিন সেশন শেষ হয়েছে। আবার আনলক করুন।'
            : 'Admin session expired. Please unlock again.';
        case 'INVALID_INPUT':
          return bn
            ? 'দয়া করে সব প্রয়োজনীয় তথ্য সঠিকভাবে পূরণ করুন।'
            : 'Please check all required fields and try again.';
        case 'INVALID_AMOUNT':
          return bn ? 'সঠিক পরিমাণ (০.০১ – ১০০,০০০) দিন।' : 'Enter a valid amount (0.01–100,000).';
        case 'NOT_FOUND':
        case 'USER_NOT_FOUND':
          return bn ? 'নির্বাচিত তথ্যটি আর পাওয়া যায়নি।' : 'Requested record was not found.';
        case 'ENV_MANAGED':
          return bn
            ? 'পাসওয়ার্ড এনভায়রনমেন্ট সেটিংস থেকে নিয়ন্ত্রিত হচ্ছে।'
            : 'Credentials are managed via environment variables.';
        case 'CANNOT_REMOVE_SELF':
          return bn ? 'নিজের অ্যাডমিন অ্যাক্সেস সরানো যাবে না।' : 'You cannot remove your own access.';
        case 'PROTECTED_OWNER':
          return bn ? 'মূল ওনারের অ্যাক্সেস সরানো যাবে না।' : 'Primary owner cannot be removed.';
        default:
          return err.message && err.message !== err.code
            ? err.message
            : bn
            ? `কাজটি সম্পন্ন করা যায়নি (${err.code})।`
            : `Action failed (${err.code}).`;
      }
    }
    return bn
      ? 'সার্ভারের সাথে সংযোগে সমস্যা হয়েছে। আবার চেষ্টা করুন।'
      : 'Something went wrong. Please try again.';
  };

  const runAction = async (
    key: string,
    fn: () => Promise<void>,
    successMsg?: string
  ): Promise<boolean> => {
    setPanelError(null);
    setPanelSuccess(null);
    setBusyKey(key);
    try {
      await fn();
      if (successMsg) {
        setPanelSuccess(successMsg);
      }
      return true;
    } catch (err) {
      if (err instanceof ApiError && err.status === 401) {
        onSessionExpired();
        return false;
      }
      setPanelError(formatActionError(err));
      return false;
    } finally {
      setBusyKey(null);
    }
  };

  const validateConfigDraft = (target: Omit<PlatformConfig, 'updatedAt'>): string | null => {
    if (!target.siteName.trim()) {
      return bn ? 'সাইটের নাম খালি রাখা যাবে না।' : 'Site name cannot be empty.';
    }
    if (target.logoUrl.trim() && !isSafeImageUrl(target.logoUrl)) {
      return bn
        ? 'লোগো ইমেজ URL অবশ্যই https:// দিয়ে শুরু হতে হবে অথবা /assets/... হতে হবে।'
        : 'Logo URL must start with https:// or be a valid /path.';
    }
    if (target.supportUrl.trim() && !isSafeHttpsUrl(target.supportUrl)) {
      return bn
        ? 'সাপোর্ট লিংক অবশ্যই https:// দিয়ে শুরু হতে হবে।'
        : 'Support link must start with https://.';
    }
    if (target.minDeposit > target.maxDeposit) {
      return bn
        ? 'সর্বনিম্ন ডিপোজিট সর্বোচ্চ ডিপোজিটের চেয়ে বড় হতে পারবে না।'
        : 'Min deposit cannot exceed max deposit.';
    }
    if (target.minWithdraw > target.maxWithdraw) {
      return bn
        ? 'সর্বনিম্ন উত্তোলন সর্বোচ্চ উত্তোলনের চেয়ে বড় হতে পারবে না।'
        : 'Min withdrawal cannot exceed max withdrawal.';
    }
    if (
      target.faqItemsBn.some((item) => !item.q.trim() || !item.a.trim()) ||
      target.faqItemsEn.some((item) => !item.q.trim() || !item.a.trim())
    ) {
      return bn
        ? 'সব FAQ প্রশ্ন এবং উত্তর পূরণ করুন অথবা খালি আইটেম মুছুন।'
        : 'Fill in every FAQ question and answer or remove empty rows.';
    }
    for (let i = 0; i < target.paymentMethodsConfig.length; i++) {
      const ch = target.paymentMethodsConfig[i];
      if (!ch.name.trim()) {
        return bn
          ? `পেমেন্ট মাধ্যম #${i + 1}-এর নাম দিন।`
          : `Payment method #${i + 1} needs a name.`;
      }
      if (!Number.isFinite(ch.minAmount) || ch.minAmount < 0.5) {
        return bn
          ? `${ch.name}-এর সর্বনিম্ন পরিমাণ কমপক্ষে 0.5 USD দিন।`
          : `${ch.name} minimum amount must be at least 0.5 USD.`;
      }
    }
    for (let i = 0; i < target.heroSlides.length; i++) {
      const slide = target.heroSlides[i];
      if (!slide.headline.trim()) {
        return bn
          ? `স্লাইড #${i + 1}-এর শিরোনাম (Headline) লিখুন।`
          : `Slide #${i + 1} needs a headline.`;
      }
      if (slide.imageUrl.trim() && !isSafeImageUrl(slide.imageUrl)) {
        return bn
          ? `স্লাইড #${i + 1}-এর ছবি URL অবশ্যই https:// দিয়ে শুরু হতে হবে অথবা /assets/... হতে হবে।`
          : `Slide #${i + 1} image URL must start with https:// or /path.`;
      }
    }
    return null;
  };

  const handleSaveDraft = async (
    nextDraft?: Omit<PlatformConfig, 'updatedAt'>
  ): Promise<boolean> => {
    const rawTarget = nextDraft ?? draft;
    const minDeposit = Math.max(0.5, roundMoney(Number(rawTarget.minDeposit) || 1));
    const maxDeposit = Math.max(minDeposit, Math.min(100000, roundMoney(Number(rawTarget.maxDeposit) || 100000)));
    const minWithdraw = Math.max(0.5, roundMoney(Number(rawTarget.minWithdraw) || 5));
    const maxWithdraw = Math.max(minWithdraw, Math.min(100000, roundMoney(Number(rawTarget.maxWithdraw) || 100000)));
    const normalizedTarget: Omit<PlatformConfig, 'updatedAt'> = {
      ...rawTarget,
      siteName: rawTarget.siteName.trim(),
      logoText: (rawTarget.logoText.trim() || 'IEP').slice(0, 4).toUpperCase(),
      logoUrl: rawTarget.logoUrl.trim(),
      supportUrl: rawTarget.supportUrl.trim(),
      officialTelegramHandle: normalizeTelegramHandle(rawTarget.officialTelegramHandle),
      minDeposit,
      maxDeposit,
      minWithdraw,
      maxWithdraw,
      orderExpiryMinutes: Math.min(120, Math.max(5, Math.round(Number(rawTarget.orderExpiryMinutes) || 15))),
      welcomeBonus: Math.max(0, roundMoney(Number(rawTarget.welcomeBonus) || 0)),
      dailyCheckInBonus: Math.max(0, roundMoney(Number(rawTarget.dailyCheckInBonus) || 0)),
      defaultBonusRate: Math.min(100, Math.max(0, roundMoney(Number(rawTarget.defaultBonusRate) || 0))),
      showTotalUsersOnHome: rawTarget.showTotalUsersOnHome !== false,
      totalUsersDisplayOffset: Math.max(
        0,
        Math.min(10000000, Math.round(Number(rawTarget.totalUsersDisplayOffset) || 0))
      ),
      referralOfferText: (rawTarget.referralOfferText ?? '').trim().slice(0, 120),
      founderNameBn: (rawTarget.founderNameBn ?? '').trim().slice(0, 120),
      founderNameEn: (rawTarget.founderNameEn ?? '').trim().slice(0, 120),
      founderTitle: (rawTarget.founderTitle ?? '').trim().slice(0, 120),
      policyStatementBn: (rawTarget.policyStatementBn ?? '').trim().slice(0, 1000),
      policyStatementEn: (rawTarget.policyStatementEn ?? '').trim().slice(0, 1000),
      supportWelcomeBn: (rawTarget.supportWelcomeBn ?? '').trim().slice(0, 400),
      supportWelcomeEn: (rawTarget.supportWelcomeEn ?? '').trim().slice(0, 400),
      supportAutoReplyBn: (rawTarget.supportAutoReplyBn ?? '').trim().slice(0, 400),
      supportAutoReplyEn: (rawTarget.supportAutoReplyEn ?? '').trim().slice(0, 400),
      quickSupportTopicsBn: rawTarget.quickSupportTopicsBn.map((s) => s.trim()).filter(Boolean).slice(0, 10),
      quickSupportTopicsEn: rawTarget.quickSupportTopicsEn.map((s) => s.trim()).filter(Boolean).slice(0, 10),
      faqItemsBn: rawTarget.faqItemsBn.map((item) => ({
        id: item.id,
        q: item.q.trim().slice(0, 240),
        a: item.a.trim().slice(0, 1000),
      })),
      faqItemsEn: rawTarget.faqItemsEn.map((item) => ({
        id: item.id,
        q: item.q.trim().slice(0, 240),
        a: item.a.trim().slice(0, 1000),
      })),
      buyGuideStepsBn: rawTarget.buyGuideStepsBn.map((s) => s.trim()).filter(Boolean).slice(0, 12),
      buyGuideStepsEn: rawTarget.buyGuideStepsEn.map((s) => s.trim()).filter(Boolean).slice(0, 12),
      withdrawGuideStepsBn: rawTarget.withdrawGuideStepsBn.map((s) => s.trim()).filter(Boolean).slice(0, 12),
      withdrawGuideStepsEn: rawTarget.withdrawGuideStepsEn.map((s) => s.trim()).filter(Boolean).slice(0, 12),
      paymentMethodsConfig: rawTarget.paymentMethodsConfig.map((m) => ({
        ...m,
        name: m.name.trim(),
        accountAddress: m.accountAddress.trim(),
        instruction: m.instruction.trim(),
        minAmount: Math.max(0.5, Number(m.minAmount) || 1),
        feePercent: Math.min(50, Math.max(0, Number(m.feePercent) || 0)),
      })),
      heroSlides: rawTarget.heroSlides.map((s) => ({
        ...s,
        headline: s.headline.trim(),
        sub: s.sub.trim(),
        cta: s.cta.trim(),
        imageUrl: s.imageUrl.trim(),
      })),
    };

    const validationError = validateConfigDraft(normalizedTarget);
    if (validationError) {
      setPanelError(validationError);
      setPanelSuccess(null);
      return false;
    }

    forceSyncNextConfigRef.current = true;
    const ok = await runAction(
      'save_config',
      () => onSaveConfig(normalizedTarget),
      bn ? 'পরিবর্তনগুলো সফলভাবে সংরক্ষিত হয়েছে।' : 'Settings saved successfully.'
    );
    if (ok) {
      lastSyncedSnapshotRef.current = serializeConfigWithoutTimestamp(normalizedTarget);
      setDraft(normalizedTarget);
      forceSyncNextConfigRef.current = false;
    } else {
      forceSyncNextConfigRef.current = false;
    }
    return ok;
  };

  const discardConfigChanges = () => {
    const { updatedAt: _u, ...rest } = config;
    setDraft(rest);
    lastSyncedSnapshotRef.current = savedSnapshot;
    setNewChannel(null);
    setEditingChannelId(null);
    setHomeUserCountInput(
      String(realUsersCount + Math.max(0, Math.round(rest.totalUsersDisplayOffset || 0)))
    );
    setPanelError(null);
    setPanelSuccess(bn ? 'অসংরক্ষিত পরিবর্তন বাতিল করা হয়েছে।' : 'Unsaved changes discarded.');
  };

  const applyHomeUserCount = async (targetCount: number, showCard = true) => {
    const cleanTarget = Math.max(0, Math.min(10000000, Math.round(targetCount)));
    const nextOffset = Math.max(0, cleanTarget - realUsersCount);
    const nextDraft = {
      ...draft,
      showTotalUsersOnHome: showCard,
      totalUsersDisplayOffset: nextOffset,
    };
    setDraft(nextDraft);
    setHomeUserCountInput(String(realUsersCount + nextOffset));
    await handleSaveDraft(nextDraft);
  };

  const renderHomeUserCountCard = () => {
    const isVisible = draft.showTotalUsersOnHome !== false;
    const parsedTarget = Math.max(0, Math.round(Number(homeUserCountInput) || 0));
    return (
      <section className="rounded-2xl bg-white border border-[#D4E7DE] p-4 sm:p-5 space-y-3 shadow-xs">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="min-w-0">
            <h3 className="text-sm sm:text-base font-extrabold text-[#10231D] flex items-center gap-2">
              <Users className="h-4 w-4 text-[#0B6B53] shrink-0" />
              <span>{bn ? 'হোম পেজে মোট ইউজার সংখ্যা সেট করুন' : 'Home Total Users Display'}</span>
            </h3>
            <p className="text-xs text-[#5A6E67] mt-0.5 tabular-nums">
              {bn
                ? `আসল নিবন্ধিত: ${realUsersCount} জন · হোম পেজে দেখাচ্ছে: ${currentHomeUsersDisplay.toLocaleString('en-US')} জন`
                : `Real registered: ${realUsersCount} · Shown on Home: ${currentHomeUsersDisplay.toLocaleString('en-US')}`}
            </p>
          </div>
          <button
            type="button"
            role="switch"
            aria-checked={isVisible}
            disabled={busyKey === 'save_config'}
            onClick={() => {
              const nextDraft = { ...draft, showTotalUsersOnHome: !isVisible };
              setDraft(nextDraft);
              void handleSaveDraft(nextDraft);
            }}
            className={`min-h-[36px] rounded-xl px-3.5 text-xs font-extrabold cursor-pointer disabled:opacity-60 transition-colors ${
              isVisible ? 'bg-[#0B6B53] text-white' : 'bg-[#E5E7EB] text-[#374151]'
            }`}
          >
            {isVisible ? (bn ? 'চালু (ON)' : 'Visible (ON)') : bn ? 'বন্ধ (OFF)' : 'Hidden (OFF)'}
          </button>
        </div>

        <div className="flex flex-col sm:flex-row sm:items-center gap-2">
          <input
            type="number"
            min={realUsersCount}
            max={10000000}
            step={1}
            value={homeUserCountInput}
            onChange={(e) => setHomeUserCountInput(e.target.value)}
            placeholder={bn ? 'যেমন: 1500' : 'e.g. 1500'}
            className="w-full sm:max-w-[220px] min-h-[42px] rounded-xl bg-[#F3F7F5] px-3.5 text-sm font-extrabold text-[#10231D] tabular-nums focus:outline-none focus:ring-2 focus:ring-[#0B6B53]/30"
          />
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              disabled={busyKey === 'save_config'}
              onClick={() => void applyHomeUserCount(parsedTarget, true)}
              className="inline-flex min-h-[42px] items-center justify-center gap-1.5 rounded-xl bg-[#0B6B53] hover:bg-[#085743] disabled:opacity-60 px-4 text-xs font-bold text-white cursor-pointer"
            >
              {busyKey === 'save_config' ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
              ) : (
                <Check className="h-3.5 w-3.5" />
              )}
              <span>{bn ? 'সেট ও সেভ করুন' : 'Set & Save'}</span>
            </button>
            <button
              type="button"
              disabled={busyKey === 'save_config' || draft.totalUsersDisplayOffset === 0}
              onClick={() => void applyHomeUserCount(realUsersCount, true)}
              className="inline-flex min-h-[42px] items-center justify-center gap-1.5 rounded-xl bg-[#ECF5F1] hover:bg-[#DFECE6] disabled:opacity-50 px-3.5 text-xs font-bold text-[#0B6B53] cursor-pointer"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              <span>{bn ? 'আসল সংখ্যা' : 'Reset to Real'}</span>
            </button>
          </div>
        </div>
      </section>
    );
  };

  const requestLockOrExit = (action: 'lock' | 'exit') => {
    if (isConfigDirty) {
      setPendingLeaveAction(action);
      return;
    }
    if (action === 'lock') {
      void onLockPanel();
    } else {
      onClose();
    }
  };

  const generateReferralPreset = (count: number) => {
    const presets: Record<number, number[]> = {
      3: [5, 2, 1],
      5: [6, 3, 2, 1, 0.5],
      7: [8, 4, 2.5, 1.5, 1, 0.5, 0.5],
    };
    const rates = presets[count] ?? Array.from({ length: count }, (_, i) => Math.max(0.5, 5 - i));
    const levels: ReferralLevelConfig[] = rates.map((percent, idx) => ({
      level: idx + 1,
      label: `Level ${idx + 1}`,
      percent,
    }));
    setDraft((prev) => ({ ...prev, referralEnabled: true, referralLevels: levels }));
  };

  const moveSlide = (index: number, delta: -1 | 1) => {
    const target = index + delta;
    if (target < 0 || target >= draft.heroSlides.length) return;
    setDraft((prev) => {
      const next = [...prev.heroSlides];
      const [item] = next.splice(index, 1);
      next.splice(target, 0, item);
      return { ...prev, heroSlides: next };
    });
  };

  const addSlide = () => {
    if (draft.heroSlides.length >= 8) return;
    setPanelError(null);
    setPanelSuccess(null);
    const id = createEntityId('slide');
    const nextSlide: HeroSlideConfig = {
      id,
      headline: bn ? 'নতুন অফার ব্যানার' : 'NEW PROMO BANNER',
      sub: bn
        ? 'আজকের বিশেষ প্যাকেজ অর্ডার সম্পন্ন করে অতিরিক্ত বোনাস নিন।'
        : 'Complete today’s curated USDT order for extra rewards.',
      cta: bn ? 'বিস্তারিত দেখুন' : 'Explore Now',
      action: 'buy',
      imageUrl: '',
    };
    setDraft((prev) => {
      const nextSlides = [...prev.heroSlides, nextSlide];
      setPreviewSlideIdx(nextSlides.length - 1);
      return { ...prev, heroSlides: nextSlides };
    });
    setLastAddedSlideId(id);
  };

  const seedDefaultSlides = () => {
    setPanelError(null);
    setPanelSuccess(null);
    setDraft((prev) => ({
      ...prev,
      heroSlides: [
        {
          id: 'slide_1',
          headline: 'SMART AUTOMATIC INCOME',
          sub: 'সহজেই অর্ডার সম্পন্ন করুন, প্রতিদিন নিশ্চিত পুরস্কার ও বোনাস জিতে নিন।',
          cta: 'বিস্তারিত দেখুন',
          action: 'buy',
          imageUrl: '',
        },
        {
          id: 'slide_2',
          headline: 'DAILY BONUS REWARD',
          sub: 'প্রতিদিন চেক-ইন করে ফ্রি ০.২৫ USD বোনাস সরাসরি আপনার ওয়ালেটে নিন।',
          cta: 'বোনাস নিন',
          action: 'rewards',
          imageUrl: '',
        },
        {
          id: 'slide_3',
          headline: 'INVITE & GROW TEAM',
          sub: 'আপনার রেফারেল কোড বন্ধুদের সাথে শেয়ার করে নিজস্ব আমার টিম গড়ে তুলুন।',
          cta: 'টিম দেখুন',
          action: 'team',
          imageUrl: '',
        },
      ],
    }));
    setPreviewSlideIdx(0);
    setLastAddedSlideId('slide_1');
  };

  const totalRefPercent = roundMoney(
    draft.referralLevels.reduce((sum, l) => sum + (Number(l.percent) || 0), 0)
  );

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Admin Control Panel"
      className="fixed inset-0 z-50 bg-[#F4F8F6] text-[#10231D] flex flex-col lg:flex-row overflow-hidden"
    >
      {/* Desktop Dark Emerald Admin Sidebar */}
      <aside className="hidden lg:flex lg:flex-col lg:w-64 lg:shrink-0 bg-[#0D221B] text-white p-5 justify-between">
        <div>
          <div className="flex items-center gap-3 pb-4 border-b border-white/10">
            <MuktaEmblem
              size={38}
              shape="rounded"
              logoText={draft.logoText}
              logoUrl={draft.logoUrl}
              className="shrink-0"
            />
            <div className="min-w-0">
              <p className="text-xs font-extrabold text-[#FDE08D] uppercase tracking-wider">
                {bn ? 'অ্যাডমিন প্যানেল' : 'Admin Studio'}
              </p>
              <p className="text-[11px] text-emerald-100/75 truncate">{draft.siteName}</p>
            </div>
          </div>

          <nav className="mt-5 space-y-1">
            {navItems.map((item) => {
              const Icon = item.icon;
              const active = tab === item.key;
              return (
                <button
                  key={item.key}
                  type="button"
                  onClick={() => {
                    setTab(item.key);
                    setPanelError(null);
                  }}
                  className={`w-full flex items-center justify-between rounded-xl px-3.5 min-h-[44px] text-sm font-semibold transition-colors cursor-pointer ${
                    active
                      ? 'bg-[#0F8C6C] text-white'
                      : 'text-emerald-100/80 hover:bg-white/10 hover:text-white'
                  }`}
                >
                  <span className="flex items-center gap-2.5 truncate">
                    <Icon className="h-4 w-4 shrink-0" />
                    <span className="truncate">{item.label}</span>
                  </span>
                  {item.badge !== undefined && (
                    <span className="font-display text-xs font-bold text-[#FDE08D] tabular-nums ml-2">
                      {item.badge}
                    </span>
                  )}
                </button>
              );
            })}
          </nav>
        </div>

        <div className="pt-4 border-t border-white/10 space-y-3">
          <div className="flex items-center gap-2 text-[11px] text-emerald-100/70">
            <ShieldCheck className="h-4 w-4 text-[#FDE08D] shrink-0" />
            <span className="truncate">{adminEmail}</span>
          </div>
          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={() => requestLockOrExit('lock')}
              className="min-h-[40px] rounded-xl bg-[#F4C553]/18 hover:bg-[#F4C553]/28 border border-[#F4C553]/35 text-xs font-bold text-[#FDE08D] flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
            >
              <Lock className="h-3.5 w-3.5" />
              <span>{bn ? 'লক' : 'Lock'}</span>
            </button>
            <button
              type="button"
              onClick={() => requestLockOrExit('exit')}
              className="min-h-[40px] rounded-xl bg-white/10 hover:bg-white/20 text-xs font-bold text-white inline-flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
            >
              <Home className="h-3.5 w-3.5" />
              <span>{bn ? 'সাইটে যান' : 'Site'}</span>
            </button>
          </div>
        </div>
      </aside>

      {/* Main Content Area */}
      <div className="flex-1 min-w-0 flex flex-col overflow-hidden">
        {/* Top Bar */}
        <header className="shrink-0 bg-white border-b border-[#E3EEE9] px-3 sm:px-6 h-14 flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 min-w-0">
            <button
              type="button"
              onClick={() => setMobileNavOpen(true)}
              aria-label={bn ? 'সব মেনু খুলুন' : 'Open Admin Menu'}
              className="lg:hidden inline-flex h-10 shrink-0 items-center gap-1.5 rounded-xl bg-[#0D221B] px-2.5 text-xs font-bold text-white cursor-pointer"
            >
              <Menu className="h-4 w-4 text-[#FDE08D]" />
              <span>{bn ? 'মেনু' : 'Menu'}</span>
            </button>
            <h2 className="text-sm sm:text-lg font-extrabold text-[#10231D] truncate">
              {navItems.find((i) => i.key === tab)?.label}
            </h2>
            {isConfigDirty && (
              <span className="hidden sm:inline-flex items-center gap-1 rounded-lg bg-[#FFFBEB] border border-[#FDE68A] px-2 py-0.5 text-[11px] font-bold text-[#92400E] shrink-0">
                {bn ? 'অসংরক্ষিত' : 'Unsaved'}
              </span>
            )}
          </div>
          <div className="flex items-center gap-1.5 shrink-0">
            <button
              type="button"
              onClick={() => requestLockOrExit('lock')}
              className="inline-flex h-9 sm:h-10 items-center gap-1 rounded-xl bg-[#FFF6DF] hover:bg-[#FEECC1] px-2.5 sm:px-3 text-xs font-bold text-[#6E4403] whitespace-nowrap cursor-pointer"
            >
              <Lock className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">{bn ? 'লক করুন' : 'Lock'}</span>
              <span className="sm:hidden">{bn ? 'লক' : 'Lock'}</span>
            </button>
            <button
              type="button"
              onClick={() => requestLockOrExit('exit')}
              aria-label={bn ? 'মূল সাইটে যান' : 'Open User Site'}
              className="inline-flex h-9 sm:h-10 items-center gap-1 rounded-xl bg-[#ECF5F1] hover:bg-[#DFECE6] px-2.5 sm:px-3 text-xs font-bold text-[#10231D] whitespace-nowrap cursor-pointer"
            >
              <Home className="h-3.5 w-3.5 text-[#0B6B53]" />
              <span className="hidden sm:inline">{bn ? 'মূল সাইট' : 'User Site'}</span>
              <span className="sm:hidden">{bn ? 'সাইট' : 'Site'}</span>
            </button>
          </div>
        </header>

        {/* Tablet/Scrollable Quick Tab Strip (compact inside workspace on phones) */}
        <div className="hidden sm:flex lg:hidden shrink-0 bg-white border-b border-[#E3EEE9] px-4 py-2 items-center gap-1.5 overflow-x-auto no-scrollbar">
          {navItems.map((item) => {
            const Icon = item.icon;
            const active = tab === item.key;
            return (
              <button
                key={item.key}
                type="button"
                onClick={() => {
                  setTab(item.key);
                  setPanelError(null);
                }}
                className={`inline-flex shrink-0 items-center gap-1.5 rounded-xl px-3 min-h-[38px] text-xs font-bold whitespace-nowrap transition-colors cursor-pointer ${
                  active ? 'bg-[#0B6B53] text-white' : 'bg-[#F3F8F6] text-[#415750]'
                }`}
              >
                <Icon className="h-3.5 w-3.5" />
                <span>{item.label}</span>
                {item.badge !== undefined && (
                  <span className="font-display text-[11px] tabular-nums opacity-90">
                    ({item.badge})
                  </span>
                )}
              </button>
            );
          })}
        </div>

        {/* Mobile Slide-Over All Sections Drawer */}
        {mobileNavOpen && (
          <div className="lg:hidden fixed inset-0 z-50 flex">
            <div
              onClick={() => setMobileNavOpen(false)}
              className="absolute inset-0 bg-[#051812]/60 backdrop-blur-xs"
            />
            <div className="relative z-10 w-[86%] max-w-xs h-full bg-[#0D221B] text-white flex flex-col justify-between shadow-2xl overflow-hidden">
              <div className="flex items-center justify-between gap-2 px-4 py-4 border-b border-white/10">
                <div className="flex items-center gap-2.5 min-w-0">
                  <MuktaEmblem
                    size={36}
                    shape="rounded"
                    logoText={draft.logoText}
                    logoUrl={draft.logoUrl}
                    className="shrink-0"
                  />
                  <div className="min-w-0">
                    <p className="text-xs font-extrabold text-[#FDE08D] uppercase tracking-wider">
                      {bn ? 'অ্যাডমিন মেনু' : 'Admin Menu'}
                    </p>
                    <p className="text-[11px] text-emerald-100/75 truncate">{draft.siteName}</p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setMobileNavOpen(false)}
                  aria-label="Close menu"
                  className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-white/10 text-white cursor-pointer"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>

              <nav className="flex-1 overflow-y-auto p-3 space-y-1.5">
                {navItems.map((item) => {
                  const Icon = item.icon;
                  const active = tab === item.key;
                  return (
                    <button
                      key={item.key}
                      type="button"
                      onClick={() => {
                        setTab(item.key);
                        setPanelError(null);
                        setMobileNavOpen(false);
                        if (item.key === 'support') setMobileChatView('list');
                      }}
                      className={`w-full flex items-center justify-between gap-2 rounded-xl px-3 py-2.5 text-left transition-colors cursor-pointer ${
                        active
                          ? 'bg-[#0F8C6C] text-white'
                          : 'bg-white/5 text-emerald-50/90 hover:bg-white/10'
                      }`}
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <span
                          className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-lg ${
                            active ? 'bg-white/15 text-[#FDE08D]' : 'bg-white/10 text-emerald-100'
                          }`}
                        >
                          <Icon className="h-4 w-4" />
                        </span>
                        <div className="min-w-0">
                          <p className="text-sm font-bold truncate">{item.label}</p>
                          <p className="text-[11px] text-emerald-100/70 truncate">{item.desc}</p>
                        </div>
                      </div>
                      <div className="flex items-center gap-1.5 shrink-0">
                        {item.badge !== undefined && (
                          <span className="font-display text-xs font-extrabold text-[#FDE08D] tabular-nums">
                            {item.badge}
                          </span>
                        )}
                        <ChevronRight className="h-4 w-4 opacity-60" />
                      </div>
                    </button>
                  );
                })}
              </nav>

              <div className="p-3.5 border-t border-white/10 space-y-2.5 bg-[#091A14]">
                <div className="flex items-center gap-2 text-[11px] text-emerald-100/75">
                  <ShieldCheck className="h-4 w-4 text-[#FDE08D] shrink-0" />
                  <span className="truncate">{adminEmail}</span>
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      setMobileNavOpen(false);
                      requestLockOrExit('lock');
                    }}
                    className="min-h-[40px] rounded-xl bg-[#F4C553]/18 border border-[#F4C553]/35 text-xs font-bold text-[#FDE08D] flex items-center justify-center gap-1.5 cursor-pointer"
                  >
                    <Lock className="h-3.5 w-3.5" />
                    <span>{bn ? 'লক করুন' : 'Lock'}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setMobileNavOpen(false);
                      requestLockOrExit('exit');
                    }}
                    className="min-h-[40px] rounded-xl bg-white/10 text-xs font-bold text-white flex items-center justify-center gap-1.5 cursor-pointer"
                  >
                    <Home className="h-3.5 w-3.5" />
                    <span>{bn ? 'মূল সাইট' : 'User Site'}</span>
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Scrollable Workspace */}
        <div className="flex-1 overflow-y-auto p-3 sm:p-6 pb-28 lg:pb-12">
          <div className="max-w-5xl mx-auto space-y-4 sm:space-y-5">
            {pendingLeaveAction && (
              <div
                role="alertdialog"
                aria-label={bn ? 'অসংরক্ষিত পরিবর্তন নিশ্চিতকরণ' : 'Unsaved Changes Confirmation'}
                className="rounded-2xl bg-[#FFFBEB] border-2 border-[#F59E0B] p-4 shadow-md space-y-3"
              >
                <div className="flex items-start gap-2.5">
                  <AlertCircle className="h-5 w-5 text-[#B45309] shrink-0 mt-0.5" />
                  <div className="text-xs sm:text-sm text-[#78350F] leading-relaxed">
                    <p className="font-extrabold">
                      {bn
                        ? 'আপনার অসংরক্ষিত পরিবর্তন রয়েছে!'
                        : 'You have unsaved changes!'}
                    </p>
                    <p className="mt-0.5 font-medium">
                      {pendingLeaveAction === 'lock'
                        ? bn
                          ? 'সংরক্ষণ না করে লক করলে আপনার সাম্প্রতিক পরিবর্তন (যেমন স্লাইড বা রেট) মুছে যাবে।'
                          : 'Locking without saving will discard your recent edits (such as slides or payment settings).'
                        : bn
                        ? 'সংরক্ষণ না করে মূল সাইটে গেলে আপনার সাম্প্রতিক পরিবর্তনগুলো মুছে যাবে।'
                        : 'Leaving to the main site without saving will discard your recent edits.'}
                    </p>
                  </div>
                </div>
                <div className="flex flex-wrap items-center justify-end gap-2">
                  <button
                    type="button"
                    onClick={() => setPendingLeaveAction(null)}
                    className="min-h-[38px] rounded-xl bg-white border border-[#E5D5A6] px-3.5 text-xs font-bold text-[#415750] cursor-pointer"
                  >
                    {bn ? 'থাকুন' : 'Stay'}
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      const action = pendingLeaveAction;
                      setPendingLeaveAction(null);
                      discardConfigChanges();
                      if (action === 'lock') {
                        void onLockPanel();
                      } else {
                        onClose();
                      }
                    }}
                    className="min-h-[38px] rounded-xl bg-[#FEF2F2] hover:bg-[#FEE2E2] px-3.5 text-xs font-bold text-[#B42318] cursor-pointer"
                  >
                    {bn ? 'সেভ ছাড়াই এগিয়ে যান' : 'Discard & Continue'}
                  </button>
                  <button
                    type="button"
                    disabled={busyKey === 'save_config'}
                    onClick={async () => {
                      const action = pendingLeaveAction;
                      const ok = await handleSaveDraft();
                      if (ok) {
                        setPendingLeaveAction(null);
                        if (action === 'lock') {
                          void onLockPanel();
                        } else {
                          onClose();
                        }
                      }
                    }}
                    className="inline-flex min-h-[38px] items-center gap-1.5 rounded-xl bg-[#0B6B53] hover:bg-[#085743] px-4 text-xs font-bold text-white cursor-pointer"
                  >
                    {busyKey === 'save_config' && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
                    <span>{bn ? 'সেভ করে এগিয়ে যান' : 'Save & Continue'}</span>
                  </button>
                </div>
              </div>
            )}

            {panelError && (
              <div
                role="alert"
                className="flex items-start justify-between gap-3 rounded-2xl bg-[#FEF2F2] border border-[#FECACA] px-4 py-3 text-xs sm:text-sm font-semibold text-[#991B1B]"
              >
                <div className="flex items-start gap-2">
                  <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
                  <span>{panelError}</span>
                </div>
                <button
                  type="button"
                  onClick={() => setPanelError(null)}
                  aria-label="Dismiss error"
                  className="shrink-0 text-[#991B1B] hover:opacity-75 cursor-pointer"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
            )}

            {panelSuccess && (
              <div
                role="status"
                className="flex items-start justify-between gap-3 rounded-2xl bg-[#ECFDF5] border border-[#A7F3D0] px-4 py-3 text-xs sm:text-sm font-semibold text-[#065F46]"
              >
                <div className="flex items-start gap-2">
                  <CheckCircle2 className="h-4 w-4 shrink-0 mt-0.5" />
                  <span>{panelSuccess}</span>
                </div>
                <button
                  type="button"
                  onClick={() => setPanelSuccess(null)}
                  aria-label="Dismiss notice"
                  className="shrink-0 text-[#065F46] hover:opacity-75 cursor-pointer"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
            )}
            {/* KPI Summary Row */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 sm:gap-3">
              <div className="rounded-2xl bg-white p-3 sm:p-4 border border-[#E7F0EC]">
                <p className="text-[11px] font-semibold text-[#5A6E67] truncate">
                  {bn ? 'মোট ইউজার' : 'Total Users'}
                </p>
                <p className="mt-0.5 sm:mt-1 font-display text-lg sm:text-2xl font-extrabold text-[#10231D] tabular-nums">
                  {users.length}
                </p>
              </div>
              <div className="rounded-2xl bg-white p-3 sm:p-4 border border-[#E7F0EC]">
                <p className="text-[11px] font-semibold text-[#5A6E67] truncate">
                  {bn ? 'অপেক্ষমান রিভিউ' : 'Pending Reviews'}
                </p>
                <p className="mt-0.5 sm:mt-1 font-display text-lg sm:text-2xl font-extrabold text-[#B87409] tabular-nums">
                  {pendingReviews.length}
                </p>
              </div>
              <div className="rounded-2xl bg-white p-3 sm:p-4 border border-[#E7F0EC]">
                <p className="text-[11px] font-semibold text-[#5A6E67] truncate">
                  {bn ? 'মোট ইউজার ব্যালেন্স' : 'Total Balances'}
                </p>
                <p className="mt-0.5 sm:mt-1 font-display text-lg sm:text-2xl font-extrabold text-[#0B6B53] tabular-nums truncate">
                  ${formatUsd(totalUserBalance)}
                </p>
              </div>
              <div className="rounded-2xl bg-white p-3 sm:p-4 border border-[#E7F0EC]">
                <p className="text-[11px] font-semibold text-[#5A6E67] truncate">
                  {bn ? 'সক্রিয় প্যাকেজ' : 'Active Packages'}
                </p>
                <p className="mt-0.5 sm:mt-1 font-display text-lg sm:text-2xl font-extrabold text-[#10231D] tabular-nums">
                  {packages.length > 0
                    ? packages.filter((p) => p.enabled).length
                    : USDT_OFFERS.length}
                </p>
              </div>
            </div>

            {/* ================= 0. OVERVIEW & ANALYTICS ================= */}
            {tab === 'overview' && (
              <div className="space-y-4">
                {/* Today Performance Strip */}
                <section className="rounded-2xl bg-gradient-to-br from-[#064C3F] via-[#0B6B53] to-[#0E836A] text-white p-4 sm:p-5 space-y-4 shadow-md">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <p className="text-[11px] font-bold uppercase tracking-wider text-emerald-100/80">
                        {bn ? 'আজকের লাইভ সামারি' : 'Today Live Summary'}
                      </p>
                      <h3 className="text-base sm:text-lg font-extrabold text-white">
                        {draft.siteName}
                      </h3>
                    </div>
                    <div className="flex flex-wrap items-center gap-2">
                      <button
                        type="button"
                        onClick={() => setTab('reviews')}
                        className="inline-flex min-h-[36px] items-center gap-1.5 rounded-xl bg-white/15 hover:bg-white/25 px-3 text-xs font-bold text-white cursor-pointer"
                      >
                        <ClipboardCheck className="h-3.5 w-3.5 text-[#FDE08D]" />
                        <span>
                          {bn
                            ? `রিভিউ (${analytics.pendingReviewsCount})`
                            : `Reviews (${analytics.pendingReviewsCount})`}
                        </span>
                      </button>
                      <button
                        type="button"
                        onClick={() => setTab('support')}
                        className="inline-flex min-h-[36px] items-center gap-1.5 rounded-xl bg-white/15 hover:bg-white/25 px-3 text-xs font-bold text-white cursor-pointer"
                      >
                        <MessageSquare className="h-3.5 w-3.5 text-[#FDE08D]" />
                        <span>
                          {bn
                            ? `চ্যাট (${analytics.openSupportThreads})`
                            : `Chats (${analytics.openSupportThreads})`}
                        </span>
                      </button>
                    </div>
                  </div>

                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                    <div className="rounded-xl bg-white/12 p-3">
                      <p className="text-[11px] text-emerald-100/80">
                        {bn ? 'আজকের জমা' : "Today's Deposits"}
                      </p>
                      <p className="mt-0.5 font-display text-lg font-extrabold tabular-nums text-[#FDE08D]">
                        ${formatUsd(analytics.todayDepositApproved)}
                      </p>
                    </div>
                    <div className="rounded-xl bg-white/12 p-3">
                      <p className="text-[11px] text-emerald-100/80">
                        {bn ? 'আজকের উত্তোলন' : "Today's Payouts"}
                      </p>
                      <p className="mt-0.5 font-display text-lg font-extrabold tabular-nums text-white">
                        ${formatUsd(analytics.todayWithdrawApproved)}
                      </p>
                    </div>
                    <div className="rounded-xl bg-white/12 p-3">
                      <p className="text-[11px] text-emerald-100/80">
                        {bn ? 'আজকের অর্ডার' : "Today's Orders"}
                      </p>
                      <p className="mt-0.5 font-display text-lg font-extrabold tabular-nums text-white">
                        {analytics.todayOrdersCount}
                      </p>
                    </div>
                    <div className="rounded-xl bg-white/12 p-3">
                      <p className="text-[11px] text-emerald-100/80">
                        {bn ? 'ভেরিফাইড ইউজার' : 'Verified Users'}
                      </p>
                      <p className="mt-0.5 font-display text-lg font-extrabold tabular-nums text-white">
                        {analytics.verifiedUsers} / {analytics.totalUsers}
                      </p>
                    </div>
                  </div>
                </section>

                {renderHomeUserCountCard()}

                {/* All-time Financial Overview Grid */}
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                  <div className="rounded-2xl bg-white border border-[#E3EEE9] p-4 space-y-1">
                    <p className="text-xs font-semibold text-[#5A6E67]">
                      {bn ? 'মোট অনুমোদিত জমা' : 'Total Approved Deposits'}
                    </p>
                    <p className="font-display text-2xl font-extrabold text-[#0B6B53] tabular-nums">
                      ${formatUsd(analytics.totalDepositApproved)}
                    </p>
                  </div>
                  <div className="rounded-2xl bg-white border border-[#E3EEE9] p-4 space-y-1">
                    <p className="text-xs font-semibold text-[#5A6E67]">
                      {bn ? 'মোট অনুমোদিত উত্তোলন' : 'Total Approved Payouts'}
                    </p>
                    <p className="font-display text-2xl font-extrabold text-[#B87409] tabular-nums">
                      ${formatUsd(analytics.totalWithdrawApproved)}
                    </p>
                  </div>
                  <div className="rounded-2xl bg-white border border-[#E3EEE9] p-4 space-y-1">
                    <p className="text-xs font-semibold text-[#5A6E67]">
                      {bn ? 'প্ল্যান অর্ডার ভলিউম ও মুনাফা' : 'Orders Volume & Profit'}
                    </p>
                    <p className="font-display text-2xl font-extrabold text-[#10231D] tabular-nums">
                      ${formatUsd(analytics.totalOrdersVolume)}
                    </p>
                    <p className="text-[11px] font-bold text-[#0F8C6C] tabular-nums">
                      {bn ? 'মোট মুনাফা:' : 'Profit:'} +${formatUsd(analytics.totalOrdersProfit)}
                    </p>
                  </div>
                  <div className="rounded-2xl bg-white border border-[#E3EEE9] p-4 space-y-1">
                    <p className="text-xs font-semibold text-[#5A6E67]">
                      {bn ? 'মোট রেফারেল কমিশন পরিশোধ' : 'Referral Commissions Paid'}
                    </p>
                    <p className="font-display text-2xl font-extrabold text-[#0B6B53] tabular-nums">
                      ${formatUsd(analytics.totalReferralPaid)}
                    </p>
                  </div>
                  <div className="rounded-2xl bg-white border border-[#E3EEE9] p-4 space-y-1">
                    <p className="text-xs font-semibold text-[#5A6E67]">
                      {bn ? 'সাসপেন্ডেড অ্যাকাউন্ট' : 'Suspended Accounts'}
                    </p>
                    <p className="font-display text-2xl font-extrabold text-[#B42318] tabular-nums">
                      {analytics.suspendedUsers}
                    </p>
                  </div>
                  <div className="rounded-2xl bg-white border border-[#E3EEE9] p-4 space-y-2">
                    <p className="text-xs font-semibold text-[#5A6E67]">
                      {bn ? 'সিস্টেম স্ট্যাটাস ও দ্রুত সেটিং' : 'System Switches'}
                    </p>
                    <div className="flex flex-wrap gap-1.5 text-[11px] font-bold">
                      <span className={`rounded-lg px-2 py-1 ${draft.registrationEnabled ? 'bg-[#ECFDF5] text-[#065F46]' : 'bg-[#FEF2F2] text-[#991B1B]'}`}>
                        {bn ? 'নিবন্ধন:' : 'Reg:'} {draft.registrationEnabled ? 'ON' : 'OFF'}
                      </span>
                      <span className={`rounded-lg px-2 py-1 ${draft.depositEnabled ? 'bg-[#ECFDF5] text-[#065F46]' : 'bg-[#FEF2F2] text-[#991B1B]'}`}>
                        {bn ? 'জমা:' : 'Dep:'} {draft.depositEnabled ? 'ON' : 'OFF'}
                      </span>
                      <span className={`rounded-lg px-2 py-1 ${draft.withdrawEnabled ? 'bg-[#ECFDF5] text-[#065F46]' : 'bg-[#FEF2F2] text-[#991B1B]'}`}>
                        {bn ? 'উত্তোলন:' : 'Wd:'} {draft.withdrawEnabled ? 'ON' : 'OFF'}
                      </span>
                    </div>
                  </div>
                </div>

                {/* CSV Reports & Quick Navigation */}
                <section className="rounded-2xl bg-white border border-[#E3EEE9] p-4 sm:p-5 space-y-3">
                  <div>
                    <h3 className="text-sm font-extrabold text-[#10231D]">
                      {bn ? 'রিপোর্ট ডাউনলোড (CSV এক্সপোর্ট)' : 'Download Reports (CSV Export)'}
                    </h3>
                    <p className="text-xs text-[#5A6E67] mt-0.5">
                      {bn
                        ? 'হিসাব-নিকাশ ও ব্যাকআপের জন্য ইউজার, লেনদেন এবং অর্ডারের CSV ফাইল নামিয়ে নিন।'
                        : 'Export users, wallet transactions, and USDT order records as spreadsheet-safe CSV.'}
                    </p>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                    <button
                      type="button"
                      onClick={() =>
                        downloadCsvFile(
                          `users-${new Date().toISOString().slice(0, 10)}.csv`,
                          ['UID', 'ShortCode', 'Email', 'Name', 'Status', 'Verified', 'Balance', 'TotalDeposit', 'TotalWithdraw', 'TotalIncome', 'ReferralCode', 'ReferredBy'],
                          users.map((u) => [
                            u.uid,
                            u.shortCode,
                            u.email,
                            u.displayName,
                            u.accountStatus ?? 'active',
                            u.emailVerified ? 'yes' : 'no',
                            u.balance,
                            u.totalDeposit,
                            u.totalWithdraw,
                            u.totalIncome,
                            u.referralCode,
                            u.referredBy,
                          ])
                        )
                      }
                      className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-xl bg-[#ECF5F1] hover:bg-[#DFECE6] px-4 text-xs font-bold text-[#0B6B53] cursor-pointer"
                    >
                      <Download className="h-4 w-4" />
                      <span>{bn ? `ইউজার CSV (${users.length})` : `Users CSV (${users.length})`}</span>
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        downloadCsvFile(
                          `transactions-${new Date().toISOString().slice(0, 10)}.csv`,
                          ['TxID', 'UserCode', 'UserEmail', 'Type', 'Status', 'AmountUSD', 'BonusUSD', 'Method', 'Sender', 'Reference', 'Title'],
                          transactions.map((tx) => [
                            tx.id,
                            tx.userShortCode ?? '',
                            tx.userEmail ?? '',
                            tx.type,
                            tx.status,
                            tx.amount,
                            tx.bonusAmount,
                            tx.method,
                            tx.senderAccount ?? '',
                            tx.reference,
                            tx.title,
                          ])
                        )
                      }
                      className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-xl bg-[#ECF5F1] hover:bg-[#DFECE6] px-4 text-xs font-bold text-[#0B6B53] cursor-pointer"
                    >
                      <Download className="h-4 w-4" />
                      <span>{bn ? `লেনদেন CSV (${transactions.length})` : `Transactions CSV (${transactions.length})`}</span>
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        downloadCsvFile(
                          `orders-${new Date().toISOString().slice(0, 10)}.csv`,
                          ['OrderID', 'UserCode', 'UserEmail', 'Category', 'Provider', 'AmountUSD', 'ProfitUSD', 'RatePercent', 'Status', 'TxID'],
                          orders.map((o) => [
                            o.id,
                            o.userShortCode ?? '',
                            o.userEmail ?? '',
                            o.category,
                            o.provider,
                            o.amount,
                            o.profit,
                            o.rewardRate,
                            o.status,
                            o.txId,
                          ])
                        )
                      }
                      className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-xl bg-[#ECF5F1] hover:bg-[#DFECE6] px-4 text-xs font-bold text-[#0B6B53] cursor-pointer"
                    >
                      <Download className="h-4 w-4" />
                      <span>{bn ? `অর্ডার CSV (${orders.length})` : `Orders CSV (${orders.length})`}</span>
                    </button>
                  </div>
                </section>

                {/* Quick Jump Cards */}
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                  <button
                    type="button"
                    onClick={() => setTab('controls')}
                    className="rounded-2xl bg-white border border-[#E3EEE9] hover:border-[#0B6B53] p-4 text-left space-y-1 cursor-pointer"
                  >
                    <SlidersHorizontal className="h-5 w-5 text-[#0B6B53]" />
                    <p className="text-xs font-extrabold text-[#10231D]">
                      {bn ? 'ফিচার ও লিমিট' : 'Site Controls'}
                    </p>
                    <p className="text-[11px] text-[#5A6E67]">
                      {bn ? 'জমা/উত্তোলন সুইচ ও সীমা' : 'Switches, limits & Telegram'}
                    </p>
                  </button>
                  <button
                    type="button"
                    onClick={() => setTab('content')}
                    className="rounded-2xl bg-white border border-[#E3EEE9] hover:border-[#0B6B53] p-4 text-left space-y-1 cursor-pointer"
                  >
                    <FileText className="h-5 w-5 text-[#0B6B53]" />
                    <p className="text-xs font-extrabold text-[#10231D]">
                      {bn ? 'কনটেন্ট ও FAQ' : 'Content & FAQ'}
                    </p>
                    <p className="text-[11px] text-[#5A6E67]">
                      {bn ? 'FAQ, গাইড ও নীতিমালা' : 'Edit FAQ, guides & policy'}
                    </p>
                  </button>
                  <button
                    type="button"
                    onClick={() => setTab('ledger')}
                    className="rounded-2xl bg-white border border-[#E3EEE9] hover:border-[#0B6B53] p-4 text-left space-y-1 cursor-pointer"
                  >
                    <Receipt className="h-5 w-5 text-[#0B6B53]" />
                    <p className="text-xs font-extrabold text-[#10231D]">
                      {bn ? 'পূর্ণ লেজার' : 'Full Ledger'}
                    </p>
                    <p className="text-[11px] text-[#5A6E67]">
                      {bn ? 'সব ট্রানজেকশন ও অর্ডার' : 'Browse all history'}
                    </p>
                  </button>
                  <button
                    type="button"
                    onClick={() => setTab('branding')}
                    className="rounded-2xl bg-white border border-[#E3EEE9] hover:border-[#0B6B53] p-4 text-left space-y-1 cursor-pointer"
                  >
                    <Palette className="h-5 w-5 text-[#0B6B53]" />
                    <p className="text-xs font-extrabold text-[#10231D]">
                      {bn ? 'ব্র্যান্ড ও স্লাইডার' : 'Brand & Slider'}
                    </p>
                    <p className="text-[11px] text-[#5A6E67]">
                      {bn ? 'নাম, লোগো ও নোটিশ' : 'Site name, logo & banners'}
                    </p>
                  </button>
                </div>
              </div>
            )}

            {/* ================= 1. REVIEWS ================= */}
            {tab === 'reviews' && (
              <div className="space-y-4">
                <div className="flex items-center gap-2">
                  {(['pending', 'all'] as const).map((f) => (
                    <button
                      key={f}
                      type="button"
                      onClick={() => setReviewFilter(f)}
                      className={`min-h-[38px] rounded-xl px-4 text-xs font-bold cursor-pointer ${
                        reviewFilter === f
                          ? 'bg-[#0B6B53] text-white'
                          : 'bg-white text-[#415750] border border-[#E3EEE9]'
                      }`}
                    >
                      {f === 'pending'
                        ? `${bn ? 'অপেক্ষমান' : 'Pending'} (${pendingReviews.length})`
                        : `${bn ? 'সব ইতিহাস' : 'All'} (${reviews.length})`}
                    </button>
                  ))}
                </div>

                {visibleReviews.length === 0 ? (
                  <div className="rounded-2xl bg-white p-10 text-center text-sm text-[#5A6E67]">
                    {bn ? 'কোনো অনুরোধ পাওয়া যায়নি।' : 'No review requests found.'}
                  </div>
                ) : (
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
                    {visibleReviews.map((item) => {
                      const isBusy = busyKey === item.id;
                      const u = userMapByCode.get(item.userId);
                      const kindText =
                        item.kind === 'buy_usd'
                          ? bn
                            ? 'USD কেনা'
                            : 'Buy USD'
                          : item.kind === 'deposit'
                          ? bn
                            ? 'জমা'
                            : 'Deposit'
                          : bn
                          ? 'উত্তোলন'
                          : 'Withdraw';
                      return (
                        <div
                          key={item.id}
                          className="rounded-2xl bg-white border border-[#E3EEE9] p-4 space-y-3"
                        >
                          <div className="flex items-start justify-between gap-3">
                            <div className="min-w-0">
                              <p className="text-sm font-bold text-[#10231D]">
                                {kindText} · {item.method}
                              </p>
                              <p className="text-[11px] text-[#5A6E67] truncate tabular-nums">
                                {item.userShortCode} · {u?.email ?? item.userEmailMasked}
                              </p>
                              <p className="text-[11px] text-[#7A8F88] tabular-nums">
                                {formatTimestamp(item.createdAt, lang)}
                              </p>
                            </div>
                            <div className="text-right shrink-0">
                              <p className="font-display text-base font-extrabold text-[#0B6B53] tabular-nums">
                                {formatUsd(item.amount)} USD
                              </p>
                              {item.bonusAmount > 0 && (
                                <p className="text-[11px] font-semibold text-[#0F8C6C] tabular-nums">
                                  +{formatUsd(item.bonusAmount)} {bn ? 'বোনাস' : 'bonus'}
                                </p>
                              )}
                              <p
                                className={`text-[11px] font-bold mt-0.5 ${
                                  item.status === 'pending'
                                    ? 'text-[#B87409]'
                                    : item.status === 'approved'
                                    ? 'text-[#0B6B53]'
                                    : 'text-[#B42318]'
                                }`}
                              >
                                {item.status}
                              </p>
                            </div>
                          </div>

                          <div className="rounded-xl bg-[#F5F9F7] px-3 py-2 text-xs space-y-1">
                            {item.senderAccount && (
                              <div className="flex items-center justify-between gap-2">
                                <span className="text-[#5A6E67]">
                                  {bn ? 'প্রেরক:' : 'Sender:'}
                                </span>
                                <span className="font-semibold text-[#10231D] truncate tabular-nums">
                                  {item.senderAccount}
                                </span>
                              </div>
                            )}
                            <div className="flex items-center justify-between gap-2">
                              <span className="text-[#5A6E67] shrink-0">
                                {bn ? 'TxID / ঠিকানা:' : 'TxID / Dest:'}
                              </span>
                              <button
                                type="button"
                                onClick={() => onCopyText(item.reference)}
                                className="inline-flex items-center gap-1 font-bold text-[#0B6B53] truncate tabular-nums cursor-pointer"
                              >
                                <span className="truncate">{item.reference}</span>
                                <Copy className="h-3 w-3 shrink-0" />
                              </button>
                            </div>
                            {item.status === 'pending' &&
                              u?.referredBy &&
                              (item.kind === 'deposit' || item.kind === 'buy_usd') &&
                              draft.referralEnabled &&
                              draft.referralLevels.length > 0 && (
                                <p className="text-[11px] font-semibold text-[#0F8C6C] pt-0.5">
                                  {bn
                                    ? `অনুমোদনে রেফার কোড ${u.referredBy}-এ কমিশন (${draft.referralLevels.length} লেভেল পর্যন্ত) স্বয়ংক্রিয়ভাবে যুক্ত হবে।`
                                    : `Auto referral commission (up to ${draft.referralLevels.length} levels) applies for referrer ${u.referredBy}.`}
                                </p>
                              )}
                          </div>

                          {item.status === 'pending' ? (
                            <div className="space-y-2">
                              <input
                                type="text"
                                maxLength={200}
                                value={reviewNotes[item.id] ?? ''}
                                onChange={(e) =>
                                  setReviewNotes((prev) => ({ ...prev, [item.id]: e.target.value }))
                                }
                                placeholder={bn ? 'অ্যাডমিন নোট (ঐচ্ছিক)...' : 'Admin note (optional)...'}
                                className="w-full min-h-[38px] rounded-xl bg-[#F3F7F5] px-3 text-xs text-[#10231D] focus:outline-none focus:ring-2 focus:ring-[#0B6B53]/30"
                              />
                              <div className="grid grid-cols-2 gap-2">
                                <button
                                  type="button"
                                  disabled={isBusy}
                                  onClick={() =>
                                    void runAction(item.id, () =>
                                      onResolveReview(
                                        item,
                                        'rejected',
                                        reviewNotes[item.id] ?? ''
                                      )
                                    )
                                  }
                                  className="inline-flex min-h-[40px] items-center justify-center gap-1 rounded-xl bg-[#FEF2F2] hover:bg-[#FEE2E2] text-xs font-bold text-[#B42318] disabled:opacity-50 cursor-pointer"
                                >
                                  <X className="h-3.5 w-3.5" />
                                  <span>{bn ? 'রিজেক্ট' : 'Reject'}</span>
                                </button>
                                <button
                                  type="button"
                                  disabled={isBusy}
                                  onClick={() =>
                                    void runAction(item.id, () =>
                                      onResolveReview(
                                        item,
                                        'approved',
                                        reviewNotes[item.id] ?? ''
                                      )
                                    )
                                  }
                                  className="inline-flex min-h-[40px] items-center justify-center gap-1 rounded-xl bg-[#0B6B53] hover:bg-[#085743] text-xs font-bold text-white disabled:opacity-50 cursor-pointer"
                                >
                                  <Check className="h-3.5 w-3.5" />
                                  <span>{bn ? 'অনুমোদন' : 'Approve'}</span>
                                </button>
                              </div>
                            </div>
                          ) : (
                            item.adminNote && (
                              <p className="text-[11px] text-[#5A6E67]">Note: {item.adminNote}</p>
                            )
                          )}
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            )}

            {/* ================= 1B. TRANSACTIONS & ORDERS LEDGER ================= */}
            {tab === 'ledger' && (
              <div className="space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-2.5">
                  <div className="flex items-center gap-1.5">
                    {(
                      [
                        { key: 'transactions', label: bn ? `লেনদেন (${transactions.length})` : `Transactions (${transactions.length})` },
                        { key: 'orders', label: bn ? `অর্ডার (${orders.length})` : `Orders (${orders.length})` },
                      ] as const
                    ).map((st) => (
                      <button
                        key={st.key}
                        type="button"
                        onClick={() => {
                          setLedgerSubTab(st.key);
                          setLedgerStatusFilter('all');
                        }}
                        className={`min-h-[40px] rounded-xl px-4 text-xs font-bold cursor-pointer ${
                          ledgerSubTab === st.key
                            ? 'bg-[#0B6B53] text-white'
                            : 'bg-white text-[#415750] border border-[#E3EEE9]'
                        }`}
                      >
                        {st.label}
                      </button>
                    ))}
                  </div>

                  <button
                    type="button"
                    onClick={() => {
                      if (ledgerSubTab === 'transactions') {
                        downloadCsvFile(
                          `filtered-transactions-${new Date().toISOString().slice(0, 10)}.csv`,
                          ['TxID', 'UserCode', 'UserEmail', 'Type', 'Status', 'AmountUSD', 'BonusUSD', 'Method', 'Sender', 'Reference'],
                          filteredLedgerTxs.map((tx) => [
                            tx.id,
                            tx.userShortCode ?? '',
                            tx.userEmail ?? '',
                            tx.type,
                            tx.status,
                            tx.amount,
                            tx.bonusAmount,
                            tx.method,
                            tx.senderAccount ?? '',
                            tx.reference,
                          ])
                        );
                      } else {
                        downloadCsvFile(
                          `filtered-orders-${new Date().toISOString().slice(0, 10)}.csv`,
                          ['OrderID', 'UserCode', 'UserEmail', 'Category', 'Provider', 'AmountUSD', 'ProfitUSD', 'RatePercent', 'Status', 'TxID'],
                          filteredLedgerOrders.map((o) => [
                            o.id,
                            o.userShortCode ?? '',
                            o.userEmail ?? '',
                            o.category,
                            o.provider,
                            o.amount,
                            o.profit,
                            o.rewardRate,
                            o.status,
                            o.txId,
                          ])
                        );
                      }
                    }}
                    className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl bg-[#ECF5F1] hover:bg-[#DFECE6] px-3.5 text-xs font-bold text-[#0B6B53] cursor-pointer"
                  >
                    <Download className="h-3.5 w-3.5" />
                    <span>{bn ? 'CSV ডাউনলোড' : 'Export CSV'}</span>
                  </button>
                </div>

                <div className="flex flex-col sm:flex-row gap-2.5">
                  <div className="relative flex-1">
                    <Search className="h-4 w-4 text-[#6B8078] absolute left-3.5 top-1/2 -translate-y-1/2" />
                    <input
                      type="text"
                      value={ledgerSearch}
                      onChange={(e) => setLedgerSearch(e.target.value)}
                      placeholder={
                        bn
                          ? 'ইমেইল, ইউজার কোড, TxID বা মাধ্যম খুঁজুন...'
                          : 'Search email, user code, TxID, or method...'
                      }
                      className="w-full min-h-[44px] rounded-xl bg-white border border-[#E3EEE9] pl-10 pr-4 text-sm focus:outline-none focus:border-[#0B6B53]"
                    />
                  </div>
                  <select
                    value={ledgerStatusFilter}
                    onChange={(e) => setLedgerStatusFilter(e.target.value)}
                    className="min-h-[44px] rounded-xl bg-white border border-[#E3EEE9] px-3.5 text-xs font-bold text-[#10231D]"
                  >
                    <option value="all">{bn ? 'সব অবস্থা' : 'All Statuses'}</option>
                    <option value="pending">{bn ? 'অপেক্ষমান (Pending)' : 'Pending'}</option>
                    <option value="completed">{bn ? 'সম্পন্ন (Completed)' : 'Completed'}</option>
                    <option value="cancelled">{bn ? 'বাতিল (Cancelled)' : 'Cancelled'}</option>
                    {ledgerSubTab === 'orders' && (
                      <>
                        <option value="awaiting_payment">{bn ? 'পেমেন্ট বাকি' : 'Awaiting Payment'}</option>
                        <option value="submitted">{bn ? 'প্রমাণ জমা' : 'Submitted'}</option>
                      </>
                    )}
                  </select>
                </div>

                {ledgerSubTab === 'transactions' ? (
                  filteredLedgerTxs.length === 0 ? (
                    <div className="rounded-2xl bg-white p-10 text-center text-sm text-[#5A6E67]">
                      {bn ? 'কোনো লেনদেন পাওয়া যায়নি।' : 'No matching transactions found.'}
                    </div>
                  ) : (
                    <div className="space-y-2.5">
                      {filteredLedgerTxs.map((tx) => (
                        <div
                          key={tx.id}
                          className="rounded-2xl bg-white border border-[#E3EEE9] p-3.5 sm:p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5"
                        >
                          <div className="min-w-0 space-y-0.5">
                            <div className="flex items-center gap-2 flex-wrap">
                              <span className="text-xs font-extrabold text-[#10231D]">{tx.title}</span>
                              <span
                                className={`text-[11px] font-bold ${
                                  tx.status === 'completed'
                                    ? 'text-[#0B6B53]'
                                    : tx.status === 'cancelled'
                                    ? 'text-[#B42318]'
                                    : 'text-[#B87409]'
                                }`}
                              >
                                • {tx.status}
                              </span>
                            </div>
                            <p className="text-xs text-[#5A6E67] break-all">
                              {tx.userShortCode || tx.userId.slice(-6)} · {tx.userEmail || '—'} · {tx.method}
                            </p>
                            <div className="flex flex-wrap items-center gap-2 text-[11px] text-[#748A82]">
                              <span className="tabular-nums">{formatTimestamp(tx.createdAt, lang)}</span>
                              {tx.reference && (
                                <button
                                  type="button"
                                  onClick={() => onCopyText(tx.reference)}
                                  className="inline-flex items-center gap-1 font-mono font-bold text-[#0B6B53] hover:underline cursor-pointer"
                                >
                                  <span>{tx.reference}</span>
                                  <Copy className="h-3 w-3" />
                                </button>
                              )}
                            </div>
                          </div>
                          <div className="text-left sm:text-right shrink-0">
                            <p
                              className={`font-display text-base font-extrabold tabular-nums ${
                                tx.type === 'withdraw' ? 'text-[#B87409]' : 'text-[#0B6B53]'
                              }`}
                            >
                              {tx.type === 'withdraw' ? '-' : '+'}${formatUsd(tx.amount)}
                            </p>
                            {tx.bonusAmount > 0 && (
                              <p className="text-[11px] font-bold text-[#0F8C6C] tabular-nums">
                                +${formatUsd(tx.bonusAmount)} bonus
                              </p>
                            )}
                          </div>
                        </div>
                      ))}
                    </div>
                  )
                ) : filteredLedgerOrders.length === 0 ? (
                  <div className="rounded-2xl bg-white p-10 text-center text-sm text-[#5A6E67]">
                    {bn ? 'কোনো অর্ডার পাওয়া যায়নি।' : 'No matching orders found.'}
                  </div>
                ) : (
                  <div className="space-y-2.5">
                    {filteredLedgerOrders.map((o) => (
                      <div
                        key={o.id}
                        className="rounded-2xl bg-white border border-[#E3EEE9] p-3.5 sm:p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5"
                      >
                        <div className="min-w-0 space-y-0.5">
                          <div className="flex items-center gap-2 flex-wrap">
                            <span className="text-xs font-extrabold text-[#10231D]">
                              {o.provider} ({o.category === 'usdt_task' ? 'USDT Task' : 'USDT'})
                            </span>
                            <span
                              className={`text-[11px] font-bold ${
                                o.status === 'completed'
                                  ? 'text-[#0B6B53]'
                                  : o.status === 'cancelled'
                                  ? 'text-[#B42318]'
                                  : 'text-[#B87409]'
                              }`}
                            >
                              • {o.status}
                            </span>
                          </div>
                          <p className="text-xs text-[#5A6E67] break-all">
                            {o.userShortCode || o.userId.slice(-6)} · {o.userEmail || '—'}
                          </p>
                          <div className="flex flex-wrap items-center gap-2 text-[11px] text-[#748A82]">
                            <span className="tabular-nums">{formatTimestamp(o.createdAt, lang)}</span>
                            <button
                              type="button"
                              onClick={() => onCopyText(o.txId || o.id)}
                              className="inline-flex items-center gap-1 font-mono font-bold text-[#0B6B53] hover:underline cursor-pointer"
                            >
                              <span>{o.txId || o.id.slice(-10)}</span>
                              <Copy className="h-3 w-3" />
                            </button>
                          </div>
                        </div>
                        <div className="text-left sm:text-right shrink-0">
                          <p className="font-display text-base font-extrabold text-[#10231D] tabular-nums">
                            ${formatUsd(o.amount)} USDT
                          </p>
                          <p className="text-[11px] font-bold text-[#0F8C6C] tabular-nums">
                            +${formatUsd(o.profit)} ({formatUsd(o.rewardRate)}%)
                          </p>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}

            {/* ================= 2. ALL USERS ================= */}
            {tab === 'users' && (
              <div className="space-y-4">
                {renderHomeUserCountCard()}

                <div className="flex flex-col sm:flex-row gap-2.5">
                  <div className="relative flex-1">
                    <Search className="h-4 w-4 text-[#6B8078] absolute left-3.5 top-1/2 -translate-y-1/2" />
                    <input
                      type="text"
                      value={userSearch}
                      onChange={(e) => setUserSearch(e.target.value)}
                      placeholder={
                        bn
                          ? 'ইমেইল, নাম, আইডি বা রেফার কোড খুঁজুন...'
                          : 'Search email, name, ID, or referral code...'
                      }
                      className="w-full min-h-[44px] rounded-xl bg-white border border-[#E3EEE9] pl-10 pr-4 text-sm focus:outline-none focus:border-[#0B6B53]"
                    />
                  </div>
                  <div className="flex items-center gap-1.5">
                    {(['all', 'active', 'suspended'] as const).map((st) => (
                      <button
                        key={st}
                        type="button"
                        onClick={() => setUserFilter(st)}
                        className={`min-h-[44px] rounded-xl px-3.5 text-xs font-bold cursor-pointer ${
                          userFilter === st
                            ? 'bg-[#0B6B53] text-white'
                            : 'bg-white text-[#415750] border border-[#E3EEE9]'
                        }`}
                      >
                        {st === 'all'
                          ? bn
                            ? 'সব'
                            : 'All'
                          : st === 'active'
                          ? bn
                            ? 'সক্রিয়'
                            : 'Active'
                          : bn
                          ? 'সাসপেন্ড'
                          : 'Suspended'}
                      </button>
                    ))}
                  </div>
                </div>

                {filteredUsers.length === 0 ? (
                  <div className="rounded-2xl bg-white p-10 text-center text-sm text-[#5A6E67]">
                    {bn ? 'কোনো ইউজার পাওয়া যায়নি।' : 'No users match your filter.'}
                  </div>
                ) : (
                  <div className="space-y-3">
                    {filteredUsers.map((u) => {
                      const suspended = u.accountStatus === 'suspended';
                      const expanded = adjustUid === u.uid;
                      return (
                        <div
                          key={u.uid}
                          className="rounded-2xl bg-white border border-[#E3EEE9] p-4 space-y-3"
                        >
                          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                            <div className="min-w-0">
                              <div className="flex items-center gap-2 flex-wrap">
                                <p className="text-sm font-bold text-[#10231D] truncate">
                                  {u.displayName}
                                </p>
                                <span className="font-display text-[11px] font-bold text-[#0B6B53] tabular-nums">
                                  {u.shortCode}
                                </span>
                                {u.emailVerified === false ? (
                                  <span className="text-[11px] font-bold text-[#B45309]">
                                    • {bn ? 'ইমেইল অপেক্ষমান' : 'Unverified'}
                                  </span>
                                ) : (
                                  <span className="text-[11px] font-semibold text-[#0B6B53]">
                                    • {bn ? 'ভেরিফাইড' : 'Verified'}
                                  </span>
                                )}
                                {suspended && (
                                  <span className="text-[11px] font-bold text-[#B42318]">
                                    • {bn ? 'সাসপেন্ডেড' : 'Suspended'}
                                  </span>
                                )}
                              </div>
                              <p className="text-xs text-[#5A6E67] break-all">{u.email}</p>
                              <p className="mt-1 text-[11px] text-[#748A82] tabular-nums">
                                {bn ? 'জমা' : 'Dep'}: ${formatUsd(u.totalDeposit)} ·{' '}
                                {bn ? 'উত্তোলন' : 'Wd'}: ${formatUsd(u.totalWithdraw)} ·{' '}
                                {bn ? 'আয়' : 'Inc'}: ${formatUsd(u.totalIncome)}
                                {u.referredBy ? ` · Ref: ${u.referredBy}` : ''}
                              </p>
                            </div>

                            <div className="flex items-center justify-between sm:flex-col sm:items-end gap-2 shrink-0">
                              <p className="font-display text-lg font-extrabold text-[#0B6B53] tabular-nums">
                                ${formatUsd(u.balance)}
                              </p>
                              <div className="flex items-center gap-1.5 flex-wrap">
                                {u.emailVerified === false && (
                                  <button
                                    type="button"
                                    disabled={busyKey === `ver_${u.uid}`}
                                    onClick={() =>
                                      void runAction(`ver_${u.uid}`, () => onVerifyUserEmail(u.uid))
                                    }
                                    className="min-h-[34px] rounded-lg bg-[#FFFBEB] hover:bg-[#FEF3C7] border border-[#FDE68A] px-2.5 text-[11px] font-bold text-[#92400E] cursor-pointer disabled:opacity-50"
                                  >
                                    {bn ? 'ইমেইল ভেরিফাই' : 'Verify Email'}
                                  </button>
                                )}
                                <button
                                  type="button"
                                  onClick={() => {
                                    setEditUserUid(null);
                                    setAdjustUid(expanded ? null : u.uid);
                                    setAdjustAmount('');
                                    setAdjustReason('');
                                  }}
                                  className="min-h-[34px] rounded-lg bg-[#ECF5F1] hover:bg-[#DFECE6] px-2.5 text-[11px] font-bold text-[#0B6B53] cursor-pointer"
                                >
                                  {bn ? 'ব্যালেন্স এডিট' : 'Balance'}
                                </button>
                                <button
                                  type="button"
                                  onClick={() => {
                                    setAdjustUid(null);
                                    if (editUserUid === u.uid) {
                                      setEditUserUid(null);
                                    } else {
                                      setEditUserUid(u.uid);
                                      setEditUserName(u.displayName);
                                      setEditUserRate(String(u.usdtRate ?? 0));
                                      setEditUserBonusRate(String(u.usdtBonusRate ?? 0));
                                    }
                                  }}
                                  className="min-h-[34px] rounded-lg bg-[#F3F8F6] hover:bg-[#E4EFEA] px-2.5 text-[11px] font-bold text-[#10231D] cursor-pointer"
                                >
                                  {bn ? 'প্রোফাইল / রেট' : 'Profile / Rate'}
                                </button>
                                <button
                                  type="button"
                                  onClick={() => {
                                    setNotifTarget(u.uid);
                                    setTab('notifications');
                                  }}
                                  aria-label="Notify user"
                                  className="flex h-[34px] w-[34px] items-center justify-center rounded-lg bg-[#F3F8F6] hover:bg-[#E4EFEA] text-[#10231D] cursor-pointer"
                                >
                                  <Bell className="h-3.5 w-3.5" />
                                </button>
                                <button
                                  type="button"
                                  disabled={busyKey === `st_${u.uid}`}
                                  onClick={() =>
                                    void runAction(`st_${u.uid}`, () =>
                                      onSetUserStatus(
                                        u.uid,
                                        suspended ? 'active' : 'suspended'
                                      )
                                    )
                                  }
                                  className={`inline-flex min-h-[34px] items-center gap-1 rounded-lg px-2.5 text-[11px] font-bold cursor-pointer disabled:opacity-50 ${
                                    suspended
                                      ? 'bg-[#ECFDF5] text-[#065F46]'
                                      : 'bg-[#FEF2F2] text-[#B42318]'
                                  }`}
                                >
                                  {suspended ? (
                                    <>
                                      <UserCheck className="h-3.5 w-3.5" />
                                      <span>{bn ? 'সক্রিয়' : 'Unban'}</span>
                                    </>
                                  ) : (
                                    <>
                                      <UserX className="h-3.5 w-3.5" />
                                      <span>{bn ? 'ব্লক' : 'Suspend'}</span>
                                    </>
                                  )}
                                </button>
                              </div>
                            </div>
                          </div>

                          {expanded && (
                            <div className="rounded-xl bg-[#F5F9F7] p-3.5 space-y-2.5 border border-[#E2ECE8]">
                              <div className="grid grid-cols-2 gap-2">
                                <button
                                  type="button"
                                  onClick={() => setAdjustDir('credit')}
                                  className={`min-h-[36px] rounded-lg text-xs font-bold cursor-pointer ${
                                    adjustDir === 'credit'
                                      ? 'bg-[#0B6B53] text-white'
                                      : 'bg-white text-[#415750]'
                                  }`}
                                >
                                  + {bn ? 'টাকা যোগ করুন' : 'Credit Balance'}
                                </button>
                                <button
                                  type="button"
                                  onClick={() => setAdjustDir('debit')}
                                  className={`min-h-[36px] rounded-lg text-xs font-bold cursor-pointer ${
                                    adjustDir === 'debit'
                                      ? 'bg-[#B42318] text-white'
                                      : 'bg-white text-[#415750]'
                                  }`}
                                >
                                  − {bn ? 'টাকা কাটুন' : 'Debit Balance'}
                                </button>
                              </div>
                              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                                <input
                                  type="number"
                                  min={0.01}
                                  step="0.01"
                                  value={adjustAmount}
                                  onChange={(e) => setAdjustAmount(e.target.value)}
                                  placeholder={bn ? 'পরিমাণ (USD)' : 'Amount (USD)'}
                                  className="min-h-[40px] rounded-lg bg-white px-3 text-xs font-bold tabular-nums border border-[#DCE7E2]"
                                />
                                <input
                                  type="text"
                                  maxLength={80}
                                  value={adjustReason}
                                  onChange={(e) => setAdjustReason(e.target.value)}
                                  placeholder={bn ? 'কারণ (ঐচ্ছিক)' : 'Reason (optional)'}
                                  className="min-h-[40px] rounded-lg bg-white px-3 text-xs border border-[#DCE7E2] sm:col-span-2"
                                />
                              </div>
                              <div className="flex justify-end gap-2">
                                <button
                                  type="button"
                                  onClick={() => setAdjustUid(null)}
                                  className="min-h-[36px] rounded-lg px-3 text-xs font-semibold text-[#5A6E67] cursor-pointer"
                                >
                                  {bn ? 'বাতিল' : 'Cancel'}
                                </button>
                                <button
                                  type="button"
                                  disabled={busyKey === `adj_${u.uid}` || Number(adjustAmount) <= 0}
                                  onClick={async () => {
                                    const ok = await runAction(`adj_${u.uid}`, () =>
                                      onAdjustUserBalance(
                                        u,
                                        adjustDir,
                                        Number(adjustAmount),
                                        adjustReason
                                      )
                                    );
                                    if (ok) {
                                      setAdjustUid(null);
                                    }
                                  }}
                                  className="min-h-[36px] rounded-lg bg-[#0B6B53] hover:bg-[#085743] disabled:opacity-50 px-4 text-xs font-bold text-white cursor-pointer"
                                >
                                  {bn ? 'আপডেট করুন' : 'Apply'}
                                </button>
                              </div>
                            </div>
                          )}

                          {editUserUid === u.uid && (
                            <div className="rounded-xl bg-[#F5F9F7] p-3.5 space-y-2.5 border border-[#CBE0D7]">
                              <p className="text-xs font-extrabold text-[#10231D]">
                                {bn ? 'ইউজারের নাম ও কাস্টম রেট সম্পাদনা' : 'Edit User Name & Custom Rates'}
                              </p>
                              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                                <div>
                                  <label className="block text-[10px] font-bold text-[#415750] mb-1">
                                    {bn ? 'প্রদর্শিত নাম' : 'Display Name'}
                                  </label>
                                  <input
                                    type="text"
                                    maxLength={80}
                                    value={editUserName}
                                    onChange={(e) => setEditUserName(e.target.value)}
                                    className="w-full min-h-[38px] rounded-lg bg-white px-3 text-xs font-semibold border border-[#DCE7E2]"
                                  />
                                </div>
                                <div>
                                  <label className="block text-[10px] font-bold text-[#415750] mb-1">
                                    {bn ? 'কাস্টম USDT রেট (BDT)' : 'Custom USDT Rate (BDT)'}
                                  </label>
                                  <input
                                    type="number"
                                    min={0}
                                    max={10000}
                                    step="0.5"
                                    value={editUserRate}
                                    onChange={(e) => setEditUserRate(e.target.value)}
                                    className="w-full min-h-[38px] rounded-lg bg-white px-3 text-xs font-bold tabular-nums border border-[#DCE7E2]"
                                  />
                                </div>
                                <div>
                                  <label className="block text-[10px] font-bold text-[#415750] mb-1">
                                    {bn ? 'কাস্টম বোনাস (%)' : 'Custom Bonus (%)'}
                                  </label>
                                  <input
                                    type="number"
                                    min={0}
                                    max={100}
                                    step="0.1"
                                    value={editUserBonusRate}
                                    onChange={(e) => setEditUserBonusRate(e.target.value)}
                                    className="w-full min-h-[38px] rounded-lg bg-white px-3 text-xs font-bold tabular-nums border border-[#DCE7E2]"
                                  />
                                </div>
                              </div>
                              <div className="flex justify-end gap-2">
                                <button
                                  type="button"
                                  onClick={() => setEditUserUid(null)}
                                  className="min-h-[36px] rounded-lg px-3 text-xs font-semibold text-[#5A6E67] cursor-pointer"
                                >
                                  {bn ? 'বাতিল' : 'Cancel'}
                                </button>
                                <button
                                  type="button"
                                  disabled={busyKey === `uprof_${u.uid}` || !editUserName.trim()}
                                  onClick={async () => {
                                    const ok = await runAction(`uprof_${u.uid}`, () =>
                                      onUpdateUserProfile(u.uid, {
                                        displayName: editUserName.trim(),
                                        usdtRate: Math.max(0, Math.min(10000, Number(editUserRate) || 0)),
                                        usdtBonusRate: Math.max(0, Math.min(100, Number(editUserBonusRate) || 0)),
                                      })
                                    );
                                    if (ok) {
                                      setEditUserUid(null);
                                    }
                                  }}
                                  className="min-h-[36px] rounded-lg bg-[#0B6B53] hover:bg-[#085743] disabled:opacity-50 px-4 text-xs font-bold text-white cursor-pointer"
                                >
                                  {bn ? 'সংরক্ষণ করুন' : 'Save Profile'}
                                </button>
                              </div>
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            )}

            {/* ================= 3. PACKAGES / PLANS ================= */}
            {tab === 'packages' && (
              <div className="space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-2.5">
                  <div className="flex items-center gap-1.5">
                    {(['usdt_task', 'usdt'] as const).map((cat) => (
                      <button
                        key={cat}
                        type="button"
                        onClick={() => setPkgCategoryFilter(cat)}
                        className={`min-h-[38px] rounded-xl px-3.5 text-xs font-bold cursor-pointer ${
                          pkgCategoryFilter === cat
                            ? 'bg-[#0B6B53] text-white'
                            : 'bg-white text-[#415750] border border-[#E3EEE9]'
                        }`}
                      >
                        {cat === 'usdt_task' ? 'USDT Task' : 'USDT'}
                      </button>
                    ))}
                  </div>

                  <div className="flex items-center gap-2">
                    {!packages.some((p) => p.category === 'usdt_task') && (
                      <button
                        type="button"
                        disabled={busyKey === 'seed_pkgs'}
                        onClick={() =>
                          void runAction('seed_pkgs', () => onSeedDefaultPackages())
                        }
                        className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl bg-[#ECF5F1] hover:bg-[#DFECE6] disabled:opacity-50 px-3.5 text-xs font-bold text-[#0B6B53] cursor-pointer"
                      >
                        {busyKey === 'seed_pkgs' && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
                        <span>{bn ? 'ডিফল্ট প্যাকেজ লোড করুন' : 'Load Default Packages'}</span>
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() =>
                        setEditingPkg(emptyPackageDraft(packages.length + 1, pkgCategoryFilter))
                      }
                      className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl bg-[#0B6B53] hover:bg-[#085743] px-4 text-xs font-bold text-white cursor-pointer"
                    >
                      <Plus className="h-4 w-4" />
                      <span>{bn ? 'নতুন প্যাকেজ' : 'Add Package'}</span>
                    </button>
                  </div>
                </div>

                {editingPkg && (
                  <div className="rounded-2xl bg-white border-2 border-[#0B6B53] p-4 sm:p-5 space-y-3.5">
                    <div className="flex items-center justify-between">
                      <h3 className="text-sm font-extrabold text-[#10231D]">
                        {editingPkg.id
                          ? bn
                            ? 'প্যাকেজ সম্পাদনা'
                            : 'Edit Package'
                          : bn
                          ? 'নতুন প্যাকেজ তৈরি'
                          : 'Create Package'}
                      </h3>
                      <button
                        type="button"
                        onClick={() => setEditingPkg(null)}
                        className="text-xs font-semibold text-[#5A6E67] cursor-pointer"
                      >
                        <X className="h-4 w-4" />
                      </button>
                    </div>

                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                      <div>
                        <label className="block text-[11px] font-bold text-[#415750] mb-1">
                          {bn ? 'বিভাগ' : 'Category'}
                        </label>
                        <select
                          value={editingPkg.category}
                          onChange={(e) =>
                            setEditingPkg({
                              ...editingPkg,
                              category: e.target.value as OrderCategory,
                            })
                          }
                          className="w-full min-h-[42px] rounded-xl bg-[#F3F7F5] px-3 text-xs font-semibold"
                        >
                          <option value="usdt_task">USDT Task</option>
                          <option value="usdt">USDT</option>
                        </select>
                      </div>
                      <div>
                        <label className="block text-[11px] font-bold text-[#415750] mb-1">
                          {bn ? 'প্রোভাইডার' : 'Provider'}
                        </label>
                        <select
                          value={editingPkg.provider}
                          onChange={(e) =>
                            setEditingPkg({
                              ...editingPkg,
                              provider: e.target.value as 'Binance' | 'OKX' | 'Bybit',
                              verifiedMerchant: e.target.value,
                            })
                          }
                          className="w-full min-h-[42px] rounded-xl bg-[#F3F7F5] px-3 text-xs font-semibold"
                        >
                          <option value="Binance">Binance</option>
                          <option value="OKX">OKX</option>
                          <option value="Bybit">Bybit</option>
                        </select>
                      </div>
                      <div>
                        <label className="block text-[11px] font-bold text-[#415750] mb-1">
                          {bn ? 'পরিমাণ (USDT)' : 'Amount (USDT)'}
                        </label>
                        <input
                          type="number"
                          min={0.5}
                          step="0.5"
                          value={editingPkg.amount}
                          onChange={(e) => {
                            const amount = Number(e.target.value) || 0;
                            const profit = roundMoney((amount * editingPkg.rewardRate) / 100);
                            setEditingPkg({
                              ...editingPkg,
                              amount,
                              profit,
                              rangeKey: deriveRangeKey(amount),
                            });
                          }}
                          className="w-full min-h-[42px] rounded-xl bg-[#F3F7F5] px-3 text-xs font-bold tabular-nums"
                        />
                      </div>
                      <div>
                        <label className="block text-[11px] font-bold text-[#415750] mb-1">
                          {bn ? 'রেঞ্জ' : 'Range'}
                        </label>
                        <select
                          value={editingPkg.rangeKey}
                          onChange={(e) =>
                            setEditingPkg({
                              ...editingPkg,
                              rangeKey: e.target.value as OrderRangeKey,
                            })
                          }
                          className="w-full min-h-[42px] rounded-xl bg-[#F3F7F5] px-3 text-xs font-semibold"
                        >
                          {ORDER_RANGES.map((r) => (
                            <option key={r.key} value={r.key}>
                              {r.label}
                            </option>
                          ))}
                        </select>
                      </div>
                      <div>
                        <label className="block text-[11px] font-bold text-[#415750] mb-1">
                          {bn ? 'মুনাফার হার (%)' : 'Reward Rate (%)'}
                        </label>
                        <input
                          type="number"
                          min={0}
                          max={200}
                          step="0.01"
                          value={editingPkg.rewardRate}
                          onChange={(e) => {
                            const rewardRate = Number(e.target.value) || 0;
                            setEditingPkg({
                              ...editingPkg,
                              rewardRate,
                              profit: roundMoney((editingPkg.amount * rewardRate) / 100),
                            });
                          }}
                          className="w-full min-h-[42px] rounded-xl bg-[#F3F7F5] px-3 text-xs font-bold tabular-nums"
                        />
                      </div>
                      <div>
                        <label className="block text-[11px] font-bold text-[#415750] mb-1">
                          {bn ? 'মুনাফা (USDT)' : 'Profit (USDT)'}
                        </label>
                        <input
                          type="number"
                          min={0}
                          step="0.01"
                          value={editingPkg.profit}
                          onChange={(e) => {
                            const profit = Number(e.target.value) || 0;
                            const rewardRate =
                              editingPkg.amount > 0
                                ? roundMoney((profit / editingPkg.amount) * 100)
                                : 0;
                            setEditingPkg({ ...editingPkg, profit, rewardRate });
                          }}
                          className="w-full min-h-[42px] rounded-xl bg-[#F3F7F5] px-3 text-xs font-bold tabular-nums"
                        />
                      </div>
                      <div>
                        <label className="block text-[11px] font-bold text-[#415750] mb-1">
                          {bn ? 'সময় (মিনিট)' : 'Time (mins)'}
                        </label>
                        <input
                          type="number"
                          min={1}
                          value={editingPkg.settlementMins}
                          onChange={(e) =>
                            setEditingPkg({
                              ...editingPkg,
                              settlementMins: Math.max(1, Number(e.target.value) || 15),
                            })
                          }
                          className="w-full min-h-[42px] rounded-xl bg-[#F3F7F5] px-3 text-xs font-bold tabular-nums"
                        />
                      </div>
                      <div>
                        <label className="block text-[11px] font-bold text-[#415750] mb-1">
                          {bn ? 'ক্রম (Order)' : 'Sort Order'}
                        </label>
                        <input
                          type="number"
                          min={0}
                          value={editingPkg.sortOrder}
                          onChange={(e) =>
                            setEditingPkg({
                              ...editingPkg,
                              sortOrder: Math.max(0, Number(e.target.value) || 0),
                            })
                          }
                          className="w-full min-h-[42px] rounded-xl bg-[#F3F7F5] px-3 text-xs font-bold tabular-nums"
                        />
                      </div>
                      <div>
                        <label className="block text-[11px] font-bold text-[#415750] mb-1">
                          {bn ? 'ভিউ সংখ্যা (Views)' : 'View Count'}
                        </label>
                        <input
                          type="number"
                          min={0}
                          max={10000000}
                          step={1}
                          value={editingPkg.viewCount ?? 0}
                          onChange={(e) =>
                            setEditingPkg({
                              ...editingPkg,
                              viewCount: Math.max(
                                0,
                                Math.min(10000000, Math.round(Number(e.target.value) || 0))
                              ),
                            })
                          }
                          className="w-full min-h-[42px] rounded-xl bg-[#F3F7F5] px-3 text-xs font-bold tabular-nums"
                        />
                      </div>
                    </div>

                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                      <input
                        type="text"
                        maxLength={60}
                        value={editingPkg.verifiedMerchant}
                        onChange={(e) =>
                          setEditingPkg({ ...editingPkg, verifiedMerchant: e.target.value })
                        }
                        placeholder={bn ? 'মার্চেন্ট / প্ল্যানের নাম' : 'Merchant / Plan label'}
                        className="flex-1 min-h-[42px] rounded-xl bg-[#F3F7F5] px-3.5 text-xs font-medium"
                      />
                      <label className="inline-flex items-center gap-2 text-xs font-semibold cursor-pointer">
                        <input
                          type="checkbox"
                          checked={editingPkg.enabled}
                          onChange={(e) =>
                            setEditingPkg({ ...editingPkg, enabled: e.target.checked })
                          }
                          className="h-4 w-4 accent-[#0B6B53]"
                        />
                        <span>{bn ? 'সক্রিয়' : 'Enabled'}</span>
                      </label>
                      <button
                        type="button"
                        disabled={busyKey === 'save_pkg' || editingPkg.amount <= 0}
                        onClick={async () => {
                          const ok = await runAction('save_pkg', () => onSavePackage(editingPkg));
                          if (ok) {
                            setEditingPkg(null);
                          }
                        }}
                        className="inline-flex min-h-[42px] items-center justify-center gap-1.5 rounded-xl bg-[#0B6B53] hover:bg-[#085743] disabled:opacity-50 px-5 text-xs font-bold text-white cursor-pointer"
                      >
                        {busyKey === 'save_pkg' && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
                        <span>
                          {busyKey === 'save_pkg'
                            ? bn
                              ? 'সংরক্ষণ হচ্ছে...'
                              : 'Saving...'
                            : bn
                            ? 'সংরক্ষণ করুন'
                            : 'Save Package'}
                        </span>
                      </button>
                    </div>
                  </div>
                )}

                {visiblePackages.length === 0 ? (
                  <div className="rounded-2xl bg-white p-8 text-center space-y-2 border border-[#E3EEE9]">
                    <p className="text-sm font-bold text-[#10231D]">
                      {pkgCategoryFilter === 'usdt_task'
                        ? bn
                          ? 'USDT Task বিভাগে এখনো কাস্টম প্যাকেজ নেই (ডিফল্ট প্যাকেজ চালু আছে)।'
                          : 'No custom USDT Task packages saved yet (built-in defaults are active).'
                        : bn
                        ? 'USDT বিভাগে কোনো প্যাকেজ নেই।'
                        : 'No USDT packages saved yet.'}
                    </p>
                    <p className="text-xs text-[#5A6E67]">
                      {bn
                        ? 'প্যাকেজ এডিট বা যুক্ত করতে উপরের "ডিফল্ট প্যাকেজ লোড করুন" অথবা "+ নতুন প্যাকেজ" চাপুন।'
                        : 'Click "Load Default Packages" or "+ Add Package" above to manage packages.'}
                    </p>
                  </div>
                ) : (
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                    {visiblePackages.map((pkg) => (
                      <div
                        key={pkg.id}
                        className={`rounded-2xl bg-white border p-3.5 sm:p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 ${
                          pkg.enabled ? 'border-[#E3EEE9]' : 'border-[#E5E7EB] opacity-60'
                        }`}
                      >
                        <div className="min-w-0">
                          <p className="font-display text-base font-extrabold text-[#10231D] tabular-nums">
                            {formatUsd(pkg.amount)} USDT{' '}
                            <span className="text-xs font-bold text-[#0F8C6C]">
                              +{formatUsd(pkg.profit)} ({formatUsd(pkg.rewardRate)}%)
                            </span>
                          </p>
                          <p className="text-[11px] text-[#5A6E67] truncate flex items-center gap-1.5">
                            <span className="truncate">
                              {pkg.category === 'usdt_task' ? 'USDT Task' : 'USDT'} · {pkg.rangeKey} ·{' '}
                              {pkg.verifiedMerchant}
                            </span>
                            <span className="inline-flex items-center gap-0.5 rounded-md bg-[#ECF5F1] px-1.5 py-0.5 text-[10px] font-bold text-[#0B6B53] shrink-0 tabular-nums">
                              <Eye className="h-3 w-3" />
                              {Math.max(0, Math.round(Number(pkg.viewCount ?? 0))).toLocaleString('en-US')}
                            </span>
                          </p>
                        </div>
                        <div className="flex items-center gap-1.5 shrink-0">
                          <button
                            type="button"
                            disabled={busyKey === `tgl_${pkg.id}`}
                            onClick={() =>
                              void runAction(`tgl_${pkg.id}`, () =>
                                onSavePackage({ ...pkg, enabled: !pkg.enabled })
                              )
                            }
                            className={`min-h-[34px] rounded-lg px-2.5 text-[11px] font-bold cursor-pointer disabled:opacity-50 ${
                              pkg.enabled
                                ? 'bg-[#ECF5F1] text-[#0B6B53]'
                                : 'bg-[#F3F4F6] text-[#6B7280]'
                            }`}
                          >
                            {pkg.enabled ? (bn ? 'চালু' : 'On') : bn ? 'বন্ধ' : 'Off'}
                          </button>
                          <button
                            type="button"
                            onClick={() => setEditingPkg(pkg)}
                            aria-label="Edit"
                            className="flex h-[34px] w-[34px] items-center justify-center rounded-lg bg-[#F3F8F6] text-[#10231D] cursor-pointer"
                          >
                            <Pencil className="h-3.5 w-3.5" />
                          </button>
                          <button
                            type="button"
                            disabled={busyKey === `del_${pkg.id}`}
                            onClick={() =>
                              void runAction(`del_${pkg.id}`, () => onDeletePackage(pkg.id))
                            }
                            aria-label="Delete"
                            className="flex h-[34px] w-[34px] items-center justify-center rounded-lg bg-[#FEF2F2] text-[#B42318] disabled:opacity-50 cursor-pointer"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}

            {/* ================= 3B. REWARDS & BONUSES MANAGER ================= */}
            {tab === 'rewards' && (
              <div className="space-y-5">
                {/* Global Welcome, Daily, Deposit Bonus & VIP Invite Offer */}
                <section className="rounded-2xl bg-white border border-[#E3EEE9] p-4 sm:p-5 space-y-4">
                  <div>
                    <h3 className="text-sm font-extrabold text-[#10231D]">
                      {bn
                        ? 'গ্লোবাল বোনাস ও VIP রেফারেল অফার'
                        : 'Global Bonuses & VIP Referral Offer'}
                    </h3>
                    <p className="text-xs text-[#5A6E67] mt-0.5">
                      {bn
                        ? 'স্বাগতম বোনাস, দৈনিক চেক-ইন, জমা বোনাস (%) এবং VIP আমন্ত্রণ কার্ডের অফার টেক্সট এখান থেকে সেট করুন।'
                        : 'Configure Welcome bonus, Daily check-in, Deposit bonus %, and the VIP referral card offer.'}
                    </p>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                    <div>
                      <label className="block text-[11px] font-bold text-[#415750] mb-1">
                        {bn ? 'স্বাগতম বোনাস (USD)' : 'Welcome Bonus (USD)'}
                      </label>
                      <input
                        type="number"
                        min={0}
                        max={10000}
                        step="0.05"
                        value={draft.welcomeBonus}
                        onChange={(e) =>
                          setDraft((p) => ({
                            ...p,
                            welcomeBonus: Math.max(0, Number(e.target.value) || 0),
                          }))
                        }
                        className="w-full min-h-[42px] rounded-xl bg-[#F3F7F5] px-3 text-xs font-bold tabular-nums"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] font-bold text-[#415750] mb-1">
                        {bn ? 'দৈনিক চেক-ইন বোনাস (USD)' : 'Daily Check-In (USD)'}
                      </label>
                      <input
                        type="number"
                        min={0}
                        max={1000}
                        step="0.05"
                        value={draft.dailyCheckInBonus}
                        onChange={(e) =>
                          setDraft((p) => ({
                            ...p,
                            dailyCheckInBonus: Math.max(0, Number(e.target.value) || 0),
                          }))
                        }
                        className="w-full min-h-[42px] rounded-xl bg-[#F3F7F5] px-3 text-xs font-bold tabular-nums"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] font-bold text-[#415750] mb-1">
                        {bn ? 'জমা / ডিপোজিট বোনাস (%)' : 'Deposit Bonus (%)'}
                      </label>
                      <input
                        type="number"
                        min={0}
                        max={100}
                        step="0.1"
                        value={draft.defaultBonusRate}
                        onChange={(e) =>
                          setDraft((p) => ({
                            ...p,
                            defaultBonusRate: Math.min(100, Math.max(0, Number(e.target.value) || 0)),
                          }))
                        }
                        className="w-full min-h-[42px] rounded-xl bg-[#F3F7F5] px-3 text-xs font-bold tabular-nums"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-[11px] font-bold text-[#415750] mb-1">
                      {bn
                        ? 'VIP আমন্ত্রণ অফার টেক্সট (রেফার কার্ডের সবুজ ব্যাজে দেখাবে)'
                        : 'VIP Invite Offer Text (shown on Referral QR card)'}
                    </label>
                    <input
                      type="text"
                      maxLength={120}
                      value={draft.referralOfferText}
                      onChange={(e) =>
                        setDraft((p) => ({ ...p, referralOfferText: e.target.value }))
                      }
                      placeholder={
                        bn
                          ? 'যেমন: প্রতি রেফারে ৫০ USD পর্যন্ত উপহার পান'
                          : 'e.g. Get up to 50 USD VIP Referral Bonus'
                      }
                      className="w-full min-h-[42px] rounded-xl bg-[#F3F7F5] px-3.5 text-xs font-semibold"
                    />
                  </div>

                  <button
                    type="button"
                    disabled={busyKey === 'save_config'}
                    onClick={() => void handleSaveDraft()}
                    className="inline-flex min-h-[42px] items-center justify-center gap-2 rounded-xl bg-[#0B6B53] hover:bg-[#085743] disabled:opacity-60 px-5 text-xs font-bold text-white cursor-pointer"
                  >
                    {busyKey === 'save_config' && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
                    <span>
                      {bn ? 'গ্লোবাল বোনাস ও অফার সংরক্ষণ করুন' : 'Save Global Bonus Settings'}
                    </span>
                  </button>
                </section>

                {/* Custom Admin Rewards & Package/Deposit Bonus CRUD */}
                <section className="space-y-3.5">
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div>
                      <h3 className="text-sm font-extrabold text-[#10231D]">
                        {bn
                          ? 'কাস্টম পুরস্কার, ডিপোজিট ও প্যাকেজ বোনাস'
                          : 'Custom Rewards, Deposit & Package Bonuses'}
                      </h3>
                      <p className="text-xs text-[#5A6E67] mt-0.5">
                        {bn
                          ? 'এখানে তৈরি করা সব সক্রিয় পুরস্কার ইউজারদের "নতুন পুরস্কার" অপশনে সরাসরি দেখাবে।'
                          : 'All active offers created here appear immediately inside the user "New Rewards" sheet.'}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => setEditingReward(emptyRewardDraft(rewards.length + 1))}
                      className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl bg-[#0B6B53] hover:bg-[#085743] px-4 text-xs font-bold text-white cursor-pointer"
                    >
                      <Plus className="h-4 w-4" />
                      <span>{bn ? 'নতুন পুরস্কার তৈরি' : 'Create Reward'}</span>
                    </button>
                  </div>

                  {editingReward && (
                    <div className="rounded-2xl bg-white border-2 border-[#0B6B53] p-4 sm:p-5 space-y-3.5">
                      <div className="flex items-center justify-between">
                        <h4 className="text-sm font-extrabold text-[#10231D]">
                          {editingReward.id
                            ? bn
                              ? 'পুরস্কার সম্পাদনা'
                              : 'Edit Reward Offer'
                            : bn
                            ? 'নতুন পুরস্কার / বোনাস অফার'
                            : 'New Reward / Bonus Offer'}
                        </h4>
                        <button
                          type="button"
                          onClick={() => setEditingReward(null)}
                          className="text-[#5A6E67] cursor-pointer"
                          aria-label="Close reward editor"
                        >
                          <X className="h-4 w-4" />
                        </button>
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                        <div className="sm:col-span-2">
                          <label className="block text-[11px] font-bold text-[#415750] mb-1">
                            {bn ? 'পুরস্কারের শিরোনাম *' : 'Reward Title *'}
                          </label>
                          <input
                            type="text"
                            maxLength={80}
                            value={editingReward.title}
                            onChange={(e) =>
                              setEditingReward({ ...editingReward, title: e.target.value })
                            }
                            placeholder={
                              bn
                                ? 'যেমন: প্রথম ডিপোজিট ৫০$ বোনাস বা ৫ অর্ডার প্যাকেজ পুরস্কার'
                                : 'e.g. First $50 Deposit Bonus or 5-Order Package Bonus'
                            }
                            className="w-full min-h-[42px] rounded-xl bg-[#F3F7F5] px-3.5 text-xs font-semibold"
                          />
                        </div>

                        <div>
                          <label className="block text-[11px] font-bold text-[#415750] mb-1">
                            {bn ? 'ধরন (Category)' : 'Category'}
                          </label>
                          <select
                            value={editingReward.category}
                            onChange={(e) =>
                              setEditingReward({
                                ...editingReward,
                                category: e.target.value as RewardCategory,
                              })
                            }
                            className="w-full min-h-[42px] rounded-xl bg-[#F3F7F5] px-3 text-xs font-semibold"
                          >
                            <option value="task_complete">
                              {bn ? '১/ টাক্স কমপ্লিট বোনাস' : '1/ Task Complete Bonus'}
                            </option>
                            <option value="refer_complete">
                              {bn ? '২/ রেফার কমপ্লিট (মিনিমাম টাস্ক)' : '2/ Refer Complete (Min Tasks)'}
                            </option>
                            <option value="deposit_bonus">
                              {bn ? '৩/ ডিপোজিট / জমা বোনাস' : '3/ Deposit Bonus'}
                            </option>
                            <option value="package_bonus">
                              {bn ? 'প্যাকেজ অর্ডার বোনাস' : 'Package Order Bonus'}
                            </option>
                            <option value="milestone">
                              {bn ? 'মাইলস্টোন পুরস্কার' : 'Milestone Reward'}
                            </option>
                            <option value="promo">
                              {bn ? 'বিশেষ প্রোমো অফার' : 'Promo Offer'}
                            </option>
                          </select>
                        </div>

                        <div>
                          <label className="block text-[11px] font-bold text-[#415750] mb-1">
                            {bn ? 'ক্লেইম সীমা (Frequency)' : 'Claim Frequency'}
                          </label>
                          <select
                            value={editingReward.frequency}
                            onChange={(e) =>
                              setEditingReward({
                                ...editingReward,
                                frequency: e.target.value as RewardFrequency,
                              })
                            }
                            className="w-full min-h-[42px] rounded-xl bg-[#F3F7F5] px-3 text-xs font-semibold"
                          >
                            <option value="once">
                              {bn ? 'প্রতি অ্যাকাউন্ট একবার (Once)' : 'Once per account'}
                            </option>
                            <option value="daily">
                              {bn ? 'প্রতিদিন একবার (Daily)' : 'Once per day'}
                            </option>
                            <option value="unlimited">
                              {bn ? 'সীমাহীন (Unlimited)' : 'Unlimited'}
                            </option>
                          </select>
                        </div>
                      </div>

                      <div className="grid grid-cols-2 sm:grid-cols-5 gap-2.5">
                        <div>
                          <label className="block text-[11px] font-bold text-[#415750] mb-1">
                            {bn ? 'পুরস্কার ($) *' : 'Reward (USD) *'}
                          </label>
                          <input
                            type="number"
                            min={0.01}
                            max={100000}
                            step="0.05"
                            value={editingReward.rewardAmount}
                            onChange={(e) =>
                              setEditingReward({
                                ...editingReward,
                                rewardAmount: Number(e.target.value) || 0,
                              })
                            }
                            className="w-full min-h-[42px] rounded-xl bg-[#F3F7F5] px-3 text-xs font-bold tabular-nums"
                          />
                        </div>

                        <div>
                          <label className="block text-[11px] font-bold text-[#415750] mb-1">
                            {bn ? 'বোনাস হার (%)' : 'Bonus Rate (%)'}
                          </label>
                          <input
                            type="number"
                            min={0}
                            max={200}
                            step="0.1"
                            value={editingReward.bonusPercent}
                            onChange={(e) =>
                              setEditingReward({
                                ...editingReward,
                                bonusPercent: Math.max(0, Number(e.target.value) || 0),
                              })
                            }
                            className="w-full min-h-[42px] rounded-xl bg-[#F3F7F5] px-3 text-xs font-bold tabular-nums"
                          />
                        </div>

                        <div>
                          <label className="block text-[11px] font-bold text-[#415750] mb-1">
                            {bn ? 'ন্যূনতম জমা ($)' : 'Min Deposit ($)'}
                          </label>
                          <input
                            type="number"
                            min={0}
                            step="1"
                            value={editingReward.minDepositRequired}
                            onChange={(e) =>
                              setEditingReward({
                                ...editingReward,
                                minDepositRequired: Math.max(0, Number(e.target.value) || 0),
                              })
                            }
                            className="w-full min-h-[42px] rounded-xl bg-[#F3F7F5] px-3 text-xs font-bold tabular-nums"
                          />
                        </div>

                        <div>
                          <label className="block text-[11px] font-bold text-[#415750] mb-1">
                            {bn ? 'ন্যূনতম টাস্ক সংখ্যা' : 'Min Tasks'}
                          </label>
                          <input
                            type="number"
                            min={0}
                            step="1"
                            value={editingReward.minOrdersRequired}
                            onChange={(e) =>
                              setEditingReward({
                                ...editingReward,
                                minOrdersRequired: Math.max(0, Math.round(Number(e.target.value) || 0)),
                              })
                            }
                            className="w-full min-h-[42px] rounded-xl bg-[#F3F7F5] px-3 text-xs font-bold tabular-nums"
                          />
                        </div>

                        <div>
                          <label className="block text-[11px] font-bold text-[#415750] mb-1">
                            {bn ? 'ন্যূনতম রেফার সংখ্যা' : 'Min Referrals'}
                          </label>
                          <input
                            type="number"
                            min={0}
                            step="1"
                            value={editingReward.minReferralsRequired ?? 0}
                            onChange={(e) =>
                              setEditingReward({
                                ...editingReward,
                                minReferralsRequired: Math.max(0, Math.round(Number(e.target.value) || 0)),
                              })
                            }
                            className="w-full min-h-[42px] rounded-xl bg-[#F3F7F5] px-3 text-xs font-bold tabular-nums"
                          />
                        </div>
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                        <div className="sm:col-span-2">
                          <label className="block text-[11px] font-bold text-[#415750] mb-1">
                            {bn ? 'বিবরণ (ঐচ্ছিক)' : 'Description (optional)'}
                          </label>
                          <input
                            type="text"
                            maxLength={240}
                            value={editingReward.description}
                            onChange={(e) =>
                              setEditingReward({ ...editingReward, description: e.target.value })
                            }
                            placeholder={
                              bn
                                ? 'কীভাবে এই বোনাস পাবেন তা সংক্ষেপে লিখুন'
                                : 'Brief condition or explanation shown to users'
                            }
                            className="w-full min-h-[42px] rounded-xl bg-[#F3F7F5] px-3.5 text-xs"
                          />
                        </div>
                        <div className="grid grid-cols-2 gap-2">
                          <div>
                            <label className="block text-[11px] font-bold text-[#415750] mb-1">
                              {bn ? 'ট্যাগ (HOT/VIP)' : 'Badge'}
                            </label>
                            <input
                              type="text"
                              maxLength={20}
                              value={editingReward.badgeText}
                              onChange={(e) =>
                                setEditingReward({ ...editingReward, badgeText: e.target.value })
                              }
                              placeholder="VIP"
                              className="w-full min-h-[42px] rounded-xl bg-[#F3F7F5] px-3 text-xs font-bold"
                            />
                          </div>
                          <div>
                            <label className="block text-[11px] font-bold text-[#415750] mb-1">
                              {bn ? 'ক্রম' : 'Sort'}
                            </label>
                            <input
                              type="number"
                              min={0}
                              value={editingReward.sortOrder}
                              onChange={(e) =>
                                setEditingReward({
                                  ...editingReward,
                                  sortOrder: Math.max(0, Number(e.target.value) || 0),
                                })
                              }
                              className="w-full min-h-[42px] rounded-xl bg-[#F3F7F5] px-3 text-xs font-bold tabular-nums"
                            />
                          </div>
                        </div>
                      </div>

                      <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
                        <label className="inline-flex items-center gap-2 text-xs font-semibold cursor-pointer">
                          <input
                            type="checkbox"
                            checked={editingReward.enabled}
                            onChange={(e) =>
                              setEditingReward({ ...editingReward, enabled: e.target.checked })
                            }
                            className="h-4 w-4 accent-[#0B6B53]"
                          />
                          <span>{bn ? 'সক্রিয় (ইউজাররা দেখবে ও ক্লেইম করতে পারবে)' : 'Enabled'}</span>
                        </label>

                        <div className="flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() => setEditingReward(null)}
                            className="min-h-[40px] rounded-xl px-4 text-xs font-semibold text-[#5A6E67] cursor-pointer"
                          >
                            {bn ? 'বাতিল' : 'Cancel'}
                          </button>
                          <button
                            type="button"
                            disabled={
                              busyKey === 'save_reward' ||
                              !editingReward.title.trim() ||
                              editingReward.rewardAmount <= 0
                            }
                            onClick={async () => {
                              const ok = await runAction('save_reward', () =>
                                onSaveReward({
                                  ...editingReward,
                                  title: editingReward.title.trim(),
                                  description: editingReward.description.trim(),
                                  badgeText: editingReward.badgeText.trim(),
                                })
                              );
                              if (ok) {
                                setEditingReward(null);
                              }
                            }}
                            className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl bg-[#0B6B53] hover:bg-[#085743] disabled:opacity-50 px-5 text-xs font-bold text-white cursor-pointer"
                          >
                            {busyKey === 'save_reward' && (
                              <Loader2 className="h-3.5 w-3.5 animate-spin" />
                            )}
                            <span>{bn ? 'পুরস্কার সংরক্ষণ করুন' : 'Save Reward'}</span>
                          </button>
                        </div>
                      </div>
                    </div>
                  )}

                  {sortedRewards.length === 0 ? (
                    <div className="rounded-2xl bg-white border border-[#E3EEE9] p-8 text-center space-y-2">
                      <p className="text-sm font-bold text-[#10231D]">
                        {bn
                          ? 'এখনো কোনো কাস্টম পুরস্কার বা বোনাস অফার তৈরি করা হয়নি।'
                          : 'No custom rewards or bonus offers created yet.'}
                      </p>
                      <p className="text-xs text-[#5A6E67]">
                        {bn
                          ? 'ডিপোজিট বোনাস, প্যাকেজ টাস্ক বোনাস বা মাইলস্টোন পুরস্কার যোগ করতে "+ নতুন পুরস্কার তৈরি" চাপুন।'
                          : 'Click "Create Reward" above to add deposit bonuses, package bonuses, or promo gifts.'}
                      </p>
                    </div>
                  ) : (
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                      {sortedRewards.map((r) => {
                        const catLabel =
                          r.category === 'task_complete'
                            ? bn
                              ? '১/ টাক্স কমপ্লিট'
                              : '1/ Task Complete'
                            : r.category === 'refer_complete'
                            ? bn
                              ? '২/ রেফার কমপ্লিট'
                              : '2/ Refer Complete'
                            : r.category === 'deposit_bonus'
                            ? bn
                              ? '৩/ ডিপোজিট বোনাস'
                              : '3/ Deposit Bonus'
                            : r.category === 'package_bonus'
                            ? bn
                              ? 'প্যাকেজ বোনাস'
                              : 'Package Bonus'
                            : r.category === 'milestone'
                            ? bn
                              ? 'মাইলস্টোন'
                              : 'Milestone'
                            : bn
                            ? 'প্রোমো'
                            : 'Promo';
                        const freqLabel =
                          r.frequency === 'daily'
                            ? bn
                              ? 'প্রতিদিন'
                              : 'Daily'
                            : r.frequency === 'unlimited'
                            ? bn
                              ? 'সীমাহীন'
                              : 'Unlimited'
                            : bn
                            ? 'একবার'
                            : 'Once';
                        return (
                          <div
                            key={r.id}
                            className={`rounded-2xl bg-white border p-3.5 sm:p-4 flex flex-col sm:flex-row sm:items-start justify-between gap-3 ${
                              r.enabled ? 'border-[#E3EEE9]' : 'border-[#E5E7EB] opacity-60'
                            }`}
                          >
                            <div className="min-w-0 space-y-1">
                              <div className="flex flex-wrap items-center gap-1.5">
                                <p className="text-sm font-extrabold text-[#10231D] truncate">
                                  {r.title}
                                </p>
                                {r.badgeText && (
                                  <span className="rounded-md bg-[#FFF6DF] px-1.5 py-0.5 text-[10px] font-extrabold text-[#8A5A03]">
                                    {r.badgeText}
                                  </span>
                                )}
                              </div>
                              {r.description && (
                                <p className="text-xs text-[#5A6E67] line-clamp-2">
                                  {r.description}
                                </p>
                              )}
                              <p className="font-display text-sm font-extrabold text-[#0B6B53] tabular-nums">
                                +${formatUsd(r.rewardAmount)} USD
                                {r.bonusPercent > 0 ? ` · ${r.bonusPercent}%` : ''}
                              </p>
                              <p className="text-[11px] text-[#647972] tabular-nums">
                                {catLabel} · {freqLabel}
                                {r.minDepositRequired > 0
                                  ? ` · Min Dep $${formatUsd(r.minDepositRequired)}`
                                  : ''}
                                {r.minOrdersRequired > 0 ? ` · Min Tasks ${r.minOrdersRequired}` : ''}
                                {(r.minReferralsRequired ?? 0) > 0 ? ` · Min Referrals ${r.minReferralsRequired}` : ''}
                              </p>
                            </div>
                            <div className="flex items-center gap-1.5 shrink-0">
                              <button
                                type="button"
                                disabled={busyKey === `tgl_rw_${r.id}`}
                                onClick={() =>
                                  void runAction(`tgl_rw_${r.id}`, () =>
                                    onSaveReward({ ...r, enabled: !r.enabled })
                                  )
                                }
                                className={`min-h-[34px] rounded-lg px-2.5 text-[11px] font-bold cursor-pointer disabled:opacity-50 ${
                                  r.enabled
                                    ? 'bg-[#ECF5F1] text-[#0B6B53]'
                                    : 'bg-[#F3F4F6] text-[#6B7280]'
                                }`}
                              >
                                {r.enabled ? (bn ? 'চালু' : 'On') : bn ? 'বন্ধ' : 'Off'}
                              </button>
                              <button
                                type="button"
                                onClick={() => setEditingReward(r)}
                                aria-label="Edit reward"
                                className="flex h-[34px] w-[34px] items-center justify-center rounded-lg bg-[#F3F8F6] text-[#10231D] cursor-pointer"
                              >
                                <Pencil className="h-3.5 w-3.5" />
                              </button>
                              <button
                                type="button"
                                disabled={busyKey === `del_rw_${r.id}`}
                                onClick={() =>
                                  void runAction(`del_rw_${r.id}`, () => onDeleteReward(r.id))
                                }
                                aria-label="Delete reward"
                                className="flex h-[34px] w-[34px] items-center justify-center rounded-lg bg-[#FEF2F2] text-[#B42318] disabled:opacity-50 cursor-pointer"
                              >
                                <Trash2 className="h-3.5 w-3.5" />
                              </button>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </section>
              </div>
            )}

            {/* ================= 4. MANUAL PAYMENT METHODS & RATES ================= */}
            {tab === 'payments' && (
              <div className="space-y-5">
                {/* Global Rates & Limits */}
                <section className="rounded-2xl bg-white border border-[#E3EEE9] p-4 sm:p-5 space-y-3.5">
                  <h3 className="text-sm font-extrabold text-[#10231D]">
                    {bn ? 'গ্লোবাল রেট ও সীমা' : 'Global Rates & Limits'}
                  </h3>
                  <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3">
                    <div>
                      <label className="block text-[11px] font-bold text-[#415750] mb-1">
                        {bn ? 'USDT রেট (BDT)' : 'USDT Rate'}
                      </label>
                      <input
                        type="number"
                        min={0}
                        max={10000}
                        step="0.1"
                        value={draft.usdtRate || ''}
                        onChange={(e) =>
                          setDraft((p) => ({ ...p, usdtRate: Number(e.target.value) || 0 }))
                        }
                        placeholder="0"
                        className="w-full min-h-[42px] rounded-xl bg-[#F3F7F5] px-3 text-xs font-bold tabular-nums"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] font-bold text-[#415750] mb-1">
                        {bn ? 'বোনাস হার (%)' : 'Bonus Rate (%)'}
                      </label>
                      <input
                        type="number"
                        min={0}
                        max={100}
                        step="0.01"
                        value={draft.defaultBonusRate || ''}
                        onChange={(e) =>
                          setDraft((p) => ({
                            ...p,
                            defaultBonusRate: Number(e.target.value) || 0,
                          }))
                        }
                        placeholder="0.00"
                        className="w-full min-h-[42px] rounded-xl bg-[#F3F7F5] px-3 text-xs font-bold tabular-nums"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] font-bold text-[#415750] mb-1">
                        {bn ? 'সর্বনিম্ন জমা ($)' : 'Min Deposit ($)'}
                      </label>
                      <input
                        type="number"
                        min={1}
                        step="0.5"
                        value={draft.minDeposit || ''}
                        onChange={(e) =>
                          setDraft((p) => ({
                            ...p,
                            minDeposit: Number(e.target.value) || 0,
                          }))
                        }
                        onBlur={() =>
                          setDraft((p) => ({
                            ...p,
                            minDeposit: Math.max(1, Number(p.minDeposit) || 1),
                          }))
                        }
                        className="w-full min-h-[42px] rounded-xl bg-[#F3F7F5] px-3 text-xs font-bold tabular-nums"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] font-bold text-[#415750] mb-1">
                        {bn ? 'সর্বনিম্ন উত্তোলন ($)' : 'Min Withdraw ($)'}
                      </label>
                      <input
                        type="number"
                        min={1}
                        step="0.5"
                        value={draft.minWithdraw || ''}
                        onChange={(e) =>
                          setDraft((p) => ({
                            ...p,
                            minWithdraw: Number(e.target.value) || 0,
                          }))
                        }
                        onBlur={() =>
                          setDraft((p) => ({
                            ...p,
                            minWithdraw: Math.max(1, Number(p.minWithdraw) || 5),
                          }))
                        }
                        className="w-full min-h-[42px] rounded-xl bg-[#F3F7F5] px-3 text-xs font-bold tabular-nums"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] font-bold text-[#415750] mb-1">
                        {bn ? 'অর্ডার সময় (মি.)' : 'Order Timer (m)'}
                      </label>
                      <input
                        type="number"
                        min={5}
                        max={120}
                        value={draft.orderExpiryMinutes || ''}
                        onChange={(e) =>
                          setDraft((p) => ({
                            ...p,
                            orderExpiryMinutes: Number(e.target.value) || 0,
                          }))
                        }
                        onBlur={() =>
                          setDraft((p) => ({
                            ...p,
                            orderExpiryMinutes: Math.min(
                              120,
                              Math.max(5, Math.round(Number(p.orderExpiryMinutes) || 15))
                            ),
                          }))
                        }
                        className="w-full min-h-[42px] rounded-xl bg-[#F3F7F5] px-3 text-xs font-bold tabular-nums"
                      />
                    </div>
                  </div>
                </section>

                {/* Manual Deposit / Withdraw / Buy Channels */}
                <section className="space-y-3">
                  <div className="flex items-center justify-between gap-3">
                    <div>
                      <h3 className="text-sm font-extrabold text-[#10231D]">
                        {bn
                          ? 'ম্যানুয়াল জমা, উত্তোলন ও পেমেন্ট মাধ্যম'
                          : 'Manual Deposit, Withdraw & Buy Methods'}
                      </h3>
                      <p className="text-xs text-[#5A6E67]">
                        {bn
                          ? 'bKash, Nagad, Binance Pay, USDT TRC20 বা যেকোনো নতুন মাধ্যম যোগ ও কাস্টমাইজ করুন।'
                          : 'Add, customize, enable, or disable any deposit, withdraw, or buy channel.'}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => setNewChannel(emptyChannelDraft())}
                      className="inline-flex min-h-[40px] shrink-0 items-center gap-1.5 rounded-xl bg-[#0B6B53] hover:bg-[#085743] px-3.5 text-xs font-bold text-white cursor-pointer"
                    >
                      <Plus className="h-4 w-4" />
                      <span>{bn ? 'নতুন মাধ্যম' : 'Add Method'}</span>
                    </button>
                  </div>

                  {newChannel && (
                    <div className="rounded-2xl bg-white border-2 border-[#0B6B53] p-4 space-y-3">
                      <p className="text-xs font-extrabold text-[#0B6B53]">
                        {bn ? 'নতুন পেমেন্ট মাধ্যম যোগ করুন' : 'New Payment Method'}
                      </p>
                      <ChannelEditorFields
                        channel={newChannel}
                        bn={bn}
                        onChange={setNewChannel}
                      />
                      <div className="flex justify-end gap-2">
                        <button
                          type="button"
                          onClick={() => setNewChannel(null)}
                          className="min-h-[38px] rounded-xl px-3.5 text-xs font-semibold text-[#5A6E67] cursor-pointer"
                        >
                          {bn ? 'বাতিল' : 'Cancel'}
                        </button>
                        <button
                          type="button"
                          disabled={!newChannel.name.trim() || busyKey === 'save_config'}
                          onClick={async () => {
                            const updated: Omit<PlatformConfig, 'updatedAt'> = {
                              ...draft,
                              paymentMethodsConfig: [
                                ...draft.paymentMethodsConfig,
                                { ...newChannel, name: newChannel.name.trim() },
                              ],
                            };
                            setDraft(updated);
                            const ok = await handleSaveDraft(updated);
                            if (ok) {
                              setNewChannel(null);
                            }
                          }}
                          className="inline-flex min-h-[38px] items-center gap-1.5 rounded-xl bg-[#0B6B53] disabled:opacity-50 px-4 text-xs font-bold text-white cursor-pointer"
                        >
                          {busyKey === 'save_config' && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
                          <span>
                            {busyKey === 'save_config'
                              ? bn
                                ? 'সংরক্ষণ হচ্ছে...'
                                : 'Saving...'
                              : bn
                              ? 'যোগ ও সংরক্ষণ করুন'
                              : 'Add & Save'}
                          </span>
                        </button>
                      </div>
                    </div>
                  )}

                  <div className="space-y-2.5">
                    {draft.paymentMethodsConfig.map((ch, idx) => {
                      const isEditing = editingChannelId === ch.id;
                      return (
                        <div
                          key={ch.id}
                          className={`rounded-2xl bg-white border p-3.5 sm:p-4 space-y-3 ${
                            ch.enabled ? 'border-[#E3EEE9]' : 'border-[#E5E7EB] opacity-65'
                          }`}
                        >
                          <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
                            <div className="min-w-0">
                              <p className="text-sm font-extrabold text-[#10231D]">{ch.name}</p>
                              <p className="text-xs font-semibold text-[#0B6B53] break-all tabular-nums">
                                {ch.accountAddress || (bn ? 'ঠিকানা সেট নেই' : 'No address set')}
                              </p>
                              <p className="mt-1 text-[11px] text-[#5A6E67]">
                                {ch.allowDeposit ? (bn ? '✓ জমা  ' : '✓ Deposit  ') : ''}
                                {ch.allowWithdraw ? (bn ? '✓ উত্তোলন  ' : '✓ Withdraw  ') : ''}
                                {ch.allowBuy ? (bn ? '✓ USD কেনা  ' : '✓ Buy USDT  ') : ''}
                                · Min ${formatUsd(ch.minAmount)}
                                {ch.feePercent > 0 ? ` · Fee ${ch.feePercent}%` : ''}
                              </p>
                            </div>
                            <div className="flex items-center gap-1.5 shrink-0">
                              <button
                                type="button"
                                onClick={() => {
                                  const nextList = draft.paymentMethodsConfig.map((m, i) =>
                                    i === idx ? { ...m, enabled: !m.enabled } : m
                                  );
                                  setDraft((p) => ({ ...p, paymentMethodsConfig: nextList }));
                                }}
                                className={`min-h-[34px] rounded-lg px-2.5 text-[11px] font-bold cursor-pointer ${
                                  ch.enabled
                                    ? 'bg-[#ECF5F1] text-[#0B6B53]'
                                    : 'bg-[#F3F4F6] text-[#6B7280]'
                                }`}
                              >
                                {ch.enabled ? (bn ? 'চালু' : 'On') : bn ? 'বন্ধ' : 'Off'}
                              </button>
                              <button
                                type="button"
                                onClick={() => setEditingChannelId(isEditing ? null : ch.id)}
                                aria-label="Edit method"
                                className="flex h-[34px] w-[34px] items-center justify-center rounded-lg bg-[#F3F8F6] text-[#10231D] cursor-pointer"
                              >
                                <Pencil className="h-3.5 w-3.5" />
                              </button>
                              <button
                                type="button"
                                disabled={draft.paymentMethodsConfig.length <= 1}
                                onClick={() => {
                                  const nextList = draft.paymentMethodsConfig.filter(
                                    (_, i) => i !== idx
                                  );
                                  if (editingChannelId === ch.id) {
                                    setEditingChannelId(null);
                                  }
                                  setDraft((p) => ({ ...p, paymentMethodsConfig: nextList }));
                                }}
                                aria-label="Delete method"
                                className="flex h-[34px] w-[34px] items-center justify-center rounded-lg bg-[#FEF2F2] text-[#B42318] disabled:opacity-35 cursor-pointer"
                              >
                                <Trash2 className="h-3.5 w-3.5" />
                              </button>
                            </div>
                          </div>

                          {isEditing && (
                            <div className="border-t border-[#EEF4F1] pt-3">
                              <ChannelEditorFields
                                channel={ch}
                                bn={bn}
                                onChange={(updatedCh) => {
                                  const nextList = draft.paymentMethodsConfig.map((m, i) =>
                                    i === idx ? updatedCh : m
                                  );
                                  setDraft((p) => ({ ...p, paymentMethodsConfig: nextList }));
                                }}
                              />
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>
                </section>

                <button
                  type="button"
                  disabled={busyKey === 'save_config'}
                  onClick={() => void handleSaveDraft()}
                  className="inline-flex w-full min-h-[48px] items-center justify-center gap-2 rounded-xl bg-[#0B6B53] hover:bg-[#085743] disabled:opacity-60 text-sm font-bold text-white cursor-pointer"
                >
                  {busyKey === 'save_config' && <Loader2 className="h-4 w-4 animate-spin" />}
                  <span>
                    {busyKey === 'save_config'
                      ? bn
                        ? 'সংরক্ষণ হচ্ছে...'
                        : 'Saving...'
                      : bn
                      ? 'সব রেট ও পেমেন্ট মাধ্যম সংরক্ষণ করুন'
                      : 'Save All Rates & Payment Methods'}
                  </span>
                </button>
              </div>
            )}

            {/* ================= 5. REFERRAL COMMISSION LEVELS ================= */}
            {tab === 'referrals' && (
              <div className="rounded-2xl bg-white border border-[#E3EEE9] p-4 sm:p-5 space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <h3 className="text-sm font-extrabold text-[#10231D]">
                      {bn
                        ? 'রেফারেল কমিশন লেভেল জেনারেটর'
                        : 'Referral Commission Level Generator'}
                    </h3>
                    <p className="text-xs text-[#5A6E67] mt-0.5">
                      {bn
                        ? 'কোনো ইউজারের জমা বা USD অর্ডার অনুমোদন হলে নিচের লেভেল অনুযায়ী আপলাইনে কমিশন স্বয়ংক্রিয়ভাবে যুক্ত হবে।'
                        : 'Commissions auto-credit up the referral chain whenever a deposit or USD order is approved.'}
                    </p>
                  </div>
                  <label className="inline-flex items-center gap-2 text-xs font-bold cursor-pointer">
                    <input
                      type="checkbox"
                      checked={draft.referralEnabled}
                      onChange={(e) =>
                        setDraft((p) => ({ ...p, referralEnabled: e.target.checked }))
                      }
                      className="h-4 w-4 accent-[#0B6B53]"
                    />
                    <span>{draft.referralEnabled ? (bn ? 'চালু' : 'Enabled') : bn ? 'বন্ধ' : 'Off'}</span>
                  </label>
                </div>

                {/* Quick Preset Generator */}
                <div className="flex flex-wrap items-center gap-2 border-y border-[#EEF4F1] py-3">
                  <span className="text-xs font-semibold text-[#5A6E67]">
                    {bn ? 'দ্রুত জেনারেট:' : 'Quick generate:'}
                  </span>
                  {[3, 5, 7].map((cnt) => (
                    <button
                      key={cnt}
                      type="button"
                      onClick={() => generateReferralPreset(cnt)}
                      className="min-h-[34px] rounded-lg bg-[#ECF5F1] hover:bg-[#DFECE6] px-3 text-xs font-bold text-[#0B6B53] cursor-pointer"
                    >
                      {cnt} {bn ? 'লেভেল' : 'Levels'}
                    </button>
                  ))}
                  <button
                    type="button"
                    disabled={draft.referralLevels.length >= 10}
                    onClick={() =>
                      setDraft((p) => ({
                        ...p,
                        referralLevels: [
                          ...p.referralLevels,
                          {
                            level: p.referralLevels.length + 1,
                            label: `Level ${p.referralLevels.length + 1}`,
                            percent: 1,
                          },
                        ],
                      }))
                    }
                    className="inline-flex min-h-[34px] items-center gap-1 rounded-lg bg-[#0B6B53] disabled:opacity-40 px-3 text-xs font-bold text-white cursor-pointer ml-auto"
                  >
                    <Plus className="h-3.5 w-3.5" />
                    <span>{bn ? 'লেভেল যোগ' : 'Add Level'}</span>
                  </button>
                </div>

                <div className="space-y-2.5">
                  {draft.referralLevels.map((lvl, idx) => (
                    <div
                      key={idx}
                      className="flex flex-wrap sm:flex-nowrap items-center gap-2 rounded-xl bg-[#F5F9F7] p-2.5 sm:p-3"
                    >
                      <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-[#0B6B53] text-xs font-extrabold text-white tabular-nums">
                        L{idx + 1}
                      </span>
                      <input
                        type="text"
                        maxLength={40}
                        value={lvl.label}
                        onChange={(e) =>
                          setDraft((p) => ({
                            ...p,
                            referralLevels: p.referralLevels.map((item, i) =>
                              i === idx ? { ...item, label: e.target.value } : item
                            ),
                          }))
                        }
                        className="min-w-[120px] flex-1 min-h-[40px] rounded-lg bg-white px-3 text-sm sm:text-xs font-semibold border border-[#DCE7E2]"
                      />
                      <div className="flex items-center gap-1.5 ml-auto shrink-0">
                        <input
                          type="number"
                          min={0}
                          max={50}
                          step="0.1"
                          value={lvl.percent}
                          onChange={(e) =>
                            setDraft((p) => ({
                              ...p,
                              referralLevels: p.referralLevels.map((item, i) =>
                                i === idx
                                  ? { ...item, percent: Math.max(0, Number(e.target.value) || 0) }
                                  : item
                              ),
                            }))
                          }
                          className="w-20 min-h-[40px] rounded-lg bg-white px-2.5 text-sm sm:text-xs font-bold text-right tabular-nums border border-[#DCE7E2]"
                        />
                        <span className="text-xs font-bold text-[#415750]">%</span>
                        <button
                          type="button"
                          onClick={() =>
                            setDraft((p) => ({
                              ...p,
                              referralLevels: p.referralLevels
                                .filter((_, i) => i !== idx)
                                .map((item, newIdx) => ({ ...item, level: newIdx + 1 })),
                            }))
                          }
                          aria-label="Remove level"
                          className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-[#FEF2F2] text-[#B42318] cursor-pointer"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>

                <div className="flex items-center justify-between rounded-xl bg-[#ECF5F1] px-4 py-3 text-xs font-bold text-[#0B6B53]">
                  <span>{bn ? 'মোট কমিশন পেআউট হার' : 'Total Commission Payout'}</span>
                  <span className="font-display text-sm tabular-nums">{totalRefPercent}%</span>
                </div>

                <button
                  type="button"
                  disabled={busyKey === 'save_config'}
                  onClick={() => void handleSaveDraft()}
                  className="inline-flex w-full min-h-[48px] items-center justify-center gap-2 rounded-xl bg-[#0B6B53] hover:bg-[#085743] disabled:opacity-60 text-sm font-bold text-white cursor-pointer"
                >
                  {busyKey === 'save_config' && <Loader2 className="h-4 w-4 animate-spin" />}
                  <span>
                    {busyKey === 'save_config'
                      ? bn
                        ? 'সংরক্ষণ হচ্ছে...'
                        : 'Saving...'
                      : bn
                      ? 'রেফারেল সেটিংস সংরক্ষণ করুন'
                      : 'Save Referral Settings'}
                  </span>
                </button>
              </div>
            )}

            {/* ================= 6. BRANDING, LOGO, ANNOUNCEMENT & SLIDER ================= */}
            {tab === 'branding' && (
              <div className="space-y-5">
                <section className="rounded-2xl bg-white border border-[#E3EEE9] p-4 sm:p-5 space-y-4">
                  <div className="flex items-center gap-3.5 rounded-xl bg-[#0B6B53] p-4 text-white">
                    <MuktaEmblem
                      size={50}
                      shape="rounded"
                      logoText={draft.logoText}
                      logoUrl={draft.logoUrl}
                      className="shrink-0"
                    />
                    <div className="min-w-0">
                      <p className="text-[11px] text-emerald-100/80">
                        {bn ? 'লাইভ প্রিভিউ' : 'Live Brand Preview'}
                      </p>
                      <p className="font-display text-lg font-extrabold truncate">
                        {draft.siteName || 'International Earning Pay'}
                      </p>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                    <div className="sm:col-span-2">
                      <label className="block text-[11px] font-bold text-[#415750] mb-1">
                        {bn ? 'সাইটের নাম' : 'Site Name'}
                      </label>
                      <input
                        type="text"
                        maxLength={80}
                        value={draft.siteName}
                        onChange={(e) => setDraft((p) => ({ ...p, siteName: e.target.value }))}
                        className="w-full min-h-[44px] rounded-xl bg-[#F3F7F5] px-3.5 text-sm font-semibold"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] font-bold text-[#415750] mb-1">
                        {bn ? 'লোগো অক্ষর (১-৪)' : 'Logo Monogram (1-4)'}
                      </label>
                      <input
                        type="text"
                        maxLength={4}
                        value={draft.logoText}
                        onChange={(e) =>
                          setDraft((p) => ({ ...p, logoText: e.target.value.toUpperCase() }))
                        }
                        className="w-full min-h-[44px] rounded-xl bg-[#F3F7F5] px-3.5 text-sm font-extrabold uppercase tracking-wider"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="block text-[11px] font-bold text-[#415750] mb-1">
                        {bn
                          ? 'লোগো ইমেজ লিংক (https:// বা /assets/...)'
                          : 'Logo Image URL (https:// or /assets/...)'}
                      </label>
                      <input
                        type="text"
                        maxLength={500}
                        value={draft.logoUrl}
                        onChange={(e) => setDraft((p) => ({ ...p, logoUrl: e.target.value }))}
                        placeholder="https://example.com/logo.png অথবা /assets/logo.png"
                        className="w-full min-h-[44px] rounded-xl bg-[#F3F7F5] px-3.5 text-xs"
                      />
                      {draft.logoUrl.trim() !== '' && !isSafeImageUrl(draft.logoUrl) && (
                        <p className="mt-1 text-[11px] font-semibold text-[#B42318]">
                          {bn
                            ? 'সঠিক https:// লিংক অথবা /assets/... পাথ দিন।'
                            : 'Enter a valid https:// URL or /assets/... path.'}
                        </p>
                      )}
                    </div>
                    <div>
                      <label className="block text-[11px] font-bold text-[#415750] mb-1">
                        {bn
                          ? 'টেলিগ্রাম / হোয়াটসঅ্যাপ সাপোর্ট লিংক (https://)'
                          : 'External Support Link (https://)'}
                      </label>
                      <input
                        type="url"
                        maxLength={500}
                        value={draft.supportUrl}
                        onChange={(e) => setDraft((p) => ({ ...p, supportUrl: e.target.value }))}
                        placeholder="https://t.me/your_support"
                        className="w-full min-h-[44px] rounded-xl bg-[#F3F7F5] px-3.5 text-xs"
                      />
                      {draft.supportUrl.trim() !== '' && !isSafeHttpsUrl(draft.supportUrl) && (
                        <p className="mt-1 text-[11px] font-semibold text-[#B42318]">
                          {bn ? 'লিংক অবশ্যই https:// দিয়ে শুরু হতে হবে।' : 'Link must start with https://.'}
                        </p>
                      )}
                    </div>
                  </div>

                  {/* Announcement strip */}
                  <div className="border-t border-[#EEF4F1] pt-3.5 space-y-2">
                    <label className="inline-flex items-center gap-2 text-xs font-bold cursor-pointer">
                      <input
                        type="checkbox"
                        checked={draft.announcementEnabled}
                        onChange={(e) =>
                          setDraft((p) => ({ ...p, announcementEnabled: e.target.checked }))
                        }
                        className="h-4 w-4 accent-[#0B6B53]"
                      />
                      <span>{bn ? 'হোম পেজে নোটিশ / অ্যানাউন্সমেন্ট ব্যানার দেখান' : 'Show Home Announcement Banner'}</span>
                    </label>
                    <input
                      type="text"
                      maxLength={300}
                      value={draft.announcementText}
                      onChange={(e) =>
                        setDraft((p) => ({ ...p, announcementText: e.target.value }))
                      }
                      placeholder={
                        bn
                          ? 'যেমন: সকাল ১০টা থেকে রাত ১২টা পর্যন্ত দ্রুত পেমেন্ট যাচাই করা হয়।'
                          : 'e.g. Fast verification runs daily from 10 AM to midnight.'
                      }
                      className="w-full min-h-[42px] rounded-xl bg-[#F3F7F5] px-3.5 text-xs"
                    />
                  </div>

                  {/* Maintenance mode */}
                  <div className="border-t border-[#EEF4F1] pt-3.5 space-y-2">
                    <label className="inline-flex items-center gap-2 text-xs font-bold text-[#991B1B] cursor-pointer">
                      <input
                        type="checkbox"
                        checked={draft.maintenanceMode}
                        onChange={(e) =>
                          setDraft((p) => ({ ...p, maintenanceMode: e.target.checked }))
                        }
                        className="h-4 w-4 accent-[#B42318]"
                      />
                      <span>
                        {bn
                          ? 'মেইনটেন্যান্স মোড (অ্যাডমিন ছাড়া অন্য ইউজাররা প্রবেশ করতে পারবে না)'
                          : 'Maintenance Mode (blocks non-admin access)'}
                      </span>
                    </label>
                    {draft.maintenanceMode && (
                      <input
                        type="text"
                        maxLength={300}
                        value={draft.maintenanceMessage}
                        onChange={(e) =>
                          setDraft((p) => ({ ...p, maintenanceMessage: e.target.value }))
                        }
                        placeholder={
                          bn
                            ? 'সার্ভার আপডেট চলছে। কিছুক্ষণ পর আবার চেষ্টা করুন।'
                            : 'System update in progress. Please check back shortly.'
                        }
                        className="w-full min-h-[42px] rounded-xl bg-[#FEF2F2] px-3.5 text-xs"
                      />
                    )}
                  </div>
                </section>

                {/* Hero Slider Editor */}
                <section className="rounded-2xl bg-white border border-[#E3EEE9] p-4 sm:p-5 space-y-4">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <h3 className="text-sm font-extrabold text-[#10231D]">
                        {bn ? 'হোম স্লাইডার / ব্যানার ম্যানেজার' : 'Home Slider Manager'} (
                        {draft.heroSlides.length}/8)
                      </h3>
                      <p className="text-[11px] text-[#5A6E67] mt-0.5">
                        {bn
                          ? 'নতুন স্লাইড যোগ, সাজানো বা ছবি পরিবর্তনের পর "স্লাইডার সংরক্ষণ করুন" বাটনে চাপ দিন।'
                          : 'Add, reorder, or customize banners below, then click Save Slider to publish live.'}
                      </p>
                    </div>
                    <div className="flex flex-wrap items-center gap-2">
                      {draft.heroSlides.length === 0 && (
                        <button
                          type="button"
                          onClick={seedDefaultSlides}
                          className="min-h-[36px] rounded-xl bg-[#ECF5F1] hover:bg-[#DFECE6] px-3 text-xs font-bold text-[#0B6B53] cursor-pointer"
                        >
                          {bn ? 'ডিফল্ট স্লাইড লোড' : 'Load Defaults'}
                        </button>
                      )}
                      <button
                        type="button"
                        disabled={draft.heroSlides.length >= 8}
                        onClick={addSlide}
                        className="inline-flex min-h-[36px] items-center gap-1 rounded-xl bg-[#0B6B53] hover:bg-[#085743] disabled:opacity-40 px-3 text-xs font-bold text-white cursor-pointer"
                      >
                        <Plus className="h-3.5 w-3.5" />
                        <span>{bn ? 'নতুন স্লাইড' : 'Add Slide'}</span>
                      </button>
                      <button
                        type="button"
                        disabled={busyKey === 'save_config'}
                        onClick={() => void handleSaveDraft()}
                        className="inline-flex min-h-[36px] items-center gap-1.5 rounded-xl bg-[#10231D] hover:bg-[#0B6B53] disabled:opacity-50 px-3.5 text-xs font-bold text-white cursor-pointer"
                      >
                        {busyKey === 'save_config' && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
                        <span>{bn ? 'স্লাইডার সংরক্ষণ' : 'Save Slider'}</span>
                      </button>
                    </div>
                  </div>

                  {/* Live Mini Slider Preview */}
                  {draft.heroSlides.length > 0 && (() => {
                    const safeIdx = Math.min(previewSlideIdx, draft.heroSlides.length - 1);
                    const activePreview = draft.heroSlides[safeIdx];
                    const hasImg = isSafeImageUrl(activePreview.imageUrl);
                    return (
                      <div className="rounded-2xl overflow-hidden border border-[#CFE5DC] bg-[#0B6B53] relative min-h-[132px] p-4 sm:p-5 text-white flex flex-col justify-between">
                        {hasImg && (
                          <img
                            src={activePreview.imageUrl}
                            alt={activePreview.headline || 'Slide preview'}
                            className="absolute inset-0 h-full w-full object-cover opacity-30 pointer-events-none"
                          />
                        )}
                        <div className="relative z-10 max-w-md space-y-1">
                          <div className="flex items-center gap-2">
                            <span className="rounded-md bg-white/15 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider text-[#FDE08D]">
                              {bn ? `লাইভ প্রিভিউ · স্লাইড #${safeIdx + 1}` : `Live Preview · Slide #${safeIdx + 1}`}
                            </span>
                          </div>
                          <p className="font-display text-base sm:text-lg font-extrabold leading-snug">
                            {activePreview.headline || (bn ? 'শিরোনাম লিখুন...' : 'Headline preview...')}
                          </p>
                          <p className="text-xs text-emerald-50/90 line-clamp-2">
                            {activePreview.sub || (bn ? 'ব্যানার বিবরণ এখানে দেখাবে' : 'Banner subtitle will appear here')}
                          </p>
                          <span className="inline-block mt-1 rounded-lg bg-white text-[#0B6B53] px-3 py-1 text-[11px] font-extrabold">
                            {activePreview.cta || (bn ? 'বিস্তারিত' : 'Open')}
                          </span>
                        </div>

                        {draft.heroSlides.length > 1 && (
                          <div className="relative z-10 flex items-center gap-1.5 mt-3">
                            {draft.heroSlides.map((s, dotIdx) => (
                              <button
                                key={s.id}
                                type="button"
                                onClick={() => setPreviewSlideIdx(dotIdx)}
                                aria-label={`Preview slide ${dotIdx + 1}`}
                                className={`h-2 rounded-full transition-all cursor-pointer ${
                                  dotIdx === safeIdx ? 'w-5 bg-[#FDE08D]' : 'w-2 bg-white/40 hover:bg-white/70'
                                }`}
                              />
                            ))}
                          </div>
                        )}
                      </div>
                    );
                  })()}

                  {draft.heroSlides.length === 0 ? (
                    <div className="rounded-xl bg-[#F5F9F7] border border-dashed border-[#CBE0D7] py-6 px-4 text-center space-y-2">
                      <p className="text-xs font-semibold text-[#415750]">
                        {bn
                          ? 'বর্তমানে বিল্ট-ইন ডিফল্ট স্লাইডার চালু আছে।'
                          : 'Default built-in hero slides are currently active.'}
                      </p>
                      <p className="text-[11px] text-[#5A6E67]">
                        {bn
                          ? 'নিজের মতো ব্যানার তৈরি করতে "ডিফল্ট স্লাইড লোড" অথবা "+ নতুন স্লাইড" বাটনে চাপ দিন।'
                          : 'Click "Load Defaults" or "Add Slide" above to customize your home banners.'}
                      </p>
                    </div>
                  ) : (
                    <div className="space-y-3">
                      {draft.heroSlides.map((slide, idx) => {
                        const isNewlyAdded = lastAddedSlideId === slide.id;
                        const hasUrlInput = slide.imageUrl.trim() !== '';
                        const validUrl = !hasUrlInput || isSafeImageUrl(slide.imageUrl);
                        return (
                          <div
                            key={slide.id}
                            onClick={() => setPreviewSlideIdx(idx)}
                            className={`rounded-xl bg-[#F5F9F7] border p-3.5 space-y-2.5 transition-colors ${
                              isNewlyAdded
                                ? 'border-2 border-[#0B6B53] bg-[#EFF8F4]'
                                : 'border-[#E2ECE8]'
                            }`}
                          >
                            <div className="flex flex-wrap items-center justify-between gap-2">
                              <div className="flex items-center gap-2">
                                <span className="text-xs font-extrabold text-[#0B6B53]">
                                  {bn ? `স্লাইড #${idx + 1}` : `Slide #${idx + 1}`}
                                </span>
                                {isNewlyAdded && (
                                  <span className="rounded-md bg-[#0B6B53] px-2 py-0.5 text-[10px] font-bold text-white">
                                    {bn ? 'নতুন স্লাইড' : 'New'}
                                  </span>
                                )}
                              </div>
                              <div className="flex items-center gap-1">
                                <button
                                  type="button"
                                  disabled={idx === 0}
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    moveSlide(idx, -1);
                                    setPreviewSlideIdx(Math.max(0, idx - 1));
                                  }}
                                  aria-label="Move slide up"
                                  className="flex h-7 w-7 items-center justify-center rounded-lg bg-white text-[#10231D] disabled:opacity-35 cursor-pointer"
                                >
                                  <ArrowUp className="h-3.5 w-3.5" />
                                </button>
                                <button
                                  type="button"
                                  disabled={idx === draft.heroSlides.length - 1}
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    moveSlide(idx, 1);
                                    setPreviewSlideIdx(Math.min(draft.heroSlides.length - 1, idx + 1));
                                  }}
                                  aria-label="Move slide down"
                                  className="flex h-7 w-7 items-center justify-center rounded-lg bg-white text-[#10231D] disabled:opacity-35 cursor-pointer"
                                >
                                  <ArrowDown className="h-3.5 w-3.5" />
                                </button>
                                <button
                                  type="button"
                                  disabled={draft.heroSlides.length >= 8}
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    const copyId = createEntityId('slide');
                                    setDraft((p) => {
                                      const next = [...p.heroSlides];
                                      next.splice(idx + 1, 0, { ...slide, id: copyId });
                                      return { ...p, heroSlides: next };
                                    });
                                    setLastAddedSlideId(copyId);
                                    setPreviewSlideIdx(idx + 1);
                                  }}
                                  title={bn ? 'ডুপ্লিকেট করুন' : 'Duplicate slide'}
                                  aria-label="Duplicate slide"
                                  className="flex h-7 w-7 items-center justify-center rounded-lg bg-white text-[#0B6B53] disabled:opacity-35 cursor-pointer"
                                >
                                  <Copy className="h-3.5 w-3.5" />
                                </button>
                                <button
                                  type="button"
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    setDraft((p) => {
                                      const next = p.heroSlides.filter((_, i) => i !== idx);
                                      setPreviewSlideIdx((cur) => Math.max(0, Math.min(cur, next.length - 1)));
                                      return { ...p, heroSlides: next };
                                    });
                                    if (lastAddedSlideId === slide.id) {
                                      setLastAddedSlideId(null);
                                    }
                                  }}
                                  aria-label="Delete slide"
                                  className="flex h-7 w-7 items-center justify-center rounded-lg bg-[#FEF2F2] text-[#B42318] cursor-pointer"
                                >
                                  <Trash2 className="h-3.5 w-3.5" />
                                </button>
                              </div>
                            </div>

                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                              <input
                                type="text"
                                maxLength={80}
                                value={slide.headline}
                                onChange={(e) =>
                                  setDraft((p) => ({
                                    ...p,
                                    heroSlides: p.heroSlides.map((s, i) =>
                                      i === idx ? { ...s, headline: e.target.value } : s
                                    ),
                                  }))
                                }
                                placeholder={bn ? 'শিরোনাম (অবশ্যই দিন)' : 'Headline (required)'}
                                className="min-h-[40px] rounded-lg bg-white px-3 text-xs font-bold border border-[#DCE7E2]"
                              />
                              <input
                                type="text"
                                maxLength={40}
                                value={slide.cta}
                                onChange={(e) =>
                                  setDraft((p) => ({
                                    ...p,
                                    heroSlides: p.heroSlides.map((s, i) =>
                                      i === idx ? { ...s, cta: e.target.value } : s
                                    ),
                                  }))
                                }
                                placeholder={bn ? 'বাটন টেক্সট' : 'Button text'}
                                className="min-h-[40px] rounded-lg bg-white px-3 text-xs border border-[#DCE7E2]"
                              />
                              <input
                                type="text"
                                maxLength={200}
                                value={slide.sub}
                                onChange={(e) =>
                                  setDraft((p) => ({
                                    ...p,
                                    heroSlides: p.heroSlides.map((s, i) =>
                                      i === idx ? { ...s, sub: e.target.value } : s
                                    ),
                                  }))
                                }
                                placeholder={bn ? 'বিবরণ' : 'Subtitle'}
                                className="min-h-[40px] rounded-lg bg-white px-3 text-xs border border-[#DCE7E2] sm:col-span-2"
                              />
                              <select
                                value={slide.action}
                                onChange={(e) =>
                                  setDraft((p) => ({
                                    ...p,
                                    heroSlides: p.heroSlides.map((s, i) =>
                                      i === idx
                                        ? { ...s, action: e.target.value as HeroSlideAction }
                                        : s
                                    ),
                                  }))
                                }
                                className="min-h-[40px] rounded-lg bg-white px-3 text-xs font-semibold border border-[#DCE7E2]"
                              >
                                <option value="buy">{bn ? 'লক্ষ্য: কিনুন ট্যাব' : 'Target: Buy'}</option>
                                <option value="deposit">
                                  {bn ? 'লক্ষ্য: জমা পপআপ' : 'Target: Deposit'}
                                </option>
                                <option value="rewards">
                                  {bn ? 'লক্ষ্য: পুরস্কার' : 'Target: Rewards'}
                                </option>
                                <option value="team">
                                  {bn ? 'লক্ষ্য: আমার টিম' : 'Target: My Team'}
                                </option>
                              </select>
                              <div className="flex items-center gap-2">
                                <SlideImageThumb url={slide.imageUrl} />
                                <input
                                  type="text"
                                  maxLength={500}
                                  value={slide.imageUrl}
                                  onChange={(e) =>
                                    setDraft((p) => ({
                                      ...p,
                                      heroSlides: p.heroSlides.map((s, i) =>
                                        i === idx ? { ...s, imageUrl: e.target.value } : s
                                      ),
                                    }))
                                  }
                                  placeholder={
                                    bn
                                      ? 'ছবি URL (https://... বা /assets/...)'
                                      : 'Image URL (https://... or /assets/...)'
                                  }
                                  className={`flex-1 min-w-0 min-h-[40px] rounded-lg bg-white px-3 text-xs border ${
                                    validUrl ? 'border-[#DCE7E2]' : 'border-[#FCA5A5]'
                                  }`}
                                />
                              </div>
                            </div>

                            {!validUrl && (
                              <p className="text-[11px] font-semibold text-[#B42318]">
                                {bn
                                  ? 'সঠিক https:// লিংক অথবা /assets/... পাথ দিন।'
                                  : 'Enter a valid https:// URL or /assets/... path.'}
                              </p>
                            )}
                          </div>
                        );
                      })}
                    </div>
                  )}
                </section>

                <button
                  type="button"
                  disabled={busyKey === 'save_config'}
                  onClick={() => void handleSaveDraft()}
                  className="inline-flex w-full min-h-[48px] items-center justify-center gap-2 rounded-xl bg-[#0B6B53] hover:bg-[#085743] disabled:opacity-60 text-sm font-bold text-white cursor-pointer"
                >
                  {busyKey === 'save_config' && <Loader2 className="h-4 w-4 animate-spin" />}
                  <span>
                    {busyKey === 'save_config'
                      ? bn
                        ? 'সংরক্ষণ হচ্ছে...'
                        : 'Saving...'
                      : bn
                      ? 'ব্র্যান্ডিং ও স্লাইডার সংরক্ষণ করুন'
                      : 'Save Branding & Slider'}
                  </span>
                </button>
              </div>
            )}

            {/* ================= 7. NOTIFICATIONS ================= */}
            {tab === 'notifications' && (
              <div className="space-y-5">
                <section className="rounded-2xl bg-white border border-[#E3EEE9] p-4 sm:p-5 space-y-3.5">
                  <h3 className="text-sm font-extrabold text-[#10231D]">
                    {bn ? 'নতুন নোটিফিকেশন পাঠান' : 'Send Notification'}
                  </h3>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="block text-[11px] font-bold text-[#415750] mb-1">
                        {bn ? 'প্রাপক' : 'Recipient'}
                      </label>
                      <select
                        value={notifTarget}
                        onChange={(e) => setNotifTarget(e.target.value)}
                        className="w-full min-h-[44px] rounded-xl bg-[#F3F7F5] px-3 text-xs font-semibold"
                      >
                        <option value="ALL">
                          {bn ? 'সকল ইউজার (Broadcast)' : 'All Users (Broadcast)'}
                        </option>
                        {users.map((u) => (
                          <option key={u.uid} value={u.uid}>
                            {u.shortCode} · {u.email}
                          </option>
                        ))}
                      </select>
                    </div>
                    <div>
                      <label className="block text-[11px] font-bold text-[#415750] mb-1">
                        {bn ? 'ধরন' : 'Type'}
                      </label>
                      <select
                        value={notifKind}
                        onChange={(e) => setNotifKind(e.target.value as NotificationKind)}
                        className="w-full min-h-[44px] rounded-xl bg-[#F3F7F5] px-3 text-xs font-semibold"
                      >
                        <option value="info">{bn ? 'সাধারণ তথ্য' : 'Info'}</option>
                        <option value="bonus">{bn ? 'বোনাস / অফার' : 'Bonus / Offer'}</option>
                        <option value="order">{bn ? 'অর্ডার আপডেট' : 'Order Update'}</option>
                        <option value="warning">{bn ? 'সতর্কতা' : 'Warning'}</option>
                      </select>
                    </div>
                  </div>
                  <input
                    type="text"
                    maxLength={100}
                    value={notifTitle}
                    onChange={(e) => setNotifTitle(e.target.value)}
                    placeholder={bn ? 'শিরোনাম লিখুন...' : 'Notification title...'}
                    className="w-full min-h-[44px] rounded-xl bg-[#F3F7F5] px-3.5 text-sm font-semibold"
                  />
                  <textarea
                    rows={3}
                    maxLength={500}
                    value={notifBody}
                    onChange={(e) => setNotifBody(e.target.value)}
                    placeholder={bn ? 'বিস্তারিত বার্তা লিখুন...' : 'Notification message...'}
                    className="w-full rounded-xl bg-[#F3F7F5] p-3.5 text-xs sm:text-sm resize-none"
                  />
                  <button
                    type="button"
                    disabled={
                      busyKey === 'send_ntf' || !notifTitle.trim() || !notifBody.trim()
                    }
                    onClick={async () => {
                      const ok = await runAction('send_ntf', () =>
                        onSendNotification({
                          targetUserId: notifTarget,
                          title: notifTitle,
                          body: notifBody,
                          kind: notifKind,
                        })
                      );
                      if (ok) {
                        setNotifTitle('');
                        setNotifBody('');
                      }
                    }}
                    className="inline-flex min-h-[46px] w-full items-center justify-center gap-2 rounded-xl bg-[#0B6B53] hover:bg-[#085743] disabled:opacity-50 text-sm font-bold text-white cursor-pointer"
                  >
                    {busyKey === 'send_ntf' ? (
                      <Loader2 className="h-4 w-4 animate-spin" />
                    ) : (
                      <Send className="h-4 w-4" />
                    )}
                    <span>
                      {busyKey === 'send_ntf'
                        ? bn
                          ? 'পাঠানো হচ্ছে...'
                          : 'Sending...'
                        : bn
                        ? 'নোটিফিকেশন পাঠান'
                        : 'Send Notification'}
                    </span>
                  </button>
                </section>

                <div className="space-y-2.5">
                  {notifications.map((n) => (
                    <div
                      key={n.id}
                      className="rounded-2xl bg-white border border-[#E3EEE9] p-4 flex items-start justify-between gap-3"
                    >
                      <div className="min-w-0">
                        <p className="text-sm font-bold text-[#10231D]">{n.title}</p>
                        <p className="mt-0.5 text-xs text-[#415750] leading-relaxed">{n.body}</p>
                        <p className="mt-1.5 text-[11px] text-[#748A82] tabular-nums">
                          {n.targetUserId === 'ALL'
                            ? bn
                              ? 'সকল ইউজার'
                              : 'All users'
                            : userMapByCode.get(n.targetUserId)?.email ?? n.targetUserId}{' '}
                          · {formatTimestamp(n.createdAt, lang)}
                        </p>
                      </div>
                      <button
                        type="button"
                        disabled={busyKey === `del_ntf_${n.id}`}
                        onClick={() =>
                          void runAction(`del_ntf_${n.id}`, () => onDeleteNotification(n.id))
                        }
                        aria-label="Delete notification"
                        className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-[#FEF2F2] text-[#B42318] disabled:opacity-50 cursor-pointer"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {tab === 'support' && (
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 h-full">
                {/* Thread list (hidden on mobile when viewing a specific chat) */}
                <div
                  className={`${
                    mobileChatView === 'chat' ? 'hidden lg:flex' : 'flex'
                  } lg:col-span-5 rounded-2xl bg-white border border-[#E3EEE9] flex-col overflow-hidden max-h-[65dvh] lg:max-h-[680px]`}
                >
                  <div className="p-3.5 border-b border-[#EEF4F1] space-y-2.5">
                    <div className="flex items-center justify-between gap-2">
                      <h3 className="text-sm font-extrabold text-[#10231D]">
                        {bn ? 'ইউজার লাইভ চ্যাট ইনবক্স' : 'User Live Chat Inbox'}
                      </h3>
                      <span className="text-[11px] font-bold text-[#0B6B53] bg-[#ECF5F1] px-2 py-0.5 rounded-lg tabular-nums shrink-0">
                        {waitingSupportCount > 0
                          ? bn
                            ? `${waitingSupportCount}টি অপেক্ষমান`
                            : `${waitingSupportCount} waiting`
                          : bn
                          ? `${supportThreads.length}টি চ্যাট`
                          : `${supportThreads.length} chats`}
                      </span>
                    </div>
                    <div className="relative">
                      <Search className="h-4 w-4 text-[#748A82] absolute left-3 top-1/2 -translate-y-1/2" />
                      <input
                        type="text"
                        value={supportSearch}
                        onChange={(e) => setSupportSearch(e.target.value)}
                        placeholder={bn ? 'ইমেইল, নাম বা কোড খুঁজুন...' : 'Search email, name, or code...'}
                        className="w-full min-h-[40px] rounded-xl bg-[#F3F7F5] pl-9 pr-3 text-sm sm:text-xs font-medium text-[#10231D] focus:bg-white focus:outline-none border border-transparent focus:border-[#0B6B53]"
                      />
                    </div>
                  </div>

                  <div className="flex-1 overflow-y-auto divide-y divide-[#EFF5F2]">
                    {filteredSupportThreads.length === 0 ? (
                      <div className="p-8 text-center space-y-2">
                        <MessageSquare className="h-8 w-8 text-[#9BB2A9] mx-auto" />
                        <p className="text-xs text-[#5A6E67]">
                          {bn
                            ? 'এখনো কোনো ইউজার লাইভ চ্যাট মেসেজ পাঠায়নি।'
                            : 'No user live chat conversations yet.'}
                        </p>
                      </div>
                    ) : (
                      filteredSupportThreads.map((th) => {
                        const isSelected = activeSupportThread?.uid === th.uid;
                        const lastMsg = th.messages[th.messages.length - 1];
                        return (
                          <button
                            key={th.uid}
                            type="button"
                            onClick={() => {
                              setSelectedSupportUid(th.uid);
                              setMobileChatView('chat');
                            }}
                            className={`w-full text-left px-4 py-3 transition-colors cursor-pointer ${
                              isSelected
                                ? 'bg-[#ECF5F1]'
                                : 'hover:bg-[#F7FBF9]'
                            }`}
                          >
                            <div className="flex items-center justify-between gap-2">
                              <p className="text-xs font-extrabold text-[#10231D] truncate">
                                {th.displayName} ({th.shortCode || th.uid.slice(-4)})
                              </p>
                              <div className="flex items-center gap-1.5 shrink-0">
                                {th.needsReply && (
                                  <span className="rounded-lg bg-[#FEF3C7] text-[#92400E] px-2 py-0.5 text-[10px] font-extrabold">
                                    {bn ? 'উত্তর দিন' : 'Reply'}
                                  </span>
                                )}
                                <ChevronRight className="h-4 w-4 text-[#748A82] lg:hidden" />
                              </div>
                            </div>
                            <p className="text-[11px] text-[#5A6E67] truncate mt-0.5">{th.email}</p>
                            {lastMsg && (
                              <p className="text-xs text-[#344A43] truncate mt-1">
                                {lastMsg.sender === 'support' ? (bn ? 'আপনি: ' : 'You: ') : ''}
                                {lastMsg.text}
                              </p>
                            )}
                            <p className="text-[10px] text-[#748A82] mt-1 tabular-nums">
                              {formatTimestamp(th.lastMessageAt, lang)} · {th.messages.length}{' '}
                              {bn ? 'মেসেজ' : 'msgs'}
                            </p>
                          </button>
                        );
                      })
                    )}
                  </div>
                </div>

                {/* Conversation pane (full-screen master-detail on mobile) */}
                <div
                  className={`${
                    mobileChatView === 'list' ? 'hidden lg:flex' : 'flex'
                  } lg:col-span-7 rounded-2xl bg-white border border-[#E3EEE9] flex-col overflow-hidden h-[68dvh] min-h-[420px] lg:h-auto lg:max-h-[680px]`}
                >
                  {!activeSupportThread ? (
                    <div className="flex-1 flex flex-col items-center justify-center p-8 text-center space-y-2">
                      <MessageSquare className="h-10 w-10 text-[#9BB2A9]" />
                      <p className="text-sm font-bold text-[#10231D]">
                        {bn ? 'একটি চ্যাট নির্বাচন করুন' : 'Select a conversation'}
                      </p>
                      <p className="text-xs text-[#5A6E67] max-w-xs">
                        {bn
                          ? 'বাম পাশ থেকে যেকোনো ইউজারের চ্যাট নির্বাচন করলে এখান থেকে সরাসরি উত্তর দিতে পারবেন।'
                          : 'Pick any user conversation from the list to view history and reply directly.'}
                      </p>
                    </div>
                  ) : (
                    <>
                      <div className="px-3 sm:px-4 py-3 border-b border-[#EEF4F1] bg-[#F8FBFA] flex items-center justify-between gap-2">
                        <div className="flex items-center gap-2 min-w-0">
                          <button
                            type="button"
                            onClick={() => setMobileChatView('list')}
                            className="lg:hidden inline-flex h-9 shrink-0 items-center gap-1 rounded-xl bg-white border border-[#DCEAE4] px-2.5 text-xs font-bold text-[#0B6B53] cursor-pointer"
                          >
                            <ArrowLeft className="h-3.5 w-3.5" />
                            <span>{bn ? 'ইনবক্স' : 'Inbox'}</span>
                          </button>
                          <div className="min-w-0">
                            <p className="text-sm font-extrabold text-[#10231D] truncate">
                              {activeSupportThread.displayName}
                            </p>
                            <p className="text-[11px] sm:text-xs text-[#5A6E67] truncate">
                              {activeSupportThread.email} · {activeSupportThread.shortCode}
                            </p>
                          </div>
                        </div>
                        <div className="flex items-center gap-1.5 shrink-0">
                          <button
                            type="button"
                            onClick={() => onCopyText(activeSupportThread.email)}
                            className="inline-flex min-h-[34px] items-center gap-1 rounded-lg bg-[#E3F2EC] hover:bg-[#D3EAE0] px-2.5 text-[11px] font-bold text-[#064C3F] cursor-pointer"
                          >
                            <Copy className="h-3 w-3" />
                            <span>{bn ? 'ইমেইল' : 'Email'}</span>
                          </button>
                          {confirmDeleteChatUid === activeSupportThread.uid ? (
                            <div className="flex items-center gap-1">
                              <button
                                type="button"
                                disabled={busyKey === `del_chat_${activeSupportThread.uid}`}
                                onClick={async () => {
                                  const uidToDelete = activeSupportThread.uid;
                                  const ok = await runAction(`del_chat_${uidToDelete}`, () =>
                                    onDeleteSupportThread(uidToDelete)
                                  );
                                  if (ok) {
                                    setConfirmDeleteChatUid(null);
                                    setSelectedSupportUid('');
                                    setMobileChatView('list');
                                  }
                                }}
                                className="inline-flex min-h-[34px] items-center gap-1 rounded-lg bg-[#B42318] px-2.5 text-[11px] font-bold text-white cursor-pointer"
                              >
                                {bn ? 'নিশ্চিত মুছুন' : 'Confirm'}
                              </button>
                              <button
                                type="button"
                                onClick={() => setConfirmDeleteChatUid(null)}
                                className="min-h-[34px] rounded-lg bg-white border border-[#DCE7E2] px-2 text-[11px] font-semibold text-[#5A6E67] cursor-pointer"
                              >
                                {bn ? 'না' : 'No'}
                              </button>
                            </div>
                          ) : (
                            <button
                              type="button"
                              onClick={() => setConfirmDeleteChatUid(activeSupportThread.uid)}
                              aria-label={bn ? 'চ্যাট মুছুন' : 'Clear chat'}
                              className="inline-flex min-h-[34px] items-center gap-1 rounded-lg bg-[#FEF2F2] hover:bg-[#FEE2E2] px-2.5 text-[11px] font-bold text-[#B42318] cursor-pointer"
                            >
                              <Trash2 className="h-3 w-3" />
                              <span className="hidden sm:inline">{bn ? 'মুছুন' : 'Clear'}</span>
                            </button>
                          )}
                        </div>
                      </div>

                      <div className="flex-1 overflow-y-auto p-3.5 sm:p-4 space-y-3 bg-[#FCFDFC]">
                        {activeSupportThread.messages.map((msg) => {
                          const isSupport = msg.sender === 'support';
                          return (
                            <div
                              key={msg.id}
                              className={`flex ${isSupport ? 'justify-end' : 'justify-start'}`}
                            >
                              <div
                                className={`max-w-[88%] sm:max-w-[85%] rounded-2xl px-3.5 sm:px-4 py-2.5 text-xs sm:text-sm leading-relaxed ${
                                  isSupport
                                    ? 'rounded-tr-md bg-[#0B6B53] text-white'
                                    : 'rounded-tl-md bg-[#ECF5F1] text-[#10231D]'
                                }`}
                              >
                                <p className="text-[10px] font-bold opacity-80 mb-0.5">
                                  {isSupport
                                    ? bn
                                      ? 'সাপোর্ট / অ্যাডমিন'
                                      : 'Support / Admin'
                                    : activeSupportThread.displayName}
                                </p>
                                <p className="whitespace-pre-wrap break-words">{msg.text}</p>
                                <p
                                  className={`mt-1 text-[10px] tabular-nums ${
                                    isSupport ? 'text-emerald-100/80' : 'text-[#647972]'
                                  }`}
                                >
                                  {formatTimestamp(msg.createdAt, lang)}
                                </p>
                              </div>
                            </div>
                          );
                        })}
                        <div ref={supportChatEndRef} />
                      </div>

                      <div className="border-t border-[#EEF4F1] p-2.5 sm:p-3 space-y-2 bg-white">
                        <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar sm:flex-wrap pb-0.5">
                          {(bn
                            ? [
                                'আপনার অনুরোধটি যাচাই করা হচ্ছে, অনুগ্রহ করে একটু অপেক্ষা করুন।',
                                'অনুগ্রহ করে আপনার পেমেন্টের TrxID ও প্রেরক নম্বর দিন।',
                                'আপনার সমস্যাটি সমাধান করা হয়েছে।',
                              ]
                            : [
                                'We are reviewing your request, please wait a moment.',
                                'Please provide your payment TrxID and sender account.',
                                'Your issue has been resolved.',
                              ]
                          ).map((preset) => (
                            <button
                              key={preset}
                              type="button"
                              onClick={() => setSupportReplyDraft(preset)}
                              className="shrink-0 sm:shrink rounded-lg border border-[#DCEAE4] bg-[#F6FAF8] hover:bg-[#ECF5F1] px-2.5 py-1.5 text-[11px] font-semibold text-[#0B6B53] whitespace-nowrap sm:whitespace-normal cursor-pointer"
                            >
                              {preset}
                            </button>
                          ))}
                        </div>

                        <form
                          onSubmit={async (e) => {
                            e.preventDefault();
                            const text = supportReplyDraft.trim();
                            if (!text || busyKey === 'reply_support') return;
                            const ok = await runAction('reply_support', () =>
                              onReplySupport(activeSupportThread.uid, text)
                            );
                            if (ok) {
                              setSupportReplyDraft('');
                            }
                          }}
                          className="flex items-center gap-2"
                        >
                          <input
                            type="text"
                            maxLength={600}
                            value={supportReplyDraft}
                            onChange={(e) => setSupportReplyDraft(e.target.value)}
                            placeholder={
                              bn ? 'ইউজারের জন্য উত্তর লিখুন...' : 'Write your reply to the user...'
                            }
                            className="flex-1 min-w-0 min-h-[44px] rounded-xl bg-[#F3F7F5] px-3.5 sm:px-4 text-sm text-[#10231D] placeholder:text-[#869A93] focus:bg-white focus:outline-none border border-transparent focus:border-[#0B6B53]"
                          />
                          <button
                            type="submit"
                            disabled={!supportReplyDraft.trim() || busyKey === 'reply_support'}
                            className="inline-flex h-[44px] shrink-0 items-center gap-1.5 rounded-xl bg-[#0B6B53] hover:bg-[#085743] disabled:opacity-50 px-3.5 sm:px-4 text-xs font-bold text-white cursor-pointer"
                          >
                            {busyKey === 'reply_support' ? (
                              <Loader2 className="h-4 w-4 animate-spin" />
                            ) : (
                              <Send className="h-4 w-4" />
                            )}
                            <span>{bn ? 'পাঠান' : 'Send'}</span>
                          </button>
                        </form>
                      </div>
                    </>
                  )}
                </div>
              </div>
            )}

            {tab === 'access' && (
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
                {/* Change Admin Username & Password */}
                <div className="rounded-2xl bg-white border border-[#E3EEE9] p-4 sm:p-5 space-y-4">
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div className="min-w-0">
                      <h3 className="text-base font-extrabold text-[#10231D]">
                        {bn ? 'ইউজারনেম ও পাসওয়ার্ড পরিবর্তন' : 'Change Username & Password'}
                      </h3>
                      <p className="mt-0.5 text-xs text-[#5A6E67]">
                        {adminVault
                          ? bn
                            ? `বর্তমান ইউজারনেম: ${adminVault.username}`
                            : `Current username: ${adminVault.username}`
                          : bn
                          ? 'এখনো কোনো অ্যাডমিন পাসওয়ার্ড সেট করা হয়নি।'
                          : 'No admin panel password set yet.'}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() =>
                        onCopyText(
                          typeof window !== 'undefined' ? `${window.location.origin}/admin` : '/admin'
                        )
                      }
                      className="inline-flex min-h-[36px] shrink-0 items-center gap-1.5 rounded-xl bg-[#ECF5F1] hover:bg-[#DCECE5] px-3 text-xs font-bold text-[#0B6B53] whitespace-nowrap cursor-pointer"
                    >
                      <Copy className="h-3.5 w-3.5" />
                      <span>{bn ? 'অ্যাডমিন লিংক' : 'Admin URL'}</span>
                    </button>
                  </div>

                  <div className="space-y-3">
                    <div>
                      <label className="block text-xs font-bold text-[#1F352E] mb-1">
                        {bn ? 'নতুন ইউজারনেম' : 'New Username'}
                      </label>
                      <input
                        type="text"
                        maxLength={40}
                        value={vaultUserInput}
                        onChange={(e) => {
                          setVaultUserInput(e.target.value);
                          setAccessError(null);
                          setAccessSuccess(null);
                        }}
                        placeholder="admin"
                        className="w-full min-h-[44px] rounded-xl bg-[#F3F7F5] px-3.5 text-sm font-semibold text-[#10231D] focus:bg-white focus:outline-none border border-transparent focus:border-[#0B6B53]"
                      />
                    </div>

                    {adminVault && (
                      <div>
                        <label className="block text-xs font-bold text-[#1F352E] mb-1">
                          {bn ? 'বর্তমান পাসওয়ার্ড' : 'Current Password'}
                        </label>
                        <input
                          type={showVaultPass ? 'text' : 'password'}
                          maxLength={64}
                          value={currentPassInput}
                          onChange={(e) => {
                            setCurrentPassInput(e.target.value);
                            setAccessError(null);
                            setAccessSuccess(null);
                          }}
                          placeholder="••••••••"
                          className="w-full min-h-[44px] rounded-xl bg-[#F3F7F5] px-3.5 text-sm font-semibold text-[#10231D] focus:bg-white focus:outline-none border border-transparent focus:border-[#0B6B53]"
                        />
                      </div>
                    )}

                    {adminVault?.envManaged && (
                      <div className="rounded-xl bg-[#FFFBEB] border border-[#FDE68A] px-3.5 py-2.5 text-xs font-semibold text-[#92400E]">
                        {bn
                          ? 'এই প্যানেলের অ্যাডমিন ইউজারনেম ও পাসওয়ার্ড সার্ভার এনভায়রনমেন্ট (ENV) থেকে নির্ধারিত আছে, এখান থেকে পরিবর্তন করা যাবে না।'
                          : 'Admin credentials are managed via server environment variables and cannot be changed here.'}
                      </div>
                    )}

                    <div>
                      <label className="block text-xs font-bold text-[#1F352E] mb-1">
                        {bn ? 'নতুন পাসওয়ার্ড (কমপক্ষে ৬ অক্ষর)' : 'New Password (min 6 chars)'}
                      </label>
                      <input
                        type={showVaultPass ? 'text' : 'password'}
                        maxLength={64}
                        disabled={Boolean(adminVault?.envManaged)}
                        value={newPassInput}
                        onChange={(e) => {
                          setNewPassInput(e.target.value);
                          setAccessError(null);
                          setAccessSuccess(null);
                        }}
                        placeholder="••••••"
                        className="w-full min-h-[44px] rounded-xl bg-[#F3F7F5] px-3.5 text-sm font-semibold text-[#10231D] focus:bg-white focus:outline-none border border-transparent focus:border-[#0B6B53] disabled:opacity-60"
                      />
                    </div>

                    <div>
                      <label className="block text-xs font-bold text-[#1F352E] mb-1">
                        {bn ? 'নতুন পাসওয়ার্ড নিশ্চিত করুন' : 'Confirm New Password'}
                      </label>
                      <input
                        type={showVaultPass ? 'text' : 'password'}
                        maxLength={64}
                        disabled={Boolean(adminVault?.envManaged)}
                        value={confirmPassInput}
                        onChange={(e) => {
                          setConfirmPassInput(e.target.value);
                          setAccessError(null);
                          setAccessSuccess(null);
                        }}
                        placeholder="••••••"
                        className="w-full min-h-[44px] rounded-xl bg-[#F3F7F5] px-3.5 text-sm font-semibold text-[#10231D] focus:bg-white focus:outline-none border border-transparent focus:border-[#0B6B53] disabled:opacity-60"
                      />
                    </div>

                    <button
                      type="button"
                      onClick={() => setShowVaultPass((prev) => !prev)}
                      className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#415750] hover:text-[#10231D] cursor-pointer"
                    >
                      {showVaultPass ? <EyeOff className="h-3.5 w-3.5" /> : <Eye className="h-3.5 w-3.5" />}
                      <span>
                        {showVaultPass
                          ? bn
                            ? 'পাসওয়ার্ড লুকান'
                            : 'Hide passwords'
                          : bn
                          ? 'পাসওয়ার্ড দেখান'
                          : 'Show passwords'}
                      </span>
                    </button>

                    {accessError && (
                      <p role="alert" className="rounded-xl bg-[#FEF2F2] border border-[#FECACA] px-3 py-2 text-xs font-semibold text-[#991B1B]">
                        {accessError}
                      </p>
                    )}

                    {accessSuccess && (
                      <p role="status" className="rounded-xl bg-[#ECFDF5] border border-[#A7F3D0] px-3 py-2 text-xs font-semibold text-[#065F46]">
                        {accessSuccess}
                      </p>
                    )}

                    <button
                      type="button"
                      disabled={busyKey === 'update_vault' || Boolean(adminVault?.envManaged)}
                      onClick={async () => {
                        setAccessError(null);
                        setAccessSuccess(null);
                        const cleanUser = vaultUserInput.trim();
                        if (!/^[a-zA-Z0-9._-]{3,40}$/.test(cleanUser)) {
                          setAccessError(
                            bn
                              ? 'ইউজারনেম ৩–৪০ অক্ষরের হতে হবে (অক্ষর, সংখ্যা, ., _, -)।'
                              : 'Username must be 3–40 characters (letters, numbers, ., _, -).'
                          );
                          return;
                        }
                        if (newPassInput.length < 6 || newPassInput.length > 64) {
                          setAccessError(
                            bn
                              ? 'নতুন পাসওয়ার্ড কমপক্ষে ৬ অক্ষরের হতে হবে।'
                              : 'New password must be at least 6 characters.'
                          );
                          return;
                        }
                        if (newPassInput !== confirmPassInput) {
                          setAccessError(bn ? 'নতুন পাসওয়ার্ড দুটি এক নয়।' : 'New passwords do not match.');
                          return;
                        }
                        setBusyKey('update_vault');
                        try {
                          const ok = await onUpdateVaultCredentials(currentPassInput, cleanUser, newPassInput);
                          if (!ok) {
                            setAccessError(
                              bn ? 'বর্তমান পাসওয়ার্ড সঠিক নয়।' : 'Current password is incorrect.'
                            );
                          } else {
                            setCurrentPassInput('');
                            setNewPassInput('');
                            setConfirmPassInput('');
                            setAccessSuccess(
                              bn
                                ? 'অ্যাডমিন ইউজারনেম ও পাসওয়ার্ড সফলভাবে আপডেট হয়েছে।'
                                : 'Admin username and password updated successfully.'
                            );
                          }
                        } catch (err) {
                          if (err instanceof ApiError && err.status === 401) {
                            onSessionExpired();
                            return;
                          }
                          setAccessError(formatActionError(err));
                        } finally {
                          setBusyKey(null);
                        }
                      }}
                      className="w-full min-h-[44px] rounded-xl bg-[#0B6B53] hover:bg-[#085743] disabled:opacity-60 text-sm font-bold text-white flex items-center justify-center gap-2 cursor-pointer"
                    >
                      <KeyRound className="h-4 w-4 text-[#FDE08D]" />
                      <span>
                        {busyKey === 'update_vault'
                          ? bn
                            ? 'সংরক্ষণ হচ্ছে...'
                            : 'Saving...'
                          : bn
                          ? 'পাসওয়ার্ড ও ইউজারনেম আপডেট করুন'
                          : 'Update Credentials'}
                      </span>
                    </button>

                    {adminVault?.updatedAt && (
                      <p className="text-[11px] text-[#647972]">
                        {bn ? 'সর্বশেষ আপডেট:' : 'Last updated:'} {formatTimestamp(adminVault.updatedAt, lang)} · {adminVault.updatedBy}
                      </p>
                    )}
                  </div>
                </div>

                {/* Right Column: Primary Admin Email + Co-Admin Access Management */}
                <div className="space-y-5">
                  {/* Change Primary Admin Email */}
                  <div className="rounded-2xl bg-white border border-[#E3EEE9] p-5 space-y-4">
                    <div className="flex items-start justify-between gap-3">
                      <div>
                        <h3 className="text-base font-extrabold text-[#10231D]">
                          {bn ? 'প্রাইমারি অ্যাডমিন ইমেইল পরিবর্তন' : 'Primary Admin Email'}
                        </h3>
                        <p className="mt-0.5 text-xs text-[#5A6E67]">
                          {bn
                            ? `বর্তমান ওনার ইমেইল: ${effectivePrimaryEmail}`
                            : `Current owner email: ${effectivePrimaryEmail}`}
                        </p>
                      </div>
                      <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#E3F2EC] text-[#064C3F]">
                        <Mail className="h-4 w-4" />
                      </span>
                    </div>

                    <div className="space-y-3">
                      <div>
                        <label className="block text-xs font-bold text-[#1F352E] mb-1">
                          {bn ? 'নতুন অ্যাডমিন ইমেইল' : 'New Admin Email'}
                        </label>
                        <input
                          type="email"
                          maxLength={160}
                          value={primaryEmailInput}
                          onChange={(e) => {
                            setPrimaryEmailInput(e.target.value);
                            setEmailChangeError(null);
                            setEmailChangeSuccess(null);
                          }}
                          placeholder="admin@example.com"
                          className="w-full min-h-[44px] rounded-xl bg-[#F3F7F5] px-3.5 text-sm font-semibold text-[#10231D] focus:bg-white focus:outline-none border border-transparent focus:border-[#0B6B53]"
                        />
                      </div>

                      {adminVault && (
                        <div>
                          <label className="block text-xs font-bold text-[#1F352E] mb-1">
                            {bn
                              ? 'বর্তমান অ্যাডমিন পাসওয়ার্ড (নিশ্চিত করতে)'
                              : 'Current Admin Password (to confirm)'}
                          </label>
                          <input
                            type="password"
                            maxLength={64}
                            value={emailCurrentPassInput}
                            onChange={(e) => {
                              setEmailCurrentPassInput(e.target.value);
                              setEmailChangeError(null);
                              setEmailChangeSuccess(null);
                            }}
                            placeholder="••••••••"
                            className="w-full min-h-[44px] rounded-xl bg-[#F3F7F5] px-3.5 text-sm font-semibold text-[#10231D] focus:bg-white focus:outline-none border border-transparent focus:border-[#0B6B53]"
                          />
                        </div>
                      )}

                      {emailChangeError && (
                        <p role="alert" className="rounded-xl bg-[#FEF2F2] border border-[#FECACA] px-3 py-2 text-xs font-semibold text-[#991B1B]">
                          {emailChangeError}
                        </p>
                      )}

                      {emailChangeSuccess && (
                        <p role="status" className="rounded-xl bg-[#ECFDF5] border border-[#A7F3D0] px-3 py-2 text-xs font-semibold text-[#065F46]">
                          {emailChangeSuccess}
                        </p>
                      )}

                      <button
                        type="button"
                        disabled={busyKey === 'change_primary_email'}
                        onClick={async () => {
                          setEmailChangeError(null);
                          setEmailChangeSuccess(null);
                          const cleanEmail = primaryEmailInput.trim().toLowerCase();
                          if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
                            setEmailChangeError(
                              bn
                                ? 'সঠিক ইমেইল ঠিকানা লিখুন।'
                                : 'Please enter a valid email address.'
                            );
                            return;
                          }
                          if (adminVault && !emailCurrentPassInput) {
                            setEmailChangeError(
                              bn
                                ? 'ইমেইল পরিবর্তনের জন্য বর্তমান অ্যাডমিন পাসওয়ার্ড দিন।'
                                : 'Enter your current admin password to confirm.'
                            );
                            return;
                          }
                          setBusyKey('change_primary_email');
                          try {
                            const ok = await onChangePrimaryAdminEmail(
                              cleanEmail,
                              emailCurrentPassInput
                            );
                            if (!ok) {
                              setEmailChangeError(
                                bn
                                  ? 'বর্তমান অ্যাডমিন পাসওয়ার্ড সঠিক নয়।'
                                  : 'Current admin password is incorrect.'
                              );
                            } else {
                              setEmailCurrentPassInput('');
                              setEmailChangeSuccess(
                                bn
                                  ? `প্রাইমারি অ্যাডমিন ইমেইল ${cleanEmail}-এ পরিবর্তন হয়েছে।`
                                  : `Primary admin email updated to ${cleanEmail}.`
                              );
                            }
                          } catch (err) {
                            if (err instanceof ApiError && err.status === 401) {
                              onSessionExpired();
                              return;
                            }
                            setEmailChangeError(formatActionError(err));
                          } finally {
                            setBusyKey(null);
                          }
                        }}
                        className="w-full min-h-[44px] rounded-xl bg-[#0B6B53] hover:bg-[#085743] disabled:opacity-60 text-sm font-bold text-white flex items-center justify-center gap-2 cursor-pointer"
                      >
                        <Mail className="h-4 w-4 text-[#FDE08D]" />
                        <span>
                          {busyKey === 'change_primary_email'
                            ? bn
                              ? 'আপডেট হচ্ছে...'
                              : 'Updating...'
                            : bn
                            ? 'অ্যাডমিন ইমেইল পরিবর্তন করুন'
                            : 'Update Admin Email'}
                        </span>
                      </button>
                    </div>
                  </div>

                  {/* Co-Admin Access Management */}
                  <div className="rounded-2xl bg-white border border-[#E3EEE9] p-5 space-y-4">
                    <div>
                      <h3 className="text-base font-extrabold text-[#10231D]">
                        {bn ? 'অ্যাডমিন অ্যাক্সেস ম্যানেজমেন্ট' : 'Admin Access Team'}
                      </h3>
                      <p className="mt-0.5 text-xs text-[#5A6E67]">
                        {bn
                          ? 'রেজিস্টার্ড ইউজারদের মধ্য থেকে নতুন অ্যাডমিন যুক্ত করুন বা অ্যাক্সেস সরিয়ে নিন।'
                          : 'Grant or revoke admin panel access for registered users.'}
                      </p>
                    </div>

                    {/* Grant co-admin */}
                    <div className="flex flex-col sm:flex-row gap-2">
                      <select
                        value={selectedNewAdminUid}
                        onChange={(e) => setSelectedNewAdminUid(e.target.value)}
                        className="w-full min-w-0 flex-1 min-h-[44px] rounded-xl bg-[#F3F7F5] px-3 text-sm sm:text-xs font-semibold text-[#10231D]"
                      >
                        <option value="">
                          {bn ? 'ইউজার নির্বাচন করুন...' : 'Select a registered user...'}
                        </option>
                        {users
                          .filter(
                            (u) =>
                              u.email.toLowerCase() !== effectivePrimaryEmail &&
                              !adminMembers.some((m) => m.uid === u.uid)
                          )
                          .map((u) => (
                            <option key={u.uid} value={u.uid}>
                              {u.email} ({u.shortCode})
                            </option>
                          ))}
                      </select>
                      <button
                        type="button"
                        disabled={!selectedNewAdminUid || busyKey === 'grant_admin'}
                        onClick={async () => {
                          const target = users.find((u) => u.uid === selectedNewAdminUid);
                          if (!target) return;
                          const ok = await runAction('grant_admin', () => onGrantAdminAccess(target));
                          if (ok) {
                            setSelectedNewAdminUid('');
                          }
                        }}
                        className="inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-xl bg-[#0B6B53] hover:bg-[#085743] disabled:opacity-50 px-4 text-xs font-bold text-white whitespace-nowrap cursor-pointer"
                      >
                        <UserPlus className="h-4 w-4" />
                        <span>{bn ? 'অ্যাডমিন দিন' : 'Grant Admin'}</span>
                      </button>
                    </div>

                    {/* Active admins list */}
                    <div className="divide-y divide-[#EFF5F2] rounded-2xl border border-[#E6F0EC] overflow-hidden">
                      <div className="flex items-center justify-between gap-3 px-4 py-3 bg-[#F7FBF9]">
                        <div className="min-w-0">
                          <p className="text-xs font-extrabold text-[#10231D] truncate">
                            {effectivePrimaryEmail}
                          </p>
                          <p className="text-[11px] font-semibold text-[#0B6B53]">
                            {bn ? 'মূল ওনার (স্থায়ী অ্যাক্সেস)' : 'Primary Owner (protected)'}
                          </p>
                        </div>
                        <ShieldCheck className="h-4 w-4 text-[#0B6B53] shrink-0" />
                      </div>

                      {adminMembers
                        .filter((m) => m.email.toLowerCase() !== effectivePrimaryEmail)
                        .map((member) => {
                          const isSelf = member.uid === currentUid;
                          return (
                            <div key={member.uid} className="flex items-center justify-between gap-3 px-4 py-3">
                              <div className="min-w-0">
                                <p className="text-xs font-bold text-[#10231D] truncate">{member.email}</p>
                                <p className="text-[11px] text-[#647972] truncate">
                                  {member.displayName} · {bn ? 'যোগ করেছেন:' : 'Added by:'} {member.addedBy}
                                </p>
                              </div>
                              {!isSelf && (
                                <button
                                  type="button"
                                  disabled={busyKey === `revoke_${member.uid}`}
                                  onClick={() =>
                                    void runAction(`revoke_${member.uid}`, () =>
                                      onRevokeAdminAccess(member.uid)
                                    )
                                  }
                                  className="inline-flex min-h-[34px] items-center gap-1 rounded-lg bg-[#FEF2F2] hover:bg-[#FEE2E2] disabled:opacity-50 px-2.5 text-xs font-bold text-[#B42318] shrink-0 cursor-pointer"
                                >
                                  <Trash2 className="h-3.5 w-3.5" />
                                  <span>{bn ? 'সরান' : 'Remove'}</span>
                                </button>
                              )}
                            </div>
                          );
                        })}

                      {adminMembers.filter((m) => m.email.toLowerCase() !== effectivePrimaryEmail).length ===
                        0 && (
                        <p className="px-4 py-4 text-xs text-[#647972]">
                          {bn
                            ? 'এখনো কোনো অতিরিক্ত অ্যাডমিন যুক্ত করা হয়নি।'
                            : 'No additional co-admins added yet.'}
                        </p>
                      )}
                    </div>

                    <p className="text-[11px] text-[#647972] leading-relaxed">
                      {bn
                        ? 'উপরের "লক" বাটনে চাপ দিলে এই ব্রাউজারে অ্যাডমিন সেশন লক হয়ে যাবে (কোনো ডাটা মুছবে না)। সাধারণ ইউজার পেজে যেতে "মূল সাইট" বাটন ব্যবহার করুন।'
                        : 'Click "Lock" in the header to lock this browser admin session (no data is deleted). Click "User Site" to return to the public site.'}
                    </p>
                  </div>
                </div>
              </div>
            )}

            {/* ================= 9. SITE CONTROLS & LIMITS ================= */}
            {tab === 'controls' && (
              <div className="space-y-5">
                {/* Feature Switches */}
                <section className="rounded-2xl bg-white border border-[#E3EEE9] p-4 sm:p-5 space-y-4">
                  <div>
                    <h3 className="text-base font-extrabold text-[#10231D]">
                      {bn ? 'সাইট ফিচার কন্ট্রোল সুইচ' : 'Platform Feature Kill-Switches'}
                    </h3>
                    <p className="text-xs text-[#5A6E67] mt-0.5">
                      {bn
                        ? 'এক ক্লিকে নিবন্ধন, ডিপোজিট, উত্তোলন, প্ল্যান ক্রয় বা দৈনিক চেক-ইন চালু/বন্ধ করুন।'
                        : 'Instantly enable or pause registration, deposits, withdrawals, plan purchases, or daily check-in.'}
                    </p>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    {(
                      [
                        {
                          key: 'registrationEnabled',
                          title: bn ? 'নতুন ইউজার নিবন্ধন (Registration)' : 'New User Registration',
                          desc: bn
                            ? 'বন্ধ করলে নতুন কেউ অ্যাকাউন্ট খুলতে পারবে না।'
                            : 'Allow visitors to register new accounts.',
                        },
                        {
                          key: 'depositEnabled',
                          title: bn ? 'ব্যালেন্স জমা (Deposits)' : 'Wallet Deposits',
                          desc: bn
                            ? 'বন্ধ করলে ইউজাররা নতুন ডিপোজিট রিকোয়েস্ট পাঠাতে পারবে না।'
                            : 'Allow users to submit new deposit requests.',
                        },
                        {
                          key: 'withdrawEnabled',
                          title: bn ? 'উত্তোলন সেবা (Withdrawals)' : 'Wallet Withdrawals',
                          desc: bn
                            ? 'বন্ধ করলে উত্তোলন অনুরোধ সাময়িকভাবে স্থগিত থাকবে।'
                            : 'Allow users to submit withdrawal requests.',
                        },
                        {
                          key: 'planPurchaseEnabled',
                          title: bn ? 'প্ল্যান / অর্ডার ক্রয় (Buy Plans)' : 'Plan Orders Purchase',
                          desc: bn
                            ? 'বন্ধ করলে ব্যালেন্স দিয়ে নতুন প্ল্যান কেনা যাবে না।'
                            : 'Allow users to buy USDT Task plans from balance.',
                        },
                        {
                          key: 'dailyCheckInEnabled',
                          title: bn ? 'দৈনিক চেক-ইন বোনাস' : 'Daily Check-In Reward',
                          desc: bn
                            ? 'বন্ধ করলে ইউজাররা দৈনিক ফ্রি বোনাস ক্লেইম করতে পারবে না।'
                            : 'Allow users to claim the daily check-in reward.',
                        },
                        {
                          key: 'showTotalUsersOnHome',
                          title: bn ? 'হোম পেজে মোট ইউজার সংখ্যা' : 'Home Total Users Card',
                          desc: bn
                            ? 'হোম পেজে আজকের আয়ের নিচে মোট ইউজার সংখ্যা দেখাবে।'
                            : 'Show total platform users below Today\'s Income on Home.',
                        },
                      ] as const
                    ).map((item) => {
                      const active = draft[item.key] !== false;
                      return (
                        <div
                          key={item.key}
                          className={`rounded-2xl border p-3.5 flex items-center justify-between gap-3 ${
                            active ? 'bg-[#F8FCFA] border-[#D4E7DE]' : 'bg-[#FEF2F2]/60 border-[#FECACA]'
                          }`}
                        >
                          <div className="min-w-0">
                            <p className="text-xs sm:text-sm font-extrabold text-[#10231D]">
                              {item.title}
                            </p>
                            <p className="text-[11px] text-[#5A6E67] mt-0.5 leading-snug">
                              {item.desc}
                            </p>
                          </div>
                          <button
                            type="button"
                            role="switch"
                            aria-checked={active}
                            onClick={() =>
                              setDraft((prev) => ({ ...prev, [item.key]: !active }))
                            }
                            className={`min-h-[36px] min-w-[64px] shrink-0 rounded-xl px-3 text-xs font-extrabold cursor-pointer transition-colors ${
                              active
                                ? 'bg-[#0B6B53] text-white'
                                : 'bg-[#E5E7EB] text-[#374151]'
                            }`}
                          >
                            {active ? 'ON' : 'OFF'}
                          </button>
                        </div>
                      );
                    })}
                  </div>
                </section>

                {/* Min / Max Limits & Regional Preferences */}
                <section className="rounded-2xl bg-white border border-[#E3EEE9] p-4 sm:p-5 space-y-4">
                  <h3 className="text-base font-extrabold text-[#10231D]">
                    {bn ? 'লেনদেনের সীমা, ভাষা ও টেলিগ্রাম' : 'Limits, Language & Official Telegram'}
                  </h3>

                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                    <div>
                      <label className="block text-[11px] font-bold text-[#415750] mb-1">
                        {bn ? 'সর্বনিম্ন জমা (USD)' : 'Min Deposit (USD)'}
                      </label>
                      <input
                        type="number"
                        min={0.5}
                        max={100000}
                        step="0.5"
                        value={draft.minDeposit}
                        onChange={(e) =>
                          setDraft((p) => ({ ...p, minDeposit: Number(e.target.value) || 0.5 }))
                        }
                        className="w-full min-h-[42px] rounded-xl bg-[#F3F7F5] px-3 text-xs font-bold tabular-nums"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] font-bold text-[#415750] mb-1">
                        {bn ? 'সর্বোচ্চ জমা (USD)' : 'Max Deposit (USD)'}
                      </label>
                      <input
                        type="number"
                        min={1}
                        max={100000}
                        step="1"
                        value={draft.maxDeposit}
                        onChange={(e) =>
                          setDraft((p) => ({ ...p, maxDeposit: Number(e.target.value) || 100000 }))
                        }
                        className="w-full min-h-[42px] rounded-xl bg-[#F3F7F5] px-3 text-xs font-bold tabular-nums"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] font-bold text-[#415750] mb-1">
                        {bn ? 'সর্বনিম্ন উত্তোলন (USD)' : 'Min Withdraw (USD)'}
                      </label>
                      <input
                        type="number"
                        min={0.5}
                        max={100000}
                        step="0.5"
                        value={draft.minWithdraw}
                        onChange={(e) =>
                          setDraft((p) => ({ ...p, minWithdraw: Number(e.target.value) || 0.5 }))
                        }
                        className="w-full min-h-[42px] rounded-xl bg-[#F3F7F5] px-3 text-xs font-bold tabular-nums"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] font-bold text-[#415750] mb-1">
                        {bn ? 'সর্বোচ্চ উত্তোলন (USD)' : 'Max Withdraw (USD)'}
                      </label>
                      <input
                        type="number"
                        min={1}
                        max={100000}
                        step="1"
                        value={draft.maxWithdraw}
                        onChange={(e) =>
                          setDraft((p) => ({ ...p, maxWithdraw: Number(e.target.value) || 100000 }))
                        }
                        className="w-full min-h-[42px] rounded-xl bg-[#F3F7F5] px-3 text-xs font-bold tabular-nums"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="block text-[11px] font-bold text-[#415750] mb-1">
                        {bn ? 'অফিশিয়াল টেলিগ্রাম হ্যান্ডেল' : 'Official Telegram Handle'}
                      </label>
                      <input
                        type="text"
                        maxLength={64}
                        value={draft.officialTelegramHandle}
                        onChange={(e) =>
                          setDraft((p) => ({ ...p, officialTelegramHandle: e.target.value }))
                        }
                        placeholder="@International_Earning_Pay"
                        className="w-full min-h-[44px] rounded-xl bg-[#F3F7F5] px-3.5 text-sm font-semibold"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] font-bold text-[#415750] mb-1">
                        {bn ? 'নতুন ভিজিটরের ডিফল্ট ভাষা' : 'Default Language for New Visitors'}
                      </label>
                      <select
                        value={draft.defaultLanguage}
                        onChange={(e) =>
                          setDraft((p) => ({
                            ...p,
                            defaultLanguage: e.target.value === 'en' ? 'en' : 'bn',
                          }))
                        }
                        className="w-full min-h-[44px] rounded-xl bg-[#F3F7F5] px-3.5 text-sm font-semibold"
                      >
                        <option value="bn">বাংলা (Bengali)</option>
                        <option value="en">English</option>
                      </select>
                    </div>
                  </div>

                  <div>
                    <label className="block text-[11px] font-bold text-[#415750] mb-1">
                      {bn
                        ? 'হোম পেজে অতিরিক্ত ইউজার বেস কাউন্ট (০ = শুধু আসল রেজিস্টার্ড ইউজার)'
                        : 'Home Total Users Base Offset (0 = exact registered count)'}
                    </label>
                    <input
                      type="number"
                      min={0}
                      max={10000000}
                      step={1}
                      value={draft.totalUsersDisplayOffset}
                      onChange={(e) =>
                        setDraft((p) => ({
                          ...p,
                          totalUsersDisplayOffset: Math.max(
                            0,
                            Math.min(10000000, Math.round(Number(e.target.value) || 0))
                          ),
                        }))
                      }
                      className="w-full sm:max-w-xs min-h-[42px] rounded-xl bg-[#F3F7F5] px-3.5 text-sm font-bold tabular-nums"
                    />
                  </div>

                  <button
                    type="button"
                    disabled={busyKey === 'save_config'}
                    onClick={() => void handleSaveDraft()}
                    className="inline-flex min-h-[46px] w-full sm:w-auto items-center justify-center gap-2 rounded-xl bg-[#0B6B53] hover:bg-[#085743] disabled:opacity-60 px-6 text-sm font-bold text-white cursor-pointer"
                  >
                    {busyKey === 'save_config' && <Loader2 className="h-4 w-4 animate-spin" />}
                    <span>{bn ? 'কন্ট্রোল ও সীমা সংরক্ষণ করুন' : 'Save Site Controls'}</span>
                  </button>
                </section>
              </div>
            )}

            {/* ================= 10. CONTENT & FAQ CMS ================= */}
            {tab === 'content' && (() => {
              const isEditBn = contentLang === 'bn';
              const faqKey = isEditBn ? 'faqItemsBn' : 'faqItemsEn';
              const buyGuideKey = isEditBn ? 'buyGuideStepsBn' : 'buyGuideStepsEn';
              const withdrawGuideKey = isEditBn ? 'withdrawGuideStepsBn' : 'withdrawGuideStepsEn';
              const topicsKey = isEditBn ? 'quickSupportTopicsBn' : 'quickSupportTopicsEn';

              const faqList = draft[faqKey];
              const buySteps = draft[buyGuideKey];
              const withdrawSteps = draft[withdrawGuideKey];
              const quickTopics = draft[topicsKey];

              return (
                <div className="space-y-5">
                  {/* Language Switcher */}
                  <div className="rounded-2xl bg-white border border-[#E3EEE9] p-4 flex flex-wrap items-center justify-between gap-3">
                    <div>
                      <h3 className="text-sm font-extrabold text-[#10231D]">
                        {bn ? 'ফ্রন্টএন্ড টেক্সট ও কনটেন্ট এডিটর' : 'Frontend Copy & Content CMS'}
                      </h3>
                      <p className="text-xs text-[#5A6E67]">
                        {bn
                          ? 'বাংলা অথবা ইংরেজি নির্বাচন করে সব টেক্সট, FAQ ও গাইড আপডেট করুন।'
                          : 'Switch language below to edit Bengali or English copy across user pages.'}
                      </p>
                    </div>
                    <div className="flex items-center gap-1.5">
                      {(
                        [
                          { k: 'bn', label: 'বাংলা (BN)' },
                          { k: 'en', label: 'English (EN)' },
                        ] as const
                      ).map((opt) => (
                        <button
                          key={opt.k}
                          type="button"
                          onClick={() => setContentLang(opt.k)}
                          className={`min-h-[38px] rounded-xl px-4 text-xs font-bold cursor-pointer ${
                            contentLang === opt.k
                              ? 'bg-[#0B6B53] text-white'
                              : 'bg-[#F3F8F6] text-[#415750]'
                          }`}
                        >
                          {opt.label}
                        </button>
                      ))}
                    </div>
                  </div>

                  {/* Policy & Signature */}
                  <section className="rounded-2xl bg-white border border-[#E3EEE9] p-4 sm:p-5 space-y-3.5">
                    <h4 className="text-sm font-extrabold text-[#10231D]">
                      {bn ? 'স্বচ্ছতা নীতিমালা ও ফাউন্ডার স্বাক্ষর' : 'Transparency Policy & Founder Signature'}
                    </h4>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <div>
                        <label className="block text-[11px] font-bold text-[#415750] mb-1">
                          {isEditBn ? 'প্রতিষ্ঠাতার নাম (বাংলা)' : 'Founder Name (English)'}
                        </label>
                        <input
                          type="text"
                          maxLength={120}
                          value={isEditBn ? draft.founderNameBn : draft.founderNameEn}
                          onChange={(e) =>
                            setDraft((p) => ({
                              ...p,
                              [isEditBn ? 'founderNameBn' : 'founderNameEn']: e.target.value,
                            }))
                          }
                          className="w-full min-h-[42px] rounded-xl bg-[#F3F7F5] px-3.5 text-xs font-semibold"
                        />
                      </div>
                      <div>
                        <label className="block text-[11px] font-bold text-[#415750] mb-1">
                          {bn ? 'পদবী (Title)' : 'Founder Title'}
                        </label>
                        <input
                          type="text"
                          maxLength={120}
                          value={draft.founderTitle}
                          onChange={(e) =>
                            setDraft((p) => ({ ...p, founderTitle: e.target.value }))
                          }
                          className="w-full min-h-[42px] rounded-xl bg-[#F3F7F5] px-3.5 text-xs font-semibold"
                        />
                      </div>
                    </div>
                    <div>
                      <label className="block text-[11px] font-bold text-[#415750] mb-1">
                        {isEditBn ? 'নীতিমালা বিবরণ (বাংলা)' : 'Policy Statement (English)'}
                      </label>
                      <textarea
                        rows={3}
                        maxLength={1000}
                        value={isEditBn ? draft.policyStatementBn : draft.policyStatementEn}
                        onChange={(e) =>
                          setDraft((p) => ({
                            ...p,
                            [isEditBn ? 'policyStatementBn' : 'policyStatementEn']: e.target.value,
                          }))
                        }
                        className="w-full rounded-xl bg-[#F3F7F5] p-3 text-xs leading-relaxed"
                      />
                    </div>
                  </section>

                  {/* Live Support Copy & Quick Topics */}
                  <section className="rounded-2xl bg-white border border-[#E3EEE9] p-4 sm:p-5 space-y-3.5">
                    <h4 className="text-sm font-extrabold text-[#10231D]">
                      {bn ? 'লাইভ সাপোর্ট স্বাগতম ও অটো-রিপ্লাই' : 'Live Support Welcome & Auto-Reply'}
                    </h4>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <div>
                        <label className="block text-[11px] font-bold text-[#415750] mb-1">
                          {isEditBn ? 'স্বাগতম মেসেজ (বাংলা)' : 'Welcome Message (English)'}
                        </label>
                        <textarea
                          rows={2}
                          maxLength={400}
                          value={isEditBn ? draft.supportWelcomeBn : draft.supportWelcomeEn}
                          onChange={(e) =>
                            setDraft((p) => ({
                              ...p,
                              [isEditBn ? 'supportWelcomeBn' : 'supportWelcomeEn']: e.target.value,
                            }))
                          }
                          className="w-full rounded-xl bg-[#F3F7F5] p-3 text-xs"
                        />
                      </div>
                      <div>
                        <label className="block text-[11px] font-bold text-[#415750] mb-1">
                          {isEditBn ? 'অটো-রিপ্লাই মেসেজ (বাংলা)' : 'Auto-Reply Message (English)'}
                        </label>
                        <textarea
                          rows={2}
                          maxLength={400}
                          value={isEditBn ? draft.supportAutoReplyBn : draft.supportAutoReplyEn}
                          onChange={(e) =>
                            setDraft((p) => ({
                              ...p,
                              [isEditBn ? 'supportAutoReplyBn' : 'supportAutoReplyEn']: e.target.value,
                            }))
                          }
                          className="w-full rounded-xl bg-[#F3F7F5] p-3 text-xs"
                        />
                      </div>
                    </div>

                    <div className="space-y-2">
                      <div className="flex items-center justify-between">
                        <label className="text-[11px] font-bold text-[#415750]">
                          {bn ? 'কুইক সাপোর্ট বাটন টপিক' : 'Quick Support Topic Chips'}
                        </label>
                        <button
                          type="button"
                          onClick={() =>
                            setDraft((p) => ({
                              ...p,
                              [topicsKey]: [
                                ...quickTopics,
                                isEditBn ? 'নতুন প্রশ্ন' : 'New support topic',
                              ].slice(0, 10),
                            }))
                          }
                          className="inline-flex items-center gap-1 rounded-lg bg-[#ECF5F1] px-2.5 py-1 text-[11px] font-bold text-[#0B6B53] cursor-pointer"
                        >
                          <Plus className="h-3 w-3" />
                          <span>{bn ? 'যোগ' : 'Add'}</span>
                        </button>
                      </div>
                      {quickTopics.map((topic, idx) => (
                        <div key={idx} className="flex items-center gap-2">
                          <input
                            type="text"
                            maxLength={120}
                            value={topic}
                            onChange={(e) =>
                              setDraft((p) => {
                                const next = [...quickTopics];
                                next[idx] = e.target.value;
                                return { ...p, [topicsKey]: next };
                              })
                            }
                            className="flex-1 min-h-[38px] rounded-xl bg-[#F3F7F5] px-3 text-xs font-medium"
                          />
                          {quickTopics.length > 1 && (
                            <button
                              type="button"
                              onClick={() =>
                                setDraft((p) => ({
                                  ...p,
                                  [topicsKey]: quickTopics.filter((_, i) => i !== idx),
                                }))
                              }
                              className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-[#FEF2F2] text-[#B42318] cursor-pointer"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </button>
                          )}
                        </div>
                      ))}
                    </div>
                  </section>

                  {/* FAQ Manager */}
                  <section className="rounded-2xl bg-white border border-[#E3EEE9] p-4 sm:p-5 space-y-3.5">
                    <div className="flex items-center justify-between gap-2">
                      <h4 className="text-sm font-extrabold text-[#10231D]">
                        {bn ? 'সাধারণ প্রশ্ন (FAQ) ম্যানেজার' : 'FAQ Manager'} ({faqList.length})
                      </h4>
                      <button
                        type="button"
                        onClick={() =>
                          setDraft((p) => ({
                            ...p,
                            [faqKey]: [
                              ...faqList,
                              {
                                id: createEntityId('faq'),
                                q: isEditBn ? 'নতুন প্রশ্ন লিখুন' : 'New FAQ Question',
                                a: isEditBn ? 'এখানে উত্তর লিখুন...' : 'Write answer here...',
                              } satisfies FaqEntry,
                            ].slice(0, 20),
                          }))
                        }
                        className="inline-flex min-h-[36px] items-center gap-1 rounded-xl bg-[#0B6B53] px-3 text-xs font-bold text-white cursor-pointer"
                      >
                        <Plus className="h-3.5 w-3.5" />
                        <span>{bn ? 'নতুন FAQ' : 'Add FAQ'}</span>
                      </button>
                    </div>
                    <div className="space-y-3">
                      {faqList.map((entry, idx) => (
                        <div key={entry.id || idx} className="rounded-xl bg-[#F5F9F7] border border-[#E3EEE9] p-3 space-y-2">
                          <div className="flex items-center justify-between gap-2">
                            <span className="text-[11px] font-extrabold text-[#0B6B53]">
                              FAQ #{idx + 1}
                            </span>
                            {faqList.length > 1 && (
                              <button
                                type="button"
                                onClick={() =>
                                  setDraft((p) => ({
                                    ...p,
                                    [faqKey]: faqList.filter((_, i) => i !== idx),
                                  }))
                                }
                                className="inline-flex items-center gap-1 text-[11px] font-bold text-[#B42318] cursor-pointer"
                              >
                                <Trash2 className="h-3 w-3" />
                                <span>{bn ? 'মুছুন' : 'Delete'}</span>
                              </button>
                            )}
                          </div>
                          <input
                            type="text"
                            maxLength={240}
                            value={entry.q}
                            onChange={(e) =>
                              setDraft((p) => {
                                const next = [...faqList];
                                next[idx] = { ...next[idx], q: e.target.value };
                                return { ...p, [faqKey]: next };
                              })
                            }
                            placeholder={bn ? 'প্রশ্ন...' : 'Question...'}
                            className="w-full min-h-[38px] rounded-lg bg-white px-3 text-xs font-bold border border-[#DCE7E2]"
                          />
                          <textarea
                            rows={2}
                            maxLength={1000}
                            value={entry.a}
                            onChange={(e) =>
                              setDraft((p) => {
                                const next = [...faqList];
                                next[idx] = { ...next[idx], a: e.target.value };
                                return { ...p, [faqKey]: next };
                              })
                            }
                            placeholder={bn ? 'উত্তর...' : 'Answer...'}
                            className="w-full rounded-lg bg-white p-2.5 text-xs border border-[#DCE7E2]"
                          />
                        </div>
                      ))}
                    </div>
                  </section>

                  {/* Buy & Withdraw Guides */}
                  <section className="rounded-2xl bg-white border border-[#E3EEE9] p-4 sm:p-5 space-y-4">
                    <div className="space-y-2">
                      <div className="flex items-center justify-between">
                        <h4 className="text-sm font-extrabold text-[#10231D]">
                          {bn ? 'প্ল্যান কেনার গাইড ধাপসমূহ' : 'Buy Guide Steps'}
                        </h4>
                        <button
                          type="button"
                          onClick={() =>
                            setDraft((p) => ({
                              ...p,
                              [buyGuideKey]: [
                                ...buySteps,
                                `${buySteps.length + 1}. ${isEditBn ? 'নতুন ধাপ' : 'New step'}`,
                              ].slice(0, 12),
                            }))
                          }
                          className="inline-flex items-center gap-1 rounded-lg bg-[#ECF5F1] px-2.5 py-1 text-[11px] font-bold text-[#0B6B53] cursor-pointer"
                        >
                          <Plus className="h-3 w-3" />
                          <span>{bn ? 'ধাপ যোগ' : 'Add Step'}</span>
                        </button>
                      </div>
                      {buySteps.map((step, idx) => (
                        <div key={idx} className="flex items-center gap-2">
                          <input
                            type="text"
                            maxLength={320}
                            value={step}
                            onChange={(e) =>
                              setDraft((p) => {
                                const next = [...buySteps];
                                next[idx] = e.target.value;
                                return { ...p, [buyGuideKey]: next };
                              })
                            }
                            className="flex-1 min-h-[38px] rounded-xl bg-[#F3F7F5] px-3 text-xs"
                          />
                          {buySteps.length > 1 && (
                            <button
                              type="button"
                              onClick={() =>
                                setDraft((p) => ({
                                  ...p,
                                  [buyGuideKey]: buySteps.filter((_, i) => i !== idx),
                                }))
                              }
                              className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-[#FEF2F2] text-[#B42318] cursor-pointer"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </button>
                          )}
                        </div>
                      ))}
                    </div>

                    <div className="space-y-2 border-t border-[#EEF4F1] pt-3">
                      <div className="flex items-center justify-between">
                        <h4 className="text-sm font-extrabold text-[#10231D]">
                          {bn ? 'উত্তোলন গাইড ধাপসমূহ' : 'Withdraw Guide Steps'}
                        </h4>
                        <button
                          type="button"
                          onClick={() =>
                            setDraft((p) => ({
                              ...p,
                              [withdrawGuideKey]: [
                                ...withdrawSteps,
                                `${withdrawSteps.length + 1}. ${isEditBn ? 'নতুন ধাপ' : 'New step'}`,
                              ].slice(0, 12),
                            }))
                          }
                          className="inline-flex items-center gap-1 rounded-lg bg-[#ECF5F1] px-2.5 py-1 text-[11px] font-bold text-[#0B6B53] cursor-pointer"
                        >
                          <Plus className="h-3 w-3" />
                          <span>{bn ? 'ধাপ যোগ' : 'Add Step'}</span>
                        </button>
                      </div>
                      {withdrawSteps.map((step, idx) => (
                        <div key={idx} className="flex items-center gap-2">
                          <input
                            type="text"
                            maxLength={320}
                            value={step}
                            onChange={(e) =>
                              setDraft((p) => {
                                const next = [...withdrawSteps];
                                next[idx] = e.target.value;
                                return { ...p, [withdrawGuideKey]: next };
                              })
                            }
                            className="flex-1 min-h-[38px] rounded-xl bg-[#F3F7F5] px-3 text-xs"
                          />
                          {withdrawSteps.length > 1 && (
                            <button
                              type="button"
                              onClick={() =>
                                setDraft((p) => ({
                                  ...p,
                                  [withdrawGuideKey]: withdrawSteps.filter((_, i) => i !== idx),
                                }))
                              }
                              className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-[#FEF2F2] text-[#B42318] cursor-pointer"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </button>
                          )}
                        </div>
                      ))}
                    </div>

                    <button
                      type="button"
                      disabled={busyKey === 'save_config'}
                      onClick={() => void handleSaveDraft()}
                      className="inline-flex min-h-[46px] w-full sm:w-auto items-center justify-center gap-2 rounded-xl bg-[#0B6B53] hover:bg-[#085743] disabled:opacity-60 px-6 text-sm font-bold text-white cursor-pointer"
                    >
                      {busyKey === 'save_config' && <Loader2 className="h-4 w-4 animate-spin" />}
                      <span>{bn ? 'সব কনটেন্ট সংরক্ষণ করুন' : 'Save Content Changes'}</span>
                    </button>
                  </section>
                </div>
              );
            })()}
          </div>
        </div>

        {isConfigDirty && (
          <div className="shrink-0 z-20 mb-14 lg:mb-0 border-t border-[#D7E6E0] bg-white/95 backdrop-blur px-3 sm:px-6 py-2.5 sm:py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2 shadow-[0_-6px_20px_-8px_rgba(11,107,83,0.16)]">
            <div className="flex items-center gap-2 text-xs font-bold text-[#92400E]">
              <AlertCircle className="h-4 w-4 text-[#D97706] shrink-0" />
              <span>
                {bn
                  ? 'আপনার অসংরক্ষিত পরিবর্তন রয়েছে — সেভ না করলে লাইভ সাইটে যাবে না।'
                  : 'You have unsaved changes — save to publish them live.'}
              </span>
            </div>
            <div className="flex items-center justify-end gap-2 shrink-0">
              <button
                type="button"
                disabled={busyKey === 'save_config'}
                onClick={discardConfigChanges}
                className="inline-flex min-h-[38px] items-center gap-1.5 rounded-xl bg-[#F3F7F5] hover:bg-[#E4EFEA] px-3.5 text-xs font-bold text-[#415750] disabled:opacity-50 cursor-pointer"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                <span>{bn ? 'বাতিল' : 'Discard'}</span>
              </button>
              <button
                type="button"
                disabled={busyKey === 'save_config'}
                onClick={() => void handleSaveDraft()}
                className="inline-flex min-h-[38px] items-center gap-1.5 rounded-xl bg-[#0B6B53] hover:bg-[#085743] px-4 text-xs font-bold text-white disabled:opacity-50 cursor-pointer"
              >
                {busyKey === 'save_config' ? (
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                ) : (
                  <Check className="h-3.5 w-3.5" />
                )}
                <span>
                  {busyKey === 'save_config'
                    ? bn
                      ? 'সংরক্ষণ হচ্ছে...'
                      : 'Saving...'
                    : bn
                    ? 'এখনই সংরক্ষণ করুন'
                    : 'Save Changes'}
                </span>
              </button>
            </div>
          </div>
        )}

        {/* Mobile Bottom Quick Navigation Bar */}
        <nav
          aria-label={bn ? 'অ্যাডমিন নেভিগেশন' : 'Admin Mobile Navigation'}
          className="lg:hidden fixed bottom-0 left-0 right-0 z-30 bg-white/95 backdrop-blur-xl border-t border-[#DFECE6] pb-safe"
        >
          <div className="grid grid-cols-5 h-14 max-w-lg mx-auto">
            {(
              [
                { key: 'overview', icon: BarChart3, label: bn ? 'ওভারভিউ' : 'Home' },
                { key: 'reviews', icon: ClipboardCheck, label: bn ? 'রিভিউ' : 'Reviews', badge: pendingReviews.length || undefined },
                { key: 'users', icon: Users, label: bn ? 'ইউজার' : 'Users' },
                { key: 'support', icon: MessageSquare, label: bn ? 'চ্যাট' : 'Chat', badge: waitingSupportCount || undefined },
              ] as const
            ).map((item) => {
              const Icon = item.icon;
              const active = tab === item.key;
              return (
                <button
                  key={item.key}
                  type="button"
                  onClick={() => {
                    setTab(item.key);
                    setPanelError(null);
                    setMobileNavOpen(false);
                    if (item.key === 'support') setMobileChatView('list');
                  }}
                  className={`relative flex flex-col items-center justify-center gap-0.5 text-[10px] font-bold cursor-pointer ${
                    active ? 'text-[#0B6B53]' : 'text-[#5A6E67]'
                  }`}
                >
                  <div className="relative">
                    <Icon className={`h-4 w-4 ${active ? 'stroke-[2.4]' : 'stroke-[1.9]'}`} />
                    {'badge' in item && item.badge ? (
                      <span className="absolute -top-1.5 -right-2.5 min-w-[16px] h-4 px-1 rounded-full bg-[#D97706] text-white text-[9px] font-extrabold flex items-center justify-center tabular-nums">
                        {item.badge}
                      </span>
                    ) : null}
                  </div>
                  <span className="whitespace-nowrap">{item.label}</span>
                </button>
              );
            })}
            <button
              type="button"
              onClick={() => setMobileNavOpen(true)}
              className={`flex flex-col items-center justify-center gap-0.5 text-[10px] font-bold cursor-pointer ${
                mobileNavOpen || !['overview', 'reviews', 'users', 'support'].includes(tab)
                  ? 'text-[#0B6B53]'
                  : 'text-[#5A6E67]'
              }`}
            >
              <Menu className="h-4 w-4" />
              <span className="whitespace-nowrap">{bn ? 'সব মেনু' : 'Menu'}</span>
            </button>
          </div>
        </nav>
      </div>
    </div>
  );
}

function SlideImageThumb({ url }: { url: string }) {
  const valid = url.trim() !== '' && isSafeImageUrl(url);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    setFailed(false);
  }, [url]);

  return (
    <div className="flex h-10 w-10 shrink-0 items-center justify-center overflow-hidden rounded-lg border border-[#DCE7E2] bg-white text-[#7A8F88]">
      {valid && !failed ? (
        <img
          src={url.trim()}
          alt=""
          onError={() => setFailed(true)}
          className="h-full w-full object-cover"
        />
      ) : (
        <ImageIcon className="h-4 w-4" />
      )}
    </div>
  );
}

function ChannelEditorFields({
  channel,
  bn,
  onChange,
}: {
  channel: PaymentChannelConfig;
  bn: boolean;
  onChange: (next: PaymentChannelConfig) => void;
}) {
  return (
    <div className="space-y-2.5">
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
        <div>
          <label className="block text-[11px] font-bold text-[#415750] mb-1">
            {bn ? 'মাধ্যমের নাম' : 'Method Name'}
          </label>
          <input
            type="text"
            maxLength={60}
            value={channel.name}
            onChange={(e) => onChange({ ...channel, name: e.target.value })}
            placeholder="e.g. bKash, Nagad, Upay, USDT TRC20"
            className="w-full min-h-[40px] rounded-xl bg-[#F3F7F5] px-3 text-xs font-semibold"
          />
        </div>
        <div>
          <label className="block text-[11px] font-bold text-[#415750] mb-1">
            {bn ? 'রিসিভিং নম্বর / ওয়ালেট / Pay ID' : 'Receiving Address / Pay ID'}
          </label>
          <input
            type="text"
            maxLength={140}
            value={channel.accountAddress}
            onChange={(e) => onChange({ ...channel, accountAddress: e.target.value })}
            placeholder="017... / T... / 0x... / Pay ID"
            className="w-full min-h-[40px] rounded-xl bg-[#F3F7F5] px-3 text-xs tabular-nums"
          />
        </div>
      </div>

      <input
        type="text"
        maxLength={240}
        value={channel.instruction}
        onChange={(e) => onChange({ ...channel, instruction: e.target.value })}
        placeholder={
          bn
            ? 'নির্দেশনা (যেমন: Personal Send Money করে TrxID দিন)'
            : 'Instruction shown to users'
        }
        className="w-full min-h-[40px] rounded-xl bg-[#F3F7F5] px-3 text-xs"
      />

      <div className="grid grid-cols-2 gap-2.5">
        <div>
          <label className="block text-[11px] font-bold text-[#415750] mb-1">
            {bn ? 'সর্বনিম্ন পরিমাণ (USD)' : 'Min Amount (USD)'}
          </label>
          <input
            type="number"
            min={0.5}
            step="0.5"
            value={channel.minAmount || ''}
            onChange={(e) =>
              onChange({ ...channel, minAmount: Number(e.target.value) || 0 })
            }
            onBlur={() =>
              onChange({ ...channel, minAmount: Math.max(0.5, Number(channel.minAmount) || 1) })
            }
            className="w-full min-h-[38px] rounded-xl bg-[#F3F7F5] px-3 text-xs font-bold tabular-nums"
          />
        </div>
        <div>
          <label className="block text-[11px] font-bold text-[#415750] mb-1">
            {bn ? 'উত্তোলন ফি (%)' : 'Withdraw Fee (%)'}
          </label>
          <input
            type="number"
            min={0}
            max={50}
            step="0.1"
            value={channel.feePercent || ''}
            onChange={(e) =>
              onChange({ ...channel, feePercent: Number(e.target.value) || 0 })
            }
            onBlur={() =>
              onChange({
                ...channel,
                feePercent: Math.min(50, Math.max(0, Number(channel.feePercent) || 0)),
              })
            }
            className="w-full min-h-[38px] rounded-xl bg-[#F3F7F5] px-3 text-xs font-bold tabular-nums"
          />
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-4 pt-1 text-xs font-semibold text-[#1F352E]">
        <label className="inline-flex items-center gap-1.5 cursor-pointer">
          <input
            type="checkbox"
            checked={channel.allowDeposit}
            onChange={(e) => onChange({ ...channel, allowDeposit: e.target.checked })}
            className="h-4 w-4 accent-[#0B6B53]"
          />
          <span>{bn ? 'জমা (Deposit)' : 'Deposit'}</span>
        </label>
        <label className="inline-flex items-center gap-1.5 cursor-pointer">
          <input
            type="checkbox"
            checked={channel.allowWithdraw}
            onChange={(e) => onChange({ ...channel, allowWithdraw: e.target.checked })}
            className="h-4 w-4 accent-[#0B6B53]"
          />
          <span>{bn ? 'উত্তোলন (Withdraw)' : 'Withdraw'}</span>
        </label>
        <label className="inline-flex items-center gap-1.5 cursor-pointer">
          <input
            type="checkbox"
            checked={channel.allowBuy}
            onChange={(e) => onChange({ ...channel, allowBuy: e.target.checked })}
            className="h-4 w-4 accent-[#0B6B53]"
          />
          <span>{bn ? 'USD কেনা নেটওয়ার্ক' : 'Buy USDT Network'}</span>
        </label>
      </div>
    </div>
  );
}
