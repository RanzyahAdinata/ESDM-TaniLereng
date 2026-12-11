import { useEffect, useState } from 'react';
import { ShieldCheck, Database, Server, CheckCircle2, AlertCircle } from 'lucide-react';
import { fetchHealthStatus } from '../services/api.js';

export default function HomePage({ onTimestampUpdate }) {
  const [health, setHealth] = useState(null);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;

    fetchHealthStatus()
      .then((data) => {
        if (!active) return;
        setHealth(data);
        if (data?.timestamp && onTimestampUpdate) {
          onTimestampUpdate(data.timestamp);
        }
      })
      .catch((err) => {
        if (!active) return;
        setError(err.message);
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [onTimestampUpdate]);

  return (
    <main className="mx-auto w-full max-w-7xl flex-1 px-4 py-8 sm:px-6 lg:px-8">
      {/* Hero Section */}
      <section className="rounded-2xl bg-gradient-to-br from-emerald-700 via-emerald-800 to-teal-900 p-6 text-white shadow-sm sm:p-10">
        <div className="max-w-3xl space-y-4">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-white/15 px-3 py-1 text-xs font-medium backdrop-blur-sm">
            <ShieldCheck className="h-3.5 w-3.5" />
            Geological Disaster Resilience
          </span>
          <h1 className="text-2xl font-bold tracking-tight sm:text-4xl">
            TaniLereng — Platform Ketangguhan Masyarakat Lereng
          </h1>
          <p className="text-sm leading-relaxed text-emerald-50 sm:text-base">
            Fondasi aplikasi web responsif (desktop &amp; mobile) yang mengintegrasikan data
            kebencanaan geologi dari MAGMA Indonesia (PVMBG) melalui arsitektur server-side
            yang aman, ter-cache, dan siap deploy ke Vercel.
          </p>
        </div>
      </section>

      {/* System Readiness Cards */}
      <section className="mt-8">
        <h2 className="text-lg font-semibold text-slate-900">Status Kesiapan Sistem</h2>
        <p className="mt-1 text-sm text-slate-600">
          Verifikasi koneksi antara frontend React, backend Node.js, MAGMA API, dan Supabase.
        </p>

        <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          <StatusCard
            icon={<Server className="h-5 w-5 text-emerald-700" />}
            title="Backend API (Node.js)"
            status={loading ? 'checking' : health?.status === 'ok' ? 'ready' : 'pending'}
            description={
              loading
                ? 'Memeriksa koneksi backend...'
                : health?.status === 'ok'
                  ? 'Terhubung melalui /api/health'
                  : error || 'Backend belum dijalankan'
            }
          />

          <StatusCard
            icon={<ShieldCheck className="h-5 w-5 text-emerald-700" />}
            title="MAGMA API (Server-Side)"
            status={
              loading
                ? 'checking'
                : health?.integrations?.magmaConfigured
                  ? 'ready'
                  : 'pending'
            }
            description={
              loading
                ? 'Memeriksa konfigurasi...'
                : health?.integrations?.magmaConfigured
                  ? 'Kredensial terkonfigurasi aman di server (.env)'
                  : 'Menunggu konfigurasi variabel lingkungan MAGMA'
            }
          />

          <StatusCard
            icon={<Database className="h-5 w-5 text-emerald-700" />}
            title="Database (Supabase)"
            status={
              loading
                ? 'checking'
                : health?.integrations?.supabaseConfigured
                  ? 'ready'
                  : 'pending'
            }
            description={
              loading
                ? 'Memeriksa konfigurasi...'
                : health?.integrations?.supabaseConfigured
                  ? 'Supabase siap digunakan'
                  : 'Siap dikonfigurasi di .env saat skema database dibuat'
            }
          />
        </div>
      </section>
    </main>
  );
}

function StatusCard({ icon, title, status, description }) {
  const badgeMap = {
    ready: {
      text: 'Siap',
      className: 'bg-emerald-50 text-emerald-700 ring-emerald-200',
      Icon: CheckCircle2,
    },
    pending: {
      text: 'Menunggu',
      className: 'bg-amber-50 text-amber-700 ring-amber-200',
      Icon: AlertCircle,
    },
    checking: {
      text: 'Memeriksa',
      className: 'bg-slate-100 text-slate-600 ring-slate-200',
      Icon: AlertCircle,
    },
  };

  const badge = badgeMap[status] || badgeMap.pending;
  const BadgeIcon = badge.Icon;

  return (
    <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs">
      <div className="flex items-start justify-between gap-3">
        <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-emerald-50">
          {icon}
        </div>
        <span
          className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-medium ring-1 ${badge.className}`}
        >
          <BadgeIcon className="h-3.5 w-3.5" />
          {badge.text}
        </span>
      </div>
      <h3 className="mt-4 text-sm font-semibold text-slate-900">{title}</h3>
      <p className="mt-1 text-xs leading-relaxed text-slate-600">{description}</p>
    </div>
  );
}
