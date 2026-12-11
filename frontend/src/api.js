const browserHost = typeof window !== 'undefined' ? window.location.hostname : 'localhost';
export const API_BASE_URL = import.meta.env.VITE_API_URL || `http://${browserHost}:3000/api`;
const API_ORIGIN = API_BASE_URL.replace(/\/api\/?$/, '');

export function resolveImageUrl(imageUrl) {
  if (!imageUrl) return '';
  if (imageUrl.startsWith('/')) return `${API_ORIGIN}${imageUrl}`;
  try {
    const parsed = new URL(imageUrl);
    if (['localhost', '127.0.0.1'].includes(parsed.hostname)) {
      return `${API_ORIGIN}${parsed.pathname}${parsed.search}${parsed.hash}`;
    }
  } catch (_) {
    return imageUrl;
  }
  return imageUrl;
}

export async function apiRequest(path, options = {}) {
  let response;
  try {
    response = await fetch(`${API_BASE_URL}${path}`, {
      ...options,
      headers: { ...(options.body instanceof FormData ? {} : { 'Content-Type': 'application/json' }), ...options.headers }
    });
  } catch (_) {
    throw new Error('Tidak dapat terhubung ke API. Pastikan backend berjalan di port 3000.');
  }
  const result = await response.json().catch(() => null);
  if (!response.ok || !result?.success) {
    const error = new Error(result?.message || 'Permintaan gagal. Coba lagi.');
    error.status = response.status;
    throw error;
  }
  return result.data;
}

export function rupiah(amount) {
  return new Intl.NumberFormat('id-ID', {
    style: 'currency', currency: 'IDR', maximumFractionDigits: 0
  }).format(amount);
}
