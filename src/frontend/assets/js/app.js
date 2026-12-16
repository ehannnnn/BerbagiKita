import { initRouter, navigate, registerRoute } from '../../routes/router.js';
import { showToast } from '../../components/Modal.js';
import { getCurrentUser } from '../../data/store.js';
import { renderHomePage } from '../../pages/HomePage.js';
import { renderRegisterPage } from '../../pages/RegisterPage.js';
import { renderLoginPage } from '../../pages/LoginPage.js';
import { renderCampaignsPage } from '../../pages/CampaignsPage.js';
import { renderCampaignDetailPage } from '../../pages/CampaignDetailPage.js';
import { renderDonatePage } from '../../pages/DonatePage.js';
import { renderPaymentPage } from '../../pages/PaymentPage.js';
import { renderPaymentSuccessPage } from '../../pages/PaymentSuccessPage.js';
import { renderPaymentFailedPage } from '../../pages/PaymentFailedPage.js';
import { renderDonationHistoryPage } from '../../pages/DonationHistoryPage.js';
import { renderDonationDetailPage } from '../../pages/DonationDetailPage.js';
import { renderAdminDashboardPage } from '../../pages/AdminDashboardPage.js';
import { renderAdminCampaignsPage } from '../../pages/AdminCampaignsPage.js';
import { renderAdminCampaignFormPage } from '../../pages/AdminCampaignFormPage.js';
import { renderAdminCategoriesPage } from '../../pages/AdminCategoriesPage.js';
import { renderAdminTransactionsPage } from '../../pages/AdminTransactionsPage.js';
import { renderAdminTransactionDetailPage } from '../../pages/AdminTransactionDetailPage.js';
import { renderAdminReportsPage } from '../../pages/AdminReportsPage.js';

// Publik & Autentikasi
registerRoute('/', renderHomePage);
registerRoute('/register', renderRegisterPage);
registerRoute('/login', renderLoginPage);
registerRoute('/campaigns', renderCampaignsPage);
registerRoute('/campaigns/:id', renderCampaignDetailPage);

// Proses Donasi & Riwayat
registerRoute('/donate/:campaignId', renderDonatePage);
registerRoute('/payment/:transactionId', renderPaymentPage);
registerRoute('/payment/success/:transactionId', renderPaymentSuccessPage);
registerRoute('/payment/failed/:transactionId', renderPaymentFailedPage);
registerRoute('/donation-history', renderDonationHistoryPage);
registerRoute('/donation-history/:id', renderDonationDetailPage);

// Admin / Pengelola Dashboard — hanya untuk Pengelola yang sudah login (BR-02, TC-02)
function requirePengelola(handler) {
  return (ctx) => {
    const user = getCurrentUser();
    if (!user) {
      showToast({ title: 'Masuk Diperlukan', message: 'Silakan masuk sebagai Pengelola untuk membuka halaman tersebut.', type: 'info' });
      navigate('/login');
      return;
    }
    if (user.role !== 'pengelola') {
      showToast({ title: 'Akses Ditolak', message: 'Halaman pengelola hanya dapat diakses oleh akun Pengelola.', type: 'error' });
      navigate('/donation-history');
      return;
    }
    handler(ctx);
  };
}

registerRoute('/admin/dashboard', requirePengelola(renderAdminDashboardPage));
registerRoute('/admin/campaigns', requirePengelola(renderAdminCampaignsPage));
registerRoute('/admin/campaigns/create', requirePengelola(renderAdminCampaignFormPage));
registerRoute('/admin/campaigns/:id/edit', requirePengelola(renderAdminCampaignFormPage));
registerRoute('/admin/categories', requirePengelola(renderAdminCategoriesPage));
registerRoute('/admin/transactions', requirePengelola(renderAdminTransactionsPage));
registerRoute('/admin/transactions/:id', requirePengelola(renderAdminTransactionDetailPage));
registerRoute('/admin/reports', requirePengelola(renderAdminReportsPage));

// Jalankan Router SPA
document.addEventListener('DOMContentLoaded', () => {
  initRouter();
});
