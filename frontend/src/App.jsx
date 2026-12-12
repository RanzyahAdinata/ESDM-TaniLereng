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

function AnimatedRoutes() {
  const location = useLocation();

  return (
    <AnimatePresence mode="wait">
      <Routes location={location} key={location.pathname}>
        <Route path="/" element={<LandingPage />} />
        <Route path="/login" element={<LoginPage />} />
        <Route path="/register" element={<RegisterPage />} />

        {/* Main 5 TaniLereng App Screens */}
        <Route path="/beranda" element={<BerandaPage />} />
        <Route path="/dashboard" element={<Navigate to="/beranda" replace />} />
        <Route path="/peta" element={<PetaPage />} />
        <Route path="/cek-lahan" element={<CekLahanPage />} />
        <Route path="/catatan" element={<CatatanPage />} />
        <Route path="/ringkasan" element={<RingkasanPage />} />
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
