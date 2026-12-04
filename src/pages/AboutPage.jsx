import { PARAMETERS, LEVEL_THRESHOLDS, MAX_SCORE } from '../lib/assessment'
import { SEVERITY, SEVERITY_ORDER, STATUS, STATUS_FLOW } from '../lib/constants'
import { SeverityBadge } from '../components/ui/Badge'
import Button from '../components/ui/Button'
import Photo, { PhotoCredit } from '../components/ui/Photo'
import { PHOTOS } from '../config/media'

function Block({ id, title, children, aside }) {
  return (
    <section id={id} data-reveal className="scroll-mt-24 border-t border-line py-14 first:border-t-0">
      <div className="grid gap-8 lg:grid-cols-12">
        <div className="lg:col-span-4">
          <h2 className="text-2xl leading-tight">{title}</h2>
          {aside && <p className="mt-3 text-sm leading-relaxed text-ink-faint">{aside}</p>}
        </div>
        <div className="lg:col-span-8">{children}</div>
      </div>
    </section>
  )
}

const P = ({ children }) => <p className="mb-4 max-w-2xl text-[0.9375rem] leading-[1.75] text-ink-soft last:mb-0">{children}</p>

export default function AboutPage() {
  return (
    <>
    <header className="theme-deep relative isolate overflow-hidden bg-charcoal text-ink">
      <Photo photo={PHOTOS.sumbaHills} priority sizes="100vw" className="absolute inset-0 -z-10" imgClassName="ta-kenburns" overlay={<div className="absolute inset-0 bg-gradient-to-t from-charcoal via-charcoal/70 to-charcoal/20" />} />
      <div className="page pb-16 pt-32 sm:pb-24 sm:pt-48">
        <h1 className="max-w-4xl text-3xl leading-tight text-ink sm:text-5xl sm:leading-[1.08]">Membuat ketimpangan akses air terlihat, dipahami, dan dapat ditindaklanjuti</h1>
        <p className="mt-5 max-w-2xl text-lg leading-relaxed text-ink/80">TitikAir adalah prototipe platform berbasis komunitas untuk memetakan wilayah di Indonesia yang kesulitan mengakses air bersih.</p>
        <p className="mt-8 text-2xs text-ink/60">{PHOTOS.sumbaHills.caption}. <PhotoCredit photo={PHOTOS.sumbaHills} /></p>
      </div>
    </header>
    <div className="page pb-10">
      <Block id="latar" title="Latar belakang">
        <P>Kesulitan air bersih di Indonesia tidak merata. Rata-rata provinsi dapat terlihat baik, sementara dusun di perbukitan atau pulau kecil masih bergantung pada mata air yang jauh, air hujan, atau air tangki yang mahal.</P>
        <P>Informasi tentang lokasi-lokasi itu sering tersebar di grup percakapan, berita lokal, dan laporan program yang tidak saling terhubung. Akibatnya, bantuan cenderung mengalir ke tempat yang paling terlihat, bukan yang paling membutuhkan.</P>
        <P>TitikAir mengumpulkan laporan warga dalam satu peta, memverifikasinya, lalu menilainya dengan kerangka yang terbuka agar siapa pun dapat memahami mengapa sebuah lokasi diprioritaskan.</P>
      </Block>

      <Block id="visi" title="Visi dan misi">
        <div className="grid gap-8 sm:grid-cols-2">
          <div>
            <h3 className="text-sm font-semibold">Visi</h3>
            <p className="mt-2 text-[0.9375rem] leading-relaxed text-ink-soft">Indonesia tempat setiap warga, di mana pun ia tinggal, dapat menjangkau air bersih yang aman dan terjangkau.</p>
          </div>
          <div>
            <h3 className="text-sm font-semibold">Misi</h3>
            <ul className="mt-2 space-y-2 text-[0.9375rem] leading-relaxed text-ink-soft">
              <li><strong className="text-ink">Identifikasi:</strong> membuka jalur pelaporan yang mudah bagi warga.</li>
              <li><strong className="text-ink">Prioritaskan:</strong> menilai kondisi secara transparan dan konsisten.</li>
              <li><strong className="text-ink">Berdayakan:</strong> menghubungkan data dengan inisiatif dan keputusan warga.</li>
            </ul>
          </div>
        </div>
      </Block>

      <Block id="pancasila" title="Nilai Pancasila">
        <dl className="grid gap-6 sm:grid-cols-2">
          {[
            ['Sila 5, Keadilan sosial', 'Prioritas ditentukan oleh beratnya kondisi, sehingga wilayah terpencil tidak tertinggal hanya karena jauh dari pusat.'],
            ['Sila 2, Kemanusiaan', 'Penilaian tidak pernah menilai perilaku atau latar belakang warga. Akses air adalah hak, bukan imbalan.'],
            ['Sila 3, Persatuan', 'Satu peta untuk seluruh nusantara mendorong gotong royong lintas daerah.'],
            ['Sila 4, Kerakyatan', 'Warga melaporkan, dan rekomendasi awal diputuskan melalui musyawarah desa.'],
          ].map(([t, d]) => (
            <div key={t}>
              <dt className="text-sm font-semibold">{t}</dt>
              <dd className="mt-1.5 text-sm leading-relaxed text-ink-soft">{d}</dd>
            </div>
          ))}
        </dl>
        <p className="mt-6 max-w-2xl text-sm leading-relaxed text-ink-faint">Semangat ini sejalan dengan Pasal 33 ayat (3) UUD 1945 tentang bumi, air, dan kekayaan alam yang dipergunakan untuk sebesar-besar kemakmuran rakyat.</p>
      </Block>

      <Block id="tpb" title="Keselarasan TPB/SDGs" aside="Tujuan proyek berbeda dengan indikator resmi.">
        <P>TitikAir mendukung target 6.1 (akses universal dan merata terhadap air minum yang aman dan terjangkau) serta indikator 1.4.1 tentang akses terhadap layanan dasar. Indikator 6.1.1, proporsi penduduk yang menggunakan layanan air minum yang dikelola secara aman, diukur secara resmi oleh BPS dan dilaporkan global melalui WHO/UNICEF JMP.</P>
        <P>Angka di TitikAir adalah data laporan komunitas. Angka ini tidak mengukur capaian indikator resmi dan tidak boleh dibandingkan langsung dengannya.</P>
      </Block>

      <Block id="riset" title="Tujuan riset">
        <ol className="max-w-2xl space-y-3 text-[0.9375rem] leading-relaxed text-ink-soft">
          {[
            'Menguji apakah pelaporan berbasis warga dapat menangkap lokasi kesulitan air yang tidak terlihat dalam data agregat.',
            'Mengembangkan kerangka penilaian sederhana yang dapat dipahami warga, admin, dan mitra.',
            'Mempelajari hubungan penyebab kelangkaan dengan jenis intervensi yang paling sesuai.',
            'Mengukur waktu dari laporan masuk sampai verifikasi dan perencanaan bantuan.',
          ].map((t, i) => (
            <li key={i} className="flex gap-3"><span className="tnum w-5 shrink-0 font-semibold text-emerald-deep">{i + 1}.</span><span>{t}</span></li>
          ))}
        </ol>
      </Block>

      <Block id="metodologi" title="Metodologi penilaian" aside="Kerangka penilaian proyek TitikAir. Bukan standar resmi pemerintah atau lembaga mana pun.">
        <P>Setiap lokasi dinilai dengan enam parameter. Masing-masing bernilai 0 sampai 3, sehingga skor total 0 sampai {MAX_SCORE}. Parameter jumlah warga dihitung otomatis dari angka yang dilaporkan.</P>
        <div className="mt-6 overflow-x-auto rounded-md border border-line bg-ivory">
          <table className="w-full min-w-[720px] text-left text-xs">
            <thead>
              <tr className="border-b border-line text-ink-soft">
                <th className="px-4 py-3 font-semibold">Parameter</th>
                {[0, 1, 2, 3].map((n) => <th key={n} className="px-3 py-3 font-semibold"><span className="tnum">{n}</span></th>)}
              </tr>
            </thead>
            <tbody>
              {PARAMETERS.map((p) => (
                <tr key={p.key} className="border-b border-line last:border-0 align-top">
                  <th scope="row" className="px-4 py-3 text-[0.8125rem] font-semibold text-ink">{p.label}</th>
                  {p.options.map((o) => <td key={o} className="px-3 py-3 leading-relaxed text-ink-soft">{o}</td>)}
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <h3 className="mt-10 text-base font-semibold">Dari skor ke tingkat</h3>
        <ul className="mt-4 divide-y divide-line border-y border-line">
          {[...SEVERITY_ORDER].reverse().map((k) => {
            const range = k === 'low' ? `0 – ${LEVEL_THRESHOLDS.medium - 1}` : k === 'medium' ? `${LEVEL_THRESHOLDS.medium} – ${LEVEL_THRESHOLDS.high - 1}` : `${LEVEL_THRESHOLDS.high} – ${MAX_SCORE}`
            return (
              <li key={k} className="grid grid-cols-[7rem_5rem_1fr] items-center gap-4 py-3">
                <SeverityBadge severity={k} />
                <span className="tnum text-sm font-semibold">{range}</span>
                <span className="text-sm text-ink-soft">{SEVERITY[k].summary}</span>
              </li>
            )
          })}
        </ul>
        <p className="mt-4 max-w-2xl text-sm leading-relaxed text-ink-soft"><strong className="text-ink">Aturan kritis.</strong> Bila tidak ada sumber air yang layak, atau air tercemar sehingga tidak layak dikonsumsi, tingkat minimal adalah Sedang walaupun skor total rendah.</p>

        <h3 className="mt-10 text-base font-semibold">Indeks prioritas</h3>
        <P>Indeks prioritas (0 sampai 100) mengurutkan lokasi terverifikasi yang belum selesai ditangani: 80% berasal dari lima parameter kondisi, 20% dari skala warga terdampak dengan skala logaritmik. Dengan begitu, desa kecil dengan kondisi sangat berat tetap berada di atas desa besar dengan kondisi ringan.</P>

        <h3 className="mt-10 text-base font-semibold">Alur verifikasi</h3>
        <ol className="mt-4 flex flex-wrap items-center gap-2 text-xs font-semibold">
          {STATUS_FLOW.map((s, i) => (
            <li key={s} className="flex items-center gap-2">
              <span className="rounded-full bg-ink/[.06] px-2.5 py-1 text-ink">{STATUS[s].label}</span>
              {i < STATUS_FLOW.length - 1 && <span className="text-ink-faint" aria-hidden>›</span>}
            </li>
          ))}
        </ol>
        <P>Laporan warga tidak pernah otomatis terverifikasi. Penilaian dari isian pelapor hanya bersifat indikatif sampai admin memeriksa bukti dan koordinat, lalu menetapkan tingkat akhir. Laporan dapat ditolak bila duplikat atau koordinatnya tidak sesuai, dengan alasan yang tercatat.</P>

        <h3 className="mt-10 text-base font-semibold">Prinsip yang kami pegang</h3>
        <ul className="mt-3 max-w-2xl list-disc space-y-2 pl-5 text-sm leading-relaxed text-ink-soft">
          <li>Penilaian hanya memakai kondisi air dan infrastruktur, tidak pernah perilaku, kepatuhan, atau latar belakang warga.</li>
          <li>Kontak pelapor tidak ditampilkan di peta publik.</li>
          <li>Seluruh data di prototipe ini adalah simulasi dan diberi label di setiap halaman.</li>
        </ul>
      </Block>

      <Block id="kredit" title="Kredit foto" aside="Foto hero dari dokumentasi tim; foto lain berlisensi Unsplash. Semua bersifat ilustrasi, bukan dokumentasi lokasi data simulasi.">
        <ul className="grid gap-3 sm:grid-cols-2">
          {Object.values(PHOTOS).map((p) => (
            <li key={p.src(640)} className="flex items-center gap-3">
              <Photo photo={p} sizes="96px" className="h-12 w-16 shrink-0 rounded-sm" />
              <span className="min-w-0 text-xs">
                <span className="block truncate font-semibold text-ink">{p.caption || p.alt}</span>
                <PhotoCredit photo={p} inverse={false} />
              </span>
            </li>
          ))}
        </ul>
      </Block>

      <div className="flex flex-wrap gap-3 border-t border-line pt-10">
        <Button to="/peta">Jelajahi peta</Button>
        <Button to="/lapor" variant="secondary">Laporkan masalah</Button>
      </div>
    </div>
    </>
  )
}
