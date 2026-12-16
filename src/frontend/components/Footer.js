import { renderLogo } from './Logo.js';
import { Icons } from './Icons.js';

const FOOTER_MODALS = {
  tentang: {
    title: 'Tentang Kami & Misi',
    body: `
      <p><strong>BerbagiKita</strong> adalah platform urun dana sosial dan kemanusiaan berbasis gotong royong yang menghubungkan donatur dengan berbagai kampanye kebaikan di seluruh Indonesia.</p>
      <p>Misi kami adalah menyediakan wadah donasi yang mudah diakses, terverifikasi, dan transparan—mulai dari penggalangan dana, pencatatan transaksi, hingga pembaruan kabar penyaluran.</p>
    `,
  },
  syarat: {
    title: 'Syarat & Ketentuan',
    body: `
      <ul class="list-disc pl-5 space-y-2">
        <li>Platform ini berjalan dalam <strong>mode simulasi</strong>; tidak ada transaksi uang sungguhan yang diproses.</li>
        <li>Setiap transaksi donasi yang dibuat memiliki batas waktu pembayaran <strong>15 menit</strong> sebelum otomatis kedaluwarsa.</li>
        <li>Pengunjung dapat melihat daftar dan detail kampanye secara bebas, sedangkan proses donasi dan riwayat memerlukan akun terdaftar.</li>
        <li>Pengelola berhak menonaktifkan atau memperbarui status kampanye sesuai ketentuan yang berlaku.</li>
      </ul>
    `,
  },
  privasi: {
    title: 'Kebijakan Privasi',
    body: `
      <ul class="list-disc pl-5 space-y-2">
        <li>Data akun (nama, email, dan riwayat donasi) hanya digunakan untuk keperluan pencatatan transaksi dan pelaporan di dalam sistem BerbagiKita.</li>
        <li>Donatur dapat memilih opsi <strong>donasi anonim</strong> agar nama tidak ditampilkan secara publik pada halaman kampanye.</li>
        <li>Kami tidak membagikan data pribadi pengguna kepada pihak ketiga di luar kebutuhan operasional sistem.</li>
      </ul>
    `,
  },
  transparansi: {
    title: 'Transparansi & Akuntabilitas',
    body: `
      <p>Setiap kampanye di BerbagiKita menampilkan progres dana terkumpul, target dana, jumlah donatur, serta <strong>kabar terbaru kampanye</strong> yang diperbarui langsung oleh pengelola.</p>
      <p>Seluruh transaksi tercatat secara sistematis dan dapat diekspor oleh pengelola dalam format laporan <strong>PDF/CSV</strong> sebagai bentuk pertanggungjawaban.</p>
    `,
  },
};

let footerModalBound = false;

function openFooterModal(key) {
  const data = FOOTER_MODALS[key];
  if (!data) return;

  document.getElementById('bk-footer-modal')?.remove();

  const modal = document.createElement('div');
  modal.id = 'bk-footer-modal';
  modal.className = 'fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#131B2E]/50 backdrop-blur-xs';
  modal.innerHTML = `
    <div class="bg-white rounded-2xl shadow-xl border border-[#BCC9C5]/40 max-w-lg w-full overflow-hidden" role="dialog" aria-modal="true">
      <div class="flex items-center justify-between px-6 py-4 bg-[#F2F3FF] border-b border-[#BCC9C5]/40">
        <h3 class="text-base font-bold text-[#131B2E]">${data.title}</h3>
        <button type="button" data-close-footer-modal class="p-1.5 rounded-lg text-[#3D4946] hover:bg-[#EAEDFF] hover:text-[#131B2E] transition-colors cursor-pointer" aria-label="Tutup">
          &times;
        </button>
      </div>
      <div class="px-6 py-5 text-sm text-[#3D4946] leading-relaxed space-y-3">
        ${data.body}
      </div>
      <div class="px-6 py-3.5 bg-[#F8F9FF] border-t border-[#BCC9C5]/30 flex justify-end">
        <button type="button" data-close-footer-modal class="px-4 py-2 rounded-lg bg-[#00685B] text-white text-sm font-semibold hover:bg-[#005449] transition-colors cursor-pointer">
          Mengerti
        </button>
      </div>
    </div>
  `;

  const close = () => modal.remove();
  modal.addEventListener('click', (e) => {
    if (e.target === modal || e.target.closest('[data-close-footer-modal]')) close();
  });

  document.body.appendChild(modal);
}

function bindFooterModalEvents() {
  if (footerModalBound) return;
  footerModalBound = true;

  document.addEventListener('click', (e) => {
    const trigger = e.target.closest('[data-footer-modal]');
    if (!trigger) return;
    e.preventDefault();
    openFooterModal(trigger.getAttribute('data-footer-modal'));
  });

  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') {
      document.getElementById('bk-footer-modal')?.remove();
    }
  });
}

/**
 * Footer Terang Konsisten sesuai desain Figma BerbagiKita (#F2F3FF)
 */
export function renderFooter() {
  bindFooterModalEvents();

  return `
    <footer class="bg-[#F2F3FF] border-t border-[#BCC9C5]/40 mt-16 no-print">
      <div class="bk-container py-10 lg:py-12">
        <div class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-12 gap-8 lg:gap-10">
          <div class="lg:col-span-5 space-y-3.5">
            ${renderLogo({ href: '#/', size: 'sm', subtitle: '' })}
            <p class="text-sm text-[#3D4946] leading-relaxed max-w-md">
              Wadah urun dana sosial dan kemanusiaan berbasis gotong royong dengan komitmen transparansi penuh dan integritas terpercaya bagi seluruh masyarakat Indonesia.
            </p>
            <div class="inline-flex items-center gap-2 px-3 py-1.5 rounded-lg bg-[#EAEDFF] text-xs font-medium text-[#3D4946]">
              ${Icons.info('w-4 h-4 text-[#00685B] shrink-0')}
              <span>Simulasi &ndash; tidak ada uang sungguhan yang diproses.</span>
            </div>
          </div>

          <div class="lg:col-span-3 space-y-3">
            <h3 class="text-sm font-bold text-[#131B2E]">Navigasi Cepat</h3>
            <ul class="space-y-2 text-sm text-[#3D4946]">
              <li><a href="#/campaigns" class="hover:text-[#00685B] transition-colors">Katalog Kampanye</a></li>
              <li><a href="#/donation-history" class="hover:text-[#00685B] transition-colors">Laporan Donasi Saya</a></li>
              <li><button type="button" data-footer-modal="tentang" class="hover:text-[#00685B] transition-colors cursor-pointer text-left">Tentang Kami &amp; Misi</button></li>
              <li><a href="#/admin/dashboard" class="hover:text-[#00685B] transition-colors">Portal Pengelola / Admin</a></li>
            </ul>
          </div>

          <div class="lg:col-span-4 space-y-3">
            <h3 class="text-sm font-bold text-[#131B2E]">Integritas &amp; Kebijakan</h3>
            <ul class="space-y-2 text-sm text-[#3D4946]">
              <li><a href="#/campaigns" class="hover:text-[#00685B] transition-colors">Laporan Penyaluran Dana</a></li>
              <li><button type="button" data-footer-modal="syarat" class="hover:text-[#00685B] transition-colors cursor-pointer text-left">Syarat &amp; Ketentuan</button></li>
              <li><button type="button" data-footer-modal="privasi" class="hover:text-[#00685B] transition-colors cursor-pointer text-left">Kebijakan Privasi</button></li>
              <li><button type="button" data-footer-modal="transparansi" class="hover:text-[#00685B] transition-colors cursor-pointer text-left">Transparansi &amp; Akuntabilitas</button></li>
            </ul>
          </div>
        </div>

        <div class="mt-8 pt-5 border-t border-[#BCC9C5]/40 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-[#3D4946]">
          <p>&copy; 2026 BerbagiKita Platform Gotong Royong Indonesia. Seluruh hak cipta dilindungi.</p>
          <p>Sistem Simulasi Aman &bull; Gotong Royong Membangun Negeri</p>
        </div>
      </div>
    </footer>
  `;
}