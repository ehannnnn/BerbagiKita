/**
 * Lapisan data BerbagiKita — terhubung ke API Laravel (/api).
 *
 * Nama fungsi dipertahankan dari versi mock sebelumnya, tetapi semua fungsi
 * yang menyentuh server kini ASYNC (kecuali getCurrentUser dan isCampaignOwner).
 * Modul ini juga menerjemahkan bentuk data API -> bentuk yang dipakai UI:
 *   - status kampanye : aktif -> 'active', selesai/ditutup -> 'closed', draft -> 'draft'
 *   - id donasi di UI : kode referensi pembayaran (mis. BK-261216-AB12CD34)
 *   - metode bayar    : transfer_bank/ewallet/qris <-> 'Transfer Bank'/'E-Wallet'/'QRIS'
 */
import { apiFetch, ApiError, clearToken, getToken, setToken } from '../assets/js/api.js';
import { slugify } from '../assets/js/utils.js';
import { PAYMENT_METHODS } from './paymentMethods.js';

const USER_KEY = 'berbagikita_user';
const DEFAULT_IMAGE = '/assets/images/campaign-sosial.jpg';
const CACHE_TTL_MS = 60 * 1000;
const MAX_PAGES = 40; // pengaman: 40 halaman x 50 baris

// ==========================================
// SESI PENGGUNA
// ==========================================

function readCachedUser() {
  try {
    const raw = localStorage.getItem(USER_KEY);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

let currentUser = getToken() ? readCachedUser() : null;

function normalizeUser(u) {
  if (!u) return null;
  return { id: u.id, name: u.name, email: u.email, role: u.role };
}

function setCurrentUser(user) {
  currentUser = normalizeUser(user);
  try {
    if (currentUser) localStorage.setItem(USER_KEY, JSON.stringify(currentUser));
    else localStorage.removeItem(USER_KEY);
  } catch {
    // abaikan
  }
}

/** Hapus sesi lokal (token + pengguna + cache). Dipakai saat logout / 401. */
export function clearSession() {
  clearToken();
  setCurrentUser(null);
  invalidateCache();
}

export function getCurrentUser() {
  return currentUser;
}

/** Dipanggil sekali saat aplikasi dimulai: validasi token ke /api/me. */
export async function initAuth() {
  if (!getToken()) {
    setCurrentUser(null);
    return;
  }
  try {
    const res = await apiFetch('/me');
    setCurrentUser(res.user);
  } catch (error) {
    if (error.status === 401) clearSession();
    // Kegagalan jaringan: pertahankan pengguna dari cache agar UI tetap tampil.
  }
}

function fail(error) {
  if (error instanceof ApiError) {
    return { ok: false, message: error.message, fieldErrors: error.fieldErrors || {}, status: error.status };
  }
  throw error;
}

export async function loginUser({ email, password }) {
  try {
    const res = await apiFetch('/login', { method: 'POST', json: { email: String(email || '').trim(), password } });
    setToken(res.token);
    setCurrentUser(res.user);
    invalidateCache();
    return { ok: true, user: currentUser };
  } catch (error) {
    return fail(error);
  }
}

export async function registerUser({ name, email, password }) {
  try {
    const res = await apiFetch('/register', {
      method: 'POST',
      json: {
        name: String(name || '').trim(),
        email: String(email || '').trim(),
        password,
        password_confirmation: password,
      },
    });
    setToken(res.token);
    setCurrentUser(res.user);
    invalidateCache();
    return { ok: true, user: currentUser };
  } catch (error) {
    return fail(error);
  }
}

export async function logoutUser() {
  try {
    if (getToken()) await apiFetch('/logout', { method: 'POST' });
  } catch {
    // Token mungkin sudah tidak valid di server; sesi lokal tetap dibersihkan.
  }
  clearSession();
}

// ==========================================
// UTILITAS: CACHE & PAGINASI
// ==========================================

const cache = new Map();

function cached(key, loader) {
  const hit = cache.get(key);

  if (hit && Date.now() - hit.at < CACHE_TTL_MS) {
    return hit.promise;
  }

  if (hit) {
    cache.delete(key);
  }

  const promise = loader().catch((error) => {
    cache.delete(key);
    throw error;
  });
  
  cache.set(key, { at: Date.now(), promise });
  return promise;
}

export function invalidateCache() {
  cache.clear();
}

/** Ambil semua halaman dari endpoint berpaginasi Laravel. */
async function fetchAll(path, params = {}) {
  const items = [];
  let page = 1;
  let lastPage = 1;
  do {
    const qs = new URLSearchParams({ ...params, per_page: '50', page: String(page) });
    const res = await apiFetch(`${path}?${qs}`);
    items.push(...(res.data || []));
    lastPage = res.meta?.last_page || 1;
    page += 1;
  } while (page <= lastPage && page <= MAX_PAGES);
  return items;
}

// ==========================================
// MAPPER: API -> bentuk UI
// ==========================================

function normalizeImageUrl(url) {
  if (!url) return DEFAULT_IMAGE;
  // Jadikan relatif (/storage/...) agar tetap benar di domain/port mana pun.
  const idx = String(url).indexOf('/storage/');
  return idx >= 0 ? String(url).slice(idx) : url;
}

function iconForCategory(name) {
  const n = String(name || '').toLowerCase();
  if (n.includes('pendidikan')) return 'book';
  if (n.includes('kesehatan')) return 'medical';
  if (n.includes('bencana')) return 'disaster';
  if (n.includes('lingkungan')) return 'leaf';
  if (n.includes('sosial') || n.includes('kemanusiaan')) return 'social';
  return 'heart';
}

const CAMPAIGN_STATUS_FROM_API = { draft: 'draft', aktif: 'active', selesai: 'closed', ditutup: 'closed' };

function mapCategory(c) {
  return {
    id: c.id,
    name: c.name,
    slug: slugify(c.name),
    description: c.description || '',
    icon: iconForCategory(c.name),
    campaigns_count: Number(c.campaigns_count || 0),
  };
}

function mapCampaign(c) {
  const description = c.description || '';
  const category = c.category
    ? { id: c.category.id, name: c.category.name, icon: iconForCategory(c.category.name) }
    : { id: 0, name: 'Umum', icon: 'heart' };
  const updates = Array.isArray(c.updates) ? c.updates : [];

  return {
    id: c.id,
    code: `CMP-${String(c.id).padStart(4, '0')}`,
    title: c.title,
    slug: c.slug,
    category_id: category.id,
    category,
    description,
    short_description: description.replace(/\s+/g, ' ').trim().slice(0, 140),
    lead_quote: '',
    story_sections: [],
    gallery: [],
    faqs: [],
    image_url: normalizeImageUrl(c.image_url),
    has_image: Boolean(c.image_url),
    target_amount: Number(c.target_amount) || 0,
    total_collected: Number(c.total_collected) || 0,
    donors_count: Number(c.donors_count) || 0,
    progress_percent: Number(c.progress_percent) || 0,
    deadline: c.deadline,
    start_date: String(c.created_at || '').slice(0, 10),
    status: CAMPAIGN_STATUS_FROM_API[c.status] || c.status,
    api_status: c.status,
    manager: c.manager
      ? {
          id: c.manager.id,
          user_id: c.manager.id,
          name: c.manager.name,
          verified: true, // akun Pengelola disiapkan administrator (BR-03)
          location: '',
          description: '',
        }
      : null,
    updates: updates.map((u, idx) => ({
      id: u.id,
      stage: `Kabar #${updates.length - idx}`,
      title: u.title,
      content: u.content,
      created_at: u.created_at,
    })),
    created_at: c.created_at,
  };
}

const METHOD_FROM_API = Object.fromEntries(PAYMENT_METHODS.map((m) => [m.apiValue, m.id]));
const METHOD_TO_API = Object.fromEntries(PAYMENT_METHODS.map((m) => [m.id, m.apiValue]));

// Kode referensi (dipakai UI sebagai id) -> id numerik di database
const referenceToDbId = new Map();

function buildHistory(d, methodId) {
  const history = [
    { status: 'pending', label: 'Transaksi dibuat, menunggu pembayaran donatur', time: d.created_at },
  ];
  if (d.status === 'success') {
    history.push({
      status: 'success',
      label: `Pembayaran simulasi via ${methodId} berhasil diverifikasi`,
      time: d.payment?.paid_at || d.updated_at,
    });
  } else if (d.status === 'failed') {
    history.push({ status: 'failed', label: 'Transaksi dibatalkan atau gagal diproses', time: d.updated_at });
  } else if (d.status === 'expired') {
    history.push({ status: 'expired', label: 'Batas waktu pembayaran berakhir (Kedaluwarsa)', time: d.updated_at });
  }
  return history;
}

function mapDonation(d) {
  const reference = d.payment?.reference_code || `DON-${d.id}`;
  referenceToDbId.set(reference, d.id);

  const methodId = METHOD_FROM_API[d.payment?.method] || d.payment?.method || 'QRIS';
  const method = PAYMENT_METHODS.find((m) => m.id === methodId);

  return {
    id: reference,
    db_id: d.id,
    campaign_id: d.campaign?.id ?? null,
    donor_name: d.donor?.name || 'Donatur',
    amount: Number(d.amount) || 0,
    is_anonymous: Boolean(d.is_anonymous),
    message: d.message || '',
    payment_method: methodId,
    payment_account: method ? `${method.bankName} (${method.accountNumber})` : '',
    status: d.status,
    created_at: d.created_at,
    paid_at: d.payment?.paid_at || null,
    expires_at: d.expires_at || null,
    history: buildHistory(d, methodId),
    campaign: {
      id: d.campaign?.id ?? null,
      code: d.campaign?.id ? `CMP-${String(d.campaign.id).padStart(4, '0')}` : '',
      title: d.campaign?.title || 'Kampanye BerbagiKita',
      image_url: normalizeImageUrl(d.campaign?.image_url),
      category: d.campaign?.category
        ? { id: d.campaign.category.id, name: d.campaign.category.name }
        : { name: 'Sosial' },
    },
  };
}

// ==========================================
// KATEGORI
// ==========================================

export async function getCategories() {
  const raw = await cached('categories', async () => (await apiFetch('/categories')).data || []);
  return raw.map(mapCategory);
}

export async function getCategoryById(id) {
  const list = await getCategories();
  return list.find((c) => Number(c.id) === Number(id)) || null;
}

export async function createCategory({ name, description }) {
  try {
    const res = await apiFetch('/categories', {
      method: 'POST',
      json: { name: String(name).trim(), description: String(description || '').trim() },
    });
    invalidateCache();
    return { ok: true, item: mapCategory(res.data) };
  } catch (error) {
    return fail(error);
  }
}

export async function updateCategory(id, { name, description }) {
  try {
    const res = await apiFetch(`/categories/${id}`, {
      method: 'PUT',
      json: { name: String(name).trim(), description: String(description || '').trim() },
    });
    invalidateCache();
    return { ok: true, item: mapCategory(res.data) };
  } catch (error) {
    return fail(error);
  }
}

export async function deleteCategory(id) {
  try {
    await apiFetch(`/categories/${id}`, { method: 'DELETE' });
    invalidateCache();
    return { ok: true };
  } catch (error) {
    return fail(error);
  }
}

// ==========================================
// KAMPANYE
// ==========================================

export function isCampaignOwner(campaign, user = getCurrentUser()) {
  if (!campaign || !user || user.role !== 'pengelola') return false;
  return Number(campaign.manager?.user_id ?? campaign.manager?.id ?? 0) === Number(user.id);
}

function canUseOwnList(managerId) {
  const user = getCurrentUser();
  return (
    managerId !== null &&
    managerId !== undefined &&
    managerId !== '' &&
    user?.role === 'pengelola' &&
    Number(managerId) === Number(user.id)
  );
}

/**
 * Daftar kampanye.
 *  - tanpa managerId : kampanye publik (aktif + selesai)
 *  - dengan managerId: seluruh kampanye milik Pengelola yang login (termasuk draf & ditutup)
 * Penyaringan/pengurutan dilakukan di klien dari satu kali pengambilan data.
 */
export async function getCampaigns({ search = '', categoryId = '', status = '', sort = 'latest', managerId = null } = {}) {
  const raw = canUseOwnList(managerId)
    ? await cached('campaigns:mine', () => fetchAll('/my-campaigns'))
    : await cached('campaigns:public', () => fetchAll('/campaigns'));

  let list = raw.map(mapCampaign);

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

/**
 * Mengambil kampanye berdasarkan halaman.
 * Pagination, pencarian, filter, dan sorting dilakukan backend.
 */
export async function getCampaignPage({
    search = '',
    categoryId = 'all',
    sort = 'latest',
    page = 1,
    perPage = 6,
  } = {}) {
    const params = new URLSearchParams({
      page: String(page),
      per_page: String(perPage),
      sort,
    });

    if (search.trim()) {
      params.set('search', search.trim());
    }

    if (categoryId && categoryId !== 'all') {
      params.set('category_id', String(categoryId));
    }

    const res = await apiFetch(`/campaigns?${params}`);

    return {
      data: (res.data || []).map(mapCampaign),
      currentPage: res.meta?.current_page || 1,
      lastPage: res.meta?.last_page || 1,
      total: res.meta?.total || 0,
    };
}


export async function getCampaignById(id) {
  try {
    const res = await apiFetch(`/campaigns/${encodeURIComponent(id)}`);
    return mapCampaign(res.data);
  } catch (error) {
    if (error instanceof ApiError && [403, 404].includes(error.status)) return null;
    throw error;
  }
}

export async function getCampaignDonors(campaignId) {
  try {
    const res = await apiFetch(`/campaigns/${encodeURIComponent(campaignId)}/donors`);
    return (res.data || []).map((d) => ({
      id: d.id,
      donor_name: d.display_name,
      display_name: d.display_name,
      amount: Number(d.amount) || 0,
      message: d.message || '',
      paid_at: d.paid_at,
      created_at: d.created_at,
    }));
  } catch (error) {
    if (error instanceof ApiError && [403, 404].includes(error.status)) return [];
    throw error;
  }
}

function campaignFormData(payload, { withImage }) {
  const fd = new FormData();
  fd.append('category_id', String(payload.category_id));
  fd.append('title', String(payload.title).trim());
  fd.append('description', String(payload.description).trim());
  fd.append('target_amount', String(payload.target_amount));
  fd.append('deadline', String(payload.deadline));
  if (withImage && payload.imageFile) fd.append('image', payload.imageFile);
  return fd;
}

async function applyStatusTransition(campaignId, currentApiStatus, desiredUiStatus) {
  if (desiredUiStatus === 'active' && currentApiStatus === 'draft') {
    return (await apiFetch(`/campaigns/${campaignId}/activate`, { method: 'POST' })).data;
  }
  if (desiredUiStatus === 'closed' && ['draft', 'aktif'].includes(currentApiStatus)) {
    return (await apiFetch(`/campaigns/${campaignId}/close`, { method: 'POST' })).data;
  }
  return null;
}

/** payload: { title, category_id, description, target_amount, deadline, status, imageFile? } */
export async function createCampaign(payload) {
  try {
    const res = await apiFetch('/campaigns', { method: 'POST', body: campaignFormData(payload, { withImage: true }) });
    let campaign = res.data;
    const transitioned = await applyStatusTransition(campaign.id, campaign.status, payload.status);
    if (transitioned) campaign = transitioned;
    invalidateCache();
    return { ok: true, campaign: mapCampaign(campaign) };
  } catch (error) {
    invalidateCache();
    return fail(error);
  }
}

export async function updateCampaign(id, payload) {
  try {
    const body = {
      category_id: Number(payload.category_id),
      title: String(payload.title).trim(),
      description: String(payload.description).trim(),
      target_amount: Number(payload.target_amount),
      deadline: String(payload.deadline),
    };
    let campaign = (await apiFetch(`/campaigns/${id}`, { method: 'PUT', json: body })).data;

    if (payload.imageFile) {
      const fd = new FormData();
      fd.append('image', payload.imageFile);
      campaign = (await apiFetch(`/campaigns/${id}/image`, { method: 'POST', body: fd })).data;
    }

    const transitioned = await applyStatusTransition(id, campaign.status, payload.status);
    if (transitioned) campaign = transitioned;

    invalidateCache();
    return { ok: true, campaign: mapCampaign(campaign) };
  } catch (error) {
    invalidateCache();
    return fail(error);
  }
}

export async function deleteCampaign(id) {
  try {
    await apiFetch(`/campaigns/${id}`, { method: 'DELETE' });
    invalidateCache();
    return { ok: true };
  } catch (error) {
    return fail(error);
  }
}

// Kabar kampanye (FR-17)
export async function createCampaignUpdate(campaignId, { title, content }) {
  try {
    await apiFetch(`/campaigns/${campaignId}/updates`, { method: 'POST', json: { title, content } });
    invalidateCache();
    return { ok: true };
  } catch (error) {
    return fail(error);
  }
}

export async function deleteCampaignUpdate(updateId) {
  try {
    await apiFetch(`/campaign-updates/${updateId}`, { method: 'DELETE' });
    invalidateCache();
    return { ok: true };
  } catch (error) {
    return fail(error);
  }
}

// ==========================================
// DONASI / TRANSAKSI
// ==========================================

async function loadAllDonations() {
  return cached('donations', async () => (await fetchAll('/donations')).map(mapDonation));
}

/** Daftar transaksi milik pengguna login (Donatur) atau pada kampanye milik Pengelola. */
export async function getTransactions({
  search = '',
  status = 'all',
  method = 'all',
  campaignId = 'all',
  dateFrom = '',
  dateTo = '',
} = {}) {
  if (!getCurrentUser()) return [];
  let list = [...(await loadAllDonations())];

  if (search) {
    const q = search.trim().toLowerCase();
    list = list.filter(
      (t) =>
        t.id.toLowerCase().includes(q) ||
        t.donor_name.toLowerCase().includes(q) ||
        t.campaign.title.toLowerCase().includes(q)
    );
  }
  if (status && status !== 'all') list = list.filter((t) => t.status === status);
  if (method && method !== 'all') list = list.filter((t) => t.payment_method === method);
  if (campaignId && campaignId !== 'all') list = list.filter((t) => Number(t.campaign_id) === Number(campaignId));
  if (dateFrom) list = list.filter((t) => String(t.created_at).slice(0, 10) >= dateFrom);
  if (dateTo) list = list.filter((t) => String(t.created_at).slice(0, 10) <= dateTo);

  list.sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime());
  return list;
}

/** @param {string} reference kode referensi pembayaran (id yang dipakai UI) */
export async function getTransactionById(reference) {
  if (!getCurrentUser() || !reference) return null;
  try {
    const qs = new URLSearchParams({ reference: String(reference), per_page: '1' });
    const res = await apiFetch(`/donations?${qs}`);
    const found = res.data?.[0];
    return found ? mapDonation(found) : null;
  } catch (error) {
    if (error instanceof ApiError && [403, 404].includes(error.status)) return null;
    throw error;
  }
}

async function resolveDbId(reference) {
  if (referenceToDbId.has(reference)) return referenceToDbId.get(reference);
  const trx = await getTransactionById(reference);
  return trx ? trx.db_id : null;
}

export async function createDonationTransaction({ campaign_id, amount, is_anonymous = false, message = '', method = 'QRIS' }) {
  const user = getCurrentUser();
  if (!user) return { ok: false, message: 'Anda harus masuk sebagai Donatur untuk berdonasi.' };
  if (user.role !== 'donatur') {
    return { ok: false, message: 'Akun Pengelola tidak dapat berdonasi. Hanya akun Donatur yang dapat mengisi formulir donasi.' };
  }
  try {
    const res = await apiFetch('/donations', {
      method: 'POST',
      json: {
        campaign_id: Number(campaign_id),
        amount: Number(amount),
        is_anonymous: Boolean(is_anonymous),
        message: String(message || '').trim() || null,
        method: METHOD_TO_API[method] || 'qris',
      },
    });
    invalidateCache();
    return { ok: true, transaction: mapDonation(res.data) };
  } catch (error) {
    return fail(error);
  }
}

/**
 * Selesaikan pembayaran simulasi.
 * outcome: 'success' | 'failed'. 'expired' tidak dikirim ke server (kedaluwarsa
 * ditentukan server, 24 jam — BR-10); fungsi ini hanya memuat ulang status terkini.
 */
export async function completeTransactionPayment(reference, outcome = 'success', methodId = null) {
  try {
    const dbId = await resolveDbId(reference);
    if (!dbId) return { ok: false, message: 'Transaksi tidak ditemukan.' };

    if (outcome === 'expired') {
      const trx = await getTransactionById(reference);
      invalidateCache();
      return { ok: true, transaction: trx };
    }

    const json = { result: outcome };
    if (methodId && METHOD_TO_API[methodId]) json.method = METHOD_TO_API[methodId];

    const res = await apiFetch(`/donations/${dbId}/pay`, { method: 'POST', json });
    invalidateCache();
    return { ok: true, transaction: mapDonation(res.data) };
  } catch (error) {
    invalidateCache();
    return fail(error);
  }
}

// ==========================================
// AGREGAT UNTUK DASHBOARD PENGELOLA
// ==========================================

export async function getPlatformStats(managerId = null) {
  const [campaigns, transactions] = await Promise.all([getCampaigns({ managerId }), getTransactions()]);
  const count = (status) => transactions.filter((t) => t.status === status).length;

  return {
    totalCollected: campaigns.reduce((sum, c) => sum + Number(c.total_collected || 0), 0),
    totalDonors: campaigns.reduce((sum, c) => sum + Number(c.donors_count || 0), 0),
    activeCampaigns: campaigns.filter((c) => c.status === 'active').length,
    totalCampaigns: campaigns.length,
    totalTransactions: transactions.length,
    successTransactions: count('success'),
    pendingTransactions: count('pending'),
    failedTransactions: count('failed'),
    expiredTransactions: count('expired'),
  };
}

const MONTH_LABELS = ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des'];

/** Total donasi berhasil per bulan untuk 6 bulan terakhir (dihitung dari data transaksi nyata). */
export async function getMonthlyChartSeries() {
  const transactions = (await getTransactions()).filter((t) => t.status === 'success');
  const now = new Date();
  const buckets = [];

  for (let i = 5; i >= 0; i -= 1) {
    const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
    buckets.push({ key: `${d.getFullYear()}-${d.getMonth()}`, label: MONTH_LABELS[d.getMonth()], amount: 0, count: 0 });
  }

  transactions.forEach((t) => {
    const d = new Date(t.paid_at || t.created_at);
    const bucket = buckets.find((b) => b.key === `${d.getFullYear()}-${d.getMonth()}`);
    if (bucket) {
      bucket.amount += Number(t.amount) || 0;
      bucket.count += 1;
    }
  });

  return buckets.map(({ label, amount, count }) => ({ label, amount, count }));
}