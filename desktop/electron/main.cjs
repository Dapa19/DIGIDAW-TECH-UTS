const { app, BrowserWindow, ipcMain, shell } = require('electron');
const path = require('node:path');
const crypto = require('node:crypto');

const apiBaseUrl = (process.env.DIGIDAW_API_URL || 'http://localhost:3000/api').replace(/\/$/, '');
const allowedPath = /^\/(?:admin\/(?:login|session|logout|uploads)|products(?:\/\d+)?|orders(?:\/\d+(?:\/status)?)?)$/;
const allowedMethods = new Set(['GET', 'POST', 'PUT', 'PATCH', 'DELETE']);

async function sendApiRequest({ path: apiPath, method = 'GET', token, body }) {
  if (typeof apiPath !== 'string' || !allowedPath.test(apiPath) || !allowedMethods.has(method)) {
    return { success: false, status: 400, message: 'Permintaan API tidak diizinkan.' };
  }
  const headers = { Accept: 'application/json' };
  if (token) headers.Authorization = `Bearer ${token}`;
  if (body !== undefined) headers['Content-Type'] = 'application/json';
  try {
    const response = await fetch(`${apiBaseUrl}${apiPath}`, {
      method,
      headers,
      ...(body !== undefined ? { body: JSON.stringify(body) } : {})
    });
    const result = await response.json().catch(() => null);
    if (!response.ok || !result?.success) {
      return { success: false, status: response.status, message: result?.message || 'Permintaan gagal. Coba lagi.' };
    }
    return { success: true, status: response.status, data: result.data };
  } catch {
    return { success: false, status: 0, message: `Tidak dapat terhubung ke API ${apiBaseUrl}. Pastikan backend aktif.` };
  }
}

ipcMain.handle('api:request', (_event, request) => sendApiRequest(request || {}));
ipcMain.handle('api:base-url', () => apiBaseUrl);
ipcMain.handle('api:upload-product-image', async (_event, image) => {
  if (!image || typeof image.base64 !== 'string' || typeof image.name !== 'string') {
    return { success: false, status: 400, message: 'File gambar tidak valid.' };
  }
  const data = Buffer.from(image.base64, 'base64');
  const allowedTypes = new Map([
    ['image/jpeg', 'jpg'], ['image/png', 'png'], ['image/webp', 'webp'], ['image/gif', 'gif']
  ]);
  const extension = allowedTypes.get(image.type);
  if (!extension) return { success: false, status: 400, message: 'Format gambar harus JPG, PNG, WEBP, atau GIF.' };
  if (data.length > 5 * 1024 * 1024) return { success: false, status: 413, message: 'Ukuran gambar maksimal 5 MB.' };

  const boundary = `----DigidawDesktop${crypto.randomBytes(12).toString('hex')}`;
  const safeName = path.parse(path.basename(image.name)).name.replace(/["\r\n]/g, '_') || 'product-image';
  const body = Buffer.concat([
    Buffer.from(`--${boundary}\r\nContent-Disposition: form-data; name="image"; filename="${safeName}.${extension}"\r\nContent-Type: ${image.type}\r\n\r\n`),
    data,
    Buffer.from(`\r\n--${boundary}--\r\n`)
  ]);
  try {
    const response = await fetch(`${apiBaseUrl}/admin/uploads`, {
      method: 'POST',
      headers: {
        Accept: 'application/json',
        Authorization: `Bearer ${image.token || ''}`,
        'Content-Type': `multipart/form-data; boundary=${boundary}`
      },
      body
    });
    const result = await response.json().catch(() => null);
    if (!response.ok || !result?.success) {
      return { success: false, status: response.status, message: result?.message || 'Gagal mengunggah gambar.' };
    }
    return { success: true, status: response.status, data: result.data };
  } catch {
    return { success: false, status: 0, message: `Tidak dapat mengunggah gambar. Pastikan backend aktif di ${apiBaseUrl}.` };
  }
});

function createWindow() {
  const window = new BrowserWindow({
    width: 1440,
    height: 940,
    minWidth: 980,
    minHeight: 680,
    backgroundColor: '#f6f8fb',
    title: 'Digidaw Tech Admin',
    webPreferences: {
      preload: path.join(__dirname, 'preload.cjs'),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: true
    }
  });
  window.webContents.setWindowOpenHandler(({ url }) => {
    if (url.startsWith('https://')) shell.openExternal(url);
    return { action: 'deny' };
  });
  if (app.isPackaged) window.loadFile(path.join(__dirname, '..', 'dist', 'index.html'));
  else window.loadURL('http://127.0.0.1:5174');
}

app.whenReady().then(() => {
  createWindow();
  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) createWindow();
  });
});

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') app.quit();
});
