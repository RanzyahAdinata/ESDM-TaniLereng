import { BrowserRouter, Routes, Route, useLocation, Navigate } from 'react-router-dom';
import { AnimatePresence, MotionConfig } from 'framer-motion';
import { AuthProvider } from './context/AuthContext.jsx';
import { WorkspaceProvider } from './context/WorkspaceContext.jsx';
import LandingPage from './pages/LandingPage.jsx';
import LoginPage from './pages/LoginPage.jsx';
import RegisterPage from './pages/RegisterPage.jsx';
import BerandaPage from './pages/BerandaPage.jsx';
import PetaPage from './pages/PetaPage.jsx';
import CekLahanPage from './pages/CekLahanPage.jsx';
import CatatanPage from './pages/CatatanPage.jsx';
import RingkasanPage from './pages/RingkasanPage.jsx';
import AdminPage from './pages/AdminPage.jsx';
import RequireAuth from './components/RequireAuth.jsx';

function AnimatedRoutes() {
  const location = useLocation();

  return (
    <AnimatePresence mode="wait">
      <Routes location={location} key={location.pathname}>
        <Route path="/" element={<LandingPage />} />
        <Route path="/login" element={<LoginPage />} />
        <Route path="/register" element={<RegisterPage />} />

        {/* Main 5 TaniLereng App Screens (Strictly Protected — Login Required) */}
        <Route
          path="/beranda"
          element={
            <RequireAuth>
              <BerandaPage />
            </RequireAuth>
          }
        />
        <Route
          path="/dashboard"
          element={
            <RequireAuth>
              <Navigate to="/beranda" replace />
            </RequireAuth>
          }
        />
        <Route
          path="/peta"
          element={
            <RequireAuth>
              <PetaPage />
            </RequireAuth>
          }
        />
        <Route
          path="/cek-lahan"
          element={
            <RequireAuth>
              <CekLahanPage />
            </RequireAuth>
          }
        />
        <Route
          path="/catatan"
          element={
            <RequireAuth>
              <CatatanPage />
            </RequireAuth>
          }
        />
        <Route
          path="/ringkasan"
          element={
            <RequireAuth>
              <RingkasanPage />
            </RequireAuth>
          }
        />

        {/* Standalone Admin Portal (Has its own dedicated Admin Login gate) */}
        <Route path="/admin" element={<AdminPage />} />

        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </AnimatePresence>
  );
}

export default function App() {
  return (
    <MotionConfig reducedMotion="user">
      <AuthProvider>
        <WorkspaceProvider>
          <BrowserRouter>
            <AnimatedRoutes />
          </BrowserRouter>
        </WorkspaceProvider>
      </AuthProvider>
    </MotionConfig>
  );
}
