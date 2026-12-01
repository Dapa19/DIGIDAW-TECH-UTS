export const API_BASE_URL = process.env.EXPO_PUBLIC_API_URL || 'http://10.0.2.2:3000/api';

export async function apiRequest(path, options = {}) {
  let response;
  try {
    response = await fetch(`${API_BASE_URL}${path}`, {
      ...options,
      headers: {
        ...(options.body ? { 'Content-Type': 'application/json' } : {}),
        ...options.headers
      }
    });
  } catch (_) {
    throw new Error(`Tidak dapat terhubung ke API (${API_BASE_URL}). Pastikan backend aktif dan alamat IP komputer benar.`);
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
  }).format(amount || 0);
}

export function resolveImageUrl(imageUrl) {
  if (!imageUrl) return null;
  const apiOrigin = API_BASE_URL.replace(/\/api\/?$/, '');
  if (imageUrl.startsWith('/')) return `${apiOrigin}${imageUrl}`;
  try {
    const parsed = new URL(imageUrl);
    if (['localhost', '127.0.0.1'].includes(parsed.hostname)) {
      return `${apiOrigin}${parsed.pathname}${parsed.search}`;
    }
  } catch (_) {
    return imageUrl;
  }
  return imageUrl;
}
