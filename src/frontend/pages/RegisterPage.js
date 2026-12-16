import { isValidEmail, isValidPhone } from '../assets/js/utils.js';
import { Icons } from '../components/Icons.js';
import { showToast } from '../components/Modal.js';
import {
  bindPasswordToggles,
  clearFormErrors,
  renderButton,
  renderInputField,
  setFieldError,
} from '../components/UI.js';
import { registerUser } from '../data/store.js';
import { renderAuthLayout } from '../layouts/AuthLayout.js';
import { navigate } from '../routes/router.js';

export function renderRegisterPage({ root }) {
  const contentHtml = `
    <div class="mb-5">
      <div class="inline-flex items-center gap-1.5 text-[11px] font-bold tracking-wider uppercase text-[#00685B] mb-2">
        <span class="w-2 h-2 rounded-full bg-[#00685B]"></span>
        PENDAFTARAN AKUN BARU
      </div>
      <h1 class="text-2xl sm:text-[28px] font-extrabold text-[#131B2E]">Buat Akun Baru</h1>
      <p class="mt-1.5 text-sm text-[#3D4946]">
        Lengkapi data untuk mulai menyalurkan kebaikan sebagai Donatur BerbagiKita.
      </p>
    </div>

    <form id="register-form" class="space-y-4" novalidate>
      <!-- Registrasi publik hanya menghasilkan akun Donatur (BR-03) -->
      <div class="p-4 rounded-xl border border-[#00685B]/25 bg-[#F2F3FF] flex items-start gap-3">
        <span class="w-9 h-9 rounded-xl bg-[#00685B] text-white flex items-center justify-center shrink-0">
          ${Icons.heart('w-4 h-4')}
        </span>
        <div>
          <p class="text-sm font-bold text-[#131B2E]">Akun Donatur</p>
          <p class="text-xs text-[#3D4946] mt-0.5 leading-relaxed">
            Pendaftaran publik hanya menghasilkan akun Donatur. Akun Pengelola disiapkan oleh administrator sistem.
          </p>
        </div>
      </div>

      ${renderInputField({
        id: 'reg-name',
        name: 'name',
        label: 'Nama Lengkap',
        placeholder: 'Contoh: Siti Rahmawati',
        icon: Icons.users('w-4 h-4'),
        required: true,
      })}

      ${renderInputField({
        id: 'reg-email',
        name: 'email',
        type: 'email',
        label: 'Alamat Email',
        placeholder: 'nama@email.com',
        icon: Icons.info('w-4 h-4'),
        helper: 'Gunakan email aktif untuk verifikasi tanda terima donasi.',
        required: true,
      })}

      ${renderInputField({
        id: 'reg-phone',
        name: 'phone',
        type: 'tel',
        label: 'Nomor Telepon',
        placeholder: '0812xxxxxxxx',
        icon: Icons.smartphone('w-4 h-4'),
        required: true,
      })}

      ${renderInputField({
        id: 'reg-password',
        name: 'password',
        type: 'password',
        label: 'Kata Sandi',
        placeholder: 'Minimal 6 karakter',
        icon: Icons.lock('w-4 h-4'),
        togglePassword: true,
        required: true,
      })}

      ${renderInputField({
        id: 'reg-password-confirm',
        name: 'password_confirm',
        type: 'password',
        label: 'Konfirmasi Kata Sandi',
        placeholder: 'Ulangi kata sandi Anda',
        icon: Icons.lock('w-4 h-4'),
        togglePassword: true,
        required: true,
      })}

      <div class="space-y-1 pt-1">
        <label class="flex items-start gap-2.5 cursor-pointer select-none">
          <input
            id="reg-terms"
            type="checkbox"
            class="mt-1 w-4 h-4 rounded border-[#E2E7FF] accent-[#00685B] cursor-pointer"
          />
          <span class="text-xs sm:text-sm text-[#3D4946] leading-relaxed">
            Saya menyetujui <a href="#/campaigns" class="text-[#00685B] font-semibold hover:underline">Syarat &amp; Ketentuan</a> serta <a href="#/" class="text-[#00685B] font-semibold hover:underline">Kebijakan Privasi</a> BerbagiKita.
          </span>
        </label>
        <p class="text-xs text-[#BA1A1A] hidden" data-field-error="reg-terms"></p>
      </div>

      <div class="pt-1">
        ${renderButton({
          type: 'submit',
          label: 'Daftar Akun Sekarang',
          variant: 'primary',
          fullWidth: true,
          iconRight: Icons.arrowRight('w-4 h-4'),
        })}
      </div>
    </form>

    <p class="mt-6 text-center text-sm text-[#3D4946]">
      Sudah memiliki akun donatur atau relawan?
      <a href="#/login" class="font-bold text-[#00685B] hover:text-[#005248] hover:underline">Masuk ke Akun</a>
    </p>
  `;

  root.innerHTML = renderAuthLayout({
    mode: 'register',
    topTag: 'Aman & Terpercaya',
    brandTitle: 'Mulai Langkah Kebaikan Bersama BerbagiKita.',
    brandDescription:
      'Bergabung bersama ribuan donatur amanah untuk mewujudkan transparansi bantuan gotong royong di seluruh pelosok Indonesia.',
    illustrationUrl: '/assets/images/campaign-kemanusiaan.jpg',
    illustrationAlt: 'Kegiatan berbagi bantuan sosial BerbagiKita',
    rightTopLinkLabel: 'Pusat Bantuan',
    rightTopLinkHref: '#/campaigns',
    contentHtml,
  });
  bindPasswordToggles(root);

  const form = root.querySelector('#register-form');
  form.addEventListener('submit', (e) => {
    e.preventDefault();
    clearFormErrors(form);

    const name = form.querySelector('#reg-name').value.trim();
    const email = form.querySelector('#reg-email').value.trim();
    const phone = form.querySelector('#reg-phone').value.trim();
    const password = form.querySelector('#reg-password').value;
    const confirm = form.querySelector('#reg-password-confirm').value;
    const agreed = form.querySelector('#reg-terms').checked;

    let valid = true;

    if (!name || name.length < 3) {
      setFieldError(form, 'reg-name', 'Nama lengkap wajib diisi minimal 3 karakter.');
      valid = false;
    }
    if (!email) {
      setFieldError(form, 'reg-email', 'Email wajib diisi.');
      valid = false;
    } else if (!isValidEmail(email)) {
      setFieldError(form, 'reg-email', 'Format email tidak valid.');
      valid = false;
    }
    if (!phone) {
      setFieldError(form, 'reg-phone', 'Nomor telepon wajib diisi.');
      valid = false;
    } else if (!isValidPhone(phone)) {
      setFieldError(form, 'reg-phone', 'Masukkan nomor telepon Indonesia yang valid (contoh: 081234567890).');
      valid = false;
    }
    if (!password || password.length < 6) {
      setFieldError(form, 'reg-password', 'Kata sandi minimal 6 karakter.');
      valid = false;
    }
    if (!confirm) {
      setFieldError(form, 'reg-password-confirm', 'Konfirmasi kata sandi wajib diisi.');
      valid = false;
    } else if (password !== confirm) {
      setFieldError(form, 'reg-password-confirm', 'Kata sandi tidak cocok. Pastikan penulisan sama persis.');
      valid = false;
    }
    if (!agreed) {
      setFieldError(form, 'reg-terms', 'Anda harus menyetujui syarat dan kebijakan privasi terlebih dahulu.');
      valid = false;
    }

    if (!valid) {
      showToast({ title: 'Periksa Formulir', message: 'Mohon lengkapi data pendaftaran dengan benar.', type: 'error' });
      return;
    }

    const result = registerUser({ name, email, phone, password });
    if (!result.ok) {
      setFieldError(form, 'reg-email', result.message);
      showToast({ title: 'Pendaftaran Gagal', message: result.message, type: 'error' });
      return;
    }

    showToast({
      title: 'Akun Berhasil Dibuat',
      message: `Selamat datang di BerbagiKita, ${result.user.name}!`,
      type: 'success',
    });
    navigate('/');
  });
}
