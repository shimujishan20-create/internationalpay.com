import {
  normalizePlatformConfig,
  type AdminAnalyticsSummary,
  type AdminMemberRecord,
  type AdminOrderRow,
  type AdminSupportThread,
  type AdminTransactionRow,
  type AdminVaultRecord,
  type AppNotification,
  type AuthUser,
  type BuyNetwork,
  type Language,
  type NotificationKind,
  type PaymentMethod,
  type PendingReview,
  type PlatformConfig,
  type PlatformPackage,
  type PlatformReward,
  type RewardClaimSummary,
  type SupportMessage,
  type TeamMember,
  type UsdtOffer,
  type UsdtOrder,
  type UserProfile,
  type WalletTransaction,
} from '../types';
import {
  ApiError,
  apiRequest,
  hydrateTimestamps,
  setMemoryAdminToken,
  setMemoryUserToken,
} from './apiClient';

// ---- Public Config ----
export interface PublicPlatformInfo {
  siteName: string;
  logoText: string;
  logoUrl: string;
  maintenanceMode: boolean;
  maintenanceMessage: string;
  supportUrl: string;
  officialTelegramHandle?: string;
  welcomeBonus: number;
  dailyCheckInBonus: number;
  registrationEnabled?: boolean;
  defaultLanguage?: Language;
}

export async function fetchPublicConfig(): Promise<PublicPlatformInfo> {
  return apiRequest<PublicPlatformInfo>('/api/public/config');
}

// ---- Auth ----
export interface AuthSessionResponse {
  token?: string;
  user: AuthUser;
  deliveryMode?: 'email' | 'preview';
  previewCode?: string;
}

export async function fetchCurrentUser(): Promise<AuthUser | null> {
  const data = await apiRequest<{ user: AuthUser | null }>('/api/auth/me');
  return data.user;
}

export async function registerWithEmail(
  email: string,
  password: string,
  referralCode: string,
  lang: Language
): Promise<AuthSessionResponse> {
  const data = await apiRequest<AuthSessionResponse>('/api/auth/register', {
    method: 'POST',
    body: { email, password, referralCode, lang },
  });
  if (data.token) setMemoryUserToken(data.token);
  return data;
}

export async function loginWithEmail(
  email: string,
  password: string
): Promise<AuthSessionResponse> {
  const data = await apiRequest<AuthSessionResponse>('/api/auth/login', {
    method: 'POST',
    body: { email, password },
  });
  if (data.token) setMemoryUserToken(data.token);
  return data;
}

export async function verifyEmailWithCode(code: string): Promise<{ verified: boolean; user: AuthUser }> {
  return apiRequest<{ verified: boolean; user: AuthUser }>('/api/auth/verify-email', {
    method: 'POST',
    body: { code },
  });
}

export async function resendVerificationCode(): Promise<{
  ok: boolean;
  deliveryMode: 'email' | 'preview';
  previewCode?: string;
}> {
  return apiRequest('/api/auth/resend-code', { method: 'POST' });
}

export async function requestPasswordReset(email: string): Promise<{
  ok: boolean;
  deliveryMode: 'email' | 'preview';
  previewCode?: string;
}> {
  return apiRequest('/api/auth/forgot-password', {
    method: 'POST',
    body: { email },
  });
}

export async function confirmPasswordReset(
  email: string,
  code: string,
  newPassword: string
): Promise<void> {
  await apiRequest('/api/auth/reset-password', {
    method: 'POST',
    body: { email, code, newPassword },
  });
}

export async function logoutUser(): Promise<void> {
  try {
    await apiRequest('/api/auth/logout', { method: 'POST' });
  } finally {
    setMemoryUserToken(null);
  }
}

// ---- User Bootstrap & Wallet ----
export interface UserBootstrapData {
  profile: UserProfile;
  platformConfig: PlatformConfig;
  packages: PlatformPackage[];
  transactions: WalletTransaction[];
  orders: UsdtOrder[];
  paymentMethods: PaymentMethod[];
  supportMessages: SupportMessage[];
  notifications: AppNotification[];
  rewards: PlatformReward[];
  rewardClaims: Record<string, RewardClaimSummary>;
  completedOrderCount: number;
  totalPlatformUsers: number;
  teamCount: number;
  teamMembers: TeamMember[];
}

export async function fetchUserBootstrap(): Promise<UserBootstrapData> {
  const raw = await apiRequest<{
    profile: Record<string, unknown>;
    platformConfig: Partial<PlatformConfig> & { updatedAtMs?: number | null };
    packages: Record<string, unknown>[];
    transactions: Record<string, unknown>[];
    orders: Record<string, unknown>[];
    paymentMethods: Record<string, unknown>[];
    supportMessages: Record<string, unknown>[];
    notifications: Record<string, unknown>[];
    rewards?: Record<string, unknown>[];
    rewardClaims?: Record<string, RewardClaimSummary>;
    completedOrderCount?: number;
    totalPlatformUsers?: number;
    teamCount: number;
    teamMembers: Record<string, unknown>[];
  }>('/api/bootstrap');

  return {
    profile: hydrateTimestamps(raw.profile) as unknown as UserProfile,
    platformConfig: normalizePlatformConfig(
      hydrateTimestamps(raw.platformConfig as Record<string, unknown>) as Partial<PlatformConfig>
    ),
    packages: raw.packages.map((r) => hydrateTimestamps(r) as unknown as PlatformPackage),
    transactions: raw.transactions.map((r) => hydrateTimestamps(r) as unknown as WalletTransaction),
    orders: raw.orders.map((r) => hydrateTimestamps(r) as unknown as UsdtOrder),
    paymentMethods: raw.paymentMethods.map((r) => hydrateTimestamps(r) as unknown as PaymentMethod),
    supportMessages: raw.supportMessages.map(
      (r) => hydrateTimestamps(r) as unknown as SupportMessage
    ),
    notifications: raw.notifications.map((r) => hydrateTimestamps(r) as unknown as AppNotification),
    rewards: (raw.rewards ?? []).map((r) => hydrateTimestamps(r) as unknown as PlatformReward),
    rewardClaims: raw.rewardClaims ?? {},
    completedOrderCount: Number(raw.completedOrderCount ?? 0),
    totalPlatformUsers: Number(raw.totalPlatformUsers ?? 0),
    teamCount: raw.teamCount,
    teamMembers: (raw.teamMembers ?? []).map((r) => hydrateTimestamps(r) as unknown as TeamMember),
  };
}

export async function updateUserPreferences(
  updates: Partial<{ language: Language; displayName: string }>
): Promise<void> {
  await apiRequest('/api/user/preferences', {
    method: 'PATCH',
    body: updates,
  });
}

export async function claimDailyCheckIn(lang: Language): Promise<void> {
  await apiRequest('/api/user/daily-checkin', {
    method: 'POST',
    body: { lang },
  });
}

export async function createDepositRequest(
  amount: number,
  method: string,
  senderAccount: string,
  reference: string,
  lang: Language
): Promise<void> {
  await apiRequest('/api/deposits', {
    method: 'POST',
    body: { amount, method, senderAccount, reference, lang },
  });
}

export async function cancelPendingDeposit(txId: string): Promise<void> {
  await apiRequest(`/api/deposits/${encodeURIComponent(txId)}/cancel`, { method: 'POST' });
}

export async function createWithdrawRequest(
  amount: number,
  method: string,
  destination: string,
  lang: Language
): Promise<void> {
  await apiRequest('/api/withdrawals', {
    method: 'POST',
    body: { amount, method, destination, lang },
  });
}

export async function cancelPendingWithdraw(txId: string): Promise<void> {
  await apiRequest(`/api/withdrawals/${encodeURIComponent(txId)}/cancel`, { method: 'POST' });
}

export async function openUsdtBuyOrder(
  offer: UsdtOffer,
  network: BuyNetwork,
  lang: Language
): Promise<UsdtOrder> {
  const data = await apiRequest<{ order: Record<string, unknown> }>('/api/orders', {
    method: 'POST',
    body: { offerId: offer.id, network, lang },
  });
  return hydrateTimestamps(data.order) as unknown as UsdtOrder;
}

export async function purchasePlanWithBalance(
  offerId: string,
  lang: Language
): Promise<{ ok: boolean; order: UsdtOrder; newBalance: number; notificationId: string }> {
  const data = await apiRequest<{
    ok: boolean;
    order: Record<string, unknown>;
    newBalance: number;
    notificationId: string;
  }>('/api/orders/purchase', {
    method: 'POST',
    body: { offerId, lang },
  });
  return {
    ok: Boolean(data.ok),
    order: hydrateTimestamps(data.order) as unknown as UsdtOrder,
    newBalance: Number(data.newBalance ?? 0),
    notificationId: String(data.notificationId ?? ''),
  };
}

export async function submitBuyOrderProof(
  orderId: string,
  network: BuyNetwork,
  senderAccount: string,
  txHash: string
): Promise<void> {
  await apiRequest(`/api/orders/${encodeURIComponent(orderId)}/proof`, {
    method: 'POST',
    body: { network, senderAccount, txHash },
  });
}

export async function cancelUnpaidBuyOrder(orderId: string): Promise<void> {
  await apiRequest(`/api/orders/${encodeURIComponent(orderId)}/cancel`, { method: 'POST' });
}

export async function addPaymentMethod(input: {
  provider: string;
  label: string;
  accountNumber: string;
  accountHolder: string;
}): Promise<void> {
  await apiRequest('/api/payment-methods', {
    method: 'POST',
    body: input,
  });
}

export async function setDefaultPaymentMethod(methodId: string): Promise<void> {
  await apiRequest(`/api/payment-methods/${encodeURIComponent(methodId)}/default`, {
    method: 'PATCH',
  });
}

export async function removePaymentMethod(methodId: string): Promise<void> {
  await apiRequest(`/api/payment-methods/${encodeURIComponent(methodId)}`, {
    method: 'DELETE',
  });
}

export async function sendSupportMessage(text: string, autoReply: string): Promise<void> {
  await apiRequest('/api/support', {
    method: 'POST',
    body: { text, autoReply },
  });
}

export async function claimReward(
  rewardId: string,
  lang: Language
): Promise<{ ok: boolean; amount: number }> {
  return apiRequest(`/api/rewards/${encodeURIComponent(rewardId)}/claim`, {
    method: 'POST',
    body: { lang },
  });
}

// ---- Admin Auth & Management (/admin) ----
export interface AdminAuthStatus {
  needsSetup: boolean;
  authenticated: boolean;
  envManaged: boolean;
  actorLabel: string;
  vault: AdminVaultRecord | null;
}

export async function fetchAdminAuthStatus(): Promise<AdminAuthStatus> {
  const raw = await apiRequest<{
    needsSetup: boolean;
    authenticated: boolean;
    envManaged: boolean;
    actorLabel: string;
    vault: Record<string, unknown> | null;
  }>('/api/admin/auth/status', { admin: true });

  return {
    ...raw,
    vault: raw.vault ? (hydrateTimestamps(raw.vault) as unknown as AdminVaultRecord) : null,
  };
}

export async function adminSetupVault(username: string, password: string): Promise<void> {
  const data = await apiRequest<{ ok: boolean; token?: string }>('/api/admin/auth/setup', {
    method: 'POST',
    body: { username, password },
    admin: true,
  });
  if (data.token) setMemoryAdminToken(data.token);
}

export async function adminLoginVault(username: string, password: string): Promise<boolean> {
  try {
    const data = await apiRequest<{ ok: boolean; token?: string }>('/api/admin/auth/login', {
      method: 'POST',
      body: { username, password },
      admin: true,
    });
    if (data.token) setMemoryAdminToken(data.token);
    return Boolean(data.ok);
  } catch (err) {
    if (err instanceof ApiError && err.status === 401) {
      return false;
    }
    throw err;
  }
}

export async function adminLogoutVault(): Promise<void> {
  try {
    await apiRequest('/api/admin/auth/logout', { method: 'POST', admin: true });
  } finally {
    setMemoryAdminToken(null);
  }
}

export async function adminChangeVaultCredentials(
  currentPassword: string,
  newUsername: string,
  newPassword: string
): Promise<boolean> {
  try {
    await apiRequest('/api/admin/auth/change-credentials', {
      method: 'POST',
      body: { currentPassword, newUsername, newPassword },
      admin: true,
    });
    return true;
  } catch (err) {
    if (err instanceof ApiError && err.code === 'INVALID_CURRENT_PASSWORD') {
      return false;
    }
    throw err;
  }
}

export async function adminChangePrimaryEmail(
  newEmail: string,
  currentPassword: string
): Promise<{ ok: boolean; primaryAdminEmail?: string }> {
  try {
    const data = await apiRequest<{ ok: boolean; primaryAdminEmail?: string }>(
      '/api/admin/auth/change-email',
      {
        method: 'POST',
        body: { newEmail, currentPassword },
        admin: true,
      }
    );
    return { ok: Boolean(data.ok), primaryAdminEmail: data.primaryAdminEmail };
  } catch (err) {
    if (err instanceof ApiError && err.code === 'INVALID_CURRENT_PASSWORD') {
      return { ok: false };
    }
    throw err;
  }
}

export interface AdminBootstrapData {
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
}

export async function fetchAdminBootstrap(): Promise<AdminBootstrapData> {
  const raw = await apiRequest<{
    currentUid: string;
    adminEmail: string;
    primaryAdminEmail?: string;
    adminVault: Record<string, unknown> | null;
    adminMembers: Record<string, unknown>[];
    reviews: Record<string, unknown>[];
    users: Record<string, unknown>[];
    packages: Record<string, unknown>[];
    rewards?: Record<string, unknown>[];
    notifications: Record<string, unknown>[];
    supportThreads?: Array<Record<string, unknown> & { messages?: Record<string, unknown>[] }>;
    transactions?: Record<string, unknown>[];
    orders?: Record<string, unknown>[];
    analytics?: Partial<AdminAnalyticsSummary>;
    config: Partial<PlatformConfig> & { updatedAtMs?: number | null };
  }>('/api/admin/bootstrap', { admin: true });

  const reviews = raw.reviews.map((r) => hydrateTimestamps(r) as unknown as PendingReview);
  const users = raw.users.map((r) => hydrateTimestamps(r) as unknown as UserProfile);
  const supportThreads = (raw.supportThreads ?? []).map((thread) => {
    const hydrated = hydrateTimestamps(thread) as unknown as AdminSupportThread;
    return {
      ...hydrated,
      messages: (thread.messages ?? []).map(
        (m) => hydrateTimestamps(m) as unknown as SupportMessage
      ),
    };
  });

  return {
    currentUid: raw.currentUid,
    adminEmail: raw.adminEmail,
    primaryAdminEmail: raw.primaryAdminEmail || '',
    adminVault: raw.adminVault
      ? (hydrateTimestamps(raw.adminVault) as unknown as AdminVaultRecord)
      : null,
    adminMembers: raw.adminMembers.map(
      (r) => hydrateTimestamps(r) as unknown as AdminMemberRecord
    ),
    reviews,
    users,
    packages: raw.packages.map((r) => hydrateTimestamps(r) as unknown as PlatformPackage),
    rewards: (raw.rewards ?? []).map((r) => hydrateTimestamps(r) as unknown as PlatformReward),
    notifications: raw.notifications.map((r) => hydrateTimestamps(r) as unknown as AppNotification),
    supportThreads,
    transactions: (raw.transactions ?? []).map(
      (r) => hydrateTimestamps(r) as unknown as AdminTransactionRow
    ),
    orders: (raw.orders ?? []).map((r) => hydrateTimestamps(r) as unknown as AdminOrderRow),
    analytics: {
      totalUsers: raw.analytics?.totalUsers ?? users.length,
      verifiedUsers: raw.analytics?.verifiedUsers ?? 0,
      suspendedUsers: raw.analytics?.suspendedUsers ?? 0,
      totalUserBalance: raw.analytics?.totalUserBalance ?? 0,
      totalDepositApproved: raw.analytics?.totalDepositApproved ?? 0,
      totalWithdrawApproved: raw.analytics?.totalWithdrawApproved ?? 0,
      totalOrdersVolume: raw.analytics?.totalOrdersVolume ?? 0,
      totalOrdersProfit: raw.analytics?.totalOrdersProfit ?? 0,
      totalReferralPaid: raw.analytics?.totalReferralPaid ?? 0,
      todayDepositApproved: raw.analytics?.todayDepositApproved ?? 0,
      todayWithdrawApproved: raw.analytics?.todayWithdrawApproved ?? 0,
      todayOrdersCount: raw.analytics?.todayOrdersCount ?? 0,
      openSupportThreads:
        raw.analytics?.openSupportThreads ?? supportThreads.filter((t) => t.needsReply).length,
      pendingReviewsCount:
        raw.analytics?.pendingReviewsCount ?? reviews.filter((r) => r.status === 'pending').length,
    },
    config: normalizePlatformConfig(
      hydrateTimestamps(raw.config as Record<string, unknown>) as Partial<PlatformConfig>
    ),
  };
}

export async function adminResolveReview(
  reviewId: string,
  decision: 'approved' | 'rejected',
  adminNote: string
): Promise<void> {
  await apiRequest(`/api/admin/reviews/${encodeURIComponent(reviewId)}/resolve`, {
    method: 'POST',
    body: { decision, adminNote },
    admin: true,
  });
}

export async function adminAdjustUserBalance(
  targetUid: string,
  direction: 'credit' | 'debit',
  amount: number,
  reason: string
): Promise<void> {
  await apiRequest(`/api/admin/users/${encodeURIComponent(targetUid)}/balance`, {
    method: 'POST',
    body: { direction, amount, reason },
    admin: true,
  });
}

export async function adminSetUserStatus(
  targetUid: string,
  status: 'active' | 'suspended'
): Promise<void> {
  await apiRequest(`/api/admin/users/${encodeURIComponent(targetUid)}/status`, {
    method: 'PATCH',
    body: { status },
    admin: true,
  });
}

export async function adminVerifyUserEmail(targetUid: string): Promise<void> {
  await apiRequest(`/api/admin/users/${encodeURIComponent(targetUid)}/verify-email`, {
    method: 'POST',
    admin: true,
  });
}

export async function adminSavePackage(pkg: Omit<PlatformPackage, 'updatedAt'>): Promise<void> {
  await apiRequest('/api/admin/packages', {
    method: 'POST',
    body: pkg,
    admin: true,
  });
}

export async function adminDeletePackage(pkgId: string): Promise<void> {
  await apiRequest(`/api/admin/packages/${encodeURIComponent(pkgId)}`, {
    method: 'DELETE',
    admin: true,
  });
}

export async function adminSeedDefaultPackages(): Promise<void> {
  await apiRequest('/api/admin/packages/seed', {
    method: 'POST',
    admin: true,
  });
}

export async function adminSaveReward(
  reward: Omit<PlatformReward, 'createdAt' | 'updatedAt'>
): Promise<void> {
  await apiRequest('/api/admin/rewards', {
    method: 'POST',
    body: reward,
    admin: true,
  });
}

export async function adminDeleteReward(rewardId: string): Promise<void> {
  await apiRequest(`/api/admin/rewards/${encodeURIComponent(rewardId)}`, {
    method: 'DELETE',
    admin: true,
  });
}

export async function savePlatformConfig(
  next: Omit<PlatformConfig, 'updatedAt'> & { updatedAt?: PlatformConfig['updatedAt'] }
): Promise<void> {
  await apiRequest('/api/admin/config', {
    method: 'PUT',
    body: next,
    admin: true,
  });
}

export async function adminSendNotification(input: {
  targetUserId: string;
  title: string;
  body: string;
  kind: NotificationKind;
}): Promise<void> {
  await apiRequest('/api/admin/notifications', {
    method: 'POST',
    body: input,
    admin: true,
  });
}

export async function adminDeleteNotification(notifId: string): Promise<void> {
  await apiRequest(`/api/admin/notifications/${encodeURIComponent(notifId)}`, {
    method: 'DELETE',
    admin: true,
  });
}

export async function adminGrantAccess(targetUid: string): Promise<void> {
  await apiRequest('/api/admin/members', {
    method: 'POST',
    body: { uid: targetUid },
    admin: true,
  });
}

export async function adminRevokeAccess(targetUid: string): Promise<void> {
  await apiRequest(`/api/admin/members/${encodeURIComponent(targetUid)}`, {
    method: 'DELETE',
    admin: true,
  });
}

export async function adminUpdateUser(
  targetUid: string,
  input: { displayName?: string; usdtRate?: number; usdtBonusRate?: number }
): Promise<void> {
  await apiRequest(`/api/admin/users/${encodeURIComponent(targetUid)}/update`, {
    method: 'PATCH',
    body: input,
    admin: true,
  });
}

export async function adminReplySupport(targetUid: string, text: string): Promise<void> {
  await apiRequest(`/api/admin/support/${encodeURIComponent(targetUid)}/reply`, {
    method: 'POST',
    body: { text },
    admin: true,
  });
}

export async function adminDeleteSupportThread(targetUid: string): Promise<void> {
  await apiRequest(`/api/admin/support/${encodeURIComponent(targetUid)}`, {
    method: 'DELETE',
    admin: true,
  });
}
