import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ActivityIndicator, AppState, Image, KeyboardAvoidingView, Platform, Pressable,
  Modal, RefreshControl, ScrollView, StatusBar, StyleSheet, Text,
  TextInput, View
} from 'react-native';
import { ArrowsUpDownIcon, HomeIcon, ReceiptPercentIcon, ShoppingCartIcon } from 'react-native-heroicons/solid';
import { apiRequest, resolveImageUrl, rupiah } from './src/api';

const BLUE = '#2458dc';
const INK = '#101927';
const MUTED = '#748094';
const LINE = '#e6eaf0';
const MIN_SKELETON_DURATION = 1000;
const waitForMinimumDuration = (startedAt) => new Promise((resolve) => setTimeout(resolve, Math.max(0, MIN_SKELETON_DURATION - (Date.now() - startedAt))));
const STATUS = {
  pending: { label: 'Menunggu', background: '#f0f2f5', color: '#5e6878' },
  processing: { label: 'Diproses', background: '#edf3ff', color: BLUE },
  completed: { label: 'Selesai', background: '#eaf6f0', color: '#26724f' },
  cancelled: { label: 'Dibatalkan', background: '#fff0ef', color: '#ad4d48' }
};

function orderCode(id) {
  return `#${String(id).padStart(4, '0')}`;
}

function Brand({ compact = false }) {
  return <View style={styles.brandRow}>
    <View style={styles.brandMark}><Text style={styles.brandMarkText}>D</Text></View>
    {!compact && <Text style={styles.brandName}>digidaw<Text style={styles.brandLight}>tech</Text></Text>}
  </View>;
}

function Header({ onCart, cartCount, onHome }) {
  return <View style={styles.header}>
    <Pressable onPress={onHome} accessibilityRole="button" accessibilityLabel="Ke katalog"><Brand /></Pressable>
    <Pressable onPress={onCart} style={styles.headerCart} accessibilityRole="button" accessibilityLabel={`Keranjang, ${cartCount} produk`}>
      <ShoppingCartIcon size={21} color={INK} />
      {cartCount > 0 && <View style={styles.cartBadge}><Text style={styles.cartBadgeText}>{cartCount}</Text></View>}
    </Pressable>
  </View>;
}

function Button({ children, onPress, disabled, secondary = false, style }) {
  return <Pressable onPress={onPress} disabled={disabled} style={({ pressed }) => [
    styles.button, secondary ? styles.buttonSecondary : styles.buttonPrimary,
    disabled && styles.buttonDisabled, pressed && !disabled && styles.buttonPressed, style
  ]}>
    {typeof children === 'string' ? <Text style={secondary ? styles.buttonSecondaryText : styles.buttonPrimaryText}>{children}</Text> : children}
  </Pressable>;
}

function Notice({ message, success = false }) {
  if (!message) return null;
  return <View style={[styles.notice, success ? styles.noticeSuccess : styles.noticeError]}><Text style={success ? styles.noticeSuccessText : styles.noticeErrorText}>{message}</Text></View>;
}

function ProductVisual({ product, large = false, compact = false }) {
  const proxyImageUrl = resolveImageUrl(product.image_url, product.id);
  const directImageUrl = resolveImageUrl(product.image_url);
  const [imageAttempt, setImageAttempt] = useState(0);
  const imageUrl = imageAttempt === 0 ? proxyImageUrl : directImageUrl;
  const imageFailed = !imageUrl || imageAttempt > (directImageUrl && directImageUrl !== proxyImageUrl ? 1 : 0);
  useEffect(() => setImageAttempt(0), [proxyImageUrl, directImageUrl]);
  function handleImageError(event) {
    if (imageAttempt === 0 && directImageUrl && directImageUrl !== proxyImageUrl) {
      setImageAttempt(1);
      return;
    }
    console.warn(`[Digidaw] Gambar produk ${product.id} gagal dimuat dari ${imageUrl}: ${event.nativeEvent?.error || 'unknown error'}`);
    setImageAttempt(2);
  }
  return <View style={[styles.productVisual, large && styles.productVisualLarge, compact && styles.productVisualCompact]}>
    {!imageFailed ? <Image source={{ uri: imageUrl }} style={styles.productImage} resizeMode="contain" onError={handleImageError} /> : <>
      <Text style={styles.visualCategory}>{product.category?.toUpperCase()}</Text>
      <View style={styles.visualChip}><Text style={styles.visualChipText}>{product.category?.toLowerCase() === 'processor' ? '◉' : product.category?.toLowerCase() === 'ram' ? '▥' : product.category?.toLowerCase() === 'motherboard' ? '⌘' : product.category?.toLowerCase() === 'power supply' ? 'ϟ' : '▰'}</Text></View>
      <Text style={styles.visualName} numberOfLines={2}>{product.name}</Text>
      <Text style={styles.visualFoot}>DIGIDAW SELECT</Text>
    </>}
  </View>;
}

function ProductCard({ product, onPress }) {
  return <Pressable onPress={onPress} style={({ pressed }) => [styles.productCard, pressed && styles.cardPressed]}>
    <ProductVisual product={product} />
    <View style={styles.productCardMeta}><Text style={styles.categoryText} numberOfLines={1}>{product.category}</Text><Text style={[styles.stockText, product.stock < 1 && styles.stockOut]}>{product.stock > 0 ? `${product.stock} tersedia` : 'Stok habis'}</Text></View>
    <Text style={styles.productCardName} numberOfLines={2}>{product.name}</Text>
    <View style={styles.productCardBottom}><Text style={styles.productPrice}>{rupiah(product.price)}</Text><Text style={styles.cardArrow}>↗</Text></View>
  </Pressable>;
}

function SkeletonBlock({ style }) { return <View style={[styles.skeletonBlock, style]} />; }
function ProductSkeletons() { return <View style={styles.productGrid} accessibilityLabel="Memuat katalog" accessibilityState={{ busy: true }}>{Array.from({ length: 6 }, (_, index) => <View key={index} style={styles.productCard}><SkeletonBlock style={styles.productVisual} /><View style={styles.productCardMeta}><SkeletonBlock style={styles.skeletonCategory} /><SkeletonBlock style={styles.skeletonStock} /></View><SkeletonBlock style={styles.skeletonProductName} /><View style={styles.productCardBottom}><SkeletonBlock style={styles.skeletonPrice} /><SkeletonBlock style={styles.skeletonArrow} /></View></View>)}</View>; }
function OrderSkeletons() { return <View style={styles.skeletonOrderList} accessibilityLabel="Memuat pesanan" accessibilityState={{ busy: true }}>{[0, 1].map((key) => <View key={key} style={styles.orderCard}><View style={styles.orderCardTop}><View><SkeletonBlock style={styles.skeletonIdLabel} /><SkeletonBlock style={styles.skeletonOrderId} /></View><SkeletonBlock style={styles.skeletonStatus} /></View><View style={styles.orderMetaRow}><SkeletonBlock style={styles.skeletonDate} /><SkeletonBlock style={styles.skeletonItemCount} /></View><View style={styles.orderTotalRow}><SkeletonBlock style={styles.skeletonTotalLabel} /><SkeletonBlock style={styles.skeletonTotal} /></View><View style={styles.customerHistory}><SkeletonBlock style={styles.skeletonHistoryTitle} /><SkeletonBlock style={styles.skeletonHistoryLine} /><SkeletonBlock style={styles.skeletonHistoryLineShort} /></View></View>)}</View>; }

function EmptyState({ title, body, action, onAction }) {
  return <View style={styles.emptyState}><View style={styles.emptyIcon}><Text style={styles.emptyIconText}>○</Text></View><Text style={styles.emptyTitle}>{title}</Text><Text style={styles.emptyBody}>{body}</Text>{action && <Button onPress={onAction} style={styles.emptyButton}>{action}</Button>}</View>;
}

function NavIcon({ name, active }) {
  const color = active ? BLUE : '#8994a4';
  const Icon = name === 'cart' ? ShoppingCartIcon : name === 'receipt' ? ReceiptPercentIcon : HomeIcon;
  return <Icon size={21} color={color} />;
}

function TabBar({ active, onNavigate, cartCount }) {
  const items = [
    { key: 'catalog', icon: 'home', label: 'Beranda' },
    { key: 'checkout', icon: 'cart', label: 'Keranjang', badge: cartCount },
    { key: 'track', icon: 'receipt', label: 'Pesanan' }
  ];
  return <View style={styles.tabBar}>{items.map((item) => <Pressable key={item.key} style={styles.tabItem} onPress={() => onNavigate(item.key)} accessibilityRole="button" accessibilityLabel={item.label}>
    <View><NavIcon name={item.icon} active={active === item.key} />{item.badge > 0 && <View style={styles.tabBadge}><Text style={styles.tabBadgeText}>{item.badge}</Text></View>}</View>
    <Text style={[styles.tabLabel, active === item.key && styles.tabLabelActive]}>{item.label}</Text>
  </Pressable>)}</View>;
}

const SORT_OPTIONS = [
  { key: 'default', label: 'Default (Terbaru)' },
  { key: 'price-asc', label: 'Harga: Termurah' },
  { key: 'price-desc', label: 'Harga: Termahal' },
  { key: 'stock-desc', label: 'Stok: Terbanyak' }
];

function CatalogScreen({ products, loading, error, onRefresh, onSelect, search, setSearch, category, setCategory, sort, setSort }) {
  const [sortModalVisible, setSortModalVisible] = useState(false);
  const categories = ['Semua', ...new Set(products.map((item) => item.category))];
  const visibleProducts = useMemo(() => {
    const filtered = products.filter((product) => (category === 'Semua' || product.category === category)
      && product.name.toLowerCase().includes(search.trim().toLowerCase()));
    if (sort === 'price-asc') return filtered.sort((a, b) => Number(a.price) - Number(b.price));
    if (sort === 'price-desc') return filtered.sort((a, b) => Number(b.price) - Number(a.price));
    if (sort === 'stock-desc') return filtered.sort((a, b) => Number(b.stock) - Number(a.stock));
    return filtered;
  }, [products, category, search, sort]);
  if (loading && products.length === 0) return <ScrollView contentContainerStyle={styles.screenContent} refreshControl={<RefreshControl refreshing={loading} onRefresh={onRefresh} tintColor={BLUE} />}><View style={styles.heroCard}><SkeletonBlock style={styles.skeletonHeroEyebrow} /><SkeletonBlock style={styles.skeletonHeroTitle} /><SkeletonBlock style={styles.skeletonHeroBody} /><SkeletonBlock style={styles.skeletonHeroBodyShort} /></View><View style={styles.catalogHeading}><View><SkeletonBlock style={styles.skeletonHeadingLabel} /><SkeletonBlock style={styles.skeletonHeadingTitle} /></View><SkeletonBlock style={styles.skeletonCount} /></View><SkeletonBlock style={styles.skeletonSearch} /><View style={styles.categoryRow}><SkeletonBlock style={styles.skeletonPill} /><SkeletonBlock style={styles.skeletonPill} /><SkeletonBlock style={styles.skeletonPill} /></View><ProductSkeletons /></ScrollView>;
  return <ScrollView contentContainerStyle={styles.screenContent} refreshControl={<RefreshControl refreshing={loading} onRefresh={onRefresh} tintColor={BLUE} />} keyboardShouldPersistTaps="handled">
    <View style={styles.heroCard}>
      <Text style={styles.eyebrow}><Text style={styles.blueDot}>●</Text> KOMPONEN PC, DIKURASI</Text>
      <Text style={styles.heroTitle}>Build your<Text style={styles.heroBlue}> next chapter.</Text></Text>
      <Text style={styles.heroDescription}>Komponen pilihan untuk rakitan yang terasa pas. Harga transparan, belanja tanpa ribet.</Text>
      <View style={styles.heroFooter}><Text style={styles.heroFootLabel}>DIGIDAW TECH / 01</Text><Text style={styles.heroArrow}>↘</Text></View>
    </View>
    <View style={styles.catalogHeading}><View><Text style={styles.eyebrow}>PILIH KOMPONENMU</Text><Text style={styles.sectionTitle}>Katalog<Text style={styles.bluePeriod}>.</Text></Text></View><View style={styles.catalogActions}><Text style={styles.countLabel}>{visibleProducts.length} produk</Text><Pressable onPress={() => setSortModalVisible(true)} style={[styles.sortButton, sort !== 'default' && styles.sortButtonActive]} accessibilityRole="button" accessibilityLabel="Urutkan katalog"><ArrowsUpDownIcon size={14} color={sort !== 'default' ? '#fff' : INK} /><Text style={[styles.sortButtonText, sort !== 'default' && styles.sortButtonTextActive]}>Urutkan{sort !== 'default' ? ' •' : ''}</Text></Pressable></View></View>
    <Modal visible={sortModalVisible} transparent animationType="fade" onRequestClose={() => setSortModalVisible(false)}>
      <Pressable style={styles.sortOverlay} onPress={() => setSortModalVisible(false)}>
        <View style={styles.sortModal}>
          <Text style={styles.sortModalTitle}>Urutkan produk</Text>
          {SORT_OPTIONS.map((option) => <Pressable key={option.key} onPress={() => { setSort(option.key); setSortModalVisible(false); }} style={styles.sortOption} accessibilityRole="button">
            <Text style={[styles.sortOptionText, sort === option.key && styles.sortOptionTextActive]}>{option.label}</Text>
            {sort === option.key && <Text style={styles.sortSelected}>✓</Text>}
          </Pressable>)}
        </View>
      </Pressable>
    </Modal>
    <View style={styles.searchBox}><Text style={styles.searchIcon}>⌕</Text><TextInput value={search} onChangeText={setSearch} placeholder="Cari komponen" placeholderTextColor="#98a2b2" style={styles.searchInput} returnKeyType="search" /></View>
    <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.categoryRow}>{categories.map((item) => <Pressable key={item} onPress={() => setCategory(item)} style={[styles.categoryPill, category === item && styles.categoryPillActive]}><Text style={[styles.categoryPillText, category === item && styles.categoryPillTextActive]}>{item}</Text></Pressable>)}</ScrollView>
    <Notice message={error} />
    {!error && !loading && visibleProducts.length === 0 ? <EmptyState title="Produk belum tersedia" body={search ? 'Coba kata kunci lain atau pilih kategori berbeda.' : 'Produk yang ditambahkan admin akan muncul di sini.'} action={search ? 'Hapus pencarian' : undefined} onAction={() => setSearch('')} /> : <View style={styles.productGrid}>{visibleProducts.map((product) => <ProductCard key={product.id} product={product} onPress={() => onSelect(product)} />)}</View>}
    <View style={styles.sharedDataNote}><View style={styles.noteDot} /><Text style={styles.sharedDataText}>Katalog tersinkron dari Digidaw Tech</Text></View>
  </ScrollView>;
}

function ProductDetailScreen({ product, loading, error, onBack, onAdd }) {
  if (loading) return <ScrollView contentContainerStyle={styles.screenContent}><SkeletonBlock style={styles.skeletonBack} /><SkeletonBlock style={styles.skeletonDetailVisual} /><SkeletonBlock style={styles.skeletonHeadingLabel} /><SkeletonBlock style={styles.skeletonDetailTitle} /><SkeletonBlock style={styles.skeletonDetailPrice} /><SkeletonBlock style={styles.skeletonDetailBody} /><SkeletonBlock style={styles.skeletonDetailBodyShort} /><SkeletonBlock style={styles.skeletonDetailButton} /></ScrollView>;
  if (error || !product) return <View style={styles.screenContent}><Notice message={error || 'Produk tidak ditemukan.'} /><Button secondary onPress={onBack}>Kembali ke katalog</Button></View>;
  return <ScrollView contentContainerStyle={styles.screenContent}>
    <Pressable onPress={onBack} style={styles.backButton}><Text style={styles.backText}>←  Kembali ke katalog</Text></Pressable>
    <ProductVisual product={product} large />
    <View style={styles.detailSection}><Text style={styles.eyebrow}>{product.category?.toUpperCase()} / DIGIDAW SELECT</Text><Text style={styles.detailTitle}>{product.name}</Text><Text style={styles.detailPrice}>{rupiah(product.price)}</Text><Text style={styles.detailDescription}>{product.description || 'Komponen pilihan untuk melengkapi rakitan PC Anda.'}</Text>
      <View style={styles.detailStockRow}><View style={[styles.stockIndicator, product.stock < 1 && styles.stockIndicatorOut]} /><Text style={styles.detailStock}>{product.stock > 0 ? `${product.stock} unit tersedia` : 'Stok habis'}</Text></View>
      <Button onPress={() => onAdd(product)} disabled={product.stock < 1} style={styles.fullButton}>{product.stock < 1 ? 'Stok habis' : 'Tambah ke keranjang  →'}</Button>
      <View style={styles.detailInfo}><Text style={styles.detailInfoTitle}>Belanja dengan tenang</Text><Text style={styles.detailInfoBody}>Harga dan stok selalu mengikuti data terbaru dari admin Digidaw Tech.</Text></View>
    </View>
  </ScrollView>;
}

function CartScreen({ products, cart, setQuantity, onBrowse, onCheckout }) {
  const selected = products.filter((product) => cart[product.id] > 0);
  const estimate = selected.reduce((sum, product) => sum + product.price * cart[product.id], 0);
  return <ScrollView contentContainerStyle={styles.screenContent}>
    <View style={styles.pageHeading}><Text style={styles.eyebrow}>SIAPKAN PESANAN</Text><Text style={styles.sectionTitle}>Keranjang<Text style={styles.bluePeriod}>.</Text></Text><Text style={styles.pageDescription}>Periksa pilihan komponenmu sebelum checkout.</Text></View>
    {selected.length === 0 ? <EmptyState title="Keranjang masih kosong" body="Jelajahi katalog dan tambahkan komponen yang kamu butuhkan." action="Jelajahi katalog" onAction={onBrowse} /> : <>
      {selected.map((product) => <View style={styles.cartItem} key={product.id}><ProductVisual product={product} compact /><View style={styles.cartItemInfo}><Text style={styles.categoryText}>{product.category}</Text><Text style={styles.cartItemName}>{product.name}</Text><Text style={styles.productPrice}>{rupiah(product.price)}</Text><View style={styles.quantityStepper}><Pressable onPress={() => setQuantity(product, cart[product.id] - 1)} style={styles.stepButton}><Text style={styles.stepText}>−</Text></Pressable><Text style={styles.stepValue}>{cart[product.id]}</Text><Pressable disabled={cart[product.id] >= product.stock} onPress={() => setQuantity(product, cart[product.id] + 1)} style={[styles.stepButton, cart[product.id] >= product.stock && styles.stepDisabled]}><Text style={styles.stepText}>+</Text></Pressable><Pressable onPress={() => setQuantity(product, 0)} style={styles.removeButton}><Text style={styles.removeText}>Hapus</Text></Pressable></View></View></View>)}
      <View style={styles.summaryCard}><Text style={styles.eyebrow}>RINGKASAN PESANAN</Text><View style={styles.summaryLine}><Text style={styles.summaryMuted}>Jumlah produk</Text><Text style={styles.summaryValue}>{selected.reduce((sum, item) => sum + cart[item.id], 0)} unit</Text></View><View style={styles.summaryTotal}><Text style={styles.summaryTotalLabel}>Estimasi total</Text><Text style={styles.summaryTotalValue}>{rupiah(estimate)}</Text></View><Text style={styles.summaryHint}>Total final dihitung ulang oleh server dari harga database.</Text><Button onPress={onCheckout} style={styles.fullButton}>Lanjut checkout  →</Button></View>
    </>}
  </ScrollView>;
}

function CheckoutScreen({ products, cart, customer, setCustomer, submitting, error, onBack, onSubmit }) {
  const selected = products.filter((product) => cart[product.id] > 0);
  const estimate = selected.reduce((sum, product) => sum + product.price * cart[product.id], 0);
  return <KeyboardAvoidingView style={styles.flex} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
    <ScrollView contentContainerStyle={styles.screenContent} keyboardShouldPersistTaps="handled">
      <Pressable onPress={onBack} style={styles.backButton}><Text style={styles.backText}>←  Kembali ke keranjang</Text></Pressable>
      <View style={styles.pageHeading}><Text style={styles.eyebrow}>SELANGKAH LAGI</Text><Text style={styles.sectionTitle}>Checkout<Text style={styles.bluePeriod}>.</Text></Text><Text style={styles.pageDescription}>Isi data pengiriman agar pesanan dapat diproses.</Text></View>
      <Notice message={error} />
      <Text style={styles.formSectionTitle}>01 / RINGKASAN ITEM</Text>
      {selected.map((product) => <View style={styles.checkoutLine} key={product.id}><Text style={styles.checkoutProductName} numberOfLines={2}>{product.name} <Text style={styles.checkoutQuantity}>× {cart[product.id]}</Text></Text><Text style={styles.checkoutSubtotal}>{rupiah(product.price * cart[product.id])}</Text></View>)}
      <View style={styles.checkoutTotal}><Text style={styles.summaryTotalLabel}>Estimasi total</Text><Text style={styles.summaryTotalValue}>{rupiah(estimate)}</Text></View>
      <Text style={[styles.formSectionTitle, styles.customerSectionTitle]}>02 / DATA PENGIRIMAN</Text>
      <Field label="Nama lengkap" value={customer.name} onChangeText={(value) => setCustomer({ ...customer, name: value })} placeholder="Nama penerima" autoCapitalize="words" />
      <Field label="Email" value={customer.email} onChangeText={(value) => setCustomer({ ...customer, email: value })} placeholder="nama@email.com" keyboardType="email-address" autoCapitalize="none" />
      <Field label="Nomor telepon" value={customer.phone} onChangeText={(value) => setCustomer({ ...customer, phone: value })} placeholder="08xxxxxxxxxx" keyboardType="phone-pad" />
      <Field label="Alamat lengkap" value={customer.address} onChangeText={(value) => setCustomer({ ...customer, address: value })} placeholder="Jalan, nomor rumah, kota, dan kode pos" multiline />
      <Text style={styles.checkoutPrivacy}>Data pesanan dikirim ke API Digidaw Tech untuk disimpan bersama transaksi.</Text>
      <Button onPress={onSubmit} disabled={submitting || selected.length === 0} style={styles.fullButton}>{submitting ? 'Menyimpan pesanan...' : 'Konfirmasi pesanan  →'}</Button>
    </ScrollView>
  </KeyboardAvoidingView>;
}

function Field({ label, ...props }) {
  return <View style={styles.field}><Text style={styles.fieldLabel}>{label}</Text><TextInput {...props} style={[styles.textInput, props.multiline && styles.textArea]} placeholderTextColor="#98a2b2" textAlignVertical={props.multiline ? 'top' : 'center'} /></View>;
}

function SuccessScreen({ order, onTrack, onCatalog }) {
  const formattedId = orderCode(order.id);
  return <View style={styles.successScreen}><View style={styles.successIcon}><Text style={styles.successIconText}>✓</Text></View><Text style={styles.eyebrow}>DIGIDAW TECH / CHECKOUT</Text><Text style={styles.successTitle}>Checkout berhasil<Text style={styles.bluePeriod}>.</Text></Text><Text style={styles.successDescription}>Pesananmu sudah tersimpan. Simpan ID ini untuk mengecek pembaruan status pesanan.</Text><View style={styles.orderCodeCard}><Text style={styles.orderCodeLabel}>ID PESANAN · TEKAN LAMA UNTUK MENYALIN</Text><Text selectable style={styles.orderCode}>{formattedId}</Text></View><Text style={styles.successTotal}>Total pesanan  <Text style={styles.successTotalValue}>{rupiah(order.total)}</Text></Text><Button onPress={() => onTrack(formattedId)} style={styles.fullButton}>Cek status pesanan  →</Button><Button onPress={onCatalog} secondary style={styles.fullButton}>Kembali belanja</Button></View>;
}

function StatusHistory({ entries = [] }) {
  if (!entries.length) return <Text style={styles.historyEmpty}>Belum ada riwayat status.</Text>;
  return <View style={styles.statusHistory}>{entries.map((entry, index) => {
    const previous = STATUS[entry.previous_status]?.label;
    const current = STATUS[entry.status]?.label || entry.status;
    const title = entry.changed_by === 'system' ? 'Pesanan dibuat' : entry.changed_by === 'migration' ? 'Status awal tersimpan' : 'Status diperbarui admin';
    const date = new Date(`${String(entry.changed_at).replace(' ', 'T')}Z`).toLocaleString('id-ID', { dateStyle: 'medium', timeStyle: 'short' });
    return <View key={entry.id} style={styles.historyRow}>
      <View style={styles.historyRail}>{index < entries.length - 1 && <View style={styles.historyConnector} />}<View style={styles.historyMarker} /></View>
      <View style={styles.historyCopy}><Text style={styles.historyTitle}>{title}</Text><Text style={styles.historyStatus}>{previous ? `${previous} → ` : ''}{current}</Text><Text style={styles.historyDate}>{date}</Text></View>
    </View>;
  })}</View>;
}

function TrackScreen({ identifier, setIdentifier, onSearch, orders, searched, loading, error, onRefresh }) {
  return <ScrollView contentContainerStyle={styles.screenContent} refreshControl={orders.length ? <RefreshControl refreshing={loading} onRefresh={onRefresh} tintColor={BLUE} /> : undefined} keyboardShouldPersistTaps="handled">
    <View style={styles.pageHeading}><Text style={styles.eyebrow}>PEMBARUAN PESANAN</Text><Text style={styles.sectionTitle}>Cek pesanan<Text style={styles.bluePeriod}>.</Text></Text><Text style={styles.pageDescription}>Cari menggunakan ID pesanan, email, atau nomor telepon saat checkout.</Text></View>
    <View style={styles.lookupCard}><Text style={styles.fieldLabel}>ID pesanan / email / nomor telepon</Text><TextInput value={identifier} onChangeText={setIdentifier} placeholder="Contoh: #0007 atau email" placeholderTextColor="#98a2b2" style={styles.textInput} autoCapitalize="none" returnKeyType="search" onSubmitEditing={onSearch} /><Button onPress={onSearch} disabled={loading || !identifier.trim()} style={styles.fullButton}>{loading ? 'Mencari...' : 'Cari pesanan  ⌕'}</Button><Text style={styles.lookupHint}>Hanya transaksi yang sesuai dengan pencarianmu yang ditampilkan.</Text></View>
    <Notice message={error} />
    {loading && !orders.length && <OrderSkeletons />}
    {searched && !loading && !error && orders.length === 0 && <EmptyState title="Pesanan tidak ditemukan" body="Periksa kembali ID, email, atau nomor telepon yang kamu masukkan." />}
    {orders.length > 0 && <View style={styles.resultsSection}><View style={styles.resultHeading}><Text style={styles.eyebrow}>HASIL PENCARIAN</Text><Pressable onPress={onRefresh}><Text style={styles.refreshText}>Perbarui ↻</Text></Pressable></View>{orders.map((order) => {
      const status = STATUS[order.status] || { label: order.status, background: '#f0f2f5', color: MUTED };
      const date = new Date(`${String(order.created_at).replace(' ', 'T')}Z`).toLocaleString('id-ID', { dateStyle: 'medium', timeStyle: 'short' });
      return <View key={order.id} style={styles.orderCard}><View style={styles.orderCardTop}><View><Text style={styles.orderMetaLabel}>ID PESANAN</Text><Text style={styles.orderCardId}>{orderCode(order.id)}</Text></View><View style={[styles.statusPill, { backgroundColor: status.background }]}><Text style={[styles.statusText, { color: status.color }]}>{status.label}</Text></View></View><View style={styles.orderMetaRow}><Text style={styles.orderMetaValue}>{date}</Text><Text style={styles.orderMetaValue}>{order.item_count} item</Text></View><View style={styles.orderTotalRow}><Text style={styles.summaryMuted}>Total pesanan</Text><Text style={styles.orderTotalValue}>{rupiah(order.total)}</Text></View><View style={styles.customerHistory}><Text style={styles.customerHistoryTitle}>Riwayat status</Text><StatusHistory entries={order.status_history} /></View></View>;
    })}<Text style={styles.autoRefreshNote}>Status diperbarui otomatis setiap 10 detik saat layar ini terbuka.</Text></View>}
  </ScrollView>;
}

export default function App() {
  const [page, setPage] = useState('catalog');
  const [products, setProducts] = useState([]);
  const [loadingProducts, setLoadingProducts] = useState(true);
  const [productError, setProductError] = useState('');
  const [selectedProduct, setSelectedProduct] = useState(null);
  const [detailLoading, setDetailLoading] = useState(false);
  const [detailError, setDetailError] = useState('');
  const [cart, setCart] = useState({});
  const [search, setSearch] = useState('');
  const [category, setCategory] = useState('Semua');
  const [sort, setSort] = useState('default');
  const [customer, setCustomer] = useState({ name: '', email: '', phone: '', address: '' });
  const [submitting, setSubmitting] = useState(false);
  const [checkoutError, setCheckoutError] = useState('');
  const [successfulOrder, setSuccessfulOrder] = useState(null);
  const [identifier, setIdentifier] = useState('');
  const [lastLookup, setLastLookup] = useState('');
  const [orders, setOrders] = useState([]);
  const [searched, setSearched] = useState(false);
  const [loadingOrders, setLoadingOrders] = useState(false);
  const [orderError, setOrderError] = useState('');
  const productRequestId = useRef(0);
  const orderRequestId = useRef(0);
  const detailRequestId = useRef(0);
  const cartCount = Object.values(cart).reduce((sum, quantity) => sum + Number(quantity || 0), 0);

  const loadProducts = useCallback(async (showLoading = false) => {
    const requestId = showLoading ? ++productRequestId.current : productRequestId.current;
    const startedAt = Date.now();
    if (showLoading) setLoadingProducts(true);
    setProductError('');
    try {
      const data = await apiRequest('/products');
      if (showLoading && requestId !== productRequestId.current) return data;
      setProducts(data);
      setCart((current) => {
        const refreshedCart = {};
        for (const [id, quantity] of Object.entries(current)) {
          const product = data.find((item) => String(item.id) === id);
          if (product?.stock > 0 && quantity > 0) refreshedCart[id] = Math.min(Number(quantity), product.stock);
        }
        return refreshedCart;
      });
      return data;
    } catch (error) {
      if (!showLoading || requestId === productRequestId.current) setProductError(error.message);
      throw error;
    } finally {
      if (showLoading) await waitForMinimumDuration(startedAt);
      if (requestId === productRequestId.current) setLoadingProducts(false);
    }
  }, []);

  useEffect(() => { loadProducts(true).catch(() => {}); }, [loadProducts]);
  useEffect(() => {
    const subscription = AppState.addEventListener('change', (state) => {
      if (state === 'active') {
        loadProducts().catch(() => {});
        if (lastLookup) refreshOrders(lastLookup).catch(() => {});
      }
    });
    return () => subscription.remove();
  }, [lastLookup, loadProducts]);
  useEffect(() => {
    const timer = setInterval(() => {
      if (['catalog', 'detail', 'cart', 'checkout'].includes(page)) {
        loadProducts().then((data) => {
          if (page === 'detail' && selectedProduct) {
            const latestProduct = data.find((product) => product.id === selectedProduct.id);
            if (latestProduct) setSelectedProduct(latestProduct);
          }
        }).catch(() => {});
      }
      if (lastLookup && page === 'track') refreshOrders(lastLookup, true).catch(() => {});
    }, 10000);
    return () => clearInterval(timer);
  }, [page, lastLookup, loadProducts, selectedProduct]);

  const refreshOrders = useCallback(async (value, quiet = false) => {
    if (!value?.trim()) return;
    const requestId = quiet ? orderRequestId.current : ++orderRequestId.current;
    const startedAt = Date.now();
    if (!quiet) setLoadingOrders(true);
    setOrderError('');
    try {
      const result = await apiRequest('/orders/lookup', {
        method: 'POST', body: JSON.stringify({ identifier: value.trim() })
      });
      setOrders(result);
      setSearched(true);
    } catch (error) {
      if (!quiet) setOrderError(error.message);
    } finally {
      if (!quiet) await waitForMinimumDuration(startedAt);
      if (requestId === orderRequestId.current && !quiet) setLoadingOrders(false);
    }
  }, []);

  const openProduct = async (product) => {
    const requestId = ++detailRequestId.current;
    const startedAt = Date.now();
    setSelectedProduct(product);
    setPage('detail');
    setDetailLoading(true);
    setDetailError('');
    try {
      const freshProduct = await apiRequest(`/products/${product.id}`);
      setSelectedProduct(freshProduct);
    } catch (error) {
      setDetailError(error.message);
    } finally {
      await waitForMinimumDuration(startedAt);
      if (requestId === detailRequestId.current) setDetailLoading(false);
    }
  };

  const addToCart = (product) => {
    setCart((current) => ({ ...current, [product.id]: Math.min((current[product.id] || 0) + 1, product.stock) }));
    setPage('checkout');
  };

  const setQuantity = (product, quantity) => {
    setCart((current) => {
      const next = { ...current };
      if (quantity < 1) delete next[product.id];
      else next[product.id] = Math.min(quantity, product.stock);
      return next;
    });
  };

  const searchOrders = async (value = identifier) => {
    const query = value.trim();
    if (!query) return;
    setIdentifier(query);
    setLastLookup(query);
    setSearched(true);
    setOrders([]);
    await refreshOrders(query);
  };

  const submitOrder = async () => {
    setCheckoutError('');
    const items = products.filter((product) => cart[product.id] > 0)
      .map((product) => ({ product_id: product.id, quantity: cart[product.id] }));
    if (!items.length) {
      setCheckoutError('Keranjang masih kosong. Pilih produk terlebih dahulu.');
      setPage('checkout');
      return;
    }
    setSubmitting(true);
    try {
      const order = await apiRequest('/orders', {
        method: 'POST', body: JSON.stringify({ customer, items })
      });
      setSuccessfulOrder(order);
      setCart({});
      setCustomer({ name: '', email: '', phone: '', address: '' });
      setPage('success');
      loadProducts().catch(() => {});
    } catch (error) {
      setCheckoutError(error.message);
      loadProducts().catch(() => {});
    } finally {
      setSubmitting(false);
    }
  };

  const navigate = (target) => {
    if (target === 'checkout') {
      setCheckoutError('');
      setPage('cart');
      return;
    }
    if (target === 'track') {
      setOrderError('');
      setPage('track');
      return;
    }
    setPage('catalog');
    loadProducts().catch(() => {});
  };

  const setTrackingIdentifier = (value) => setIdentifier(value);
  const currentTab = page === 'track' ? 'track' : page === 'cart' || page === 'checkout' ? 'checkout' : 'catalog';

  return <View style={[styles.safeArea, { paddingTop: Platform.OS === 'android' ? (StatusBar.currentHeight || 0) : 0 }]}>
    <StatusBar barStyle="dark-content" backgroundColor="transparent" translucent />
    <View style={styles.appShell}>
      <Header onHome={() => navigate('catalog')} onCart={() => navigate('checkout')} cartCount={cartCount} />
      <View style={styles.content}>
        {page === 'catalog' && <CatalogScreen products={products} loading={loadingProducts} error={productError} onRefresh={() => loadProducts(true).catch(() => {})} onSelect={openProduct} search={search} setSearch={setSearch} category={category} setCategory={setCategory} sort={sort} setSort={setSort} />}
        {page === 'detail' && <ProductDetailScreen product={selectedProduct} loading={detailLoading} error={detailError} onBack={() => { setPage('catalog'); loadProducts().catch(() => {}); }} onAdd={addToCart} />}
        {page === 'cart' && <CartScreen products={products} cart={cart} setQuantity={setQuantity} onBrowse={() => navigate('catalog')} onCheckout={() => { setCheckoutError(''); setPage('checkout'); }} />}
        {page === 'checkout' && <CheckoutScreen products={products} cart={cart} customer={customer} setCustomer={setCustomer} submitting={submitting} error={checkoutError} onBack={() => setPage('cart')} onSubmit={submitOrder} />}
        {page === 'success' && successfulOrder && <SuccessScreen order={successfulOrder} onTrack={(code) => { setIdentifier(code); setPage('track'); searchOrders(code).catch(() => {}); }} onCatalog={() => navigate('catalog')} />}
        {page === 'track' && <TrackScreen identifier={identifier} setIdentifier={setTrackingIdentifier} onSearch={() => searchOrders().catch(() => {})} orders={orders} searched={searched} loading={loadingOrders} error={orderError} onRefresh={() => refreshOrders(lastLookup || identifier)} />}
      </View>
      <TabBar active={currentTab} onNavigate={navigate} cartCount={cartCount} />
    </View>
  </View>;
}

const styles = StyleSheet.create({
  safeArea: { flex: 1, backgroundColor: '#fff' }, appShell: { flex: 1, backgroundColor: '#fff' }, flex: { flex: 1 },
  header: { height: 58, borderBottomWidth: 1, borderBottomColor: LINE, paddingHorizontal: 18, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', backgroundColor: '#fff' },
  brandRow: { flexDirection: 'row', alignItems: 'center', gap: 9 }, brandMark: { width: 29, height: 29, backgroundColor: BLUE, alignItems: 'center', justifyContent: 'center' }, brandMarkText: { color: '#fff', fontWeight: '800', fontSize: 15 }, brandName: { fontSize: 17, fontWeight: '800', color: INK, letterSpacing: -0.7 }, brandLight: { color: MUTED, fontWeight: '500' },
  headerCart: { width: 40, height: 38, borderWidth: 1, borderColor: LINE, alignItems: 'center', justifyContent: 'center', position: 'relative' }, cartBadge: { minWidth: 18, height: 18, borderRadius: 9, backgroundColor: BLUE, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 4, position: 'absolute', top: -6, right: -6 }, cartBadgeText: { color: '#fff', fontSize: 10, fontWeight: '800' },
  content: { flex: 1 }, screenContent: { paddingHorizontal: 18, paddingTop: 18, paddingBottom: 30 }, centerState: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 12 }, loadingText: { color: MUTED, fontSize: 13, marginTop: 4 },
  heroCard: { padding: 21, backgroundColor: '#f3f6fb', borderWidth: 1, borderColor: '#e8edf5', minHeight: 198, justifyContent: 'center' }, eyebrow: { fontSize: 9, color: '#778397', letterSpacing: 1.1, fontWeight: '700', marginBottom: 10 }, blueDot: { color: BLUE, fontSize: 9 }, heroTitle: { color: INK, fontSize: 31, lineHeight: 36, fontWeight: '800', letterSpacing: -1.4, maxWidth: 300 }, heroBlue: { color: BLUE }, heroDescription: { marginTop: 10, color: '#6d7889', fontSize: 12, lineHeight: 18, maxWidth: 305 }, heroFooter: { marginTop: 16, flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }, heroFootLabel: { fontSize: 8, color: '#8a95a5', letterSpacing: 1 }, heroArrow: { fontSize: 18, color: BLUE },
  catalogHeading: { marginTop: 27, marginBottom: 14, flexDirection: 'row', alignItems: 'flex-end', justifyContent: 'space-between' },
  catalogActions: { alignItems: 'flex-end', gap: 7 }, sectionTitle: { fontSize: 27, color: INK, letterSpacing: -1, fontWeight: '800' }, bluePeriod: { color: BLUE }, countLabel: { color: MUTED, fontSize: 11 },
  sortButton: { minHeight: 30, paddingHorizontal: 9, borderWidth: 1, borderColor: LINE, flexDirection: 'row', alignItems: 'center', gap: 5, backgroundColor: '#fff' }, sortButtonActive: { backgroundColor: INK, borderColor: INK }, sortButtonText: { color: INK, fontSize: 10, fontWeight: '700' }, sortButtonTextActive: { color: '#fff' }, sortOverlay: { flex: 1, justifyContent: 'center', paddingHorizontal: 28, backgroundColor: 'rgba(16,25,39,0.38)' }, sortModal: { backgroundColor: '#fff', paddingHorizontal: 17, paddingTop: 17, paddingBottom: 7, borderRadius: 8 }, sortModalTitle: { color: INK, fontSize: 15, fontWeight: '800', marginBottom: 8 }, sortOption: { minHeight: 46, borderTopWidth: 1, borderTopColor: LINE, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }, sortOptionText: { color: '#5e6878', fontSize: 12, fontWeight: '600' }, sortOptionTextActive: { color: BLUE, fontWeight: '800' }, sortSelected: { color: BLUE, fontSize: 16, fontWeight: '800' },
  searchBox: { height: 46, borderWidth: 1, borderColor: LINE, flexDirection: 'row', alignItems: 'center', paddingHorizontal: 12, gap: 8 }, searchIcon: { color: MUTED, fontSize: 20 }, searchInput: { flex: 1, color: INK, fontSize: 13, paddingVertical: 0 },
  categoryRow: { gap: 8, paddingVertical: 13 }, categoryPill: { paddingHorizontal: 13, height: 32, borderWidth: 1, borderColor: LINE, borderRadius: 18, justifyContent: 'center', backgroundColor: '#fff' }, categoryPillActive: { backgroundColor: INK, borderColor: INK }, categoryPillText: { color: '#606d80', fontSize: 11, fontWeight: '600' }, categoryPillTextActive: { color: '#fff' },
  productGrid: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', rowGap: 13 }, productCard: { width: '48.2%', padding: 9, borderWidth: 1, borderColor: LINE, backgroundColor: '#fff' }, cardPressed: { opacity: 0.84 }, productVisual: { height: 134, backgroundColor: '#f2f5fa', padding: 11, alignItems: 'center', justifyContent: 'center', overflow: 'hidden' }, productVisualLarge: { height: 250, width: '100%', marginBottom: 18 }, productVisualCompact: { width: 92, height: 92, flexShrink: 0 }, productImage: { width: '100%', height: '100%' }, visualCategory: { position: 'absolute', top: 10, left: 11, alignSelf: 'flex-start', color: '#7a879a', fontSize: 8, letterSpacing: 1 }, visualChip: { width: 62, height: 62, backgroundColor: '#152440', alignItems: 'center', justifyContent: 'center', borderWidth: 4, borderColor: '#dbe5f6' }, visualChipText: { color: '#9db8ff', fontSize: 31, fontWeight: '700' }, visualName: { marginTop: 9, color: INK, fontSize: 9, textAlign: 'center', fontWeight: '700' }, visualFoot: { position: 'absolute', bottom: 8, right: 9, color: '#98a4b5', fontSize: 6, letterSpacing: 0.7 }, productCardMeta: { marginTop: 11, flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 4 }, categoryText: { color: MUTED, fontSize: 9, fontWeight: '600', flexShrink: 1 }, stockText: { color: '#32815b', fontSize: 8, fontWeight: '600' }, stockOut: { color: '#ba5d55' }, productCardName: { minHeight: 36, color: INK, marginTop: 6, fontSize: 12, lineHeight: 17, fontWeight: '700' }, productCardBottom: { marginTop: 9, paddingTop: 8, borderTopWidth: 1, borderTopColor: '#eff1f5', flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }, productPrice: { color: INK, fontSize: 11, fontWeight: '800' }, cardArrow: { color: BLUE, fontSize: 17 },
  sharedDataNote: { marginTop: 23, marginBottom: 10, alignItems: 'center', flexDirection: 'row', justifyContent: 'center', gap: 7 }, noteDot: { height: 6, width: 6, borderRadius: 3, backgroundColor: '#46a678' }, sharedDataText: { color: '#8792a3', fontSize: 9 },
  button: { minHeight: 48, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 16, flexDirection: 'row' }, buttonPrimary: { backgroundColor: INK }, buttonSecondary: { borderWidth: 1, borderColor: LINE, backgroundColor: '#fff' }, buttonPrimaryText: { color: '#fff', fontSize: 12, fontWeight: '700' }, buttonSecondaryText: { color: INK, fontSize: 12, fontWeight: '700' }, buttonDisabled: { opacity: 0.48 }, buttonPressed: { opacity: 0.82 }, fullButton: { width: '100%', marginTop: 14 },
  notice: { padding: 13, marginBottom: 12, borderWidth: 1 }, noticeError: { backgroundColor: '#fff3f2', borderColor: '#f5d7d4' }, noticeErrorText: { color: '#a84740', fontSize: 12, lineHeight: 17 }, noticeSuccess: { backgroundColor: '#eef8f3', borderColor: '#d2eadd' }, noticeSuccessText: { color: '#26724f', fontSize: 12 },
  emptyState: { alignItems: 'center', paddingVertical: 38, paddingHorizontal: 18, borderWidth: 1, borderColor: LINE, backgroundColor: '#fff', marginTop: 4 }, emptyIcon: { width: 45, height: 45, borderRadius: 23, backgroundColor: '#edf3ff', alignItems: 'center', justifyContent: 'center', marginBottom: 13 }, emptyIconText: { color: BLUE, fontSize: 26 }, emptyTitle: { fontSize: 15, fontWeight: '800', color: INK }, emptyBody: { color: MUTED, fontSize: 11, lineHeight: 17, textAlign: 'center', marginTop: 6, maxWidth: 260 }, emptyButton: { marginTop: 17 },
  backButton: { alignSelf: 'flex-start', paddingVertical: 5, marginBottom: 16 }, backText: { color: MUTED, fontSize: 12, fontWeight: '600' }, detailSection: { paddingTop: 2 }, detailTitle: { fontSize: 25, lineHeight: 31, letterSpacing: -0.8, color: INK, fontWeight: '800' }, detailPrice: { color: BLUE, fontSize: 20, fontWeight: '800', marginTop: 11 }, detailDescription: { color: '#687486', fontSize: 13, lineHeight: 21, marginTop: 14 }, detailStockRow: { flexDirection: 'row', alignItems: 'center', gap: 8, marginTop: 16 }, stockIndicator: { width: 8, height: 8, borderRadius: 4, backgroundColor: '#40a273' }, stockIndicatorOut: { backgroundColor: '#c55c55' }, detailStock: { color: MUTED, fontSize: 11 }, detailInfo: { backgroundColor: '#f3f6fb', borderLeftWidth: 3, borderLeftColor: BLUE, padding: 13, marginTop: 20 }, detailInfoTitle: { color: INK, fontSize: 11, fontWeight: '700' }, detailInfoBody: { color: MUTED, fontSize: 10, lineHeight: 16, marginTop: 5 },
  pageHeading: { marginBottom: 21 }, pageDescription: { marginTop: 7, color: MUTED, fontSize: 12, lineHeight: 18 }, cartItem: { borderWidth: 1, borderColor: LINE, padding: 10, flexDirection: 'row', gap: 12, marginBottom: 11 }, cartItemInfo: { flex: 1, justifyContent: 'center' }, cartItemName: { color: INK, fontSize: 12, fontWeight: '700', marginTop: 4 }, quantityStepper: { flexDirection: 'row', alignItems: 'center', marginTop: 9 }, stepButton: { width: 27, height: 27, borderWidth: 1, borderColor: LINE, alignItems: 'center', justifyContent: 'center' }, stepText: { color: INK, fontSize: 17, lineHeight: 20 }, stepValue: { minWidth: 30, textAlign: 'center', color: INK, fontSize: 11, fontWeight: '700' }, stepDisabled: { opacity: 0.4 }, removeButton: { paddingHorizontal: 9, paddingVertical: 5, marginLeft: 'auto' }, removeText: { color: '#a94d48', fontSize: 9, fontWeight: '700' }, summaryCard: { marginTop: 10, padding: 16, borderWidth: 1, borderColor: LINE }, summaryLine: { flexDirection: 'row', justifyContent: 'space-between', paddingVertical: 11, borderBottomWidth: 1, borderBottomColor: LINE }, summaryMuted: { color: MUTED, fontSize: 11 }, summaryValue: { color: INK, fontSize: 11, fontWeight: '700' }, summaryTotal: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingTop: 13 }, summaryTotalLabel: { color: INK, fontSize: 12, fontWeight: '600' }, summaryTotalValue: { color: INK, fontSize: 16, fontWeight: '800' }, summaryHint: { color: MUTED, fontSize: 9, lineHeight: 14, marginTop: 8 },
  formSectionTitle: { color: BLUE, fontSize: 9, letterSpacing: 1, fontWeight: '800', marginBottom: 10 }, customerSectionTitle: { marginTop: 23 }, checkoutLine: { flexDirection: 'row', justifyContent: 'space-between', gap: 10, paddingVertical: 11, borderBottomWidth: 1, borderBottomColor: LINE }, checkoutProductName: { flex: 1, color: INK, fontSize: 11, lineHeight: 17 }, checkoutQuantity: { color: MUTED }, checkoutSubtotal: { color: INK, fontSize: 10, fontWeight: '700' }, checkoutTotal: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingTop: 13, paddingBottom: 7 }, field: { marginTop: 13 }, fieldLabel: { color: INK, fontSize: 11, fontWeight: '700', marginBottom: 7 }, textInput: { minHeight: 47, borderWidth: 1, borderColor: LINE, paddingHorizontal: 12, color: INK, fontSize: 12, backgroundColor: '#fff' }, textArea: { minHeight: 92, paddingTop: 12 }, checkoutPrivacy: { color: MUTED, fontSize: 9, lineHeight: 15, marginTop: 14 },
  successScreen: { flex: 1, justifyContent: 'center', padding: 24 }, successIcon: { width: 56, height: 56, borderRadius: 28, alignItems: 'center', justifyContent: 'center', backgroundColor: '#eaf6f0', marginBottom: 22 }, successIconText: { color: '#26724f', fontSize: 29, fontWeight: '600' }, successTitle: { color: INK, fontSize: 28, fontWeight: '800', letterSpacing: -0.8 }, successDescription: { color: MUTED, fontSize: 12, lineHeight: 19, marginTop: 10 }, orderCodeCard: { borderWidth: 1, borderColor: LINE, backgroundColor: '#f8faff', padding: 17, marginTop: 21, alignItems: 'center' }, orderCodeLabel: { color: MUTED, fontSize: 8, letterSpacing: 0.9, fontWeight: '700', textAlign: 'center' }, orderCode: { color: INK, fontSize: 31, fontWeight: '800', letterSpacing: 1.5, marginTop: 8 }, successTotal: { color: MUTED, fontSize: 11, marginTop: 15 }, successTotalValue: { color: INK, fontWeight: '800' },
  lookupCard: { borderWidth: 1, borderColor: LINE, padding: 15, marginBottom: 18 }, lookupHint: { color: MUTED, fontSize: 9, marginTop: 10, lineHeight: 14 }, inlineLoading: { flexDirection: 'row', alignItems: 'center', gap: 9, paddingVertical: 18 }, resultsSection: { marginTop: 6 }, resultHeading: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 10 }, refreshText: { color: BLUE, fontSize: 10, fontWeight: '700' }, orderCard: { borderWidth: 1, borderColor: LINE, padding: 15, marginBottom: 10 }, orderCardTop: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }, orderMetaLabel: { color: MUTED, fontSize: 8, letterSpacing: 0.8 }, orderCardId: { color: INK, fontSize: 18, fontWeight: '800', marginTop: 3 }, statusPill: { paddingHorizontal: 10, paddingVertical: 6, borderRadius: 14 }, statusText: { fontSize: 9, fontWeight: '700' }, orderMetaRow: { flexDirection: 'row', justifyContent: 'space-between', paddingVertical: 13, marginTop: 11, borderTopWidth: 1, borderBottomWidth: 1, borderColor: LINE }, orderMetaValue: { color: MUTED, fontSize: 9 }, orderTotalRow: { flexDirection: 'row', justifyContent: 'space-between', marginTop: 12 }, orderTotalValue: { color: INK, fontSize: 13, fontWeight: '800' }, autoRefreshNote: { color: MUTED, fontSize: 9, textAlign: 'center', marginTop: 4 },
  tabBar: { height: 61, borderTopWidth: 1, borderTopColor: LINE, flexDirection: 'row', backgroundColor: '#fff', justifyContent: 'space-around', alignItems: 'center' }, tabItem: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 3 }, tabIcon: { color: '#8994a4', fontSize: 20, lineHeight: 23 }, tabIconActive: { color: BLUE }, cartNavIcon: { width: 24, height: 23, position: 'relative' }, cartHandle: { position: 'absolute', width: 7, height: 2, left: 1, top: 3, transform: [{ rotate: '45deg' }] }, cartStem: { position: 'absolute', width: 2, height: 14, left: 7, top: 4, transform: [{ rotate: '-13deg' }] }, cartBasket: { position: 'absolute', left: 9, top: 7, width: 13, height: 9, borderLeftWidth: 2, borderRightWidth: 2, borderBottomWidth: 2, transform: [{ skewX: '-10deg' }] }, cartWheel: { position: 'absolute', width: 4, height: 4, borderRadius: 2, bottom: 0 }, cartWheelLeft: { left: 11 }, cartWheelRight: { right: 1 }, receiptNavIcon: { width: 16, height: 20, borderWidth: 1.7, borderRadius: 2, alignItems: 'center', justifyContent: 'center', gap: 3 }, receiptLine: { width: 8, height: 1.5, borderRadius: 1 }, receiptLineShort: { width: 6 }, tabLabel: { color: '#8994a4', fontSize: 9, fontWeight: '600' }, tabLabelActive: { color: BLUE, fontWeight: '800' }, tabBadge: { position: 'absolute', right: -8, top: -3, width: 14, height: 14, borderRadius: 7, backgroundColor: BLUE, alignItems: 'center', justifyContent: 'center' }, tabBadgeText: { color: '#fff', fontSize: 8, fontWeight: '800' },
  customerHistory: { marginTop: 15, paddingTop: 13, borderTopWidth: 1, borderTopColor: LINE }, customerHistoryTitle: { color: INK, fontSize: 10, fontWeight: '800', marginBottom: 12 }, statusHistory: { gap: 0 }, historyRow: { minHeight: 45, flexDirection: 'row', gap: 10 }, historyRail: { width: 11, alignItems: 'center' }, historyConnector: { position: 'absolute', top: 9, bottom: -2, width: 1, backgroundColor: LINE }, historyMarker: { width: 9, height: 9, borderWidth: 2, borderColor: '#fff', borderRadius: 5, backgroundColor: BLUE, marginTop: 2 }, historyCopy: { flex: 1, gap: 3, paddingBottom: 10 }, historyTitle: { color: INK, fontSize: 10, fontWeight: '700' }, historyStatus: { color: MUTED, fontSize: 9 }, historyDate: { color: MUTED, fontSize: 8 }, historyEmpty: { color: MUTED, fontSize: 9 },
  skeletonBlock: { backgroundColor: '#e8eef8', borderRadius: 3, opacity: 0.9 }, skeletonHeroEyebrow: { width: 146, height: 9, marginBottom: 12 }, skeletonHeroTitle: { width: '88%', height: 29, marginBottom: 9 }, skeletonHeroBody: { width: '94%', height: 8, marginTop: 5 }, skeletonHeroBodyShort: { width: '70%', height: 8, marginTop: 6 }, skeletonHeadingLabel: { width: 89, height: 8, marginBottom: 8 }, skeletonHeadingTitle: { width: 152, height: 24 }, skeletonCount: { width: 54, height: 9, marginBottom: 5 }, skeletonSearch: { height: 46, marginBottom: 3 }, skeletonPill: { width: 66, height: 32, borderRadius: 18 }, skeletonCategory: { width: '38%', height: 8 }, skeletonStock: { width: '35%', height: 7 }, skeletonProductName: { height: 10, width: '85%', marginTop: 11 }, skeletonPrice: { width: '58%', height: 10 }, skeletonArrow: { width: 18, height: 18 }, skeletonOrderList: { marginTop: 15 }, skeletonIdLabel: { width: 46, height: 7, marginBottom: 5 }, skeletonOrderId: { width: 73, height: 17 }, skeletonStatus: { width: 75, height: 24, borderRadius: 14 }, skeletonDate: { width: 118, height: 8 }, skeletonItemCount: { width: 42, height: 8 }, skeletonTotalLabel: { width: 62, height: 8 }, skeletonTotal: { width: 86, height: 12 }, skeletonHistoryTitle: { width: 82, height: 9, marginBottom: 10 }, skeletonHistoryLine: { width: '76%', height: 8, marginBottom: 7 }, skeletonHistoryLineShort: { width: '49%', height: 7 }, skeletonBack: { width: 122, height: 10, marginBottom: 17 }, skeletonDetailVisual: { height: 250, width: '100%', marginBottom: 20 }, skeletonDetailTitle: { width: '83%', height: 23, marginBottom: 13 }, skeletonDetailPrice: { width: 108, height: 17, marginBottom: 17 }, skeletonDetailBody: { width: '96%', height: 9, marginBottom: 7 }, skeletonDetailBodyShort: { width: '69%', height: 9, marginBottom: 22 }, skeletonDetailButton: { width: '100%', height: 48 }
});
