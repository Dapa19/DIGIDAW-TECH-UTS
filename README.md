# Digidaw Tech

Website e-commerce sederhana untuk katalog komponen PC. Frontend menggunakan React + Vite, backend menggunakan Express, dan data tersimpan secara permanen di SQLite3.

## Fitur

- Katalog dan detail produk yang mengambil data dari REST API.
- Admin dengan login sederhana untuk menambah, mengubah, dan menghapus produk.
- Checkout tanpa login dengan alamat pelanggan, pilihan beberapa produk, dan kuantitas. Dialog sukses menampilkan ID pesanan untuk disalin.
- Backend menghitung ulang harga, memvalidasi stok, menyimpan customer/pesanan/item dalam satu transaksi, lalu mengurangi stok.
- Admin dapat mengelola produk, melihat semua riwayat transaksi, mengubah status, mencari pelanggan/nomor, dan memfilter status.
- Setiap perubahan status dicatat secara atomik di riwayat status dan ditampilkan di web admin, desktop admin, serta pelacakan pesanan mobile/web.
- Customer dapat mengecek status pesanan lewat menu Cek pesanan menggunakan ID, email, atau nomor telepon tanpa melihat riwayat umum.
- Aplikasi mobile Expo khusus customer menggunakan API dan database backend yang sama dengan website. Status pesanan diperbarui otomatis saat layar pelacakan terbuka.
- Tampilan responsif dengan warna putih, biru, dan hitam tanpa gradient.

## Persyaratan

- Node.js 20.19 atau lebih baru dan npm.
- Dua terminal untuk menjalankan backend dan frontend.
- Untuk aplikasi mobile: Expo Go dan ponsel serta komputer pada jaringan Wi-Fi yang sama (untuk pengujian lokal).

## Menjalankan aplikasi

Terminal 1:

```bash
cd backend
npm install
npm run dev
```

API berjalan di `http://localhost:3000/api`. Pada start pertama, database `backend/data/digidaw.sqlite` dibuat otomatis, termasuk empat tabel dan tujuh produk awal. File database tidak di-commit.

Terminal 2:

```bash
cd frontend
npm install
npm run dev
```

Buka URL Vite yang tampil di terminal (biasanya `http://localhost:5173`). Bila URL API berbeda, buat `frontend/.env` dari `frontend/.env.example` dan ubah `VITE_API_URL`.

## Aplikasi mobile lokal

Aplikasi Expo berada di folder `mobile/`. Aplikasi ini hanya untuk customer dan memakai endpoint backend yang sama seperti website. Karena itu, checkout dari ponsel tersimpan di database SQLite backend dan muncul di halaman riwayat admin web.

1. Jalankan backend seperti langkah di atas dan biarkan tetap aktif.
2. Salin `mobile/.env.example` menjadi `mobile/.env`.
3. Hubungkan Mac dan ponsel ke hotspot yang sama. Expo Go mendeteksi IP komputer dari alamat Metro; biasanya `EXPO_PUBLIC_API_URL` boleh dibiarkan kosong. Jika kamu pernah membuat `mobile/.env` berisi IP lama, hapus file itu atau ganti nilainya dengan IP hotspot Mac, misalnya `http://172.20.10.2:3000/api`. Di Mac, IP Wi-Fi dapat dilihat dengan `ipconfig getifaddr en0`. Jangan pakai `localhost` untuk ponsel fisik.
4. Untuk Android Emulator, gunakan `http://10.0.2.2:3000/api`. Untuk iOS Simulator, gunakan `http://localhost:3000/api`.
5. Jalankan Expo dalam mode LAN:

   ```bash
   cd mobile
   npm install
   npx expo start --lan --go
   ```

6. Scan QR code dengan Expo Go. Pastikan Mac dan ponsel sama-sama tersambung ke hotspot tersebut. Cek koneksi API dan SQLite dengan membuka `http://IP-MAC:3000/api/health` dari browser ponsel; respons harus menampilkan `api: "ok"` dan `database: "ok"`. Coba katalog dan checkout, lalu pastikan transaksi terlihat pada `/admin` di web. Status yang admin ubah diperbarui otomatis maksimal sekitar 10 detik saat layar pelacakan terbuka.

`mobile/.env` berisi override alamat lokal dan tidak di-commit. Jika ponsel tidak tersambung, pastikan IP hotspot Mac benar, backend aktif, firewall macOS mengizinkan koneksi masuk Node.js, dan hotspot tidak mengaktifkan client isolation untuk perangkat yang terhubung.

## Aplikasi admin desktop (Electron)

Aplikasi desktop khusus admin menggunakan API dan database yang sama dengan website dan mobile. Perubahan produk dan status pesanan disimpan oleh backend, lalu katalog/riwayat di klien lain diperbarui melalui refresh berkala. Backend harus tetap hidup dan dapat dijangkau.

Terminal 1, jalankan backend seperti langkah di atas. Terminal 2:

```bash
cd desktop
npm install
npm run dev
```

Panel desktop dapat login, tambah/edit/hapus produk, unggah gambar, mencari dan memfilter transaksi, melihat detail pelanggan/item/alamat, serta mengubah status. Desktop memuat ulang tab aktif setiap 10 detik. API default adalah `http://localhost:3000/api`; untuk backend di alamat lain, jalankan dengan `DIGIDAW_API_URL=http://ALAMAT-BACKEND:3000/api npm run dev`.

Untuk membuat installer pada komputer yang menjalankan perintah:

```bash
npm run dist
```

Installer macOS dihasilkan sebagai DMG. Backend tetap perlu dijalankan terpisah dan aplikasi desktop harus dikonfigurasi untuk alamat API yang dapat dijangkaunya.

## Endpoint API

Semua endpoint memakai prefix `http://localhost:3000/api`.

| Method | Endpoint | Kegunaan |
| --- | --- | --- |
| POST | `/admin/login` | Login admin dan menerima token sesi |
| GET | `/admin/session` | Memeriksa sesi admin |
| POST | `/admin/logout` | Mengakhiri sesi admin |
| GET | `/products` | Daftar produk |
| GET | `/products/:id` | Detail produk |
| POST | `/products` | Tambah produk (perlu login admin) |
| PUT | `/products/:id` | Ubah produk (perlu login admin) |
| DELETE | `/products/:id` | Hapus produk (perlu login admin, produk yang sudah dipesan tidak bisa dihapus) |
| POST | `/orders` | Checkout dan simpan pesanan |
| POST | `/orders/lookup` | Cari status pesanan dengan ID, email, atau telepon |
| GET | `/orders` | Riwayat pesanan (perlu login admin) |
| GET | `/orders/:id` | Detail pesanan (perlu login admin) |
| PATCH | `/orders/:id/status` | Ubah status transaksi (perlu login admin) |

Kredensial demo Admin: username `superadmin`, password `admin123`. Kredensial tetap dan tidak tersedia fitur ubah password.

Contoh body untuk menambah produk:

```json
{
  "name": "AMD Ryzen 5 5600",
  "category": "Processor",
  "description": "6 core, 12 thread.",
  "price": 1899000,
  "stock": 10,
  "image_url": ""
}
```

Contoh body checkout (frontend tidak mengirim harga atau total):

```json
{
  "customer": { "name": "Dina", "email": "dina@example.com", "phone": "08123456789", "address": "Jl. Melati No. 12, Bandung" },
  "items": [
    { "product_id": 1, "quantity": 1 },
    { "product_id": 4, "quantity": 2 }
  ]
}
```

Respons sukses berbentuk `{ "success": true, "data": ... }`; respons error berbentuk `{ "success": false, "message": "..." }`.

## Cara mencoba alur UTS

1. Jalankan kedua server dan buka katalog. Produk tampil dari `GET /products`.
2. Buka URL `/admin` secara langsung dan masuk menggunakan kredensial demo. Tambahkan produk; pastikan produk muncul di katalog setelah disimpan. Coba edit dan hapus.
3. Buka Checkout, isi nama/email/telepon/alamat, pilih lebih dari satu produk dan kuantitas, lalu buat pesanan. Salin ID dari dialog “Checkout berhasil”.
4. Buka menu Cek pesanan dan cari dengan ID, email, atau telepon.
5. Buka `/admin` → Riwayat transaksi. Cari/filter pesanan, buka detail, ubah status dua kali, lalu cek seluruh urutan status tampil di detail admin desktop/web dan pelacakan customer web/mobile. Perubahan klien lain muncul setelah refresh berkala.
6. Ulangi checkout melebihi stok untuk melihat validasi server. Pesanan yang gagal tidak mengurangi stok.

## Catatan

- Harga disimpan sebagai integer rupiah.
- Foreign key SQLite diaktifkan pada koneksi aplikasi.
- Tabel `order_status_history` dibuat dan diisi status awal pesanan lama secara otomatis saat backend start. Perubahan status baru dan baris riwayatnya disimpan dalam satu transaksi; menyimpan status yang sama tidak membuat entri duplikat.
- Riwayat pesanan mempertahankan produk yang dibeli; produk yang sudah direferensikan pesanan tidak dapat dihapus.
- Alamat checkout disimpan sebagai snapshot `shipping_address` pada setiap pesanan. Database yang sudah ada dimigrasikan otomatis saat backend dijalankan.
- Sesi admin tersimpan di memori backend dan berakhir saat logout atau backend dimulai ulang.
- Ini proyek demonstrasi lokal tanpa payment gateway.
