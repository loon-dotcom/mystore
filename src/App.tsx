import { useEffect, useState } from 'react';
import { BrowserRouter, Routes, Route, useNavigate } from 'react-router-dom';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { getStartParam } from './lib/telegram';
import { Toaster } from './components/ui/Toast';
import BottomTabs from './components/app/BottomTabs';
import FloatingTelegramButton from './components/FloatingTelegramButton';
import SplashScreen from './components/SplashScreen';
import AdminFAB from './components/admin/AdminFAB';
import AdminGuard from './pages/admin/AdminGuard';

// Customer pages
import Home from './pages/Home';
import Drops from './pages/Drops';
import ProductDetail from './pages/ProductDetail';
import RequestSourcing from './pages/RequestSourcing';
import FAQ from './pages/FAQ';
import Profile from './pages/Profile';
import OrderDetail from './pages/OrderDetail';
import OrderFlow from './pages/OrderFlow';

// Admin pages
import AdminDashboard from './pages/admin/AdminDashboard';
import AdminProducts from './pages/admin/AdminProducts';
import AdminProductForm from './pages/admin/AdminProductForm';
import AdminOrders from './pages/admin/AdminOrders';
import AdminOrderDetail from './pages/admin/AdminOrderDetail';
import AdminSourcing from './pages/admin/AdminSourcing';
import AdminFAQ from './pages/admin/AdminFAQ';
import AdminLogs from './pages/admin/AdminLogs';

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      retry: 1,
      refetchOnWindowFocus: false,
    },
  },
});

function DeepLinkHandler() {
  const navigate = useNavigate();

  useEffect(() => {
    const param = getStartParam();
    if (!param) return;
    if (param.startsWith('product_')) {
      navigate(`/drops/${param.replace('product_', '')}`);
    } else if (param === 'request') {
      navigate('/request');
    } else if (param.startsWith('order_')) {
      navigate(`/orders/${param.replace('order_', '')}`);
    }
  }, [navigate]);

  return null;
}

export default function App() {
  const [splashDone, setSplashDone] = useState(false);

  return (
    <QueryClientProvider client={queryClient}>
      {!splashDone && <SplashScreen onDone={() => setSplashDone(true)} />}
      <BrowserRouter>
        <DeepLinkHandler />
        <div className="flex flex-col min-h-screen bg-vault-bg text-white overflow-x-hidden">
          <Routes>
            {/* Customer */}
            <Route path="/" element={<Home />} />
            <Route path="/drops" element={<Drops />} />
            <Route path="/drops/:slug" element={<ProductDetail />} />
            <Route path="/request" element={<RequestSourcing />} />
            <Route path="/faq" element={<FAQ />} />
            <Route path="/profile" element={<Profile />} />
            <Route path="/orders/:id" element={<OrderDetail />} />
            <Route path="/order-flow/:productId" element={<OrderFlow />} />

            {/* Admin */}
            <Route path="/admin" element={<AdminGuard><AdminDashboard /></AdminGuard>} />
            <Route path="/admin/products" element={<AdminGuard><AdminProducts /></AdminGuard>} />
            <Route path="/admin/products/new" element={<AdminGuard><AdminProductForm /></AdminGuard>} />
            <Route path="/admin/products/:id/edit" element={<AdminGuard><AdminProductForm /></AdminGuard>} />
            <Route path="/admin/orders" element={<AdminGuard><AdminOrders /></AdminGuard>} />
            <Route path="/admin/orders/:id" element={<AdminGuard><AdminOrderDetail /></AdminGuard>} />
            <Route path="/admin/sourcing" element={<AdminGuard><AdminSourcing /></AdminGuard>} />
            <Route path="/admin/faq" element={<AdminGuard><AdminFAQ /></AdminGuard>} />
            <Route path="/admin/logs" element={<AdminGuard><AdminLogs /></AdminGuard>} />

            {/* Fallback */}
            <Route path="*" element={<Home />} />
          </Routes>
          <BottomTabs />
          <FloatingTelegramButton />
          <AdminFAB />
        </div>
        <Toaster />
      </BrowserRouter>
    </QueryClientProvider>
  );
}
