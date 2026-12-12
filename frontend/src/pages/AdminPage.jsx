import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import {
  ShieldCheck,
  ShieldAlert,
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
  ArrowLeft,
  Phone,
  MapPin,
  Calendar,
  Lock,
} from 'lucide-react';
import AppShell from '../components/AppShell.jsx';
import PageTransition from '../components/PageTransition.jsx';
import { useAuth } from '../context/AuthContext.jsx';
import {
  createAdminUser,
  deleteAdminUser,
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
  if (parts.length === 0) return 'U';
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
  const { user, token, loading: authLoading, isAuthenticated } = useAuth();
  const isAdmin = isAuthenticated && user?.role === 'admin';

  const [users, setUsers] = useState([]);
  const [stats, setStats] = useState({ total: 0, admin: 0, petani: 0, relawan: 0 });
  const [loading, setLoading] = useState(false);
  const [pageError, setPageError] = useState('');
  const [toast, setToast] = useState('');

  // Search & Filter
  const [searchQuery, setSearchQuery] = useState('');
  const [roleFilter, setRoleFilter] = useState('all');

  // Create / Edit Modal
  const [formOpen, setFormOpen] = useState(false);
  const [editingUser, setEditingUser] = useState(null); // null = create, object = edit
  const [form, setForm] = useState(EMPTY_FORM);
  const [showPwd, setShowPwd] = useState(false);
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState('');

  // Delete Confirmation Modal
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);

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

  useEffect(() => {
    if (!isAdmin) return;
    const timer = setTimeout(() => {
      loadUsers();
    }, 180);
    return () => clearTimeout(timer);
  }, [isAdmin, loadUsers]);

  function showSuccessToast(message) {
    setToast(message);
    setTimeout(() => setToast(''), 3200);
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
        showSuccessToast(`Data akun ${form.fullName.trim()} berhasil diperbarui.`);
      } else {
        await createAdminUser(token, {
          fullName: form.fullName.trim(),
          email: form.email.trim(),
          role: form.role,
          phone: form.phone.trim(),
          farmLocation: form.farmLocation.trim(),
          password: form.password,
        });
        showSuccessToast(`Akun baru ${form.fullName.trim()} berhasil ditambahkan.`);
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

  // --- Gate 1: Auth loading ---
  if (authLoading) {
    return (
      <AppShell>
        <div className="flex min-h-[70vh] items-center justify-center p-6">
          <div className="flex items-center gap-3 rounded-2xl border border-[#E5E7E3] bg-white px-5 py-4 text-sm font-semibold text-[#263024] shadow-xs">
            <Loader2 className="h-5 w-5 animate-spin text-[#6B855D]" />
            <span>Memverifikasi akses Administrator...</span>
          </div>
        </div>
      </AppShell>
    );
  }

  // --- Gate 2: Not authenticated ---
  if (!isAuthenticated) {
    return (
      <AppShell>
        <PageTransition className="mx-auto flex min-h-[70vh] max-w-md items-center justify-center px-4 py-12">
          <div className="w-full rounded-3xl border border-[#E5E7E3] bg-white p-7 text-center shadow-sm">
            <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-[#263024] text-[#F3DF7C]">
              <Lock className="h-7 w-7" />
            </div>
            <h1 className="text-xl font-extrabold text-[#1F261E]">Login Admin Diperlukan</h1>
            <p className="mt-2 text-sm leading-relaxed text-neutral-600">
              Halaman pengelolaan akun pengguna <code className="rounded bg-neutral-100 px-1.5 py-0.5 text-xs">/admin</code> hanya
              dapat diakses setelah masuk menggunakan akun Administrator.
            </p>
            <div className="mt-6 flex flex-col gap-2.5 sm:flex-row">
              <Link
                to="/login"
                className="flex-1 rounded-xl bg-[#F3DF7C] py-3 text-sm font-bold text-[#1F261E] shadow-xs transition-colors hover:bg-[#EAD260]"
              >
                Masuk sebagai Admin
              </Link>
              <Link
                to="/beranda"
                className="flex-1 rounded-xl border border-neutral-300 bg-white py-3 text-sm font-semibold text-neutral-700 hover:bg-neutral-50"
              >
                Ke Beranda
              </Link>
            </div>
          </div>
        </PageTransition>
      </AppShell>
    );
  }

  // --- Gate 3: Logged in, but NOT an admin ---
  if (!isAdmin) {
    return (
      <AppShell>
        <PageTransition className="mx-auto flex min-h-[70vh] max-w-md items-center justify-center px-4 py-12">
          <div className="w-full rounded-3xl border border-red-200 bg-white p-7 text-center shadow-sm">
            <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-red-50 text-red-600">
              <ShieldAlert className="h-7 w-7" />
            </div>
            <h1 className="text-xl font-extrabold text-[#1F261E]">Akses Khusus Admin</h1>
            <p className="mt-2 text-sm leading-relaxed text-neutral-600">
              Akun <strong>{user?.email}</strong> saat ini terdaftar dengan peran{' '}
              <span className="rounded-full bg-neutral-100 px-2 py-0.5 text-xs font-bold uppercase text-neutral-700">
                {user?.role || 'petani'}
              </span>
              . Hanya akun dengan peran <strong>Admin</strong> yang dapat mengakses halaman ini.
            </p>
            <Link
              to="/beranda"
              className="mt-6 inline-flex w-full items-center justify-center gap-2 rounded-xl bg-[#263024] py-3 text-sm font-bold text-white transition-colors hover:bg-[#1B231A]"
            >
              <ArrowLeft className="h-4 w-4" />
              <span>Kembali ke Beranda</span>
            </Link>
          </div>
        </PageTransition>
      </AppShell>
    );
  }

  return (
    <AppShell>
      <PageTransition className="mx-auto w-full max-w-6xl px-4 py-6 sm:px-6 lg:py-8">
        {/* Header Bar */}
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <div className="inline-flex items-center gap-1.5 rounded-full bg-[#263024] px-3 py-1 text-[11px] font-bold text-[#F3DF7C]">
              <ShieldCheck className="h-3.5 w-3.5" />
              <span>Panel Administrator</span>
            </div>
            <h1 className="mt-2 text-2xl font-extrabold tracking-tight text-[#1F261E] sm:text-3xl">
              Kelola Akun Pengguna
            </h1>
            <p className="mt-1 text-sm text-neutral-600">
              Tambah, ubah peran, perbarui data, atau hapus akun pengguna TaniLereng.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              onClick={loadUsers}
              disabled={loading}
              className="inline-flex cursor-pointer items-center gap-2 rounded-xl border border-[#D8DFD4] bg-white px-4 py-2.5 text-sm font-semibold text-[#263024] shadow-2xs transition-colors hover:bg-[#F3F5F1] disabled:opacity-60"
            >
              <RefreshCw className={`h-4 w-4 ${loading ? 'animate-spin' : ''}`} />
              <span>Muat Ulang</span>
            </button>
            <button
              type="button"
              onClick={openCreateModal}
              className="inline-flex cursor-pointer items-center gap-2 rounded-xl bg-[#F3DF7C] px-4 py-2.5 text-sm font-bold text-[#1F261E] shadow-xs transition-colors hover:bg-[#EAD260] active:scale-[0.99]"
            >
              <UserPlus className="h-4 w-4" />
              <span>Tambah Pengguna</span>
            </button>
          </div>
        </div>

        {/* Summary KPI Cards */}
        <div className="mt-6 grid grid-cols-2 gap-3 sm:grid-cols-4">
          <StatCard label="Total Pengguna" value={stats.total} accent="bg-[#F3F5F1] text-[#1F261E]" />
          <StatCard label="Administrator" value={stats.admin} accent="bg-[#263024] text-[#F3DF7C]" />
          <StatCard label="Petani" value={stats.petani} accent="bg-[#F2F8F0] text-[#2E6B2B]" />
          <StatCard label="Relawan" value={stats.relawan} accent="bg-sky-50 text-sky-800" />
        </div>

        {/* Success Toast / Error Banner */}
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

        {/* Search & Role Filter Bar */}
        <div className="mt-5 flex flex-col gap-3 rounded-2xl border border-[#E5E7E3] bg-white p-3.5 shadow-2xs sm:flex-row sm:items-center sm:justify-between">
          <div className="relative flex-1">
            <Search className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-neutral-400" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Cari nama, email, telepon, atau lokasi lahan..."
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

        {/* Users List: Desktop Table + Mobile Cards */}
        <div className="mt-4 overflow-hidden rounded-3xl border border-[#E5E7E3] bg-white shadow-xs">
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
                Coba ubah kata kunci pencarian atau filter peran, atau tambahkan akun baru.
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
                                    ? 'Akun Admin yang sedang aktif tidak dapat dihapus'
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
      </PageTransition>

      {/* Create / Edit User Modal */}
      <AnimatePresence>
        {formOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setFormOpen(false)}
            className="fixed inset-0 z-[1250] flex items-center justify-center bg-black/50 p-4 backdrop-blur-xs"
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
                      : 'Buat akun baru langsung ke database TaniLereng.'}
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
            className="fixed inset-0 z-[1300] flex items-center justify-center bg-black/45 p-4 backdrop-blur-[2px]"
          >
            <motion.div
              initial={{ opacity: 0, scale: 0.94, y: 8 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.94, y: 8 }}
              transition={{ duration: 0.18, ease: [0.22, 1, 0.36, 1] }}
              onClick={(e) => e.stopPropagation()}
              role="alertdialog"
              aria-modal="true"
              className="w-full max-w-[340px] rounded-2xl border border-[#E5E7E3] bg-white p-5 text-center shadow-2xl"
            >
              <div className="mx-auto mb-3 flex h-11 w-11 items-center justify-center rounded-full bg-red-50 text-red-600">
                <Trash2 className="h-5 w-5" />
              </div>
              <h3 className="text-base font-extrabold text-[#1F261E]">Hapus Akun Pengguna?</h3>
              <p className="mt-1.5 text-xs leading-relaxed text-neutral-600">
                Akun <strong>{deleteTarget.fullName}</strong> ({deleteTarget.email}) beserta data
                sinkronisasinya akan dihapus permanen.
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
    </AppShell>
  );
}

function StatCard({ label, value, accent }) {
  return (
    <div className="rounded-2xl border border-[#E5E7E3] bg-white p-4 shadow-2xs">
      <span className={`inline-flex rounded-full px-2.5 py-0.5 text-[11px] font-bold ${accent}`}>
        {label}
      </span>
      <p className="mt-2.5 text-2xl font-extrabold tracking-tight text-[#1F261E]">{value}</p>
    </div>
  );
}
