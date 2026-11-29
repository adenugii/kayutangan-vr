# Kayutangan 360

Virtual tour web berbasis HTML, CSS, JavaScript, dan A-Frame.

## Menjalankan
1. Buka folder `kayutangan-vr` ini di VS Code.
2. Jalankan `index.html` menggunakan Live Server.
3. Pilih mode Layar Biasa atau VR Cardboard, lalu tekan Mulai Tour.
4. Pastikan perangkat terhubung internet karena A-Frame dimuat dari CDN.

## Panorama
Tujuh panorama utama sudah ditempatkan pada `assets/panorama/`. Panorama sungai dan tiga panorama POV dalam pasar/makam perlu ditambahkan dengan nama file yang tercantum pada `js/tour-data.js`.
File panorama dinormalisasi menjadi JPEG standar (rasio 2:1) agar lebih kompatibel dengan browser.

Jika mengganti foto, pertahankan nama file berikut atau sesuaikan properti `panorama` pada `js/tour-data.js`:
- `01-gerbang-kampung.jpg`
- `02-rumah-1870.jpg`
- `03-rumah-namsin.jpg`
- `04-rumah-jengki.jpg`
- `05-rumah-mbah-ndut.jpg`
- `06-makam-mbah-honggo.jpg`
- `07-pasar-krempyeng.jpg` (Pasar Krempyeng)
- `07-pasar-krempyeng-dalam.jpg` (POV dalam pasar)
- `06-makam-mbah-honggo-dalam-1.jpg` dan `06-makam-mbah-honggo-dalam-2.jpg` (POV makam)
- `08-sungai-kayutangan.jpg` (titik 8: Sungai Kayutangan)

## Catatan
- Tour sekarang memuat delapan titik. Exposure panorama disesuaikan per titik; gunakan tombol POV dalam di pasar dan makam untuk panorama tambahan.
- Audio bersifat opsional. Tambahkan file MP3 ke `assets/audio/` sesuai nama yang tercantum pada `js/tour-data.js`.
- Mode Cardboard bergantung pada dukungan browser dan perangkat.
