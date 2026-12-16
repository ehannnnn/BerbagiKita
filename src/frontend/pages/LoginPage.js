import { isValidEmail } from '../assets/js/utils.js';
import { Icons } from '../components/Icons.js';
import { openModal, showToast } from '../components/Modal.js';
import {
  bindPasswordToggles,
  clearFormErrors,
  renderButton,
  renderInputField,
  setFieldError,
} from '../components/UI.js';
import { loginUser } from '../data/store.js';
import { renderAuthLayout } from '../layouts/AuthLayout.js';
import { navigate } from '../routes/router.js';

export function renderLoginPage({ root }) {
  const rememberedEmail = localStorage.getItem('berbagikita_remember_email') || '';

  const contentHtml = `
    <div class="mb-5">
      <h1 class="text-2xl sm:text-[28px] font-extrabold text-[#131B2E]">Masuk ke BerbagiKita</h1>
      <p class="mt-1.5 text-sm text-[#3D4946]">
        Masuk untuk mengelola donasi, memantau kampanye gotong royong, dan melihat laporan penyaluran.
      </p>
    </div>

    <div id="login-alert-box" class="hidden mb-5 rounded-xl bg-[#FFDAD6]/75 border border-[#BA1A1A]/20 p-3.5 flex items-start justify-between gap-3 text-xs sm:text-sm text-[#93000A]">
      <div class="flex items-start gap-2.5">
        <span class="shrink-0 mt-0.5 text-[#BA1A1A]">${Icons.alertTriangle('w-4 h-4')}</span>
        <div>
          <p class="font-bold">Gagal Mengakses Akun</p>
          <p id="login-alert-text" class="mt-0.5"></p>
        </div>
      </div>
      <button type="button" id="close-login-alert" class="p-0.5 text-[#93000A] hover:opacity-70" aria-label="Tutup pesan error">
        ${Icons.close('w-4 h-4')}
      </button>
    </div>

    <form id="login-form" class="space-y-4" novalidate>
      ${renderInputField({
        id: 'login-email',
        name: 'email',
        type: 'email',
        label: 'Email Akun',
        value: rememberedEmail,
        placeholder: 'nama@email.com',
        icon: Icons.users('w-4 h-4'),
        required: true,
      })}

      ${renderInputField({
        id: 'login-password',
        name: 'password',
        type: 'password',
        label: 'Kata Sandi',
        placeholder: 'Masukkan kata sandi Anda',
        icon: Icons.lock('w-4 h-4'),
        togglePassword: true,
        required: true,
      })}

      <div class="flex items-center justify-between gap-2 text-xs sm:text-sm">
        <label class="inline-flex items-center gap-2 cursor-pointer select-none text-[#3D4946]">
          <input
            id="login-remember"
            type="checkbox"
            ${rememberedEmail ? 'checked' : ''}
            class="w-4 h-4 rounded border-[#E2E7FF] accent-[#00685B] cursor-pointer"
          />
          <span>Ingat saya di perangkat ini</span>
        </label>
        <button type="button" id="forgot-password-btn" class="font-semibold text-[#00685B] hover:text-[#005248] hover:underline cursor-pointer">
          Lupa Password?
        </button>
      </div>

      <div class="pt-1">
        ${renderButton({
          type: 'submit',
          label: 'Masuk ke Akun',
          variant: 'primary',
          fullWidth: true,
          iconRight: Icons.arrowRight('w-4 h-4'),
        })}
      </div>
    </form>

    <p class="mt-6 text-center text-sm text-[#3D4946]">
      Belum memiliki akun donatur?
      <a href="#/register" class="font-bold text-[#00685B] hover:text-[#005248] hover:underline">Daftar sekarang</a>
    </p>
  `;

  root.innerHTML = renderAuthLayout({
    mode: 'login',
    topTag: 'Platform Gotong Royong Terpercaya',
    brandTitle: 'Berbagi Kebaikan, Pantau Setiap Donasi.',
    brandDescription:
      'Setiap rupiah amanah gotong royong Anda tercatat secara terbuka, terverifikasi berkala, dan dapat dilacak langsung hingga tangan penerima manfaat di seluruh Indonesia.',
    illustrationUrl: '/assets/images/hero-gotong-royong.jpg',
    illustrationAlt: 'Relawan BerbagiKita bergotong royong menyalurkan bantuan',
    rightTopLinkLabel: 'Bantuan Akses',
    rightTopLinkHref: '#/campaigns',
    contentHtml,
  });
  bindPasswordToggles(root);

  const form = root.querySelector('#login-form');
  const alertBox = root.querySelector('#login-alert-box');
  const alertText = root.querySelector('#login-alert-text');

  function showAlert(msg) {
    alertText.textContent = msg;
    alertBox.classList.remove('hidden');
  }

  function hideAlert() {
    alertBox.classList.add('hidden');
  }

  root.querySelector('#close-login-alert')?.addEventListener('click', hideAlert);

  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    clearFormErrors(form);
    hideAlert();

    const email = form.querySelector('#login-email').value.trim();
    const password = form.querySelector('#login-password').value;
    const remember = form.querySelector('#login-remember').checked;

    let valid = true;
    if (!email) {
      setFieldError(form, 'login-email', 'Email wajib diisi.');
      valid = false;
    } else if (!isValidEmail(email)) {
      setFieldError(form, 'login-email', 'Format email tidak valid.');
      valid = false;
    }
    if (!password) {
      setFieldError(form, 'login-password', 'Kata sandi wajib diisi.');
      valid = false;
    }
    if (!valid) {
      showAlert('Silakan periksa kembali format email dan kata sandi Anda.');
      return;
    }

    const submitBtn = form.querySelector('button[type="submit"]');
    if (submitBtn) submitBtn.disabled = true;
    const result = await loginUser({ email, password });
    if (submitBtn) submitBtn.disabled = false;
    if (!result.ok) {
      setFieldError(form, 'login-password', result.message);
      showAlert(result.message);
      showToast({ title: 'Login Gagal', message: result.message, type: 'error' });
      return;
    }

    if (remember) {
      localStorage.setItem('berbagikita_remember_email', email);
    } else {
      localStorage.removeItem('berbagikita_remember_email');
    }

    showToast({
      title: 'Berhasil Masuk',
      message: `Selamat datang kembali, ${result.user.name}.`,
      type: 'success',
    });

    navigate(result.user.role === 'pengelola' ? '/admin/dashboard' : '/');
  });

  root.querySelector('#forgot-password-btn').addEventListener('click', () => {
    openModal({
      title: 'Reset Password (Simulasi)',
      maxWidth: 'max-w-md',
      contentHtml: `
        <form id="forgot-form" class="space-y-4">
          <p class="text-sm text-[#3D4946] leading-relaxed">
            Masukkan email akun Anda. Fitur reset kata sandi belum tersedia pada versi ini; permintaan ini hanya simulasi tampilan.
          </p>
          ${renderInputField({
            id: 'forgot-email',
            type: 'email',
            label: 'Email Terdaftar',
            placeholder: 'nama@email.com',
            required: true,
          })}
          <div class="flex justify-end gap-2 pt-2">
            <button type="button" data-modal-close class="bk-btn bk-btn-outline bk-btn-sm">Batal</button>
            <button type="submit" class="bk-btn bk-btn-primary bk-btn-sm">Kirim Tautan Reset</button>
          </div>
        </form>
      `,
      onMount: (overlay, close) => {
        overlay.querySelector('#forgot-form').addEventListener('submit', (ev) => {
          ev.preventDefault();
          const emailVal = overlay.querySelector('#forgot-email').value.trim();
          if (!isValidEmail(emailVal)) {
            showToast({ title: 'Email Tidak Valid', message: 'Masukkan alamat email yang benar.', type: 'error' });
            return;
          }
          close();
          showToast({
            title: 'Tautan Terkirim',
            message: `Instruksi reset kata sandi simulasi telah dikirim ke ${emailVal}.`,
            type: 'info',
          });
        });
      },
    });
  });
}