import { Navigate, useLocation } from 'react-router-dom';
import { Loader2 } from 'lucide-react';
import { useAuth } from '../context/AuthContext.jsx';

export default function RequireAuth({ children }) {
  const { isAuthenticated, loading } = useAuth();
  const location = useLocation();

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#F8F9F7] p-6">
        <div className="flex items-center gap-3 rounded-2xl border border-[#E5E7E3] bg-white px-5 py-4 text-sm font-semibold text-[#263024] shadow-xs">
          <Loader2 className="h-5 w-5 animate-spin text-[#6B855D]" />
          <span>Memeriksa sesi masuk...</span>
        </div>
      </div>
    );
  }

  if (!isAuthenticated) {
    return (
      <Navigate
        to="/login"
        replace
        state={{ from: `${location.pathname}${location.search}` }}
      />
    );
  }

  return children;
}
