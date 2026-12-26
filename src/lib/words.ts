export type Language = "id" | "en";

export const LANGUAGES: { id: Language; label: string }[] = [
  { id: "id", label: "Indonesia" },
  { id: "en", label: "English" },
];

const ID_WORDS = `yang di dan itu dengan untuk tidak ini dari dalam akan pada juga saya ke karena tersebut bisa ada mereka lebih kata tahun sudah atau saat oleh menjadi orang kami baru harus kita banyak telah hanya seperti apa masih dapat setelah bagi lain sangat namun hari kali sebagai jika satu ingin hal tak dua besar baik semua bahwa sama selama pernah membuat paling waktu tetapi agar beberapa sedang kepada bukan sampai lalu sementara hingga tanpa tentang begitu kemudian mau tidak antara bersama punya sendiri pun negara anak rumah sekolah kerja jalan makan minum tidur pergi datang pulang lihat dengar bicara tulis baca belajar main lari duduk berdiri buka tutup beli jual bayar cari temu tanya jawab pikir tahu kenal ingat lupa suka cinta senang sedih marah takut berani pintar bodoh cepat lambat tinggi rendah panjang pendek kecil luas sempit berat ringan panas dingin terang gelap bersih kotor mudah sulit murah mahal kaya miskin muda tua cantik indah jelek kuat lemah sehat sakit pagi siang sore malam minggu bulan depan lalu kemarin besok sekarang nanti dulu selalu sering jarang kadang air api tanah udara angin hujan laut gunung sungai pantai pohon bunga daun buah hewan kucing anjing burung ikan ayam sapi kuda mobil motor sepeda kereta pesawat kapal bus jalan kota desa pasar toko kantor bank rumah sakit dokter guru murid teman keluarga ayah ibu kakak adik nenek kakek paman bibi suami istri pria wanita kepala tangan kaki mata telinga hidung mulut rambut hati badan buku pena kertas meja kursi pintu jendela lampu tas baju celana sepatu topi uang harga nama nomor warna merah putih hitam biru hijau kuning ungu cokelat abu musik lagu film gambar foto cerita berita surat pesan telepon komputer internet dunia hidup mati awal akhir benar salah tempat cara masalah jawaban pertanyaan contoh bagian semua setiap tiap mana siapa kapan mengapa bagaimana berapa sini sana situ atas bawah dalam luar kiri kanan dekat jauh tengah samping belakang terima kasih maaf tolong silakan selamat pagi coba tunggu mulai selesai ikut bantu kirim pakai simpan ambil beri bawa jaga ganti pilih pindah naik turun masuk keluar kembali hadir sambil supaya walaupun meskipun sehingga bahkan hampir cukup terlalu sekali agak kurang paling lagi belum boleh perlu mungkin pasti tentu hebat luar biasa bersatu merdeka bangsa rakyat budaya bahasa sejarah ilmu pengetahuan teknologi ekonomi politik sosial alam lingkungan kesehatan pendidikan olahraga sepak bola makanan minuman nasi roti kopi teh susu gula garam`;

const EN_WORDS = `the be to of and a in that have i it for not on with he as you do at this but his by from they we say her she or an will my one all would there their what so up out if about who get which go me when make can like time no just him know take people into year your good some could them see other than then now look only come its over think also back after use two how our work first well way even new want because any these give day most us is was are been has had were said did made find thing more long very down call may where much should still between never last life world school still home little own great hand old same big high every here part place case point week number group problem fact few small large next early young important public bad open seem together sure feel try leave put mean keep let begin show hear play run move live believe bring happen write sit stand lose pay meet include continue set learn change lead understand watch follow stop create speak read spend grow offer remember love consider appear buy wait serve die send expect build stay fall cut reach kill remain idea water room mother area money story month lot right study book eye job word business issue side kind head house service friend father power hour game line end member law car city community name team minute idea kid body information face others level office door health person art war history party result morning reason research girl guy moment air teacher force education foot boy age policy music market sense nation plan college interest death experience effect class control field development role effort rate heart drug show leader light voice wife police mind price report decision son view relationship town road arm difference value building action model season society tax director position player record paper space ground form event official matter center couple site project activity star table need court oil situation cost industry figure street image phone data picture practice piece land product doctor wall patient worker news test movie north love support technology step baby computer type attention film tree source organization hair window evidence population`;

function toList(raw: string) {
  return Array.from(new Set(raw.split(/\s+/).filter(Boolean)));
}

const LISTS: Record<Language, string[]> = {
  id: toList(ID_WORDS),
  en: toList(EN_WORDS),
};

const PUNCTUATION = [",", ".", ".", "?", "!", ";", ":"];

export type GenerateOptions = {
  language: Language;
  count: number;
  advanced?: boolean;
  previous?: string;
};

export function generateWords({ language, count, advanced = false, previous }: GenerateOptions) {
  const list = LISTS[language];
  const out: string[] = [];
  let last = previous ?? "";
  let capitalizeNext = advanced;

  for (let i = 0; i < count; i++) {
    let word = list[Math.floor(Math.random() * list.length)];
    // hindari kata yang sama berurutan
    while (word === last.toLowerCase().replace(/[^a-z]/g, "")) {
      word = list[Math.floor(Math.random() * list.length)];
    }
    last = word;

    if (advanced) {
      if (capitalizeNext || Math.random() < 0.08) {
        word = word[0].toUpperCase() + word.slice(1);
      }
      capitalizeNext = false;
      if (Math.random() < 0.18) {
        const p = PUNCTUATION[Math.floor(Math.random() * PUNCTUATION.length)];
        word += p;
        if (p === "." || p === "?" || p === "!") capitalizeNext = true;
      }
    }
    out.push(word);
  }
  return out;
}
