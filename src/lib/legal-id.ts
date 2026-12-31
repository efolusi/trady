/*
 * Trady's part of the terms of service and the privacy notice, Indonesian, placed in the base text of
 * legal-base-id.js. Keep it in step with legal-en.ts: the same section ids, the same facts. The source of
 * each fact is named at the top of legal-en.ts.
 */

import { LICENSE_NAME, STORE_CIPHER } from './cli-facts'
import type { LegalDocument, LegalPart } from './legal'
import { privacy as basePrivacy, terms as baseTerms, webAnalytics } from './legal-base-id.js'
import { composeLegal } from './legal-compose.js'

const LINKS = { terms: '/{lang}/terms', privacy: '/{lang}/privacy' }

export const termsPart: LegalPart = {
  links: LINKS,
  updated: '2026-12-27',
  meta: {
    title: 'Ketentuan layanan',
    description:
      'Ketentuan untuk Trady dari PT Efolusi Dunia Teknologi: teks dasar untuk setiap produk Efolusi, serta bagian untuk command line Trady dan situs ini.',
  },
  title: 'Ketentuan layanan Trady',
  scope: [
    {
      ul: [
        '**Trady**, command line yang membuat klip pendek dengan caption dari rekaman panjang, di komputer Anda sendiri. Lihat [Trady](#trady).',
        '**trady.efolusi.com**, situs ini. Lihat [Situs ini](#site).',
      ],
    },
  ],
  sections: [
    {
      id: 'trady',
      head: 'Trady',
      blocks: [
        'Trady adalah command line yang menemukan momen yang layak dibagikan dalam rekaman panjang dan memotongnya menjadi klip pendek dengan caption. Anda, atau agen AI yang Anda jalankan, memakainya di komputer Anda sendiri, jadi bagian [Perangkat lunak yang berjalan di perangkat Anda](#device) berlaku untuknya. Kami tidak menjalankan Trady untuk siapa pun, dan Trady tidak punya akun untuk masuk.',
        `Sugeng Agung Suganda menerbitkan kode command line ini di [github.com/sgnd/trady](https://github.com/sgnd/trady) di bawah GNU Affero General Public License versi 3 (${LICENSE_NAME}), dan lisensi itulah yang mengatur cara Anda memakai, menyalin, mengubah, dan membagikannya. ${LICENSE_NAME} hanya berlaku untuk command line. Situs ini punya lisensinya sendiri (lihat [Situs ini](#site)).`,
        'Untuk membuat transkrip dan klip, Trady menjalankan program buatan pihak lain: ffmpeg, yang membaca dan memotong rekaman, dan whisper.cpp, yang mengubah ucapan menjadi teks dengan model ucapan; jika Anda menyalakan tautan, juga yt-dlp, yang mengambil video dari tautan. Anda sendiri yang memasang program itu dan mengunduh modelnya; Trady tidak memasang apa pun. Masing-masing berada di bawah lisensinya sendiri, seperti yang dijelaskan di bagian [Lisensi open source](#licences).',
        'Rekaman Anda, serta transkrip, momen, dan klip yang dibuat Trady darinya, tetap milik Anda (lihat [Konten Anda](#content)). Anda bertanggung jawab untuk memiliki hak merekam dan memakai apa yang Anda masukkan ke Trady, hak mengunduh video yang Anda ambil lewat tautan sesuai ketentuan situs itu, serta hak menerbitkan klip yang Anda buat darinya.',
        'Trady memilih momen dengan aturan sederhana pada kata-kata dalam transkrip dan, jika Anda minta, pada puncak suara keras, lonjakan dalam file chat yang Anda berikan, dan pergantian adegan dalam gambar. Model ucapan bisa salah mendengar kata. Periksa klip beserta caption sebelum Anda menerbitkannya (lihat [Hasil produk dan nasihat](#output)).',
      ],
    },
    {
      id: 'site',
      head: 'Situs ini',
      blocks: [
        'Situs trady.efolusi.com menjelaskan Trady. PT Efolusi Dunia Teknologi membuat dan menjalankannya, serta memegang hak atasnya. Di situs ini Anda tidak bisa masuk ke akun atau mengirim formulir, dan situs ini tidak menjual apa pun. Kami berupaya menjaga informasinya tetap akurat, tetapi tidak menjaminnya.',
        'Kode sumbernya diterbitkan di [github.com/efolusi/trady](https://github.com/efolusi/trady) di bawah Efolusi Reference License dalam file LICENSE-nya. Lisensi itu mengizinkan Anda membaca kode dan menjalankan situs di komputer Anda sendiri. Lisensi itu tidak mengizinkan Anda menyalin situs, atau bagian substansial darinya, ke situs atau produk lain, dan tidak mencakup nama Trady, logo, maupun teksnya. Meridian, design system yang dipakai situs ini, tetap berada di bawah Apache License 2.0.',
      ],
    },
  ],
}

export const privacyPart: LegalPart = {
  links: LINKS,
  updated: '2026-12-31',
  meta: {
    title: 'Pemberitahuan privasi',
    description:
      'Cara PT Efolusi Dunia Teknologi menangani data pribadi untuk Trady: teks dasar untuk setiap produk Efolusi, serta bagian untuk command line Trady dan situs ini.',
  },
  title: 'Pemberitahuan privasi Trady',
  scope: [
    {
      ul: ['**Trady**, command line. Lihat [Trady](#trady).', '**trady.efolusi.com**, situs ini. Lihat [trady.efolusi.com](#site).'],
    },
  ],
  sections: [
    {
      id: 'trady',
      head: 'Trady',
      blocks: [
        `Trady berjalan di komputer Anda sendiri, jadi bagian [Perangkat lunak di perangkat Anda](#device) berlaku untuknya. Rekaman Anda tetap berada di tempat Anda menyimpannya. Transkrip dan momen yang dibuat Trady, serta catatannya tentang setiap proses, disimpan di \`~/.trady\`, atau di folder yang ditunjuk \`TRADY_HOME\`, dalam keadaan terenkripsi dengan ${STORE_CIPHER}. Kuncinya tetap berada di komputer itu: di rantai kunci macOS, di file kunci dalam folder itu, atau diturunkan dari passphrase yang Anda tetapkan. Kami tidak memegang kunci apa pun. Klip, serta file caption yang disimpan Trady di sampingnya saat ffmpeg tidak bisa menyatukan caption, tidak dienkripsi: semuanya disimpan di folder yang Anda pilih, atau di \`exports\` dalam folder itu.`,
        'Trady tidak memiliki kode jaringan. Trady hanya memberikan file di komputer Anda kepada ffmpeg dan whisper.cpp, dan tidak mengirim apa pun kepada kami atau ke layanan AI. Jika Anda menyalakan tautan, yt-dlp yang Anda pasang mengambil video dari situs yang Anda tautkan; situs itu lalu menerima tautan dan alamat IP Anda, sama seperti dari browser Anda, dan tidak ada yang dikirim kepada kami. Jadi kami tidak menerima rekaman, transkrip, klip, atau data pemakaian apa pun dari Trady, dan kami tidak memegang data pribadi apa pun darinya.',
        'File chat yang Anda berikan ke Trady dibaca di komputer Anda. Hanya jumlah pesan per detik yang dipakai, tanpa nama dan tanpa isi pesan. Sebuah momen menyimpan skor darinya, bukan pesannya; skor itu juga ditulis di file JSON yang disimpan Trady di samping setiap klip.',
        'Untuk menghapus apa yang disimpan Trady, hapus `~/.trady`, atau folder yang ditunjuk `TRADY_HOME`. Di macOS, hapus juga item rantai kunci yang namanya diawali `trady vault`. Klip dan file caption yang Anda simpan di folder lain tetap ada sampai Anda menghapusnya. Hal yang menjadi tanggung jawab Anda saat memakai Trady dijelaskan dalam [ketentuan]({terms}#trady).',
      ],
    },
    {
      id: 'site',
      head: 'trady.efolusi.com',
      blocks: [
        {
          ul: [
            '**Permintaan dan keamanan:** situs ini disajikan oleh Cloudflare, penyedia layanan kami (lihat [Dengan siapa kami berbagi data](#sharing)). Cloudflare memproses setiap permintaan, dengan data seperti alamat IP dan browser Anda, untuk menyajikan dan melindungi situs. Situs ini sendiri tidak menyimpan log permintaan. Saat sebuah halaman gagal dimuat, browser Anda dapat mengirim laporan singkat tentang kegagalan itu kepada Cloudflare. Dasar pemrosesan: kepentingan yang sah, untuk menjalankan dan melindungi situs.',
            webAnalytics,
            '**Bahasa:** saat Anda membuka sebuah halaman, cookie bernama `lang` mengingat bahasanya selama satu tahun. Saat Anda membuka alamat trady.efolusi.com saja, situs memilih bahasa Inggris atau bahasa Indonesia dari cookie itu, lalu dari bahasa browser Anda, lalu dari negara yang ditemukan Cloudflare untuk alamat IP Anda. Situs ini sendiri tidak menyimpan negara itu. Dasar pemrosesan: kepentingan yang sah, untuk menampilkan situs dalam bahasa Anda.',
            '**Tema:** halaman mengikuti pengaturan perangkat Anda sampai Anda menekan tombol tema di sini atau di situs Efolusi lain; setelah itu browser Anda menyimpan pilihan itu di penyimpanannya untuk situs tempat Anda menekannya, dengan nama `efolusi-theme`, dan di cookie bernama `efolusi_theme` pada efolusi.com, sehingga situs Efolusi lainnya terbuka dengan tema yang sama. Cookie itu hanya berisi `light` atau `dark`. Dasar pemrosesan: kepentingan yang sah, untuk menampilkan situs dengan tampilan yang Anda pilih.',
          ],
        },
        'Halaman situs ini memuat fon, gambar, dan skripnya dari trady.efolusi.com sendiri, kecuali skrip Web Analytics, yang berasal dari Cloudflare. Situs ini tidak punya formulir dan tidak punya fitur masuk, jadi tidak mengumpulkan apa pun yang Anda ketik. Tautan ke GitHub membawa Anda ke GitHub, yang menangani kunjungan Anda menurut kebijakan privasinya sendiri.',
        'Lama penyimpanan:',
        { ul: ['Cookie `lang`: satu tahun.', 'Cookie `efolusi_theme`: satu tahun.', 'Pilihan tema di penyimpanan browser Anda: sampai Anda menghapusnya.'] },
        'Penyedia layanan untuk trady.efolusi.com: Cloudflare (penyajian, perlindungan, dan statistik kunjungan).',
      ],
    },
  ],
}

export const terms: LegalDocument = composeLegal(baseTerms, termsPart)
export const privacy: LegalDocument = composeLegal(basePrivacy, privacyPart)
