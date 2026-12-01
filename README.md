# PreOrderKu — Hermes Capstone UMK P01

**Urus pre-order tanpa pening.**

Aplikasi pesanan pre-order untuk peniaga kuih dan kek dari rumah yang menerima tempahan melalui WhatsApp. Pelanggan mengisi borang, sistem menyimpan pesanan ke n8n Data Table, menghantar notifikasi Telegram kepada peniaga, dan menjana senarai penyediaan setiap malam.

- **Tema:** krim hangat & karamel
- **Reka bentuk:** mobile-first (360px), butang besar, teks BM
- **Teknologi:** HTML + CSS + JavaScript biasa. **Tiada npm, tiada build.**
- **Ujian tempatan:** VS Code + extension **Live Server**

---

## 1. Fail dalam folder ini

| Fail | Fungsi |
|---|---|
| `index.html` | Halaman pesanan pelanggan |
| `dashboard.html` | Papan pemuka peniaga |
| `style.css` | Tema krim & karamel (satu fail untuk kedua-dua halaman) |
| `order.js` | Logik halaman pesanan |
| `dashboard.js` | Logik papan pemuka |
| `config.js` | URL API sebenar (**jangan commit**) |
| `config.example.js` | Templat URL tanpa nilai sebenar |
| `README.md` | Fail ini |

---

## 2. Jalankan secara tempatan

1. Salin `config.example.js` sebagai `config.js` jika belum ada, kemudian isi URL anda:

   ```js
   window.PREORDERKU_CONFIG = {
     API_MENU:  "https://N8N_HOST/webhook/preorderku-menu-umk-p01",
     API_ORDER: "https://N8N_HOST/webhook/preorderku-order-umk-p01",
     API_ADMIN: "https://N8N_HOST/webhook/preorderku-admin-umk-p01"
   };
   ```

2. Untuk ujian n8n, gunakan URL **`webhook-test`** (contoh `https://<N8N_HOST>/webhook-test/preorderku-menu-umk-p01`). Penting: webhook test **hanya mendengar satu panggilan** selepas butang *Execute workflow* diklik dalam n8n. Buka URL test itu dalam pelayar dahulu untuk mengaktifkan listener, kemudian klik Execute di n8n untuk setiap ujian.

3. Dalam VS Code: klik kanan `index.html` → **Open with Live Server**.
   Alamat biasa: `http://127.0.0.1:5500/index.html`

4. Papan pemuka: `http://127.0.0.1:5500/dashboard.html`

> CORS ketiga-tiga webhook hanya membenarkan `http://127.0.0.1:5500` dan `http://localhost:5500`. Jika Live Server menggunakan port lain, CORS akan gagal — tukar port atau kemas kini tetapan `allowedOrigins` dalam n8n.

---

## 3. Aliran kerja

### Pelanggan (`index.html`)

1. Menu dimuatkan dari **Menu API** (`GET`).
2. Pilih menu, perisa, dan kuantiti → **Tambah item**.
3. Pilih tarikh pickup (minimum: hari ini + `min_hari_tempahan`) dan slot.
4. Isi nama dan nombor telefon.
5. Pilih **Deposit** atau **Bayar penuh** — jumlah, deposit dan baki dikira secara langsung.
6. Tandakan persetujuan PDPA → **Hantar pesanan**.
7. Skrin pengesahan memaparkan nombor pesanan besar, ringkasan, baki dan butang WhatsApp.

Harga yang dihantar ke pelayan **tidak diambil kira** — jumlah sentiasa dikira semula oleh workflow 02 daripada harga dalam Data Table.

### Peniaga (`dashboard.html`)

- Penapis: **Hari ini**, **Esok**, **7 hari**, **Semua belum diambil**, **Muat semula**.
- Ringkasan item: bilangan pesanan, jumlah nilai, baki belum diterima, dan kuantiti setiap item.
- Setiap kad: nombor pesanan, nama, slot, ringkasan item, jumlah/deposit/baki, catatan, lencana **⚠️ Menunggu resit** atau **✅ Bayaran disahkan**, dan status semasa.
- Tindakan: **Sahkan bayaran**, **Siap**, **Diambil**, **Batal** (dengan pengesahan).
- Pautan WhatsApp untuk menghubungi pelanggan.

---

## 4. API yang digunakan

| Aksi | Endpoint | Kaedah | Isi |
|---|---|---|---|
| Muat menu | `preorderku-menu-umk-p01` | `GET` | — |
| Hantar pesanan | `preorderku-order-umk-p01` | `POST` form-urlencoded | `nama`, `telefon`, `tarikh_pickup`, `slot_pickup`, `jenis_bayaran`, `items_json`, `catatan`, `setuju_pdpa`, `website` (honeypot) |
| Senarai pesanan | `preorderku-admin-umk-p01` | `POST` form-urlencoded | `aksi=senarai`, `tarikh_dari`, `tarikh_hingga`, `termasuk_batal` |
| Kemas status | `preorderku-admin-umk-p01` | `POST` form-urlencoded | `aksi=kemas_status`, `no_order`, `status`, `status_bayaran` |

Semua permintaan menggunakan `URLSearchParams`. `items_json` dihantar sebagai **string JSON**, bukan objek bersarang.

---

## 5. Keselamatan

- **Jangan letak token, kunci API atau kredensial dalam mana-mana fail di sini.** Halaman ini hanya mengandungi URL awam.
- `config.js` tidak sepatutnya dimasukkan ke repositori awam; tambah ke `.gitignore`.
- **Admin API memulangkan nombor telefon pelanggan.** Ia hanya sesuai untuk ujian sintetik. Sebelum diterbitkan, ia **mesti** dilindungi oleh Header Auth dalam n8n dan disalurkan melalui proksi same-origin di Vercel (lihat fasa seterusnya).
- PIN pentadbir disimpan dalam `sessionStorage` sahaja (hilang apabila tab ditutup) dan dihantar sebagai header `X-Admin-Pin`. Dalam ujian tempatan header ini **diabaikan**; ia akan disemak oleh proksi pelayan nanti.
- Honeypot `website` mesti kekal kosong. Jika diisi, pelayan menolak permintaan.
- Semua teks pengguna dipaparkan menggunakan `textContent`, bukan `innerHTML`.

---

## 6. Apa yang belum dibuat

- Header Auth pada workflow 01, 02, 04.
- Proksi same-origin di Vercel + semakan PIN di pelayan.
- Workflow 03 (Senarai Esok) dan 04 (Admin API) belum diterbitkan.
- Fasa 2: pengekstrakan pesanan daripada teks WhatsApp menggunakan DeepSeek.

---

## 7. Penyelesaian masalah

| Gejala | Punca biasa |
|---|---|
| "Menu tidak dapat dimuatkan" | Listener `webhook-test` tidak aktif, atau workflow 01 belum Execute |
| CORS error | Port Live Server bukan 5500 — semak `allowedOrigins` |
| "Senarai pesanan tidak dapat dimuatkan" | Workflow 04 belum Execute, atau URL `API_ADMIN` salah |
| Tarikh tidak boleh dipilih | `min_hari_tempahan` dalam Settings lebih besar daripada jangkaan |
| Butang WhatsApp tidak muncul | `no_whatsapp_peniaga` kosong dalam Settings |
