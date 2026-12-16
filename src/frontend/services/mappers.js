import { slugify } from '../assets/js/utils.js';
import { PAYMENT_METHODS } from '../data/paymentMethods.js';

export const DEFAULT_IMAGE = '/assets/images/campaign-sosial.jpg';

const STATUS_UI = { draft: 'draft', aktif: 'active', selesai: 'closed', ditutup: 'closed' };
const STATUS_API = { draft: 'draft', active: 'aktif', closed: 'selesai' };
const METHOD_API = { 'Transfer Bank': 'transfer_bank', 'E-Wallet': 'ewallet', QRIS: 'qris' };
const METHOD_UI = { transfer_bank: 'Transfer Bank', ewallet: 'E-Wallet', qris: 'QRIS' };

export function toApiStatus(status) {
  return STATUS_API[status] || '';
}

export function toApiMethod(method) {
  return METHOD_API[method] || 'qris';
}

export function toQuery(params) {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([key, value]) => {
    if (value !== '' && value !== null && value !== undefined && value !== 'all') {
      q.set(key, value);
    }
  });
  const text = q.toString();
  return text ? `?${text}` : '';
}

export function firstError(error) {
  const first = Object.values(error?.errors || {})[0];
  return (Array.isArray(first) && first[0]) || error?.message || 'Terjadi kesalahan pada server';
}

export function mapList(response, mapper) {
  return { items: (response?.data || []).map(mapper), meta: response?.meta ?? null };
}

const ICON_RULES = [
  ['pendidikan', 'book'],
  ['kesehatan', 'medical'],
  ['bencana', 'disaster'],
  ['lingkungan', 'leaf'],
  ['sosial', 'social'],
];

export function iconFor(name) {
  const lower = String(name || '').toLowerCase();
  const rule = ICON_RULES.find(([keyword]) => lower.includes(keyword));
  return rule ? rule[1] : 'heart';
}

export function mapCategory(c) {
  return {
    id: c.id,
    name: c.name,
    slug: slugify(c.name),
    description: c.description || '',
    icon: iconFor(c.name),
    campaigns_count: c.campaigns_count ?? 0,
  };
}

function mapUpdate(update, index, total) {
  return {
    id: update.id,
    stage: `Kabar #${total - index}`, 
    content: update.content,
    created_at: update.created_at,
  };
}

export function mapCampaign(c) {
  const description = c.description || '';
  const category = c.category
    ? { id: c.category.id, name: c.category.name, icon: iconFor(c.category.name) }
    : { id: 0, name: 'Umum', icon: 'heart' };
  const updates = c.updates || [];

  return {
    id: c.id,
    code: `CMP-${String(c.id).padStart(4, '0')}`,
    title: c.title,
    slug: c.slug,
    category_id: category.id,
    category,
    short_description: description.slice(0, 140),
    lead_quote: '', 
    story_sections: [], 
    gallery: [],
    faqs: [],
    description,
    image_url: c.image_url || DEFAULT_IMAGE,
    target_amount: Number(c.target_amount) || 0,
    total_collected: Number(c.total_collected) || 0,
    progress_percent: Number(c.progress_percent) || 0,
    donors_count: Number(c.donors_count) || 0,
    start_date: (c.created_at || '').slice(0, 10),
    deadline: c.deadline,
    status: STATUS_UI[c.status] || c.status,
    api_status: c.status, 
    manager: {
      id: c.manager?.id,
      user_id: c.manager?.id,
      name: c.manager?.name || 'Tim BerbagiKita',
      verified: true,
      location: 'Indonesia',
      description: 'Penggalangan dana resmi terverifikasi oleh BerbagiKita.',
    },
    updates: updates.map((u, i) => mapUpdate(u, i, updates.length)),
    created_at: c.created_at,
  };
}

function buildHistory(d, method) {
  const history = [
    {
      status: 'pending',
      label: 'Transaksi dibuat, menunggu pembayaran donatur',
      time: d.created_at,
    },
  ];
  const endTime = d.updated_at || d.created_at;

  if (d.status === 'success') {
    history.push({
      status: 'success',
      label: `Pembayaran simulasi via ${method || 'metode pilihan'} berhasil diverifikasi`,
      time: d.payment?.paid_at || endTime,
    });
  } else if (d.status === 'failed') {
    history.push({ status: 'failed', label: 'Transaksi dibatalkan atau gagal diproses', time: endTime });
  } else if (d.status === 'expired') {
    history.push({ status: 'expired', label: 'Batas waktu pembayaran berakhir (Kedaluwarsa)', time: endTime });
  }
  return history;
}

export function mapDonation(d) {
  const method = METHOD_UI[d.payment?.method] || null;
  const methodInfo = PAYMENT_METHODS.find((m) => m.id === method);
  const campaign = d.campaign
    ? {
        id: d.campaign.id,
        title: d.campaign.title,
        slug: d.campaign.slug,
        image_url: d.campaign.image_url || DEFAULT_IMAGE,
        category: d.campaign.category
          ? { id: d.campaign.category.id, name: d.campaign.category.name, icon: iconFor(d.campaign.category.name) }
          : { id: 0, name: 'Sosial', icon: 'social' },
      }
    : {
        id: 0,
        title: 'Kampanye BerbagiKita',
        image_url: DEFAULT_IMAGE,
        category: { id: 0, name: 'Sosial', icon: 'social' },
      };

  return {
    id: d.id, 
    code: d.payment?.reference_code || String(d.id), 
    campaign_id: campaign.id,
    campaign,
    donor_name: d.donor?.name || '',
    donor_email: '', 
    donor_phone: '',
    amount: Number(d.amount) || 0,
    is_anonymous: Boolean(d.is_anonymous),
    message: d.message || '',
    payment_method: method,
    payment_account: methodInfo ? `${methodInfo.bankName} (${methodInfo.accountNumber})` : '',
    status: d.status,
    created_at: d.created_at,
    paid_at: d.payment?.paid_at || null,
    expires_at: d.expires_at || null,
    history: buildHistory(d, method),
  };
}