import {
  INITIAL_CAMPAIGNS,
  INITIAL_CATEGORIES,
  INITIAL_TRANSACTIONS,
  INITIAL_USERS,
  PAYMENT_METHODS,
} from './mockData.js';
import { getDaysRemaining, maskDonorName, slugify } from '../assets/js/utils.js';

const STORAGE_KEY = 'berbagikita_state_v4';
const PENDING_TTL_MS = 24 * 60 * 60 * 1000;
const MIN_DONATION = 10000;
const MAX_DONATION = 1000000000;

function clone(obj) {
  return JSON.parse(JSON.stringify(obj));
}

/**
 * BR-04 & BR-11: pastikan setiap kampanye terikat ke akun Pengelola yang nyata.
 * Data seed lama memakai manager.id 1..6 padahal akun Pengelola demo hanya satu;
 * kampanye dengan manager.id yang bukan akun Pengelola dipetakan ke Pengelola utama.
 */
function normalizeStateOwnership(data) {
  if (!Array.isArray(data.users) || !Array.isArray(data.campaigns)) return data;
  const primaryManager = data.users.find((u) => u.role === 'pengelola');
  if (!primaryManager) return data;
  data.campaigns.forEach((campaign) => {
    if (!campaign.manager || typeof campaign.manager !== 'object') {
      campaign.manager = { id: primaryManager.id, user_id: primaryManager.id, name: 'Tim BerbagiKita' };
      return;
    }
    if (!campaign.manager.user_id) {
      const legacyId = Number(campaign.manager.id);
      const isManagerAccount = data.users.some(
        (u) => u.role === 'pengelola' && Number(u.id) === legacyId
      );
      campaign.manager.user_id = isManagerAccount ? legacyId : Number(primaryManager.id);
    }
  });
  return data;
}

function loadState() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (parsed && Array.isArray(parsed.campaigns) && Array.isArray(parsed.categories)) {
        if (!Array.isArray(parsed.activityLog)) parsed.activityLog = [];
        return normalizeStateOwnership(parsed);
      }
    }
  } catch {
    // Abaikan jika localStorage korup atau tidak tersedia
  }
  const initial = {
    users: clone(INITIAL_USERS),
    categories: clone(INITIAL_CATEGORIES),
    campaigns: clone(INITIAL_CAMPAIGNS),
    transactions: clone(INITIAL_TRANSACTIONS),
    activityLog: [],
    currentUserId: null,
  };
  normalizeStateOwnership(initial);
  saveState(initial);
  return initial;
}

function saveState(state) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Abaikan kuota storage
  }
}

let state = loadState();

export function resetDemoData() {
  state = {
    users: clone(INITIAL_USERS),
    categories: clone(INITIAL_CATEGORIES),
    campaigns: clone(INITIAL_CAMPAIGNS),
    transactions: clone(INITIAL_TRANSACTIONS),
    activityLog: [],
    currentUserId: state.currentUserId,
  };
  normalizeStateOwnership(state);
  saveState(state);
}

function logActivity(action, targetType = null, targetId = null) {
  if (!Array.isArray(state.activityLog)) state.activityLog = [];
  state.activityLog.unshift({
    id: `LOG-${Date.now()}-${state.activityLog.length + 1}`,
    user_id: state.currentUserId,
    action,
    target_type: targetType,
    target_id: targetId,
    created_at: new Date().toISOString(),
  });
}

export function getActivityLogs() {
  return Array.isArray(state.activityLog) ? [...state.activityLog] : [];
}

// ==========================================
// AUTHENTICATION SIMULATION
// ==========================================

export function getCurrentUser() {
  if (!state.currentUserId) return null;
  return state.users.find((u) => u.id === state.currentUserId) || null;
}

export function loginUser({ email, password }) {
  const normalized = String(email || '').trim().toLowerCase();
  const user = state.users.find(
    (u) => u.email.toLowerCase() === normalized && u.password === password
  );
  if (!user) {
    return { ok: false, message: 'Email atau kata sandi tidak sesuai. Silakan periksa kembali.' };
  }
  state.currentUserId = user.id;
  logActivity('login', 'user', user.id);
  saveState(state);
  return { ok: true, user };
}

export function quickLoginAs(role) {
  const user = state.users.find((u) => u.role === role);
  if (!user) return null;
  state.currentUserId = user.id;
  saveState(state);
  return user;
}

export function registerUser({ name, email, phone, password }) {
  const normalized = String(email || '').trim().toLowerCase();
  if (state.users.some((u) => u.email.toLowerCase() === normalized)) {
    return { ok: false, message: 'Email sudah terdaftar. Silakan masuk dengan akun Anda.' };
  }
  const nextId = state.users.reduce((max, u) => Math.max(max, u.id), 0) + 1;
  const newUser = {
    id: nextId,
    name: String(name).trim(),
    email: normalized,
    phone: String(phone).trim(),
    password,
    role: 'donatur',
  };
  state.users.push(newUser);
  state.currentUserId = newUser.id;
  logActivity('register', 'user', newUser.id);
  saveState(state);
  return { ok: true, user: newUser };
}

export function logoutUser() {
  if (state.currentUserId) logActivity('logout', 'user', state.currentUserId);
  state.currentUserId = null;
  saveState(state);
}

// ==========================================
// CATEGORIES
// ==========================================

export function getCategories() {
  return state.categories.map((cat) => ({
    ...cat,
    campaigns_count: state.campaigns.filter((c) => Number(c.category_id) === Number(cat.id)).length,
  }));
}

export function getCategoryById(id) {
  return state.categories.find((c) => Number(c.id) === Number(id)) || null;
}

export function createCategory({ name, description, icon = 'heart' }) {
  const user = getCurrentUser();
  if (!user || user.role !== 'pengelola') return null;
  const nextId = state.categories.reduce((max, c) => Math.max(max, c.id), 0) + 1;
  const item = {
    id: nextId,
    name: String(name).trim(),
    slug: slugify(name),
    description: String(description).trim(),
    icon,
  };
  state.categories.push(item);
  logActivity('category_create', 'category', item.id);
  saveState(state);
  return item;
}

export function updateCategory(id, { name, description, icon }) {
  const user = getCurrentUser();
  if (!user || user.role !== 'pengelola') return null;
  const idx = state.categories.findIndex((c) => Number(c.id) === Number(id));
  if (idx === -1) return null;
  state.categories[idx] = {
    ...state.categories[idx],
    name: String(name).trim(),
    slug: slugify(name),
    description: String(description).trim(),
    icon: icon || state.categories[idx].icon,
  };
  logActivity('category_update', 'category', id);
  saveState(state);
  return state.categories[idx];
}

export function deleteCategory(id) {
  const user = getCurrentUser();
  if (!user || user.role !== 'pengelola') {
    return { ok: false, message: 'Hanya Pengelola yang dapat menghapus kategori.' };
  }
  const used = state.campaigns.some((c) => Number(c.category_id) === Number(id));
  if (used) {
    return {
      ok: false,
      message: 'Kategori ini masih digunakan oleh kampanye aktif/terdaftar. Ubah kategori kampanye terlebih dahulu.',
    };
  }
  state.categories = state.categories.filter((c) => Number(c.id) !== Number(id));
  logActivity('category_delete', 'category', id);
  saveState(state);
  return { ok: true };
}

// ==========================================
// CAMPAIGNS
// ==========================================

function getCampaignManagerId(campaign) {
  return Number(campaign?.manager?.user_id ?? campaign?.manager?.id ?? 0);
}

export function isCampaignOwner(campaign, user = getCurrentUser()) {
  if (!campaign || !user || user.role !== 'pengelola') return false;
  return getCampaignManagerId(campaign) === Number(user.id);
}

let isRefreshingStatuses = false;

/** BR-10 & BR-14: kedaluwarsakan donasi pending dan selesaikan kampanye otomatis. */
function refreshStatuses() {
  if (isRefreshingStatuses) return;
  isRefreshingStatuses = true;
  let changed = false;
  const now = Date.now();

  state.transactions.forEach((trx) => {
    if (trx.status !== 'pending' || !trx.created_at) return;
    const created = new Date(trx.created_at).getTime();
    if (!Number.isNaN(created) && now - created > PENDING_TTL_MS) {
      trx.status = 'expired';
      trx.paid_at = null;
      if (!Array.isArray(trx.history)) trx.history = [];
      trx.history.push({
        status: 'expired',
        label: 'Batas waktu pembayaran berakhir (Kedaluwarsa)',
        time: new Date().toISOString(),
      });
      changed = true;
    }
  });

  state.campaigns.forEach((campaign) => {
    if (campaign.status !== 'active') return;
    const successSum = state.transactions
      .filter((t) => Number(t.campaign_id) === Number(campaign.id) && t.status === 'success')
      .reduce((sum, t) => sum + Number(t.amount || 0), 0);
    const total = Number(campaign.base_collected ?? campaign.total_collected ?? 0) + successSum;
    const target = Number(campaign.target_amount) || 0;
    const deadlinePassed = campaign.deadline ? getDaysRemaining(campaign.deadline) === 0 : false;
    if ((target > 0 && total >= target) || deadlinePassed) {
      campaign.status = 'closed';
      changed = true;
    }
  });

  if (changed) saveState(state);
  isRefreshingStatuses = false;
}

function enrichCampaign(c) {
  const category = getCategoryById(c.category_id);
  const successTrxs = state.transactions.filter(
    (t) => Number(t.campaign_id) === Number(c.id) && t.status === 'success'
  );
  const trxsSum = successTrxs.reduce((sum, t) => sum + Number(t.amount || 0), 0);
  const baseCollected = Number(c.base_collected ?? c.total_collected ?? 0);
  const totalCollected = baseCollected + trxsSum;
  const target = Number(c.target_amount) || 0;
  const deadlinePassed = c.deadline ? getDaysRemaining(c.deadline) === 0 : false;
  const effectiveStatus =
    c.status === 'active' && ((target > 0 && totalCollected >= target) || deadlinePassed)
      ? 'closed'
      : c.status;

  return {
    ...c,
    status: effectiveStatus,
    total_collected: totalCollected,
    donors_count: successTrxs.length,
    category: category ? { id: category.id, name: category.name, icon: category.icon } : { id: 0, name: 'Umum', icon: 'heart' },
  };
}

export function getCampaigns({ search = '', categoryId = '', status = '', sort = 'latest', managerId = null } = {}) {
  refreshStatuses();
  let list = state.campaigns.map(enrichCampaign);

  if (managerId !== null && managerId !== undefined && managerId !== '') {
    const uid = Number(managerId);
    list = list.filter((c) => getCampaignManagerId(c) === uid);
  }

  if (search) {
    const q = search.trim().toLowerCase();
    list = list.filter(
      (c) =>
        c.title.toLowerCase().includes(q) ||
        c.short_description?.toLowerCase().includes(q) ||
        c.description.toLowerCase().includes(q) ||
        c.manager?.name?.toLowerCase().includes(q)
    );
  }

  if (categoryId && categoryId !== 'all') {
    list = list.filter((c) => Number(c.category_id) === Number(categoryId));
  }

  if (status && status !== 'all') {
    list = list.filter((c) => c.status === status);
  }

  if (sort === 'most_funded') {
    list.sort((a, b) => Number(b.total_collected) - Number(a.total_collected));
  } else if (sort === 'ending_soon') {
    list.sort((a, b) => new Date(a.deadline).getTime() - new Date(b.deadline).getTime());
  } else {
    list.sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime());
  }

  return list;
}

export function getCampaignById(id) {
  refreshStatuses();
  const found = state.campaigns.find((c) => Number(c.id) === Number(id));
  return found ? enrichCampaign(found) : null;
}

export function createCampaign(payload) {
  const user = getCurrentUser();
  if (!user || user.role !== 'pengelola') return null;
  if (!getCategoryById(payload.category_id)) return null;
  const nextId = state.campaigns.reduce((max, c) => Math.max(max, c.id), 0) + 1;
  const newCampaign = {
    id: nextId,
    code: `CMP-${String(100 + nextId).padStart(4, '0')}`,
    title: String(payload.title).trim(),
    slug: slugify(payload.title),
    category_id: Number(payload.category_id),
    short_description: String(payload.description).trim().slice(0, 140),
    lead_quote: String(payload.description).trim().slice(0, 140),
    story_sections: [],
    gallery: [],
    faqs: [],
    description: String(payload.description).trim(),
    image_url: payload.image_url || '/assets/images/campaign-sosial.jpg',
    target_amount: Number(payload.target_amount),
    base_collected: 0,
    total_collected: 0,
    donors_count: 0,
    start_date: payload.start_date || new Date().toISOString().slice(0, 10),
    deadline: payload.deadline,
    status: payload.status || 'active',
    manager: {
      id: user.id,
      user_id: user.id,
      name: payload.manager_name || user.name || 'Tim BerbagiKita',
      verified: true,
      location: 'Indonesia',
      description: 'Penggalangan dana resmi terverifikasi oleh BerbagiKita.',
    },
    updates: [],
    created_at: new Date().toISOString(),
  };
  state.campaigns.unshift(newCampaign);
  logActivity('campaign_create', 'campaign', newCampaign.id);
  saveState(state);
  return enrichCampaign(newCampaign);
}

export function updateCampaign(id, payload) {
  const user = getCurrentUser();
  if (!user || user.role !== 'pengelola') return null;
  const idx = state.campaigns.findIndex((c) => Number(c.id) === Number(id));
  if (idx === -1) return null;
  const current = state.campaigns[idx];
  if (!isCampaignOwner(current, user)) return null;
  if (!getCategoryById(payload.category_id)) return null;
  state.campaigns[idx] = {
    ...current,
    title: String(payload.title).trim(),
    slug: slugify(payload.title),
    category_id: Number(payload.category_id),
    short_description: String(payload.description).trim().slice(0, 140),
    description: String(payload.description).trim(),
    image_url: payload.image_url || current.image_url,
    target_amount: Number(payload.target_amount),
    start_date: payload.start_date || current.start_date,
    deadline: payload.deadline || current.deadline,
    status: payload.status || current.status,
  };
  logActivity('campaign_update', 'campaign', id);
  saveState(state);
  return enrichCampaign(state.campaigns[idx]);
}

export function deleteCampaign(id) {
  const user = getCurrentUser();
  if (!user || user.role !== 'pengelola') {
    return { ok: false, message: 'Hanya Pengelola yang dapat menghapus kampanye.' };
  }
  const idx = state.campaigns.findIndex((c) => Number(c.id) === Number(id));
  if (idx === -1) return { ok: false, message: 'Kampanye tidak ditemukan.' };
  const target = state.campaigns[idx];
  if (!isCampaignOwner(target, user)) {
    return { ok: false, message: 'Kampanye ini bukan milik Anda.' };
  }
  const enriched = enrichCampaign(target);
  if (Number(enriched.total_collected) > 0) {
    return {
      ok: false,
      message: 'Kampanye yang sudah memiliki donasi berhasil hanya dapat ditutup, tidak dapat dihapus permanen.',
    };
  }
  state.campaigns = state.campaigns.filter((c) => Number(c.id) !== Number(id));
  logActivity('campaign_delete', 'campaign', id);
  saveState(state);
  return { ok: true };
}

// ==========================================
// TRANSACTIONS & DONATIONS
// ==========================================

function enrichTransaction(trx) {
  const campaign = getCampaignById(trx.campaign_id);
  return {
    ...trx,
    campaign: campaign
      ? { id: campaign.id, title: campaign.title, image_url: campaign.image_url, category: campaign.category }
      : { id: trx.campaign_id, title: 'Kampanye BerbagiKita', image_url: '/assets/images/campaign-sosial.jpg', category: { name: 'Sosial' } },
  };
}

export function getTransactions({ search = '', status = 'all', method = 'all', campaignId = 'all', dateFrom = '', dateTo = '', onlyMine = false } = {}) {
  refreshStatuses();
  const user = getCurrentUser();
  if (!user) return [];
  let list = state.transactions.map(enrichTransaction);

  if (user.role === 'donatur') {
    // BR-11: Donatur hanya dapat melihat transaksi miliknya sendiri.
    list = list.filter((t) => Number(t.user_id) === Number(user.id));
  } else if (user.role === 'pengelola') {
    // BR-11 / TC-03: Pengelola hanya melihat transaksi pada kampanye miliknya.
    const ownedCampaignIds = new Set(
      state.campaigns.filter((c) => isCampaignOwner(c, user)).map((c) => Number(c.id))
    );
    list = list.filter((t) => ownedCampaignIds.has(Number(t.campaign_id)));
  } else if (onlyMine) {
    return [];
  }

  if (search) {
    const q = search.trim().toLowerCase();
    list = list.filter(
      (t) =>
        t.id.toLowerCase().includes(q) ||
        t.donor_name.toLowerCase().includes(q) ||
        t.campaign.title.toLowerCase().includes(q)
    );
  }

  if (status && status !== 'all') {
    list = list.filter((t) => t.status === status);
  }

  if (method && method !== 'all') {
    list = list.filter((t) => t.payment_method === method);
  }

  if (campaignId && campaignId !== 'all') {
    list = list.filter((t) => Number(t.campaign_id) === Number(campaignId));
  }

  if (dateFrom) {
    list = list.filter((t) => t.created_at.slice(0, 10) >= dateFrom);
  }

  if (dateTo) {
    list = list.filter((t) => t.created_at.slice(0, 10) <= dateTo);
  }

  list.sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime());
  return list;
}

export function getCampaignDonors(campaignId) {
  refreshStatuses();
  return state.transactions
    .filter((t) => Number(t.campaign_id) === Number(campaignId) && t.status === 'success')
    .sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime())
    .map((t) => ({
      ...t,
      donor_name: t.is_anonymous ? 'Hamba Allah (Anonim)' : maskDonorName(t.donor_name),
      donor_email: '',
      donor_phone: '',
      display_name: t.is_anonymous ? 'Hamba Allah (Anonim)' : maskDonorName(t.donor_name),
    }));
}

export function getTransactionById(transactionId) {
  refreshStatuses();
  const found = state.transactions.find((t) => t.id === transactionId);
  if (!found) return null;
  const user = getCurrentUser();
  if (!user) return null;
  if (user.role === 'donatur' && Number(found.user_id) !== Number(user.id)) return null;
  if (user.role === 'pengelola') {
    const campaign = state.campaigns.find((c) => Number(c.id) === Number(found.campaign_id));
    if (!isCampaignOwner(campaign, user)) return null;
  }
  return enrichTransaction(found);
}

export function createDonationTransaction({
  campaign_id,
  donor_name,
  donor_email,
  donor_phone,
  amount,
  is_anonymous = false,
  message = '',
}) {
  refreshStatuses();
  const user = getCurrentUser();
  if (!user) {
    return { ok: false, message: 'Anda harus masuk sebagai Donatur untuk berdonasi.' };
  }
  if (user.role !== 'donatur') {
    return { ok: false, message: 'Akun Pengelola tidak dapat berdonasi. Hanya akun Donatur yang dapat mengisi formulir donasi.' };
  }
  const campaign = state.campaigns.find((c) => Number(c.id) === Number(campaign_id));
  if (!campaign) {
    return { ok: false, message: 'Kampanye tujuan donasi tidak ditemukan.' };
  }
  if (enrichCampaign(campaign).status !== 'active') {
    return { ok: false, message: 'Donasi hanya dapat dibuat pada kampanye yang sedang aktif.' };
  }
  const numericAmount = Number(amount);
  if (!Number.isFinite(numericAmount) || numericAmount < MIN_DONATION) {
    return { ok: false, message: 'Nominal minimal donasi adalah Rp10.000.' };
  }
  if (numericAmount > MAX_DONATION) {
    return { ok: false, message: 'Nominal maksimal donasi adalah Rp1.000.000.000.' };
  }

  const now = new Date();
  const datePart = now.toISOString().slice(0, 10).replace(/-/g, '');
  let id = '';
  do {
    const seq = String(state.transactions.length + 1).padStart(3, '0');
    const randomSuffix = String(Math.floor(10 + Math.random() * 89));
    id = `TRX-${datePart}-${seq}${randomSuffix}`;
  } while (state.transactions.some((t) => t.id === id));

  const defaultMethod = PAYMENT_METHODS[0];
  const trx = {
    id,
    campaign_id: Number(campaign_id),
    user_id: user.id,
    donor_name: String(donor_name).trim(),
    donor_email: String(donor_email).trim(),
    donor_phone: String(donor_phone).trim(),
    amount: numericAmount,
    is_anonymous: Boolean(is_anonymous),
    message: String(message || '').trim(),
    payment_method: defaultMethod.id,
    payment_account: `${defaultMethod.bankName} (${defaultMethod.accountNumber})`,
    status: 'pending',
    created_at: now.toISOString(),
    paid_at: null,
    history: [
      {
        status: 'pending',
        label: 'Transaksi dibuat, menunggu pembayaran donatur',
        time: now.toISOString(),
      },
    ],
  };
  state.transactions.unshift(trx);
  logActivity('donation_create', 'donation', id);
  saveState(state);
  return { ok: true, transaction: enrichTransaction(trx) };
}

export function updateTransactionMethod(transactionId, methodId) {
  refreshStatuses();
  const user = getCurrentUser();
  const idx = state.transactions.findIndex((t) => t.id === transactionId);
  if (idx === -1) return null;
  if (!user || user.role !== 'donatur') return null;
  const trx = state.transactions[idx];
  if (Number(trx.user_id) !== Number(user.id) || trx.status !== 'pending') return null;
  const methodObj = PAYMENT_METHODS.find((m) => m.id === methodId) || PAYMENT_METHODS[0];
  state.transactions[idx].payment_method = methodObj.id;
  state.transactions[idx].payment_account = `${methodObj.bankName} (${methodObj.accountNumber})`;
  saveState(state);
  return enrichTransaction(state.transactions[idx]);
}

export function completeTransactionPayment(transactionId, outcome = 'success', methodId = null) {
  refreshStatuses();
  const user = getCurrentUser();
  if (!user) {
    return { ok: false, message: 'Anda harus masuk sebagai Donatur untuk melakukan pembayaran simulasi.' };
  }
  if (user.role !== 'donatur') {
    return { ok: false, message: 'Hanya Donatur yang dapat melakukan pembayaran simulasi atau membatalkan donasi.' };
  }
  const idx = state.transactions.findIndex((t) => t.id === transactionId);
  if (idx === -1) return { ok: false, message: 'Transaksi tidak ditemukan.' };
  const trx = state.transactions[idx];
  if (Number(trx.user_id) !== Number(user.id)) {
    return { ok: false, message: 'Transaksi ini bukan milik akun Anda.' };
  }
  if (trx.status !== 'pending') {
    return {
      ok: false,
      message:
        trx.status === 'success'
          ? 'Donasi yang sudah berhasil tidak dapat diubah atau dihapus.'
          : 'Transaksi ini sudah tidak berstatus pending.',
    };
  }
  if (!['success', 'failed', 'expired'].includes(outcome)) {
    return { ok: false, message: 'Status pembayaran tidak valid.' };
  }

  if (methodId) {
    const methodObj = PAYMENT_METHODS.find((m) => m.id === methodId) || PAYMENT_METHODS[0];
    trx.payment_method = methodObj.id;
    trx.payment_account = `${methodObj.bankName} (${methodObj.accountNumber})`;
  }

  const nowIso = new Date().toISOString();
  trx.status = outcome;

  if (outcome === 'success') {
    trx.paid_at = nowIso;
    trx.history.push({
      status: 'success',
      label: `Pembayaran simulasi via ${trx.payment_method} berhasil diverifikasi`,
      time: nowIso,
    });
  } else if (outcome === 'failed') {
    trx.paid_at = null;
    trx.history.push({
      status: 'failed',
      label: 'Transaksi dibatalkan atau gagal diproses',
      time: nowIso,
    });
  } else if (outcome === 'expired') {
    trx.paid_at = null;
    trx.history.push({
      status: 'expired',
      label: 'Batas waktu pembayaran berakhir (Kedaluwarsa)',
      time: nowIso,
    });
  }

  logActivity(`donation_payment_${outcome}`, 'donation', transactionId);
  saveState(state);
  refreshStatuses();
  return { ok: true, transaction: enrichTransaction(trx) };
}

// ==========================================
// AGGREGATE METRICS & ANALYTICS
// ==========================================

function getScopedRawData(managerId = null) {
  refreshStatuses();
  const campaigns =
    managerId === null || managerId === undefined || managerId === ''
      ? state.campaigns
      : state.campaigns.filter((c) => getCampaignManagerId(c) === Number(managerId));
  const ids = new Set(campaigns.map((c) => Number(c.id)));
  const transactions =
    managerId === null || managerId === undefined || managerId === ''
      ? state.transactions
      : state.transactions.filter((t) => ids.has(Number(t.campaign_id)));
  return { campaigns, transactions };
}

export function getPlatformStats(managerId = null) {
  const { campaigns, transactions } = getScopedRawData(managerId);
  const enrichedCampaigns = campaigns.map(enrichCampaign);
  const totalCollected = enrichedCampaigns.reduce((sum, c) => sum + Number(c.total_collected || 0), 0);
  const totalDonors = enrichedCampaigns.reduce((sum, c) => sum + Number(c.donors_count || 0), 0);
  const activeCampaigns = enrichedCampaigns.filter((c) => c.status === 'active').length;
  const totalCampaigns = enrichedCampaigns.length;
  const totalTransactions = transactions.length;
  const successTransactions = transactions.filter((t) => t.status === 'success').length;
  const pendingTransactions = transactions.filter((t) => t.status === 'pending').length;
  const failedTransactions = transactions.filter((t) => t.status === 'failed').length;
  const expiredTransactions = transactions.filter((t) => t.status === 'expired').length;
  const beneficiaries = totalCampaigns * 420 + Math.floor(totalDonors * 18);

  return {
    totalCollected,
    totalDonors,
    activeCampaigns,
    totalCampaigns,
    totalTransactions,
    successTransactions,
    pendingTransactions,
    failedTransactions,
    expiredTransactions,
    beneficiaries,
  };
}

export function getMonthlyChartSeries(managerId = null) {
  const { transactions } = getScopedRawData(managerId);
  const successTransactions = transactions.filter((t) => t.status === 'success');
  const currentMonthSuccess = successTransactions.reduce((sum, t) => sum + Number(t.amount), 0);

  return [
    { label: 'Jul', amount: 42500000, count: 168 },
    { label: 'Agu', amount: 61800000, count: 245 },
    { label: 'Sep', amount: 74200000, count: 298 },
    { label: 'Okt', amount: 88900000, count: 356 },
    { label: 'Nov', amount: 115400000, count: 440 },
    { label: 'Des', amount: 94000000 + currentMonthSuccess, count: 380 + successTransactions.length },
  ];
}
