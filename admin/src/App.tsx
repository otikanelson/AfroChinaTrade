import { useEffect } from 'react';
import { BrowserRouter, Link, Navigate, Route, Routes } from 'react-router-dom';
import { Toaster } from 'react-hot-toast';
import { useAuth } from '@/lib/auth';
import Shell from '@/ui/Shell';
import { ConfirmHost, Empty } from '@/ui/kit';
import Login from '@/pages/Login';
import Floor from '@/pages/Floor';
import Orders from '@/pages/Orders';
import Products from '@/pages/Products';
import Catalogue from '@/pages/Catalogue';
import Customers from '@/pages/Customers';
import Messages from '@/pages/Messages';
import Care from '@/pages/Care';
import Money from '@/pages/Money';
import Promotions from '@/pages/Promotions';
import Settings from '@/pages/Settings';

export default function App() {
  const { user, ready, restore } = useAuth();
  useEffect(() => {
    restore();
  }, [restore]);

  if (!ready) {
    return (
      <div style={{ minHeight: '100vh', display: 'grid', placeItems: 'center' }}>
        <img
          src="/logo.png"
          width={64}
          height={64}
          alt="Loading"
          style={{ objectFit: 'cover' }}
        />{' '}
      </div>
    );
  }

  return (
    <BrowserRouter>
      <Toaster
        position="bottom-center"
        toastOptions={{
          style: {
            font: '500 14px var(--ui)',
            borderRadius: 10,
            background: 'var(--ink)',
            color: 'var(--card)',
          },
        }}
      />
      <ConfirmHost />
      <Routes>
        {!user ? (
          <>
            <Route path="/login" element={<Login />} />
            <Route path="*" element={<Navigate to="/login" replace />} />
          </>
        ) : (
          <>
            <Route path="/login" element={<Navigate to="/" replace />} />
            <Route element={<Shell />}>
              <Route index element={<Floor />} />
              <Route path="orders" element={<Orders />} />
              <Route path="orders/:id" element={<Orders />} />
              <Route path="products" element={<Products />} />
              <Route path="products/new" element={<Products />} />
              <Route path="products/:id/edit" element={<Products />} />
              <Route path="catalogue" element={<Navigate to="/catalogue/categories" replace />} />
              <Route path="catalogue/:tab" element={<Catalogue />} />
              <Route path="customers" element={<Customers />} />
              <Route path="customers/:id" element={<Customers />} />
              <Route path="messages" element={<Messages />} />
              <Route path="messages/:threadId" element={<Messages />} />
              <Route path="care" element={<Navigate to="/care/refunds" replace />} />
              <Route path="care/:tab" element={<Care />} />
              <Route path="money" element={<Money />} />
              <Route path="promotions" element={<Promotions />} />
              <Route path="settings" element={<Settings />} />
              <Route
                path="*"
                element={
                  <Empty title="This page doesn’t exist">
                    <Link to="/">Go to the floor</Link>
                  </Empty>
                }
              />
            </Route>
          </>
        )}
      </Routes>
    </BrowserRouter>
  );
}
