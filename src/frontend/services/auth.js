import { apiFetch, clearToken, getToken, setToken } from '../assets/js/api.js';
import { firstError } from './mappers.js';

const USER_KEY = 'user';

function saveUser(user) {
  localStorage.setItem(USER_KEY, JSON.stringify(user));
}

function saveSession(token, user) {
  setToken(token);
  saveUser(user);
}

function failure(error) {
  let message;
  if (!error.status) {
    message = 'Tidak dapat terhubung ke server. Periksa koneksi Anda.';
  } else if (error.status === 429) {
    message = 'Terlalu banyak percobaan. Tunggu sebentar lalu coba lagi.';
  } else if (/taken/i.test((error.errors?.email || [])[0] || '')) {
    message = 'Email sudah terdaftar. Silakan masuk dengan akun Anda.';
    error.errors.email = [message];
  } else {
    message = firstError(error);
  }
  return { ok: false, message, errors: error.errors || {} };
}

export function getCurrentUser() {
  if (!getToken()) return null;
  try {
    return JSON.parse(localStorage.getItem(USER_KEY));
  } catch {
    return null;
  }
}

export async function loginUser({ email, password }) {
  try {
    const res = await apiFetch('/login', {
      method: 'POST',
      body: JSON.stringify({ email, password }),
    });
    saveSession(res.token, res.user);
    return { ok: true, user: res.user };
  } catch (error) {
    return failure(error);
  }
}

export async function registerUser({ name, email, password, password_confirmation }) {
  try {
    const res = await apiFetch('/register', {
      method: 'POST',
      body: JSON.stringify({ name, email, password, password_confirmation }),
    });
    saveSession(res.token, res.user);
    return { ok: true, user: res.user };
  } catch (error) {
    return failure(error);
  }
}

export async function logoutUser() {
  try {
    await apiFetch('/logout', { method: 'POST' });
  } catch {
  } finally {
    clearToken();
  }
}

export async function refreshSession() {
  if (!getToken()) return null;

  const hashBefore = window.location.hash;
  try {
    const res = await apiFetch('/me');
    saveUser(res.user);
    return res.user;
  } catch (error) {
    if (error.status === 401) {

      history.replaceState(null, '', hashBefore || '#/');
      return null;
    }
    return getCurrentUser();
  }
}