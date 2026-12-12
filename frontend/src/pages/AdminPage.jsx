import { useCallback, useEffect, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  ShieldCheck,
  Users,
  UserPlus,
  Search,
  Pencil,
  Trash2,
  X,
  Eye,
  EyeOff,
  Loader2,
  CheckCircle2,
  AlertCircle,
  RefreshCw,
  Phone,
  MapPin,
  Calendar,
  LogOut,
  Mail,
  Lock,
  NotebookPen,
  Camera,
  Ruler,
  Layers,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext.jsx';
import {
  createAdminUser,
  deleteAdminUser,
  fetchAdminNotes,
  fetchAdminUsers,
  updateAdminUser,
} from '../services/api.js';

const ROLE_META = {
  admin: {
    label: 'Admin',
    badgeClass: 'border-[#263024]/20 bg-[#263024] text-[#F3DF7C]',
  },
  relawan: {
    label: 'Relawan',
    badgeClass: 'border-sky-200 bg-sky-50 text-sky-800',
  },
  petani: {
    label: 'Petani',
    badgeClass: 'border-[#CFE0C9] bg-[#F2F8F0] text-[#2E6B2B]',
  },
};

function getInitials(name = '') {
  const parts = String(name).trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return 'A';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
}

function formatDate(iso) {
  if (!iso) return '—';
  try {
    return new Intl.DateTimeFormat('id-ID', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
    }).format(new Date(iso));
  } catch {
    return String(iso).slice(0, 10);
  }
}

const EMPTY_FORM = {
  fullName: '',
  email: '',
  role: 'petani',
  phone: '',
  farmLocation: '',
  password: '',
};

export default function AdminPage() {
  const { user, token, loading: authLoading, isAuthenticated, login, logout } = useAuth();
  const isAdmin = isAuthenticated && user?.role === 'admin';

  // Standalone Admin Login State
  const [loginEmail, setLoginEmail] = useState('');
  const [loginPassword, setLoginPassword] = useState('');
  const [showLoginPwd, setShowLoginPwd] = useState(false);
  const [loginLoading, setLoginLoading] = useState(false);
  const [loginError, setLoginError] = useState('');

  // Dashboard Tabs & CRUD State
  const [activeTab, setActiveTab] = useState('users'); // 'users' | 'notes'
  const [users, setUsers] = useState([]);
  const [stats, setStats] = useState({ total: 0, admin: 0, petani: 0, relawan: 0, totalNotes: 0 });
  const [loading, setLoading] = useState(false);
  const [pageError, setPageError] = useState('');
  const [toast, setToast] = useState('');

  // Field Notes State (Catatan Temuan Lahan)
  const [notes, setNotes] = useState([]);
  const [noteStats, setNoteStats] = useState({ totalNotes: 0, withPhotos: 0, reportingUsers: 0 });
  const [notesLoading, setNotesLoading] = useState(false);
  const [noteSearch, setNoteSearch] = useState('');
  const [noteUserFilter, setNoteUserFilter] = useState('all');
  const [noteTagFilter, setNoteTagFilter] = useState('all');
  const [previewPhoto, setPreviewPhoto] = useState(null);

  // Search & Filter (Users)
  const [searchQuery, setSearchQuery] = useState('');
  const [roleFilter, setRoleFilter] = useState('all');

  // Create / Edit User Modal
  const [formOpen, setFormOpen] = useState(false);
  const [editingUser, setEditingUser] = useState(null);
  const [form, setForm] = useState(EMPTY_FORM);
  const [showPwd, setShowPwd] = useState(false);
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState('');

  // Confirmation Popups
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);
  const [confirmLogoutOpen, setConfirmLogoutOpen] = useState(false);

  const loadUsers = useCallback(async () => {
    if (!token || !isAdmin) return;
    setLoading(true);
    setPageError('');
    try {
      const res = await fetchAdminUsers(token, { q: searchQuery.trim(), role: roleFilter });
      setUsers(Array.isArray(res.users) ? res.users : []);
      if (res.stats) setStats(res.stats);
    } catch (err) {
      setPageError(err.message || 'Gagal memuat daftar pengguna.');
    } finally {
      setLoading(false);
    }
  }, [token, isAdmin, searchQuery, roleFilter]);

  const loadNotes = useCallback(async () => {
    if (!token || !isAdmin) return;
    setNotesLoading(true);
    setPageError('');
    try {
      const res = await fetchAdminNotes(token, {
        userId: noteUserFilter,
        q: noteSearch.trim(),
        tag: noteTagFilter,
      });
      setNotes(Array.isArray(res.notes) ? res.notes : []);
      if (res.stats) setNoteStats(res.stats);
    } catch (err) {
      setPageError(err.message || 'Gagal memuat catatan temuan lahan.');
    } finally {
      setNotesLoading(false);
    }
  }, [token, isAdmin, noteUserFilter, noteSearch, noteTagFilter]);

  useEffect(() => {
    if (!isAdmin) return;
    const timer = setTimeout(() => {
      loadUsers();
    }, 180);
    return () => clearTimeout(timer);
  }, [isAdmin, loadUsers]);

  useEffect(() => {
    if (!isAdmin) return;
    const timer = setTimeout(() => {
      loadNotes();
    }, 180);
    return () => clearTimeout(timer);
  }, [isAdmin, loadNotes]);

  function openNotesForUser(targetUserId) {
    setNoteUserFilter(targetUserId);
    setNoteTagFilter('all');
    setNoteSearch('');
    setActiveTab('notes');
  }

  function showSuccessToast(message) {
    setToast(message);
    setTimeout(() => setToast(''), 3200);
  }

  async function handleAdminLogin(e) {
    e.preventDefault();
    setLoginError('');
    setLoginLoading(true);
    try {
      const res = await login({
        email: loginEmail.trim(),
        password: loginPassword,
        rememberMe: false,
      });
      if (res?.user?.role !== 'admin') {
        logout();
        setLoginError('Akses ditolak. Akun ini tidak memiliki peran Admin.');
        return;
      }
      setLoginEmail('');
      setLoginPassword('');
    } catch (err) {
      setLoginError(err.message || 'Email atau kata sandi admin salah.');
    } finally {
      setLoginLoading(false);
    }
  }

  function openCreateModal() {
    setEditingUser(null);
    setForm(EMPTY_FORM);
    setShowPwd(false);
    setFormError('');
    setFormOpen(true);
  }

  function openEditModal(target) {
    setEditingUser(target);
    setForm({
      fullName: target.fullName || '',
      email: target.email || '',
      role: target.role || 'petani',
      phone: target.phone || '',
      farmLocation: target.farmLocation || '',
      password: '',
    });
    setShowPwd(false);
    setFormError('');
    setFormOpen(true);
  }

  async function handleSubmitForm(e) {
    e.preventDefault();
    setFormError('');

    if (form.fullName.trim().length < 2) {
      setFormError('Nama lengkap minimal 2 karakter.');
      return;
    }

    if (!editingUser && form.password.length < 8) {
      setFormError('Kata sandi minimal 8 karakter dan mengandung huruf serta angka.');
      return;
    }

    setSaving(true);
    try {
      if (editingUser) {
        const payload = {
          fullName: form.fullName.trim(),
          email: form.email.trim(),
          role: form.role,
          phone: form.phone.trim(),
          farmLocation: form.farmLocation.trim(),
          ...(form.password ? { newPassword: form.password } : {}),
        };
        await updateAdminUser(token, editingUser.id, payload);
        showSuccessToast(`Akun ${form.fullName.trim()} berhasil diperbarui.`);
      } else {
        await createAdminUser(token, {
          fullName: form.fullName.trim(),
          email: form.email.trim(),
          role: form.role,
          phone: form.phone.trim(),
          farmLocation: form.farmLocation.trim(),
          password: form.password,
        });
        showSuccessToast(`Akun baru ${form.fullName.trim()} berhasil dibuat.`);
      }
      setFormOpen(false);
      await loadUsers();
    } catch (err) {
      setFormError(err.message || 'Gagal menyimpan data pengguna.');
    } finally {
      setSaving(false);
    }
  }

  async function handleConfirmDelete() {
    if (!deleteTarget) return;
    setDeleting(true);
    setPageError('');
    try {
      await deleteAdminUser(token, deleteTarget.id);
      const removedName = deleteTarget.fullName;
      setDeleteTarget(null);
      showSuccessToast(`Akun ${removedName} berhasil dihapus.`);
      await loadUsers();
    } catch (err) {
      setPageError(err.message || 'Gagal menghapus pengguna.');
      setDeleteTarget(null);
    } finally {
      setDeleting(false);
    }
  }

  // --- Loading State ---
  if (authLoading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#F4F6F3] p-6">
        <div className="flex items-center gap-3 rounded-2xl border border-[#E5E7E3] bg-white px-5 py-4 text-sm font-semibold text-[#263024] shadow-xs">
          <Loader2 className="h-5 w-5 animate-spin text-[#6B855D]" />
          <span>Memeriksa sesi Admin...</span>
        </div>
      </div>
    );
  }

  // --- Standalone Admin Login Screen (completely separate from TaniLereng farmer flow) ---
  if (!isAdmin) {
    return (
      <div className="flex min-h-screen w-full items-center justify-center bg-[#F4F6F3] px-4 py-10">
        <motion.div
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }}
          className="w-full max-w-sm rounded-3xl border border-[#E2E6DF] bg-white p-7 shadow-lg sm:p-8"
        >
          <div className="flex flex-col items-center text-center">
            <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-[#263024] text-[#F3DF7C] shadow-xs">
              <ShieldCheck className="h-6 w-6" />
            </div>
            <h1 className="mt-4 text-xl font-extrabold tracking-tight text-[#1F261E]">
              Login Admin
            </h1>
            <p className="mt-1 text-xs text-neutral-500">
              Panel Kelola Akun Pengguna TaniLereng
            </p>
          </div>

          {isAuthenticated && user?.role !== 'admin' && (
            <div className="mt-4 rounded-xl border border-amber-200 bg-amber-50 px-3.5 py-2.5 text-xs text-amber-900">
              Sesi aktif saat ini (<strong>{user?.email}</strong>) bukan akun Admin. Silakan masuk
              menggunakan akun Admin.
            </div>
          )}

          <form onSubmit={handleAdminLogin} className="mt-6 space-y-4">
            <div>
              <label className="mb-1.5 block text-xs font-semibold text-neutral-700">
                Email Admin
              </label>
              <div className="relative">
                <Mail className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-neutral-400" />
                <input
                  type="email"
                  required
                  autoComplete="email"
                  value={loginEmail}
                  onChange={(e) => setLoginEmail(e.target.value)}
                  placeholder="admin@tanilereng.id"
                  className="w-full rounded-xl border border-[#D8DFD4] bg-[#FAFBF9] py-2.5 pr-3.5 pl-10 text-sm text-[#1F261E] focus:border-[#263024] focus:bg-white focus:outline-none"
                />
              </div>
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-semibold text-neutral-700">
                Kata Sandi
              </label>
              <div className="relative">
                <Lock className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-neutral-400" />
                <input
                  type={showLoginPwd ? 'text' : 'password'}
                  required
                  autoComplete="current-password"
                  value={loginPassword}
                  onChange={(e) => setLoginPassword(e.target.value)}
                  placeholder="Masukkan kata sandi admin"
                  className="w-full rounded-xl border border-[#D8DFD4] bg-[#FAFBF9] py-2.5 pr-11 pl-10 text-sm text-[#1F261E] focus:border-[#263024] focus:bg-white focus:outline-none"
                />
                <button
                  type="button"
                  onClick={() => setShowLoginPwd((p) => !p)}
                  className="absolute top-1/2 right-3 -translate-y-1/2 cursor-pointer p-1 text-neutral-400 hover:text-neutral-600"
                >
                  {showLoginPwd ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>
            </div>

            {loginError && (
              <div className="flex items-start gap-2 rounded-xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs font-medium text-red-700">
                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                <span>{loginError}</span>
              </div>
            )}

            <button
              type="submit"
              disabled={loginLoading}
              className="flex w-full cursor-pointer items-center justify-center gap-2 rounded-xl bg-[#F3DF7C] py-3 text-sm font-bold text-[#1F261E] shadow-xs transition-colors hover:bg-[#EAD260] active:scale-[0.99] disabled:opacity-65"
            >
              {loginLoading ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  <span>Memverifikasi...</span>
                </>
              ) : (
                <span>Masuk ke Dashboard Admin</span>
              )}
            </button>
          </form>
        </motion.div>
      </div>
    );
  }

  // --- Standalone Admin Dashboard CRUD ---
  return (
    <div className="min-h-screen w-full overflow-x-clip bg-[#F4F6F3] text-[#1F261E]">
      {/* Minimal Standalone Admin Top Bar */}
      <header className="sticky top-0 z-30 border-b border-[#E2E6DF] bg-white/95 backdrop-blur">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-3 px-4 sm:px-6">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#263024] text-[#F3DF7C]">
              <ShieldCheck className="h-5 w-5" />
            </div>
            <div>
              <p className="text-sm font-extrabold leading-tight text-[#1F261E]">
                TaniLereng Admin
              </p>
              <p className="text-[11px] text-neutral-500">Manajemen Akun Pengguna</p>
            </div>
          </div>

          <div className="flex items-center gap-2.5">
            <div className="hidden text-right sm:block">
              <p className="text-xs font-bold text-[#1F261E]">{user?.fullName}</p>
              <p className="text-[11px] text-neutral-500">{user?.email}</p>
            </div>
            <button
              type="button"
              onClick={() => setConfirmLogoutOpen(true)}
              className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl bg-red-600 px-3.5 py-2 text-xs font-bold text-white shadow-xs transition-colors hover:bg-red-700 sm:text-sm"
            >
              <LogOut className="h-4 w-4" />
              <span>Keluar</span>
            </button>
          </div>
        </div>
      </header>

      {/* Main CRUD & Field Notes Container */}
      <main className="mx-auto w-full max-w-6xl px-4 py-6 sm:px-6 lg:py-8">
        {/* Top Section Switcher: Kelola Pengguna vs Catatan Temuan Lahan */}
        <div className="mb-5 flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setActiveTab('users')}
            className={`inline-flex cursor-pointer items-center gap-2 rounded-full px-4 py-2 text-xs font-bold transition-colors sm:text-sm ${
              activeTab === 'users'
                ? 'bg-[#263024] text-white shadow-xs'
                : 'border border-[#DCE2D8] bg-white text-neutral-700 hover:bg-[#F3F5F1]'
            }`}
          >
            <Users className="h-4 w-4" />
            <span>Kelola Pengguna</span>
            <span
              className={`rounded-full px-2 py-0.5 text-[11px] font-extrabold ${
                activeTab === 'users' ? 'bg-[#F3DF7C] text-[#1F261E]' : 'bg-[#F3F5F1] text-neutral-600'
              }`}
            >
              {stats.total}
            </span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('notes')}
            className={`inline-flex cursor-pointer items-center gap-2 rounded-full px-4 py-2 text-xs font-bold transition-colors sm:text-sm ${
              activeTab === 'notes'
                ? 'bg-[#263024] text-white shadow-xs'
                : 'border border-[#DCE2D8] bg-white text-neutral-700 hover:bg-[#F3F5F1]'
            }`}
          >
            <NotebookPen className="h-4 w-4" />
            <span>Catatan Temuan Lahan</span>
            <span
              className={`rounded-full px-2 py-0.5 text-[11px] font-extrabold ${
                activeTab === 'notes' ? 'bg-[#F3DF7C] text-[#1F261E]' : 'bg-[#F3F5F1] text-neutral-600'
              }`}
            >
              {noteStats.totalNotes ?? stats.totalNotes ?? 0}
            </span>
          </button>
        </div>

        {/* Title + Primary Actions */}
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h1 className="text-xl font-extrabold tracking-tight text-[#1F261E] sm:text-2xl">
              {activeTab === 'users' ? 'Daftar Akun Pengguna' : 'Catatan Temuan Lahan Pengguna'}
            </h1>
            <p className="mt-0.5 text-xs text-neutral-600 sm:text-sm">
              {activeTab === 'users'
                ? 'Tambah, edit, ubah peran, atur ulang sandi, atau hapus akun terdaftar.'
                : 'Pantau seluruh catatan observasi, foto lapangan, dan temuan lereng dari setiap pengguna.'}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={activeTab === 'users' ? loadUsers : loadNotes}
              disabled={activeTab === 'users' ? loading : notesLoading}
              className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-[#D8DFD4] bg-white px-3.5 py-2.5 text-xs font-semibold text-[#263024] transition-colors hover:bg-[#F3F5F1] disabled:opacity-60 sm:text-sm"
            >
              <RefreshCw
                className={`h-4 w-4 ${(activeTab === 'users' ? loading : notesLoading) ? 'animate-spin' : ''}`}
              />
              <span>Muat Ulang</span>
            </button>
            {activeTab === 'users' && (
              <button
                type="button"
                onClick={openCreateModal}
                className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl bg-[#F3DF7C] px-4 py-2.5 text-xs font-bold text-[#1F261E] shadow-xs transition-colors hover:bg-[#EAD260] active:scale-[0.99] sm:text-sm"
              >
                <UserPlus className="h-4 w-4" />
                <span>Tambah Pengguna</span>
              </button>
            )}
          </div>
        </div>

        {/* Summary Cards */}
        {activeTab === 'users' ? (
          <div className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-4">
            <StatCard label="Total Pengguna" value={stats.total} accent="bg-[#F3F5F1] text-[#1F261E]" />
            <StatCard label="Admin" value={stats.admin} accent="bg-[#263024] text-[#F3DF7C]" />
            <StatCard label="Petani" value={stats.petani} accent="bg-[#F2F8F0] text-[#2E6B2B]" />
            <StatCard label="Total Catatan" value={stats.totalNotes || noteStats.totalNotes || 0} accent="bg-amber-50 text-amber-900" />
          </div>
        ) : (
          <div className="mt-5 grid grid-cols-1 gap-3 sm:grid-cols-3">
            <StatCard
              label="Total Catatan Temuan"
              value={noteStats.totalNotes}
              accent="bg-[#F3F5F1] text-[#1F261E]"
            />
            <StatCard
              label="Dengan Foto Lapangan"
              value={noteStats.withPhotos}
              accent="bg-[#F2F8F0] text-[#2E6B2B]"
            />
            <StatCard
              label="Pengguna Melapor"
              value={noteStats.reportingUsers}
              accent="bg-[#263024] text-[#F3DF7C]"
            />
          </div>
        )}

        {/* Feedback Toast / Error */}
        <AnimatePresence>
          {toast && (
            <motion.div
              initial={{ opacity: 0, y: -8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -8 }}
              className="mt-4 flex items-center gap-2 rounded-2xl border border-[#CFE0C9] bg-[#F2F8F0] px-4 py-3 text-sm font-semibold text-[#2E6B2B]"
            >
              <CheckCircle2 className="h-4.5 w-4.5 shrink-0" />
              <span>{toast}</span>
            </motion.div>
          )}
        </AnimatePresence>

        {pageError && (
          <div className="mt-4 flex items-center gap-2 rounded-2xl border border-red-200 bg-red-50 px-4 py-3 text-sm font-medium text-red-700">
            <AlertCircle className="h-4.5 w-4.5 shrink-0" />
            <span>{pageError}</span>
          </div>
        )}

        {activeTab === 'users' ? (
          <>
        {/* Search & Filter */}
        <div className="mt-5 flex flex-col gap-3 rounded-2xl border border-[#E2E6DF] bg-white p-3.5 shadow-2xs sm:flex-row sm:items-center sm:justify-between">
          <div className="relative flex-1">
            <Search className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-neutral-400" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Cari nama, email, telepon, atau lokasi..."
              className="w-full rounded-xl border border-[#DCE2D8] bg-[#FAFBF9] py-2.5 pr-4 pl-10 text-sm text-[#1F261E] focus:border-[#6B855D] focus:bg-white focus:outline-none"
            />
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            {[
              { id: 'all', label: 'Semua' },
              { id: 'admin', label: 'Admin' },
              { id: 'petani', label: 'Petani' },
              { id: 'relawan', label: 'Relawan' },
            ].map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => setRoleFilter(item.id)}
                className={`cursor-pointer rounded-full px-3.5 py-1.5 text-xs font-bold transition-colors ${
                  roleFilter === item.id
                    ? 'bg-[#263024] text-white'
                    : 'bg-[#F3F5F1] text-neutral-600 hover:bg-[#E7ECE4]'
                }`}
              >
                {item.label}
              </button>
            ))}
          </div>
        </div>

        {/* Users Table (Desktop) & Cards (Mobile) */}
        <div className="mt-4 overflow-hidden rounded-3xl border border-[#E2E6DF] bg-white shadow-xs">
          {loading && users.length === 0 ? (
            <div className="flex items-center justify-center gap-2.5 py-16 text-sm text-neutral-500">
              <Loader2 className="h-5 w-5 animate-spin text-[#6B855D]" />
              <span>Memuat data pengguna...</span>
            </div>
          ) : users.length === 0 ? (
            <div className="px-6 py-16 text-center">
              <Users className="mx-auto h-10 w-10 text-neutral-300" />
              <p className="mt-3 text-sm font-bold text-[#1F261E]">Tidak ada pengguna ditemukan</p>
              <p className="mt-1 text-xs text-neutral-500">
                Ubah pencarian atau tambahkan pengguna baru.
              </p>
            </div>
          ) : (
            <>
              {/* Desktop Table */}
              <div className="hidden overflow-x-auto md:block">
                <table className="w-full text-left text-sm">
                  <thead className="border-b border-[#ECEEE9] bg-[#FAFBF9] text-xs font-bold uppercase tracking-wider text-neutral-500">
                    <tr>
                      <th className="px-5 py-3.5">Pengguna</th>
                      <th className="px-4 py-3.5">Peran</th>
                      <th className="px-4 py-3.5">Kontak & Lokasi</th>
                      <th className="px-4 py-3.5">Catatan Lahan</th>
                      <th className="px-4 py-3.5">Terdaftar</th>
                      <th className="px-5 py-3.5 text-right">Aksi</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#F0F2EE]">
                    {users.map((u) => {
                      const isSelf = u.id === user?.id;
                      const roleInfo = ROLE_META[u.role] || ROLE_META.petani;
                      return (
                        <tr key={u.id} className="transition-colors hover:bg-[#FAFBF9]">
                          <td className="px-5 py-3.5">
                            <div className="flex items-center gap-3">
                              {u.avatarUrl ? (
                                <img
                                  src={u.avatarUrl}
                                  alt={u.fullName}
                                  className="h-10 w-10 shrink-0 rounded-full border border-[#DCE2D8] object-cover"
                                />
                              ) : (
                                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[#6B855D] text-xs font-extrabold text-white">
                                  {getInitials(u.fullName)}
                                </div>
                              )}
                              <div className="min-w-0">
                                <div className="flex items-center gap-2">
                                  <p className="truncate font-bold text-[#1F261E]">{u.fullName}</p>
                                  {isSelf && (
                                    <span className="rounded-full bg-[#F3DF7C]/50 px-2 py-0.5 text-[10px] font-bold text-[#263024]">
                                      Anda
                                    </span>
                                  )}
                                </div>
                                <p className="truncate text-xs text-neutral-500">{u.email}</p>
                              </div>
                            </div>
                          </td>
                          <td className="px-4 py-3.5">
                            <span
                              className={`inline-flex rounded-full border px-2.5 py-0.5 text-xs font-bold ${roleInfo.badgeClass}`}
                            >
                              {roleInfo.label}
                            </span>
                          </td>
                          <td className="px-4 py-3.5 text-xs text-neutral-600">
                            <div className="space-y-0.5">
                              <p className="flex items-center gap-1.5">
                                <Phone className="h-3.5 w-3.5 shrink-0 text-neutral-400" />
                                <span>{u.phone || '—'}</span>
                              </p>
                              <p className="flex items-center gap-1.5">
                                <MapPin className="h-3.5 w-3.5 shrink-0 text-neutral-400" />
                                <span className="max-w-[200px] truncate">{u.farmLocation || '—'}</span>
                              </p>
                            </div>
                          </td>
                          <td className="px-4 py-3.5 text-xs">
                            <button
                              type="button"
                              onClick={() => openNotesForUser(u.id)}
                              className={`inline-flex cursor-pointer items-center gap-1 rounded-full border px-2.5 py-1 text-xs font-bold transition-colors ${
                                (u.notesCount || 0) > 0
                                  ? 'border-amber-200 bg-amber-50 text-amber-900 hover:bg-amber-100'
                                  : 'border-[#E2E6DF] bg-[#FAFBF9] text-neutral-500 hover:bg-[#F3F5F1]'
                              }`}
                            >
                              <NotebookPen className="h-3.5 w-3.5" />
                              <span>{u.notesCount || 0} Catatan</span>
                            </button>
                          </td>
                          <td className="px-4 py-3.5 text-xs text-neutral-500">
                            {formatDate(u.createdAt)}
                          </td>
                          <td className="px-5 py-3.5 text-right">
                            <div className="inline-flex items-center gap-1.5">
                              <button
                                type="button"
                                onClick={() => openEditModal(u)}
                                className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-[#D8DFD4] bg-white px-3 py-1.5 text-xs font-semibold text-[#263024] transition-colors hover:bg-[#F3F5F1]"
                              >
                                <Pencil className="h-3.5 w-3.5" />
                                <span>Edit</span>
                              </button>
                              <button
                                type="button"
                                disabled={isSelf}
                                onClick={() => setDeleteTarget(u)}
                                title={
                                  isSelf
                                    ? 'Akun Admin aktif tidak dapat dihapus'
                                    : 'Hapus akun pengguna'
                                }
                                className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-red-200 bg-red-50 px-3 py-1.5 text-xs font-semibold text-red-700 transition-colors hover:bg-red-100 disabled:cursor-not-allowed disabled:opacity-40"
                              >
                                <Trash2 className="h-3.5 w-3.5" />
                                <span>Hapus</span>
                              </button>
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>

              {/* Mobile Stacked Cards */}
              <div className="divide-y divide-[#ECEEE9] md:hidden">
                {users.map((u) => {
                  const isSelf = u.id === user?.id;
                  const roleInfo = ROLE_META[u.role] || ROLE_META.petani;
                  return (
                    <div key={u.id} className="space-y-3 p-4">
                      <div className="flex items-start justify-between gap-3">
                        <div className="flex min-w-0 items-center gap-3">
                          {u.avatarUrl ? (
                            <img
                              src={u.avatarUrl}
                              alt={u.fullName}
                              className="h-10 w-10 shrink-0 rounded-full border border-[#DCE2D8] object-cover"
                            />
                          ) : (
                            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[#6B855D] text-xs font-extrabold text-white">
                              {getInitials(u.fullName)}
                            </div>
                          )}
                          <div className="min-w-0">
                            <div className="flex items-center gap-1.5">
                              <p className="truncate text-sm font-bold text-[#1F261E]">{u.fullName}</p>
                              {isSelf && (
                                <span className="shrink-0 rounded-full bg-[#F3DF7C]/60 px-2 py-0.5 text-[10px] font-bold text-[#263024]">
                                  Anda
                                </span>
                              )}
                            </div>
                            <p className="truncate text-xs text-neutral-500">{u.email}</p>
                          </div>
                        </div>
                        <span
                          className={`shrink-0 rounded-full border px-2.5 py-0.5 text-[11px] font-bold ${roleInfo.badgeClass}`}
                        >
                          {roleInfo.label}
                        </span>
                      </div>

                      <div className="flex flex-wrap gap-x-4 gap-y-1 text-xs text-neutral-600">
                        {u.phone && (
                          <span className="inline-flex items-center gap-1">
                            <Phone className="h-3.5 w-3.5 text-neutral-400" />
                            {u.phone}
                          </span>
                        )}
                        {u.farmLocation && (
                          <span className="inline-flex items-center gap-1">
                            <MapPin className="h-3.5 w-3.5 text-neutral-400" />
                            {u.farmLocation}
                          </span>
                        )}
                        <span className="inline-flex items-center gap-1 text-neutral-400">
                          <Calendar className="h-3.5 w-3.5" />
                          {formatDate(u.createdAt)}
                        </span>
                        <button
                          type="button"
                          onClick={() => openNotesForUser(u.id)}
                          className="inline-flex cursor-pointer items-center gap-1 rounded-full border border-amber-200 bg-amber-50 px-2.5 py-0.5 text-[11px] font-bold text-amber-900"
                        >
                          <NotebookPen className="h-3 w-3" />
                          <span>{u.notesCount || 0} Catatan</span>
                        </button>
                      </div>

                      <div className="flex items-center gap-2 pt-1">
                        <button
                          type="button"
                          onClick={() => openEditModal(u)}
                          className="inline-flex flex-1 cursor-pointer items-center justify-center gap-1.5 rounded-xl border border-[#D8DFD4] bg-white py-2 text-xs font-bold text-[#263024] hover:bg-[#F3F5F1]"
                        >
                          <Pencil className="h-3.5 w-3.5" />
                          <span>Edit</span>
                        </button>
                        <button
                          type="button"
                          disabled={isSelf}
                          onClick={() => setDeleteTarget(u)}
                          className="inline-flex flex-1 cursor-pointer items-center justify-center gap-1.5 rounded-xl border border-red-200 bg-red-50 py-2 text-xs font-bold text-red-700 hover:bg-red-100 disabled:cursor-not-allowed disabled:opacity-40"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                          <span>Hapus</span>
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            </>
          )}
        </div>
          </>
        ) : (
          /* TAB 2: CATATAN TEMUAN LAHAN PENGGUNA */
          <>
            {/* Search, User Filter & Tag Filter Bar */}
            <div className="mt-5 space-y-3 rounded-2xl border border-[#E2E6DF] bg-white p-3.5 shadow-2xs">
              <div className="flex flex-col gap-3 sm:flex-row">
                <div className="relative flex-1">
                  <Search className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-neutral-400" />
                  <input
                    type="text"
                    value={noteSearch}
                    onChange={(e) => setNoteSearch(e.target.value)}
                    placeholder="Cari isi catatan, nama pengguna, blok, atau wilayah..."
                    className="w-full rounded-xl border border-[#DCE2D8] bg-[#FAFBF9] py-2.5 pr-4 pl-10 text-sm text-[#1F261E] focus:border-[#6B855D] focus:bg-white focus:outline-none"
                  />
                </div>

                <select
                  value={noteUserFilter}
                  onChange={(e) => setNoteUserFilter(e.target.value)}
                  className="rounded-xl border border-[#DCE2D8] bg-[#FAFBF9] px-3.5 py-2.5 text-sm font-semibold text-[#1F261E] focus:border-[#6B855D] focus:bg-white focus:outline-none sm:w-60"
                >
                  <option value="all">Semua Pengguna</option>
                  {users.map((u) => (
                    <option key={u.id} value={u.id}>
                      {u.fullName} ({u.notesCount || 0})
                    </option>
                  ))}
                </select>
              </div>

              <div className="flex flex-wrap items-center gap-1.5">
                {[
                  { id: 'all', label: 'Semua Tag' },
                  { id: 'retakan tanah', label: 'Retakan tanah' },
                  { id: 'sumbatan parit', label: 'Sumbatan parit' },
                  { id: 'rembesan air', label: 'Rembesan air' },
                  { id: 'pohon miring', label: 'Pohon miring' },
                ].map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => setNoteTagFilter(item.id)}
                    className={`cursor-pointer rounded-full px-3 py-1 text-xs font-bold transition-colors ${
                      noteTagFilter === item.id
                        ? 'bg-[#263024] text-white'
                        : 'bg-[#F3F5F1] text-neutral-600 hover:bg-[#E7ECE4]'
                    }`}
                  >
                    {item.label}
                  </button>
                ))}
              </div>
            </div>

            {/* Notes List */}
            <div className="mt-4 space-y-3">
              {notesLoading && notes.length === 0 ? (
                <div className="flex items-center justify-center gap-2.5 rounded-3xl border border-[#E2E6DF] bg-white py-16 text-sm text-neutral-500">
                  <Loader2 className="h-5 w-5 animate-spin text-[#6B855D]" />
                  <span>Memuat catatan temuan lahan...</span>
                </div>
              ) : notes.length === 0 ? (
                <div className="rounded-3xl border border-[#E2E6DF] bg-white px-6 py-16 text-center">
                  <NotebookPen className="mx-auto h-10 w-10 text-neutral-300" />
                  <p className="mt-3 text-sm font-bold text-[#1F261E]">
                    Belum ada catatan temuan lahan
                  </p>
                  <p className="mt-1 text-xs text-neutral-500">
                    Catatan yang dikirim pengguna melalui menu Catatan akan otomatis tampil di sini.
                  </p>
                </div>
              ) : (
                notes.map((n) => (
                  <div
                    key={n.id}
                    className="rounded-3xl border border-[#E2E6DF] bg-white p-4 shadow-2xs sm:p-5"
                  >
                    <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
                      <div className="min-w-0 flex-1 space-y-2.5">
                        {/* User + Date Header */}
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <div className="flex items-center gap-2.5">
                            {n.userAvatar ? (
                              <img
                                src={n.userAvatar}
                                alt={n.userName}
                                className="h-9 w-9 shrink-0 rounded-full border border-[#DCE2D8] object-cover"
                              />
                            ) : (
                              <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[#6B855D] text-xs font-extrabold text-white">
                                {getInitials(n.userName)}
                              </div>
                            )}
                            <div className="min-w-0">
                              <p className="truncate text-sm font-bold text-[#1F261E]">
                                {n.userName}
                              </p>
                              <p className="truncate text-xs text-neutral-500">{n.userEmail}</p>
                            </div>
                          </div>

                          <span className="inline-flex items-center gap-1 rounded-full bg-[#F3F5F1] px-2.5 py-1 text-[11px] font-semibold text-neutral-600">
                            <Calendar className="h-3.5 w-3.5" />
                            <span>{formatDate(n.observedAt || n.createdAt)}</span>
                          </span>
                        </div>

                        {/* Block & Region Metadata */}
                        <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-neutral-600">
                          <span className="inline-flex items-center gap-1.5 font-semibold text-[#263024]">
                            <Layers className="h-3.5 w-3.5 text-[#6B855D]" />
                            <span>
                              {n.blockName}
                              {n.landType ? ` (${n.landType})` : ''}
                            </span>
                          </span>
                          {n.regionLabel && (
                            <span className="inline-flex items-center gap-1">
                              <MapPin className="h-3.5 w-3.5 text-neutral-400" />
                              <span>{n.regionLabel}</span>
                            </span>
                          )}
                          {n.crackWidthMm != null && (
                            <span className="inline-flex items-center gap-1 rounded-full bg-amber-50 px-2 py-0.5 font-bold text-amber-900">
                              <Ruler className="h-3 w-3" />
                              <span>Retakan {n.crackWidthMm} mm</span>
                            </span>
                          )}
                        </div>

                        {/* Tags */}
                        {n.tags.length > 0 && (
                          <div className="flex flex-wrap gap-1.5">
                            {n.tags.map((tag) => (
                              <span
                                key={tag}
                                className="rounded-full border border-[#DCE2D8] bg-[#FAFBF8] px-2.5 py-0.5 text-[11px] font-bold text-[#263024]"
                              >
                                {tag}
                              </span>
                            ))}
                          </div>
                        )}

                        {/* Note Description */}
                        <p className="rounded-2xl bg-[#FAFBF9] px-3.5 py-2.5 text-sm leading-relaxed text-[#1F261E]">
                          {n.noteText}
                        </p>

                        <p className="text-[11px] text-neutral-400">
                          Catatan observasi pengguna (belum diverifikasi petugas)
                          {n.lat != null && n.lng != null
                            ? ` • Koordinat: ${Number(n.lat).toFixed(4)}, ${Number(n.lng).toFixed(4)}`
                            : ''}
                        </p>
                      </div>

                      {/* Optional Photo Thumbnail */}
                      {n.photoDataUrl && (
                        <button
                          type="button"
                          onClick={() => setPreviewPhoto(n)}
                          className="group relative h-32 w-full shrink-0 cursor-pointer overflow-hidden rounded-2xl border border-[#DCE2D8] bg-[#F3F5F1] sm:h-28 sm:w-36"
                        >
                          <img
                            src={n.photoDataUrl}
                            alt={`Foto temuan ${n.blockName}`}
                            className="h-full w-full object-cover transition-transform duration-200 group-hover:scale-105"
                          />
                          <span className="absolute right-2 bottom-2 inline-flex items-center gap-1 rounded-full bg-black/65 px-2 py-0.5 text-[10px] font-bold text-white backdrop-blur-xs">
                            <Camera className="h-3 w-3 text-[#F3DF7C]" />
                            <span>Perbesar</span>
                          </span>
                        </button>
                      )}
                    </div>
                  </div>
                ))
              )}
            </div>
          </>
        )}
      </main>

      {/* Photo Lightbox Modal for Field Notes */}
      <AnimatePresence>
        {previewPhoto && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setPreviewPhoto(null)}
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-xs"
          >
            <motion.div
              initial={{ opacity: 0, scale: 0.94 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.94 }}
              onClick={(e) => e.stopPropagation()}
              className="w-full max-w-2xl overflow-hidden rounded-3xl bg-white shadow-2xl"
            >
              <div className="flex items-center justify-between border-b border-[#ECEEE9] px-5 py-3.5">
                <div className="min-w-0">
                  <p className="truncate text-sm font-extrabold text-[#1F261E]">
                    {previewPhoto.blockName} — {previewPhoto.userName}
                  </p>
                  <p className="truncate text-xs text-neutral-500">
                    {formatDate(previewPhoto.observedAt || previewPhoto.createdAt)}
                    {previewPhoto.regionLabel ? ` • ${previewPhoto.regionLabel}` : ''}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setPreviewPhoto(null)}
                  className="cursor-pointer rounded-xl p-1.5 text-neutral-400 hover:bg-neutral-100 hover:text-neutral-700"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>
              <div className="bg-neutral-950">
                <img
                  src={previewPhoto.photoDataUrl}
                  alt={previewPhoto.blockName}
                  className="max-h-[65vh] w-full object-contain"
                />
              </div>
              <div className="px-5 py-3.5 text-xs leading-relaxed text-neutral-700">
                {previewPhoto.noteText}
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Create / Edit User Modal */}
      <AnimatePresence>
        {formOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setFormOpen(false)}
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-xs"
          >
            <motion.div
              initial={{ opacity: 0, scale: 0.95, y: 12 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 12 }}
              transition={{ duration: 0.2, ease: [0.22, 1, 0.36, 1] }}
              onClick={(e) => e.stopPropagation()}
              className="flex max-h-[90vh] w-full max-w-md flex-col overflow-hidden rounded-3xl border border-[#E5E7E3] bg-white shadow-2xl"
            >
              <div className="flex items-center justify-between border-b border-[#ECEEE9] px-5 py-4 sm:px-6">
                <div>
                  <h2 className="text-base font-extrabold text-[#1F261E]">
                    {editingUser ? 'Edit Pengguna' : 'Tambah Pengguna Baru'}
                  </h2>
                  <p className="text-xs text-neutral-500">
                    {editingUser
                      ? 'Perbarui data, peran, atau atur ulang kata sandi.'
                      : 'Buat akun baru langsung ke database.'}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setFormOpen(false)}
                  className="cursor-pointer rounded-lg p-1.5 text-neutral-400 hover:bg-neutral-100 hover:text-neutral-700"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>

              <form onSubmit={handleSubmitForm} className="flex-1 space-y-3.5 overflow-y-auto px-5 py-5 sm:px-6">
                <div>
                  <label className="mb-1 block text-xs font-semibold text-neutral-700">
                    Nama Lengkap
                  </label>
                  <input
                    type="text"
                    required
                    value={form.fullName}
                    onChange={(e) => setForm((f) => ({ ...f, fullName: e.target.value }))}
                    placeholder="cth: Budi Santoso"
                    className="w-full rounded-xl border border-[#D8DFD4] bg-[#FAFBF9] px-3.5 py-2.5 text-sm text-[#1F261E] focus:border-[#6B855D] focus:bg-white focus:outline-none"
                  />
                </div>

                <div>
                  <label className="mb-1 block text-xs font-semibold text-neutral-700">Email</label>
                  <input
                    type="email"
                    required
                    value={form.email}
                    onChange={(e) => setForm((f) => ({ ...f, email: e.target.value }))}
                    placeholder="nama@contoh.com"
                    className="w-full rounded-xl border border-[#D8DFD4] bg-[#FAFBF9] px-3.5 py-2.5 text-sm text-[#1F261E] focus:border-[#6B855D] focus:bg-white focus:outline-none"
                  />
                </div>

                <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
                  <div>
                    <label className="mb-1 block text-xs font-semibold text-neutral-700">Peran</label>
                    <select
                      value={form.role}
                      disabled={editingUser?.id === user?.id}
                      onChange={(e) => setForm((f) => ({ ...f, role: e.target.value }))}
                      className="w-full rounded-xl border border-[#D8DFD4] bg-[#FAFBF9] px-3.5 py-2.5 text-sm text-[#1F261E] focus:border-[#6B855D] focus:bg-white focus:outline-none disabled:cursor-not-allowed disabled:opacity-60"
                    >
                      <option value="petani">Petani</option>
                      <option value="relawan">Relawan</option>
                      <option value="admin">Admin</option>
                    </select>
                  </div>

                  <div>
                    <label className="mb-1 block text-xs font-semibold text-neutral-700">
                      No. Telepon <span className="font-normal text-neutral-400">(opsional)</span>
                    </label>
                    <input
                      type="text"
                      value={form.phone}
                      onChange={(e) => setForm((f) => ({ ...f, phone: e.target.value }))}
                      placeholder="0812xxxxxxxx"
                      className="w-full rounded-xl border border-[#D8DFD4] bg-[#FAFBF9] px-3.5 py-2.5 text-sm text-[#1F261E] focus:border-[#6B855D] focus:bg-white focus:outline-none"
                    />
                  </div>
                </div>

                <div>
                  <label className="mb-1 block text-xs font-semibold text-neutral-700">
                    Lokasi Lahan <span className="font-normal text-neutral-400">(opsional)</span>
                  </label>
                  <input
                    type="text"
                    value={form.farmLocation}
                    onChange={(e) => setForm((f) => ({ ...f, farmLocation: e.target.value }))}
                    placeholder="cth: Pangalengan, Kab. Bandung"
                    className="w-full rounded-xl border border-[#D8DFD4] bg-[#FAFBF9] px-3.5 py-2.5 text-sm text-[#1F261E] focus:border-[#6B855D] focus:bg-white focus:outline-none"
                  />
                </div>

                <div>
                  <label className="mb-1 block text-xs font-semibold text-neutral-700">
                    {editingUser ? 'Atur Ulang Kata Sandi' : 'Kata Sandi'}{' '}
                    {editingUser && (
                      <span className="font-normal text-neutral-400">(kosongkan jika tetap)</span>
                    )}
                  </label>
                  <div className="relative">
                    <input
                      type={showPwd ? 'text' : 'password'}
                      required={!editingUser}
                      value={form.password}
                      onChange={(e) => setForm((f) => ({ ...f, password: e.target.value }))}
                      placeholder="Minimal 8 karakter (huruf & angka)"
                      className="w-full rounded-xl border border-[#D8DFD4] bg-[#FAFBF9] py-2.5 pr-11 pl-3.5 text-sm text-[#1F261E] focus:border-[#6B855D] focus:bg-white focus:outline-none"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPwd((p) => !p)}
                      className="absolute top-1/2 right-3 -translate-y-1/2 cursor-pointer p-1 text-neutral-400 hover:text-neutral-600"
                    >
                      {showPwd ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                    </button>
                  </div>
                </div>

                {formError && (
                  <div className="flex items-start gap-2 rounded-xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs font-medium text-red-700">
                    <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                    <span>{formError}</span>
                  </div>
                )}

                <div className="flex items-center gap-2.5 pt-2">
                  <button
                    type="button"
                    onClick={() => setFormOpen(false)}
                    className="flex-1 cursor-pointer rounded-xl border border-neutral-300 bg-white py-2.5 text-sm font-semibold text-neutral-700 hover:bg-neutral-50"
                  >
                    Batal
                  </button>
                  <button
                    type="submit"
                    disabled={saving}
                    className="flex flex-1 cursor-pointer items-center justify-center gap-2 rounded-xl bg-[#F3DF7C] py-2.5 text-sm font-bold text-[#1F261E] shadow-xs transition-colors hover:bg-[#EAD260] disabled:opacity-65"
                  >
                    {saving ? (
                      <>
                        <Loader2 className="h-4 w-4 animate-spin" />
                        <span>Menyimpan...</span>
                      </>
                    ) : (
                      <span>{editingUser ? 'Simpan Perubahan' : 'Buat Akun'}</span>
                    )}
                  </button>
                </div>
              </form>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Compact Delete Confirmation Modal */}
      <AnimatePresence>
        {deleteTarget && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => !deleting && setDeleteTarget(null)}
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/45 p-4 backdrop-blur-[2px]"
          >
            <motion.div
              initial={{ opacity: 0, scale: 0.94, y: 8 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.94, y: 8 }}
              transition={{ duration: 0.18, ease: [0.22, 1, 0.36, 1] }}
              onClick={(e) => e.stopPropagation()}
              role="alertdialog"
              aria-modal="true"
              className="w-full max-w-[330px] rounded-2xl border border-[#E5E7E3] bg-white p-5 text-center shadow-2xl"
            >
              <div className="mx-auto mb-3 flex h-11 w-11 items-center justify-center rounded-full bg-red-50 text-red-600">
                <Trash2 className="h-5 w-5" />
              </div>
              <h3 className="text-base font-extrabold text-[#1F261E]">Hapus Akun Pengguna?</h3>
              <p className="mt-1.5 text-xs leading-relaxed text-neutral-600">
                Akun <strong>{deleteTarget.fullName}</strong> ({deleteTarget.email}) akan dihapus
                permanen.
              </p>
              <div className="mt-4 flex items-center gap-2.5">
                <button
                  type="button"
                  disabled={deleting}
                  onClick={() => setDeleteTarget(null)}
                  className="flex-1 cursor-pointer rounded-xl border border-neutral-300 bg-white py-2.5 text-xs font-semibold text-neutral-700 hover:bg-neutral-50 sm:text-sm"
                >
                  Batal
                </button>
                <button
                  type="button"
                  disabled={deleting}
                  onClick={handleConfirmDelete}
                  className="inline-flex flex-1 cursor-pointer items-center justify-center gap-1.5 rounded-xl bg-red-600 py-2.5 text-xs font-bold text-white shadow-xs hover:bg-red-700 disabled:opacity-65 sm:text-sm"
                >
                  {deleting ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : (
                    <span>Ya, Hapus</span>
                  )}
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Compact Logout Confirmation Modal */}
      <AnimatePresence>
        {confirmLogoutOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setConfirmLogoutOpen(false)}
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/45 p-4 backdrop-blur-[2px]"
          >
            <motion.div
              initial={{ opacity: 0, scale: 0.94, y: 8 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.94, y: 8 }}
              transition={{ duration: 0.18, ease: [0.22, 1, 0.36, 1] }}
              onClick={(e) => e.stopPropagation()}
              role="alertdialog"
              aria-modal="true"
              className="w-full max-w-[320px] rounded-2xl border border-[#E5E7E3] bg-white p-5 text-center shadow-2xl"
            >
              <div className="mx-auto mb-3 flex h-11 w-11 items-center justify-center rounded-full bg-red-50 text-red-600">
                <LogOut className="h-5 w-5" />
              </div>
              <h3 className="text-base font-extrabold text-[#1F261E]">Keluar dari Admin?</h3>
              <p className="mt-1.5 text-xs leading-relaxed text-neutral-600">
                Apakah Anda yakin ingin keluar dari sesi Panel Admin saat ini?
              </p>
              <div className="mt-4 flex items-center gap-2.5">
                <button
                  type="button"
                  onClick={() => setConfirmLogoutOpen(false)}
                  className="flex-1 cursor-pointer rounded-xl border border-neutral-300 bg-white py-2.5 text-xs font-semibold text-neutral-700 hover:bg-neutral-50 sm:text-sm"
                >
                  Batal
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setConfirmLogoutOpen(false);
                    logout();
                  }}
                  className="flex-1 cursor-pointer rounded-xl bg-red-600 py-2.5 text-xs font-bold text-white shadow-xs hover:bg-red-700 sm:text-sm"
                >
                  Ya, Keluar
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

function StatCard({ label, value, accent }) {
  return (
    <div className="rounded-2xl border border-[#E2E6DF] bg-white p-4 shadow-2xs">
      <span className={`inline-flex rounded-full px-2.5 py-0.5 text-[11px] font-bold ${accent}`}>
        {label}
      </span>
      <p className="mt-2.5 text-2xl font-extrabold tracking-tight text-[#1F261E]">{value}</p>
    </div>
  );
}
