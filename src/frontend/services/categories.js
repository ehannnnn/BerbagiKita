import { apiFetch } from '../assets/js/api.js';
import { mapCategory } from './mappers.js';

export async function getCategories() {
  const res = await apiFetch('/categories');
  return res.data.map(mapCategory);
}

export async function createCategory({ name, description }) {
  const res = await apiFetch('/categories', {
    method: 'POST',
    body: JSON.stringify({ name, description }),
  });
  return mapCategory(res.data);
}

export async function updateCategory(id, { name, description }) {
  const res = await apiFetch(`/categories/${id}`, {
    method: 'PUT',
    body: JSON.stringify({ name, description }),
  });
  return mapCategory(res.data);
}

export async function deleteCategory(id) {
  const res = await apiFetch(`/categories/${id}`, { method: 'DELETE' });
  return res.message;
}