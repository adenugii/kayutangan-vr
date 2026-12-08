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

## Mengganti foto/gambar panah (Sebelumnya / Berikutnya)
Panah navigasi sekarang berupa gambar, dipakai di mode Layar Biasa **dan** VR Cardboard.
Cukup timpa dua file ini dengan gambarmu (nama file sama, kode tidak perlu diubah):

| File | Dipakai untuk |
|---|---|
| `assets/ui/panah-sebelumnya.png` | tombol kiri / Sebelumnya |
| `assets/ui/panah-berikutnya.png` | tombol kanan / Berikutnya |

Saran: PNG persegi 512x512 px dengan latar transparan. Boleh panah polos atau panah yang berisi foto.
Kalau ingin memakai nama file lain, cari komentar `FOTO PANAH` di `index.html` (ada 3 tempat) lalu ganti `src`-nya.

## Tata letak tombol VR Cardboard (gaze)
Semua tombol VR dibangun otomatis oleh `buildVRUI()` di `js/app.js`. Sudut dan jarak bisa diatur di `js/tour-data.js` -> `window.TOUR_UI`:

- `fuseTimeout`: lama menatap tombol sampai terpilih (default 1200 ms)
- `dockPitch`: menu Cerita / Lokasi / POV / Keluar berada di bawah, menunduk ~30 derajat
- `arrowYaw` / `arrowPitch`: panah Sebelumnya/Berikutnya di kiri-kanan (34 derajat), sedikit di bawah horizon
- `followAngle`: HUD otomatis menyusul bila user menoleh lebih dari sudut ini

Prinsip UX yang dipakai:
1. Titik tengah pandangan dibiarkan kosong, jadi tidak ada klik tak sengaja saat melihat-lihat.
2. Setiap tombol punya progress bar yang terisi selama ditatap, dan area tatapnya sedikit lebih lebar dari tampilannya.
3. Panel (cerita, lokasi, kuis, skor) muncul di depan arah pandang dengan tombol di tepi bawah. Fuse dijeda ~0,45 detik setiap panel berganti.
4. Tombol **Keluar** perlu ditatap dua kali (muncul "YAKIN?").
5. Tombol yang tersembunyi tidak bisa terpilih oleh gaze.
