import { apiFetch } from '../assets/js/api.js';
import { mapCampaign, mapList, toApiStatus, toQuery } from './mappers.js';

function listQuery({ search, categoryId, status, sort, page, perPage }) {
  return toQuery({
    search,
    category_id: categoryId,
    status: toApiStatus(status),
    sort: sort && sort !== 'latest' ? sort : '',
    page,
    per_page: perPage,
  });
}

export async function getCampaigns({ search = '', categoryId = '', status = '', sort = 'latest', page = 1, perPage = 50 } = {}) {
  const res = await apiFetch('/campaigns' + listQuery({ search, categoryId, status, sort, page, perPage }));
  return mapList(res, mapCampaign);
}

export async function getMyCampaigns({ search = '', categoryId = '', status = '', page = 1, perPage = 50 } = {}) {
  const res = await apiFetch('/my-campaigns' + listQuery({ search, categoryId, status, page, perPage }));
  return mapList(res, mapCampaign);
}

export async function getCampaignById(id) {
  try {
    const res = await apiFetch(`/campaigns/${id}`);
    return mapCampaign(res.data);
  } catch (error) {
    if (error.status === 404) return null;
    throw error;
  }
}

export async function createCampaign(payload) {
  const form = new FormData();
  form.append('title', String(payload.title).trim());
  form.append('description', String(payload.description).trim());
  form.append('category_id', payload.category_id);
  form.append('target_amount', payload.target_amount);
  form.append('deadline', payload.deadline);
  if (payload.imageFile) form.append('image', payload.imageFile);

  const created = await apiFetch('/campaigns', { method: 'POST', body: form });
  if (payload.status === 'active') {
    return activateCampaign(created.data.id);
  }
  return mapCampaign(created.data);
}

export async function updateCampaign(id, payload) {
  let res = await apiFetch(`/campaigns/${id}`, {
    method: 'PUT',
    body: JSON.stringify({
      title: String(payload.title).trim(),
      description: String(payload.description).trim(),
      category_id: payload.category_id,
      target_amount: payload.target_amount,
      deadline: payload.deadline,
    }),
  });

  if (payload.imageFile) {
    const form = new FormData();
    form.append('image', payload.imageFile);
    res = await apiFetch(`/campaigns/${id}/image`, { method: 'POST', body: form });
  }
  return mapCampaign(res.data);
}

export async function activateCampaign(id) {
  const res = await apiFetch(`/campaigns/${id}/activate`, { method: 'POST' });
  return mapCampaign(res.data);
}

export async function closeCampaign(id) {
  const res = await apiFetch(`/campaigns/${id}/close`, { method: 'POST' });
  return mapCampaign(res.data);
}

export async function deleteCampaign(id) {
  const res = await apiFetch(`/campaigns/${id}`, { method: 'DELETE' });
  return res.message;
}