/* Data utama Kayutangan 360. File panorama tambahan diletakkan di assets/panorama/. */
window.TOUR_LOCATIONS = [
  {
    id: 1,
    name: "Gerbang Kampung",
    short: "Gerbang Kampung",
    description:
      "Gerbang ini menjadi akses menuju kawasan kampung tua yang berada di balik deretan pertokoan di Jalan Basuki Rahmat. Kayutangan kemudian dikenal sebagai salah satu kampung wisata heritage di Kota Malang.",
    panorama: "assets/panorama/01-gerbang-kampung.jpg",
    audio: "assets/audio/01-gerbang-kampung.mp3",
    sky: "#b9a184",
    brightness: 1.28,
  },
  {
    id: 2,
    name: "Rumah 1870",
    short: "Rumah 1870",
    description:
      "Rumah 1870 dikenal sebagai salah satu rumah tertua yang tercatat di kawasan Kayutangan. Bangunannya memperlihatkan karakter arsitektur kolonial awal yang menjadi bagian dari jejak sejarah kawasan ini.",
    panorama: "assets/panorama/02-rumah-1870.jpg",
    audio: "assets/audio/02-rumah-1870.mp3",
    sky: "#b99b7b",
    brightness: 1.24,
  },
  {
    id: 3,
    name: "Rumah Namsin",
    short: "Rumah Namsin",
    description:
      "Rumah Namsin memiliki ornamen berbentuk mahkota pada bagian atas bangunan. Ornamen tersebut menjadi ciri visual yang menarik dan dikaitkan dengan status pemilik rumah sebagai seorang saudagar.",
    panorama: "assets/panorama/03-rumah-namsin.jpg",
    audio: "assets/audio/03-rumah-namsin.mp3",
    sky: "#a9a087",
    brightness: 1.24,
  },
  {
    id: 4,
    name: "Rumah Jengki",
    short: "Rumah Jengki",
    description:
      "Rumah Jengki merepresentasikan gaya arsitektur yang berkembang sekitar tahun 1960-an. Bentuk atap miring dan komposisi bangunannya memperlihatkan karakter yang berbeda dari gaya kolonial.",
    panorama: "assets/panorama/04-rumah-jengki.jpg",
    audio: "assets/audio/04-rumah-jengki.mp3",
    sky: "#a78d7b",
    brightness: 1.26,
  },
  {
    id: 5,
    name: "Rumah Mbah Ndut & Warung Hamur",
    short: "Rumah Mbah Ndut",
    description:
      "Rumah dan warung ini menjadi salah satu titik yang menyimpan cerita kehidupan warga Kayutangan. Istilah ‘Hamur’ merupakan bahasa walikan Malang dari kata ‘rumah’.",
    panorama: "assets/panorama/05-rumah-mbah-ndut.jpg",
    audio: "assets/audio/05-rumah-mbah-ndut.mp3",
    sky: "#a89578",
    brightness: 1.24,
  },
  {
    id: 6,
    name: "Makam Mbah Honggo",
    short: "Makam Mbah Honggo",
    description:
      "Lokasi ini berkaitan dengan kisah Mbah Honggo yang dikenal dalam cerita masyarakat setempat sebagai tokoh penyebar agama Islam. Pengunjung diharapkan menjaga sikap dan kesopanan saat berada di area makam.",
    panorama: "assets/panorama/06-makam-mbah-honggo.jpg",
    audio: "assets/audio/06-makam-mbah-honggo.mp3",
    sky: "#8f9787",
    brightness: 1.38,
    interiorPanoramas: [
      "assets/panorama/06-makam-mbah-honggo-dalam-1.jpg",
      "assets/panorama/06-makam-mbah-honggo-dalam-2.jpg",
    ],
  },
  {
    id: 7,
    name: "Pasar Krempyeng",
    short: "Pasar Krempyeng",
    description:
      "Pasar Krempyeng menggambarkan aktivitas ekonomi tradisional masyarakat di dalam kampung. Pasar ini menjadi ruang pertemuan warga dan aktivitas jual beli sehari-hari.",
    panorama: "assets/panorama/07-pasar-krempyeng.jpg",
    audio: "assets/audio/07-pasar-krempyeng.mp3",
    sky: "#89958c",
    brightness: 1.32,
    interiorPanoramas: ["assets/panorama/07-pasar-krempyeng-dalam.jpg"],
  },
  {
    id: 8,
    name: "Sungai Kayutangan",
    short: "Sungai Kayutangan",
    description:
      "Aliran sungai menjadi bagian dari lingkungan Kayutangan dan kehidupan kampung. Panorama titik ini akan menampilkan suasana sungai secara khusus.",
    panorama: "assets/panorama/08-sungai-kayutangan.jpg",
    audio: "assets/audio/08-sungai-kayutangan.mp3",
    sky: "#89958c",
    brightness: 1.28,
  },
];

window.TOUR_QUIZ = [
  {
    question: "Kayutangan Heritage berada di kota mana?",
    options: ["Surabaya", "Malang", "Kediri", "Blitar"],
    answer: 1,
  },
  {
    question: "Apa keunikan ornamen yang terdapat pada Rumah Namsin?",
    options: [
      "Ornamen mahkota",
      "Patung singa",
      "Jendela kaca patri",
      "Pintu berukir",
    ],
    answer: 0,
  },
  {
    question: "Gaya arsitektur Rumah Jengki berkembang sekitar tahun berapa?",
    options: ["1920-an", "1940-an", "1960-an", "1980-an"],
    answer: 2,
  },
  {
    question: "Apa arti kata ‘Hamur’ dalam bahasa walikan Malang?",
    options: ["Pasar", "Rumah", "Makam", "Sungai"],
    answer: 1,
  },
  {
    question: "Apa yang perlu diperhatikan ketika mengunjungi area makam?",
    options: [
      "Berbicara dengan keras",
      "Mengambil benda di sekitar",
      "Menjaga sikap dan kesopanan",
      "Memutar musik",
    ],
    answer: 2,
  },
];

/* =========================================================================
   PENGATURAN UI (terutama mode VR Cardboard / gaze)
   Sudut dalam derajat: yaw + = kanan, pitch + = atas. Jarak dalam meter.
   ========================================================================= */
window.TOUR_UI = {
  // Lama menatap tombol sampai terpilih (ms). 1000-1500 nyaman untuk Cardboard.
  fuseTimeout: 1200,
  layout: {
    distance: 1.9,      // jarak tombol dari mata
    dockPitch: -38,     // dock menu (Info, Lokasi, POV, Keluar): menunduk ~30 derajat
    arrowYaw: 34,       // panah Sebelumnya/Berikutnya: 34 derajat ke kiri/kanan
    arrowPitch: -9,     // sedikit di bawah garis horizon agar panorama tetap bersih
    panelDistance: 1.8, // jarak panel cerita/lokasi/kuis
    followAngle: 50,    // HUD menyusul bila user menoleh lebih dari sudut ini
  },
};
