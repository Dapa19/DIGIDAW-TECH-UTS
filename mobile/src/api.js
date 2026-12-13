import Constants from 'expo-constants';

const expoHost = Constants.expoConfig?.hostUri?.split(':')[0];
const detectedApiUrl = expoHost ? `http://${expoHost}:3000/api` : 'http://10.0.2.2:3000/api';
export const API_BASE_URL = (process.env.EXPO_PUBLIC_API_URL || detectedApiUrl).replace(/\/+$/, '');
const API_ORIGIN = API_BASE_URL.replace(/\/api\/?$/, '');

export async function apiRequest(path, options = {}) {
  let response;
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 10000);
  try {
    response = await fetch(`${API_BASE_URL}${path}`, {
      ...options,
      signal: controller.signal,
      headers: {
        ...(options.body ? { 'Content-Type': 'application/json' } : {}),
        ...options.headers
      }
    });
  } catch (error) {
    if (error.name === 'AbortError') {
      throw new Error(`API tidak merespons dalam 10 detik (${API_BASE_URL}). Pastikan backend aktif dan perangkat satu jaringan.`);
    }
    throw new Error(`Tidak dapat terhubung ke API (${API_BASE_URL}). Pastikan backend aktif dan alamat IP komputer benar.`);
  } finally {
    clearTimeout(timeout);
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

function imageVersion(value) {
  let hash = 0;
  for (let index = 0; index < value.length; index += 1) hash = ((hash << 5) - hash + value.charCodeAt(index)) | 0;
  return (hash >>> 0).toString(36);
}

export function resolveImageUrl(imageUrl, productId) {
  if (!imageUrl) return null;
  const value = String(imageUrl).trim();
  if (!value) return null;
  if (productId) return `${API_ORIGIN}/product-images/${encodeURIComponent(productId)}?v=${imageVersion(value)}`;
  if (value.startsWith('/') && !value.startsWith('//')) return `${API_ORIGIN}${value}`;
  try {
    const parsed = new URL(value);
    // Upload URLs stored by older backend versions may contain localhost or
    // an IP from a previous Wi-Fi/hotspot. Keep the path, use this device's
    // active API host so Expo Go can reach the image file.
    if (parsed.pathname.startsWith('/uploads/') || ['localhost', '127.0.0.1'].includes(parsed.hostname)) {
      return `${API_ORIGIN}${parsed.pathname}${parsed.search}${parsed.hash}`;
    }
  } catch (_) {
    if (value.startsWith('uploads/')) return `${API_ORIGIN}/${value}`;
    return value;
  }
  return value;
}
