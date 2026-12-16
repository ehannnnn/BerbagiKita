import { apiFetch } from '../assets/js/api.js';
import { firstError, mapDonation, mapList, toApiMethod, toQuery } from './mappers.js';

export async function getTransactions({
  search = '',
  status = 'all',
  method = 'all',
  campaignId = 'all',
  dateFrom = '',
  dateTo = '',
  page = 1,
  perPage = 50,
} = {}) {
  const res = await apiFetch(
    '/donations' +
      toQuery({ status, campaign_id: campaignId, from: dateFrom, to: dateTo, page, per_page: perPage })
  );
  const { items, meta } = mapList(res, mapDonation);

  let list = items;
  if (method && method !== 'all') {
    list = list.filter((t) => t.payment_method === method);
  }
  if (search) {
    const q = search.trim().toLowerCase();
    list = list.filter((t) => `${t.code} ${t.donor_name} ${t.campaign.title}`.toLowerCase().includes(q));
  }
  return { items: list, meta };
}

export async function getTransactionById(id) {
  try {
    const res = await apiFetch(`/donations/${id}`);
    return mapDonation(res.data);
  } catch (error) {
    if (error.status === 404 || error.status === 403) return null;
    throw error;
  }
}

export async function createDonationTransaction({ campaign_id, amount, is_anonymous = false, message = '' }) {
  try {
    const res = await apiFetch('/donations', {
      method: 'POST',
      body: JSON.stringify({
        campaign_id: Number(campaign_id),
        amount: Number(amount),
        message: message || null,
        is_anonymous: Boolean(is_anonymous),
        method: 'qris',
      }),
    });
    return { ok: true, transaction: mapDonation(res.data) };
  } catch (error) {
    return { ok: false, message: firstError(error) };
  }
}

export async function completeTransactionPayment(id, outcome = 'success', methodId = null) {
  try {
    if (outcome === 'expired') {
      const transaction = await getTransactionById(id);
      return transaction
        ? { ok: true, transaction }
        : { ok: false, message: 'Transaksi tidak ditemukan.' };
    }

    const res = await apiFetch(`/donations/${id}/pay`, {
      method: 'POST',
      body: JSON.stringify({
        result: outcome,
        ...(methodId ? { method: toApiMethod(methodId) } : {}),
      }),
    });
    return { ok: true, transaction: mapDonation(res.data) };
  } catch (error) {
    return { ok: false, message: firstError(error) };
  }
}