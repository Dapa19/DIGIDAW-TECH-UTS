const browserHost = typeof window !== 'undefined' ? window.location.hostname : 'localhost';
export const API_BASE_URL = import.meta.env.VITE_API_URL || `http://${browserHost}:3000/api`;
const API_ORIGIN = API_BASE_URL.replace(/\/api\/?$/, '');

export function resolveImageUrl(imageUrl, productId) {
  if (!imageUrl) return '';
  if (productId) {
    const value = String(imageUrl).trim();
    let hash = 0;
    for (let index = 0; index < value.length; index += 1) hash = ((hash << 5) - hash + value.charCodeAt(index)) | 0;
    return `${API_ORIGIN}/product-images/${encodeURIComponent(productId)}?v=${(hash >>> 0).toString(36)}`;
  }
  if (imageUrl.startsWith('/')) return `${API_ORIGIN}${imageUrl}`;
  try {
    const parsed = new URL(imageUrl);
    if (parsed.pathname.startsWith('/uploads/') || ['localhost', '127.0.0.1'].includes(parsed.hostname)) {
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
