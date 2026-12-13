import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  ArrowPathIcon, ArrowRightStartOnRectangleIcon, CheckIcon,
  ChevronDownIcon, CubeIcon, EnvelopeIcon, MagnifyingGlassIcon, MapPinIcon,
  PencilSquareIcon, PhoneIcon, PhotoIcon, ReceiptPercentIcon, TrashIcon,
  UserIcon, XMarkIcon
} from '@heroicons/react/24/outline';
import { apiRequest, errorMessage, orderNumber, resolveImageUrl, rupiah, uploadProductImage } from './api';

const CATEGORIES = ['Processor', 'Motherboard', 'RAM', 'VGA', 'SSD', 'Power Supply'];
const STATUSES = [
  { value: 'pending', label: 'Menunggu' },
  { value: 'processing', label: 'Diproses' },
  { value: 'completed', label: 'Selesai' },
  { value: 'cancelled', label: 'Dibatalkan' }
];
const EMPTY_FORM = { name: '', category: 'Processor', description: '', price: '', stock: '', image_url: '' };

function Notice({ children, type = 'error' }) {
  if (!children) return null;
  return <div className={`notice notice-${type}`} role="status">{children}</div>;
}

function StatusPill({ status }) {
  const label = STATUSES.find((item) => item.value === status)?.label || status;
  return <span className={`status-pill status-${status}`}>{label}</span>;
}

function ProductImage({ src, alt }) {
  const [failed, setFailed] = useState(!src);
  useEffect(() => setFailed(!src), [src]);
  return failed ? <CubeIcon /> : <img src={src} alt={alt} onError={() => setFailed(true)} />;
}

function StatusHistory({ entries = [] }) {
  if (!entries.length) return <p className="history-empty">Belum ada riwayat status.</p>;
  return <ol className="status-history">{entries.map((entry) => {
    const date = new Date(`${String(entry.changed_at).replace(' ', 'T')}Z`).toLocaleString('id-ID', { dateStyle: 'medium', timeStyle: 'short' });
    const title = entry.changed_by === 'system' ? 'Pesanan dibuat' : entry.changed_by === 'migration' ? 'Status awal tersimpan' : 'Status diperbarui admin';
    const previous = STATUSES.find((status) => status.value === entry.previous_status)?.label;
    const current = STATUSES.find((status) => status.value === entry.status)?.label || entry.status;
    return <li key={entry.id}><span className="history-marker" /><div><strong>{title}</strong><span>{previous ? `${previous} → ` : ''}{current}</span><time>{date}</time></div></li>;
  })}</ol>;
}

function Brand() {
  return <div className="brand"><span className="brand-mark">D</span><span>digidaw<span className="brand-light">tech</span></span></div>;
}

function Login({ onLogin, busy, error, apiUrl }) {
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  function submit(event) {
    event.preventDefault();
    onLogin({ username: username.trim(), password }, () => setPassword(''));
  }
  return <main className="login-screen">
    <section className="login-card">
      <Brand />
      <p className="eyebrow">PANEL ADMIN DESKTOP</p>
      <h1>Selamat datang<span className="blue-dot">.</span></h1>
      <p className="muted login-copy">Masuk untuk mengelola produk dan transaksi Digidaw Tech.</p>
      <Notice>{error}</Notice>
      <form className="login-form" onSubmit={submit}>
        <label>Username<input autoComplete="username" value={username} onChange={(event) => setUsername(event.target.value)} required placeholder="Masukkan username" /></label>
        <label>Password<input type="password" autoComplete="current-password" value={password} onChange={(event) => setPassword(event.target.value)} required placeholder="Masukkan password" /></label>
        <button className="button button-dark login-submit" disabled={busy}>{busy ? 'Memeriksa...' : 'Masuk ke admin'} <span>→</span></button>
      </form>
      <div className="connection-hint"><span className="connection-dot" /> Backend API <code>{apiUrl || 'Menghubungkan...'}</code></div>
    </section>
  </main>;
}

function ProductForm({ form, setForm, editingId, saving, error, success, onSave, onReset, apiUrl }) {
  const [imageFile, setImageFile] = useState(null);
  const [fileError, setFileError] = useState('');
  const previewUrl = useMemo(() => imageFile ? URL.createObjectURL(imageFile) : resolveImageUrl(form.image_url, apiUrl, editingId), [imageFile, form.image_url, apiUrl, editingId]);
  useEffect(() => () => { if (previewUrl?.startsWith('blob:')) URL.revokeObjectURL(previewUrl); }, [previewUrl]);
  useEffect(() => { setImageFile(null); setFileError(''); }, [editingId]);

  return <form className="product-form panel" onSubmit={async (event) => { event.preventDefault(); const saved = await onSave(imageFile); if (saved) setImageFile(null); }}>
    <div className="panel-heading">
      <div className="heading-icon"><CubeIcon /></div>
      <div><p className="eyebrow">KATALOG PRODUK</p><h2>{editingId ? 'Edit produk' : 'Tambah produk'}</h2></div>
    </div>
    <p className="muted form-intro">{editingId ? 'Perbarui detail produk di katalog toko.' : 'Produk yang disimpan akan langsung tersedia di web dan mobile.'}</p>
    <Notice>{error || fileError}</Notice><Notice type="success">{success}</Notice>
    <label>Nama produk<input value={form.name} onChange={(event) => setForm({ ...form, name: event.target.value })} required maxLength={120} placeholder="Contoh: AMD Ryzen 5 5600" /></label>
    <label>Kategori<select value={form.category} onChange={(event) => setForm({ ...form, category: event.target.value })}>{CATEGORIES.map((category) => <option key={category}>{category}</option>)}</select></label>
    <label>Deskripsi<textarea rows="4" value={form.description} onChange={(event) => setForm({ ...form, description: event.target.value })} maxLength={2000} placeholder="Jelaskan spesifikasi dan fitur utama" /></label>
    <div className="form-row">
      <label>Harga (rupiah)<input type="number" min="0" step="1" value={form.price} onChange={(event) => setForm({ ...form, price: event.target.value })} required placeholder="1899000" /></label>
      <label>Stok<input type="number" min="0" step="1" value={form.stock} onChange={(event) => setForm({ ...form, stock: event.target.value })} required placeholder="10" /></label>
    </div>
    <label>URL langsung ke gambar<input type="url" value={form.image_url} onChange={(event) => { setForm({ ...form, image_url: event.target.value }); setImageFile(null); setFileError(''); }} placeholder="https://.../gambar.jpg" /></label>
    <label className="upload-label">Gambar produk <span>JPG, PNG, WEBP, GIF · maksimal 5 MB</span>
      <span className="upload-box"><PhotoIcon /><span>{imageFile?.name || 'Pilih gambar dari komputer'}</span><input type="file" accept="image/jpeg,image/png,image/webp,image/gif" onChange={(event) => { const file = event.target.files?.[0]; if (file && file.size > 5 * 1024 * 1024) { event.target.value = ''; setImageFile(null); setFileError('Ukuran gambar maksimal 5 MB.'); return; } setFileError(''); setImageFile(file || null); }} /></span>
    </label>
    {previewUrl && <div className="image-preview"><ProductImage src={previewUrl} alt="Pratinjau produk" /></div>}
    <div className="form-actions">
      <button className="button button-dark" disabled={saving}>{saving ? 'Menyimpan...' : editingId ? 'Simpan perubahan' : 'Tambah produk'} <CheckIcon /></button>
      {editingId && <button type="button" className="button button-light" onClick={() => { setImageFile(null); onReset(); }}>Batal</button>}
    </div>
  </form>;
}

function ProductPanel({ products, loading, formProps, onRefresh, onEdit, onDelete, apiUrl }) {
  return <section className="workspace-grid">
    <ProductForm {...formProps} />
    <section className="panel catalog-panel">
      <div className="section-heading">
        <div><p className="eyebrow">KATALOG AKTIF</p><h2>Semua produk <span className="count">{products.length}</span></h2></div>
        <button className="button button-light button-small" onClick={onRefresh}><ArrowPathIcon /> Segarkan</button>
      </div>
      {loading ? <div className="loading-state"><span className="spinner" /> Memuat produk...</div> : products.length === 0 ? <div className="empty-state"><CubeIcon /><h3>Belum ada produk</h3><p>Tambahkan produk melalui formulir di samping.</p></div> :
        <div className="product-list">{products.map((product) => <article className="product-row" key={product.id}>
          <div className="product-image"><ProductImage src={resolveImageUrl(product.image_url, apiUrl, product.id)} alt={product.name} /></div>
          <div className="product-meta"><span className="category-tag">{product.category}</span><strong>{product.name}</strong><span className="product-stock">Stok {product.stock}</span></div>
          <div className="product-price">{rupiah(product.price)}</div>
          <div className="row-actions"><button type="button" className="icon-button" title="Edit produk" aria-label={`Edit ${product.name}`} onClick={() => onEdit(product)}><PencilSquareIcon /></button><button type="button" className="icon-button danger" title="Hapus produk" aria-label={`Hapus ${product.name}`} onClick={() => onDelete(product)}><TrashIcon /></button></div>
        </article>)}</div>}
    </section>
  </section>;
}

function OrderDetail({ order, draft, setDraft, saving, message, onSave }) {
  if (!order) return null;
  return <section className="order-detail panel">
    <div className="detail-heading"><div><p className="eyebrow">DETAIL PESANAN</p><h2>{orderNumber(order.id)}</h2></div><StatusPill status={order.status} /></div>
    <div className="customer-info">
      <div><UserIcon /><span><small>Nama pelanggan</small><strong>{order.customer_name}</strong></span></div>
      <div><EnvelopeIcon /><span><small>Email</small><strong>{order.email}</strong></span></div>
      <div><PhoneIcon /><span><small>Nomor telepon</small><strong>{order.phone}</strong></span></div>
      <div className="address-info"><MapPinIcon /><span><small>Alamat pengiriman</small><strong>{order.shipping_address || '—'}</strong></span></div>
    </div>
    <div className="detail-items-heading"><h3>Item pesanan</h3><span>{order.items.length} produk</span></div>
    <div className="detail-items">{order.items.map((item) => <div className="detail-item" key={item.product_id}><span>{item.product_name}<small>{rupiah(item.unit_price)} × {item.quantity}</small></span><strong>{rupiah(item.subtotal)}</strong></div>)}</div>
    <div className="detail-total"><span>Total</span><strong>{rupiah(order.total)}</strong></div>
    <div className="admin-status-history"><h3>Riwayat perubahan status</h3><StatusHistory entries={order.status_history} /></div>
    <form className="status-editor" onSubmit={(event) => { event.preventDefault(); onSave(); }}>
      <label>Status transaksi<select value={draft} onChange={(event) => setDraft(event.target.value)}>{STATUSES.map((status) => <option key={status.value} value={status.value}>{status.label}</option>)}</select></label>
      <button className="button button-dark" disabled={saving}>{saving ? 'Menyimpan...' : 'Simpan status'} <CheckIcon /></button>
    </form>
    <Notice type={message?.type || 'success'}>{message?.text}</Notice>
  </section>;
}

function OrdersPanel({ orders, loading, error, search, setSearch, status, setStatus, onRefresh, selectedId, selectedOrder, detailLoading, detailError, onSelect, draft, setDraft, saveStatus, savingStatus, statusMessage }) {
  return <section className="orders-layout">
    <section className="panel orders-panel">
      <div className="section-heading orders-heading"><div><p className="eyebrow">SEMUA PESANAN</p><h2>Riwayat transaksi</h2></div><button className="button button-light button-small" onClick={onRefresh}><ArrowPathIcon /> Segarkan</button></div>
      <div className="orders-tools">
        <label className="search-field"><MagnifyingGlassIcon /><input value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Cari ID, nama, email, telepon" /><button type="button" aria-label="Hapus pencarian" onClick={() => setSearch('')}><XMarkIcon /></button></label>
        <label className="filter-field">Status<select value={status} onChange={(event) => setStatus(event.target.value)}><option value="all">Semua status</option>{STATUSES.map((item) => <option key={item.value} value={item.value}>{item.label}</option>)}</select><ChevronDownIcon /></label>
      </div>
      <Notice>{error}</Notice>
      {loading ? <div className="loading-state"><span className="spinner" /> Memuat transaksi...</div> : orders.length === 0 ? <div className="empty-state"><ReceiptPercentIcon /><h3>Belum ada transaksi</h3><p>Pesanan customer akan muncul setelah checkout.</p></div> :
        <div className="orders-table-wrap"><table className="orders-table"><thead><tr><th>ID pesanan</th><th>Pelanggan</th><th>Waktu</th><th>Total</th><th>Status</th><th /></tr></thead><tbody>{orders.map((order) => <tr key={order.id} className={selectedId === order.id ? 'selected-row' : ''}>
          <td><strong className="order-number">{orderNumber(order.id)}</strong><small>{order.item_count} item</small></td>
          <td><strong>{order.customer_name}</strong><small>{order.email}</small></td>
          <td>{new Date(`${String(order.created_at).replace(' ', 'T')}Z`).toLocaleString('id-ID', { dateStyle: 'medium', timeStyle: 'short' })}</td>
          <td className="table-total">{rupiah(order.total)}</td>
          <td><StatusPill status={order.status} /></td>
          <td><button className={`detail-button ${selectedId === order.id ? 'active' : ''}`} onClick={() => onSelect(order.id)}>{selectedId === order.id ? 'Tutup' : 'Detail'} <span>→</span></button></td>
        </tr>)}</tbody></table></div>}
      <div className="table-footer">Menampilkan {orders.length} transaksi yang sesuai</div>
    </section>
    {selectedId && (detailLoading ? <section className="panel detail-loading"><div className="loading-state"><span className="spinner" /> Memuat detail pesanan...</div></section> : detailError ? <section className="panel"><Notice>{detailError}</Notice></section> : selectedOrder && <OrderDetail order={selectedOrder} draft={draft} setDraft={setDraft} saving={savingStatus} message={statusMessage} onSave={saveStatus} />)}
  </section>;
}

export default function AdminApp() {
  const [apiUrl, setApiUrl] = useState('');
  const [token, setToken] = useState(() => localStorage.getItem('digidaw_desktop_admin_token') || '');
  const [authenticated, setAuthenticated] = useState(false);
  const [checking, setChecking] = useState(Boolean(localStorage.getItem('digidaw_desktop_admin_token')));
  const [loginBusy, setLoginBusy] = useState(false);
  const [loginError, setLoginError] = useState('');
  const [tab, setTab] = useState('products');
  const [products, setProducts] = useState([]);
  const [productLoading, setProductLoading] = useState(false);
  const [form, setForm] = useState(EMPTY_FORM);
  const [editingId, setEditingId] = useState(null);
  const [savingProduct, setSavingProduct] = useState(false);
  const [productError, setProductError] = useState('');
  const [productSuccess, setProductSuccess] = useState('');
  const [orders, setOrders] = useState([]);
  const [ordersLoading, setOrdersLoading] = useState(false);
  const [ordersError, setOrdersError] = useState('');
  const [search, setSearch] = useState('');
  const [status, setStatus] = useState('all');
  const [selectedId, setSelectedId] = useState(null);
  const [selectedOrder, setSelectedOrder] = useState(null);
  const [detailLoading, setDetailLoading] = useState(false);
  const [detailError, setDetailError] = useState('');
  const [statusDraft, setStatusDraft] = useState('pending');
  const [savingStatus, setSavingStatus] = useState(false);
  const [statusMessage, setStatusMessage] = useState(null);
  const [loggingOut, setLoggingOut] = useState(false);

  useEffect(() => { window.digidawDesktop?.getApiBaseUrl().then(setApiUrl); }, []);

  const expireSession = useCallback(() => {
    localStorage.removeItem('digidaw_desktop_admin_token');
    setToken(''); setAuthenticated(false); setProducts([]); setOrders([]);
    setLoginError('Sesi admin berakhir. Silakan masuk kembali.');
  }, []);

  const loadProducts = useCallback(async (silent = false) => {
    if (!silent) setProductLoading(true);
    try {
      setProducts(await apiRequest('/products'));
      setProductError('');
    } catch (error) {
      if (!silent) setProductError(errorMessage(error));
    } finally { if (!silent) setProductLoading(false); }
  }, []);

  const loadOrders = useCallback(async (currentToken, silent = false) => {
    if (!silent) setOrdersLoading(true);
    try {
      setOrders(await apiRequest('/orders', { token: currentToken }));
      setOrdersError('');
    } catch (error) {
      if (error.status === 401) expireSession();
      else if (!silent) setOrdersError(errorMessage(error));
    } finally { if (!silent) setOrdersLoading(false); }
  }, [expireSession]);

  useEffect(() => {
    if (!token) { setChecking(false); setAuthenticated(false); return; }
    let active = true;
    apiRequest('/admin/session', { token }).then(() => {
      if (!active) return;
      setAuthenticated(true); setChecking(false); loadProducts();
    }).catch((error) => {
      if (!active) return;
      localStorage.removeItem('digidaw_desktop_admin_token'); setToken(''); setAuthenticated(false); setChecking(false);
      setLoginError(error.status === 401 ? 'Sesi admin sudah berakhir. Silakan masuk kembali.' : errorMessage(error));
    });
    return () => { active = false; };
  }, [token, loadProducts]);

  useEffect(() => { if (authenticated && tab === 'orders') loadOrders(token); }, [authenticated, tab, token, loadOrders]);
  useEffect(() => {
    if (!authenticated) return undefined;
    const interval = setInterval(() => {
      if (tab === 'products') loadProducts(true);
      if (tab === 'orders') {
        loadOrders(token, true);
        if (selectedId) apiRequest(`/orders/${selectedId}`, { token }).then((detail) => {
          setSelectedOrder(detail);
          setStatusDraft((current) => current === selectedOrder?.status ? detail.status : current);
        }).catch((error) => { if (error.status === 401) expireSession(); });
      }
    }, 10000);
    return () => clearInterval(interval);
  }, [authenticated, tab, token, selectedId, selectedOrder?.status, loadProducts, loadOrders, expireSession]);

  async function signIn(credentials, onSuccess) {
    setLoginBusy(true); setLoginError('');
    try {
      const session = await apiRequest('/admin/login', { method: 'POST', body: credentials });
      localStorage.setItem('digidaw_desktop_admin_token', session.token);
      setToken(session.token); setAuthenticated(true); onSuccess?.();
      await loadProducts();
    } catch (error) { setLoginError(errorMessage(error)); }
    finally { setLoginBusy(false); }
  }

  function resetForm() { setForm(EMPTY_FORM); setEditingId(null); setProductError(''); setProductSuccess(''); }

  async function saveProduct(imageFile) {
    setSavingProduct(true); setProductError(''); setProductSuccess('');
    try {
      const body = { ...form, name: form.name.trim(), description: form.description.trim(), price: Number(form.price), stock: Number(form.stock) };
      if (!Number.isSafeInteger(body.price) || body.price < 0 || !Number.isSafeInteger(body.stock) || body.stock < 0) throw new Error('Harga dan stok harus berupa bilangan bulat nol atau lebih.');
      if (imageFile) body.image_url = (await uploadProductImage(imageFile, token)).image_url;
      await apiRequest(editingId ? `/products/${editingId}` : '/products', { token, method: editingId ? 'PUT' : 'POST', body });
      setProductSuccess(editingId ? 'Produk berhasil diperbarui.' : 'Produk berhasil ditambahkan.');
      setForm(EMPTY_FORM); setEditingId(null); await loadProducts();
      return true;
    } catch (error) {
      if (error.status === 401) expireSession();
      else setProductError(errorMessage(error));
      return false;
    } finally { setSavingProduct(false); }
  }

  function startEdit(product) {
    setEditingId(product.id);
    setForm({ ...product, price: String(product.price), stock: String(product.stock) });
    setProductError(''); setProductSuccess('');
  }

  async function deleteProduct(product) {
    if (!window.confirm(`Hapus produk “${product.name}”?`)) return;
    setProductError(''); setProductSuccess('');
    try {
      await apiRequest(`/products/${product.id}`, { token, method: 'DELETE' });
      if (editingId === product.id) resetForm();
      setProductSuccess('Produk berhasil dihapus.'); await loadProducts();
    } catch (error) {
      if (error.status === 401) expireSession();
      else setProductError(errorMessage(error));
    }
  }

  async function selectOrder(id) {
    if (selectedId === id) { setSelectedId(null); setSelectedOrder(null); return; }
    setSelectedId(id); setSelectedOrder(null); setDetailError(''); setStatusMessage(null); setDetailLoading(true);
    try {
      const order = await apiRequest(`/orders/${id}`, { token });
      setSelectedOrder(order); setStatusDraft(order.status);
    } catch (error) {
      if (error.status === 401) expireSession(); else setDetailError(errorMessage(error));
    } finally { setDetailLoading(false); }
  }

  async function saveStatus() {
    if (!selectedOrder || !STATUSES.some((item) => item.value === statusDraft)) return;
    setSavingStatus(true); setStatusMessage(null);
    try {
      const result = await apiRequest(`/orders/${selectedOrder.id}/status`, { token, method: 'PATCH', body: { status: statusDraft } });
      setOrders((items) => items.map((item) => item.id === selectedOrder.id ? { ...item, status: result.status } : item));
      setSelectedOrder((item) => ({ ...item, status: result.status, status_history: result.status_history || item.status_history }));
      setStatusMessage({ type: 'success', text: 'Status transaksi berhasil diperbarui.' });
    } catch (error) {
      if (error.status === 401) expireSession(); else setStatusMessage({ type: 'error', text: errorMessage(error) });
    } finally { setSavingStatus(false); }
  }

  async function signOut() {
    if (loggingOut) return;
    setLoggingOut(true);
    try { await apiRequest('/admin/logout', { token, method: 'POST' }); } catch { /* sesi dihapus lokal */ }
    localStorage.removeItem('digidaw_desktop_admin_token');
    setToken(''); setAuthenticated(false); setProducts([]); setOrders([]); setSelectedOrder(null);
    resetForm(); setLoginError(''); setLoggingOut(false);
  }

  const visibleOrders = useMemo(() => {
    const query = search.trim().toLowerCase();
    return orders.filter((order) => (status === 'all' || status === order.status)
      && (!query || [order.id, orderNumber(order.id), order.customer_name, order.email, order.phone].some((value) => String(value).toLowerCase().includes(query))));
  }, [orders, search, status]);

  if (checking) return <main className="boot-screen"><span className="spinner" /> Memeriksa sesi admin...</main>;
  if (!authenticated) return <Login onLogin={signIn} busy={loginBusy} error={loginError} apiUrl={apiUrl} />;

  return <div className="app-shell">
    <aside className="sidebar">
      <div className="sidebar-brand"><Brand /><span className="desktop-label">ADMIN DESKTOP</span></div>
      <p className="sidebar-caption">MENU UTAMA</p>
      <nav className="side-nav" aria-label="Menu admin">
        <button className={tab === 'products' ? 'active' : ''} onClick={() => setTab('products')}><CubeIcon /><span>Kelola produk</span></button>
        <button className={tab === 'orders' ? 'active' : ''} onClick={() => setTab('orders')}><ReceiptPercentIcon /><span>Riwayat transaksi</span><b>{orders.length}</b></button>
      </nav>
      <div className="sidebar-bottom"><div className="api-status"><span className="connection-dot" /><div><small>TERHUBUNG KE API</small><code>{apiUrl || 'localhost:3000'}</code></div></div><button className="logout-button" onClick={signOut} disabled={loggingOut}><ArrowRightStartOnRectangleIcon /><span>{loggingOut ? 'Keluar...' : 'Keluar dari admin'}</span></button></div>
    </aside>
    <main className="main-area">
      <header className="topbar"><div><p className="eyebrow">DIGIDAW TECH / ADMIN</p><h1>{tab === 'products' ? 'Kelola produk' : 'Riwayat transaksi'}<span className="blue-dot">.</span></h1></div><div className="topbar-right"><span className="live-indicator"><i /> Data tersinkron via API</span><span className="avatar">A</span></div></header>
      <div className="content-area">
        {tab === 'products' ? <ProductPanel products={products} loading={productLoading} apiUrl={apiUrl} formProps={{ form, setForm, editingId, saving: savingProduct, error: productError, success: productSuccess, onSave: saveProduct, onReset: resetForm, apiUrl }} onRefresh={() => loadProducts()} onEdit={startEdit} onDelete={deleteProduct} /> :
          <OrdersPanel orders={visibleOrders} loading={ordersLoading} error={ordersError} search={search} setSearch={setSearch} status={status} setStatus={setStatus} onRefresh={() => loadOrders(token)} selectedId={selectedId} selectedOrder={selectedOrder} detailLoading={detailLoading} detailError={detailError} onSelect={selectOrder} draft={statusDraft} setDraft={(value) => { setStatusDraft(value); setStatusMessage(null); }} saveStatus={saveStatus} savingStatus={savingStatus} statusMessage={statusMessage} />}
      </div>
    </main>
  </div>;
}
