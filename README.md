# NapasAman

NapasAman adalah aplikasi web pemantauan kualitas udara Indonesia berbasis data PM2.5 secara langsung, dilengkapi peta interaktif, pencarian kota/kabupaten, ringkasan nasional, serta asisten tanya jawab untuk menilai keamanan aktivitas luar ruangan.

## Menjalankan Secara Lokal

1. Pasang dependensi:

   ```bash
   npm install
   ```

2. Salin berkas contoh environment variable menjadi `.env.local`:

   ```bash
   cp .env.example .env.local
   ```

3. Isi nilai environment variable yang diperlukan pada `.env.local`.

4. Jalankan server pengembangan:

   ```bash
   npm run dev
   ```

   Aplikasi dapat diakses melalui `http://localhost:3000`.

## Environment Variable

Seluruh variabel berikut bersifat rahasia/konfigurasi server dan hanya dibaca di sisi server untuk menghubungkan fitur asisten **Tanya NapasAman**:

- `LANGFLOW_BASE_URL` — URL dasar layanan Langflow
- `LANGFLOW_FLOW_ID` — ID flow asisten NapasAman
- `LANGFLOW_API_KEY` — Kunci API untuk autentikasi ke Langflow

Jangan pernah memasukkan nilai rahasia ke dalam repositori atau berkas `.env.example`.

## Pengujian dan Build

- Menjalankan unit test:

  ```bash
  npm test
  ```

- Membangun aplikasi untuk produksi:

  ```bash
  npm run build
  ```

## Deploy ke Vercel

1. Hubungkan repositori proyek ke dashboard Vercel.
2. Pada menu **Project Settings → Environment Variables**, tambahkan `LANGFLOW_BASE_URL`, `LANGFLOW_FLOW_ID`, dan `LANGFLOW_API_KEY` sesuai konfigurasi produksi Anda.
3. Jalankan deployment (Vercel akan otomatis menjalankan `npm run build`).
