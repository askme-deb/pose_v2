import { useEffect } from 'react';
import { BrowserRouter, Routes, Route, Navigate, useLocation } from 'react-router-dom';
import { ToastProvider } from '@pospe/ui-library';
import { APP_URL, isLandingHost, isSplitSite } from './utils/siteUrls';

import AppShell from './layouts/AppShell';
import PublicLayout from './layouts/PublicLayout';
import RoleGate from './routes/RoleGate';
import RequireAuth from './routes/RequireAuth';

import LandingPage from './pages/auth/LandingPage';
import LoginPage from './pages/auth/LoginPage';
import RegisterPage from './pages/auth/RegisterPage';
import ForgotPasswordPage from './pages/auth/ForgotPasswordPage';
import ResetPasswordPage from './pages/auth/ResetPasswordPage';
import TwoFactorPage from './pages/auth/TwoFactorPage';
import OtpVerificationPage from './pages/auth/OtpVerificationPage';

import DashboardPage from './pages/dashboard/DashboardPage';
import ProductsPage from './pages/inventory/ProductsPage';
import ProductFormPage from './pages/inventory/ProductFormPage';
import HsnCodesPage from './pages/inventory/HsnCodesPage';
import HsnCodeFormPage from './pages/inventory/HsnCodeFormPage';
import CategoriesBrandsPage from './pages/inventory/CategoriesBrandsPage';
import StockAdjustmentsPage from './pages/inventory/StockAdjustmentsPage';
import PurchaseOrdersPage from './pages/purchases/PurchaseOrdersPage';
import PurchaseOrderFormPage from './pages/purchases/PurchaseOrderFormPage';
import SupplierFormPage from './pages/purchases/SupplierFormPage';
import ReceiveGoodsPage from './pages/purchases/ReceiveGoodsPage';
import ReturnGoodsPage from './pages/purchases/ReturnGoodsPage';
import SupplierLedgerPage from './pages/purchases/SupplierLedgerPage';
import SalesInvoicesPage from './pages/sales/SalesInvoicesPage';
import SalesDocumentsPage from './pages/sales/SalesDocumentsPage';
import WarehouseTransfersPage from './pages/warehouse/WarehouseTransfersPage';
import CustomersPage from './pages/crm/CustomersPage';
import GstReportsPage from './pages/gst/GstReportsPage';
import ReportsAnalyticsPage from './pages/reports/ReportsAnalyticsPage';
import BusinessProfilePage from './pages/settings/BusinessProfilePage';
import SecuritySettingsPage from './pages/settings/SecuritySettingsPage';
import UserRolesPage from './pages/roles/UserRolesPage';
import MobileAppsPage from './pages/mobile/MobileAppsPage';
import SyncStatusPage from './pages/sync/SyncStatusPage';

import SuperAdminDashboardPage from './pages/superadmin/SuperAdminDashboardPage';
import SuperAdminTenantsPage from './pages/superadmin/SuperAdminTenantsPage';
import SuperAdminSubscriptionsPage from './pages/superadmin/SuperAdminSubscriptionsPage';
import SuperAdminWhiteLabelPage from './pages/superadmin/SuperAdminWhiteLabelPage';
import SuperAdminCodesPage from './pages/superadmin/SuperAdminCodesPage';
import SuperAdminLeadsPage from './pages/superadmin/SuperAdminLeadsPage';

// On the landing host every non-landing path belongs to the portal host.
function ToPortal() {
  const { pathname, search, hash } = useLocation();
  useEffect(() => {
    window.location.replace(`${APP_URL}${pathname}${search}${hash}`);
  }, [pathname, search, hash]);
  return null;
}

export default function App() {
  if (isLandingHost) {
    return (
      <ToastProvider>
        <BrowserRouter>
          <Routes>
            <Route path="/" element={<LandingPage />} />
            <Route path="*" element={<ToPortal />} />
          </Routes>
        </BrowserRouter>
      </ToastProvider>
    );
  }

  return (
    <ToastProvider>
      <BrowserRouter>
        <Routes>
          {/* The portal host has no landing page of its own. */}
          <Route path="/" element={isSplitSite ? <Navigate to="/dashboard" replace /> : <LandingPage />} />

          <Route element={<PublicLayout />}>
            <Route path="/login" element={<LoginPage />} />
            <Route path="/register" element={<RegisterPage />} />
            <Route path="/forgot-password" element={<ForgotPasswordPage />} />
            <Route path="/reset-password" element={<ResetPasswordPage />} />
            <Route path="/2fa" element={<TwoFactorPage />} />
            <Route path="/otp-verification" element={<OtpVerificationPage />} />
          </Route>

          <Route element={<RequireAuth />}>
            <Route element={<AppShell />}>
              <Route path="/dashboard" element={<DashboardPage />} />
              <Route path="/inventory/products" element={<ProductsPage />} />
              <Route path="/inventory/products/new" element={<ProductFormPage />} />
              <Route path="/inventory/products/:id/edit" element={<ProductFormPage />} />
              <Route path="/inventory/hsn-codes" element={<HsnCodesPage />} />
              <Route path="/inventory/hsn-codes/new" element={<HsnCodeFormPage />} />
              <Route path="/inventory/hsn-codes/:id/edit" element={<HsnCodeFormPage />} />
              <Route path="/inventory/categories" element={<CategoriesBrandsPage />} />
              <Route path="/inventory/stock-adjustments" element={<StockAdjustmentsPage />} />
              <Route path="/purchases" element={<PurchaseOrdersPage />} />
              <Route path="/purchases/orders/new" element={<PurchaseOrderFormPage />} />
              <Route path="/purchases/orders/:id/receive" element={<ReceiveGoodsPage />} />
              <Route path="/purchases/orders/:id/return" element={<ReturnGoodsPage />} />
              <Route path="/purchases/suppliers/new" element={<SupplierFormPage />} />
              <Route path="/purchases/suppliers/:id/ledger" element={<SupplierLedgerPage />} />
              <Route path="/sales/invoices" element={<SalesInvoicesPage />} />
              <Route path="/sales/documents" element={<SalesDocumentsPage />} />
              <Route path="/warehouse/transfers" element={<WarehouseTransfersPage />} />
              <Route path="/crm/customers" element={<CustomersPage />} />
              <Route path="/gst/reports" element={<GstReportsPage />} />
              <Route path="/reports/analytics" element={<ReportsAnalyticsPage />} />
              <Route path="/settings/business-profile" element={<BusinessProfilePage />} />
              <Route path="/settings/security" element={<SecuritySettingsPage />} />
              <Route path="/roles" element={<UserRolesPage />} />
              <Route path="/mobile-apps" element={<MobileAppsPage />} />
              <Route path="/sync/status" element={<SyncStatusPage />} />
  
              <Route element={<RoleGate allow={['super_admin']} />}>
                <Route path="/superadmin" element={<SuperAdminDashboardPage />} />
                <Route path="/superadmin/tenants" element={<SuperAdminTenantsPage />} />
                <Route path="/superadmin/subscriptions" element={<SuperAdminSubscriptionsPage />} />
                <Route path="/superadmin/white-label" element={<SuperAdminWhiteLabelPage />} />
                <Route path="/superadmin/codes" element={<SuperAdminCodesPage />} />
                <Route path="/superadmin/leads" element={<SuperAdminLeadsPage />} />
              </Route>
            </Route>
          </Route>

          <Route path="*" element={<Navigate to="/dashboard" replace />} />
        </Routes>
      </BrowserRouter>
    </ToastProvider>
  );
}
