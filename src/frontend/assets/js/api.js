// Pembantu untuk memanggil API Laravel.
// Satu domain, jalur /api (Caddy meneruskan ke backend), jadi tanpa masalah CORS.
const API_BASE = '/api';

export function getToken() {
  try {
    return localStorage.getItem('token');
  } catch {
    return null;
  }
}

export function setToken(token) {
  localStorage.setItem('token', token);
}

export function clearToken() {
  try {
    localStorage.removeItem('token');
  } catch {
    // abaikan
  }
}

export class ApiError extends Error {
  constructor(message, { status = 0, data = null, fieldErrors = {} } = {}) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.data = data;
    this.fieldErrors = fieldErrors;
  }
}

const FIELD_LABELS = {
  name: 'Nama',
  email: 'Email',
  password: 'Kata sandi',
  title: 'Judul',
  description: 'Deskripsi',
  target_amount: 'Target donasi',
  deadline: 'Batas waktu',
  amount: 'Nominal donasi',
  category_id: 'Kategori',
  campaign_id: 'Kampanye',
  image: 'Gambar',
  method: 'Metode pembayaran',
  message: 'Pesan',
  content: 'Isi kabar',
  result: 'Hasil pembayaran',
};

/** Terjemahkan pesan validasi bawaan Laravel (Inggris) ke bahasa Indonesia. */
function translateValidation(field, message) {
  const label = FIELD_LABELS[field] || 'Kolom ini';
  const m = String(message || '');
  let match;
  if (/has already been taken/i.test(m)) return `${label} sudah digunakan.`;
  if (/confirmation (does not|doesn't) match/i.test(m)) return 'Konfirmasi kata sandi tidak cocok.';
  if (/must be a date after today/i.test(m)) return `${label} harus setelah hari ini.`;
  if (/must be a date after or equal to today/i.test(m)) return `${label} tidak boleh sebelum hari ini.`;
  if ((match = m.match(/must be at least (\d+) characters/i))) return `${label} minimal ${match[1]} karakter.`;
  if ((match = m.match(/must not be greater than (\d+) characters/i))) return `${label} maksimal ${match[1]} karakter.`;
  if ((match = m.match(/must be at least ([\d.]+)\b/i))) return `${label} minimal ${match[1]}.`;
  if ((match = m.match(/must not be greater than ([\d.]+)\b/i))) return `${label} maksimal ${match[1]}.`;
  if (/is required/i.test(m)) return `${label} wajib diisi.`;
  if (/must be a valid email/i.test(m)) return 'Format email tidak valid.';
  if (/must be an image/i.test(m)) return 'File harus berupa gambar.';
  if (/must be a file of type/i.test(m)) return 'Format gambar harus JPG, PNG, atau WebP.';
  if (/does not exist|is invalid/i.test(m)) return `${label} tidak valid.`;
  return m;
}

function describeError(data, status) {
  const fieldErrors = {};
  if (data?.errors && typeof data.errors === 'object') {
    Object.entries(data.errors).forEach(([field, messages]) => {
      fieldErrors[field] = translateValidation(field, Array.isArray(messages) ? messages[0] : messages);
    });
    const first = Object.values(fieldErrors)[0];
    if (first) return { message: first, fieldErrors };
  }

  const raw = data?.message;
  if (status === 401) return { message: 'Sesi Anda telah berakhir. Silakan masuk kembali.', fieldErrors };
  if (status === 403 && (!raw || /unauthorized|forbidden/i.test(raw))) {
    return { message: 'Anda tidak memiliki akses untuk tindakan ini.', fieldErrors };
  }
  if (status === 404) return { message: raw && !/^No query results|not found/i.test(raw) ? raw : 'Data tidak ditemukan.', fieldErrors };
  if (status === 429) return { message: 'Terlalu banyak percobaan. Coba lagi beberapa saat lagi.', fieldErrors };
  if (status >= 500) return { message: 'Terjadi kesalahan pada server. Silakan coba lagi.', fieldErrors };
  return { message: raw || 'Terjadi kesalahan pada server.', fieldErrors };
}

/**
 * @param {string} path  mis. '/campaigns'
 * @param {{method?: string, json?: any, body?: BodyInit, headers?: object}} options
 *   - json : objek yang dikirim sebagai JSON
 *   - body : FormData (unggah gambar) — Content-Type diatur browser
 */
export async function apiFetch(path, options = {}) {
  const { method = 'GET', json, body, headers = {} } = options;
  const token = getToken();

  const finalHeaders = {
    Accept: 'application/json',
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
    ...headers,
  };

  let payload = body;
  if (json !== undefined) {
    finalHeaders['Content-Type'] = 'application/json';
    payload = JSON.stringify(json);
  }

  let response;
  try {
    response = await fetch(API_BASE + path, { method, headers: finalHeaders, body: payload });
  } catch {
    throw new ApiError('Tidak dapat terhubung ke server. Periksa koneksi Anda lalu coba lagi.', { status: 0 });
  }

  const data = await response.json().catch(() => null);

  if (!response.ok) {
    if (response.status === 401 && token) {
      window.dispatchEvent(new CustomEvent('auth:expired'));
    }
    const { message, fieldErrors } = describeError(data, response.status);
    throw new ApiError(message, { status: response.status, data, fieldErrors });
  }
  return data;
}