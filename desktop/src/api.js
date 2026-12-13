const bridge = window.digidawDesktop;

export function resolveImageUrl(imageUrl, apiBaseUrl = 'http://localhost:3000/api', productId) {
  if (!imageUrl) return '';
  const apiOrigin = apiBaseUrl.replace(/\/api\/?$/, '');
  if (productId) {
    const value = String(imageUrl).trim();
    let hash = 0;
    for (let index = 0; index < value.length; index += 1) hash = ((hash << 5) - hash + value.charCodeAt(index)) | 0;
    return `${apiOrigin}/product-images/${encodeURIComponent(productId)}?v=${(hash >>> 0).toString(36)}`;
  }
  if (imageUrl.startsWith('/')) return `${apiOrigin}${imageUrl}`;
  try {
    const parsed = new URL(imageUrl);
    if (parsed.pathname.startsWith('/uploads/') || ['localhost', '127.0.0.1'].includes(parsed.hostname)) {
      return `${apiOrigin}${parsed.pathname}${parsed.search}${parsed.hash}`;
    }
  } catch (_) {
    return imageUrl;
  }
  return imageUrl;
}

export async function apiRequest(path, { token, method = 'GET', body } = {}) {
  if (!bridge?.request) throw new Error('Jembatan Electron tidak tersedia. Buka aplikasi melalui Electron.');
  const result = await bridge.request({ path, token, method, body });
  if (!result.success) {
    const error = new Error(result.message || 'Permintaan gagal.');
    error.status = result.status;
    throw error;
  }
  return result.data;
}

export async function uploadProductImage(file, token) {
  if (!bridge?.uploadProductImage) throw new Error('Jembatan upload Electron tidak tersedia.');
  const base64 = await new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result).split(',')[1]);
    reader.onerror = () => reject(new Error('Gagal membaca file gambar.'));
    reader.readAsDataURL(file);
  });
  const result = await bridge.uploadProductImage({ name: file.name, type: file.type, base64, token });
  if (!result.success) {
    const error = new Error(result.message || 'Gagal mengunggah gambar.');
    error.status = result.status;
    throw error;
  }
  return result.data;
}

export function rupiah(value) {
  return new Intl.NumberFormat('id-ID', { style: 'currency', currency: 'IDR', maximumFractionDigits: 0 }).format(value || 0);
}

export function orderNumber(id) {
  return `#${String(id).padStart(4, '0')}`;
}

export function errorMessage(error) {
  if (error?.status === 0) return error.message;
  return error?.message || 'Terjadi kesalahan. Coba lagi.';
}
