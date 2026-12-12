import { useEffect, useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import {
  X,
  User,
  Lock,
  Camera,
  Trash2,
  Eye,
  EyeOff,
  Loader2,
  CheckCircle2,
  AlertCircle,
  Check,
  LogOut,
  ShieldCheck,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext.jsx';
import { compressImageStripExif } from '../services/localStore.js';

function getInitials(name = '') {
  const parts = String(name).trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return 'U';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
}

export default function ProfileModal({ open, onClose, onLogout }) {
  const { user, updateProfile, changePassword } = useAuth();
  const fileInputRef = useRef(null);

  const [tab, setTab] = useState('profile'); // 'profile' | 'password'

  // Profile tab state
  const [fullName, setFullName] = useState(user?.fullName || '');
  const [avatarUrl, setAvatarUrl] = useState(user?.avatarUrl || '');
  const [profileSaving, setProfileSaving] = useState(false);
  const [profileMsg, setProfileMsg] = useState({ type: '', text: '' });

  // Password tab state
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showCurrent, setShowCurrent] = useState(false);
  const [showNew, setShowNew] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);
  const [pwdSaving, setPwdSaving] = useState(false);
  const [pwdMsg, setPwdMsg] = useState({ type: '', text: '' });
  const [confirmLogoutOpen, setConfirmLogoutOpen] = useState(false);

  useEffect(() => {
    if (open && user) {
      setFullName(user.fullName || '');
      setAvatarUrl(user.avatarUrl || '');
      setProfileMsg({ type: '', text: '' });
      setPwdMsg({ type: '', text: '' });
      setCurrentPassword('');
      setNewPassword('');
      setConfirmPassword('');
      setConfirmLogoutOpen(false);
    }
    if (!open) {
      setConfirmLogoutOpen(false);
    }
  }, [open, user]);

  const pwdChecks = useMemo(
    () => ({
      minLength: newPassword.length >= 8,
      hasLetter: /[A-Za-z]/.test(newPassword),
      hasNumber: /[0-9]/.test(newPassword),
    }),
    [newPassword]
  );

  async function handleAvatarChange(e) {
    const file = e.target.files?.[0];
    if (!file) return;
    setProfileMsg({ type: '', text: '' });
    try {
      // Compress cleanly to max 360px square-friendly JPEG with EXIF stripped
      const compressed = await compressImageStripExif(file, 360, 0.82);
      setAvatarUrl(compressed);
    } catch (err) {
      setProfileMsg({ type: 'error', text: err.message || 'Gagal memproses foto profil.' });
    } finally {
      e.target.value = '';
    }
  }

  async function handleSaveProfile(e) {
    e.preventDefault();
    setProfileMsg({ type: '', text: '' });
    if (fullName.trim().length < 2) {
      setProfileMsg({ type: 'error', text: 'Nama lengkap minimal 2 karakter.' });
      return;
    }

    setProfileSaving(true);
    try {
      await updateProfile({
        fullName: fullName.trim(),
        avatarUrl,
      });
      setProfileMsg({ type: 'success', text: 'Profil berhasil diperbarui!' });
    } catch (err) {
      setProfileMsg({
        type: 'error',
        text: err.message || 'Gagal menyimpan profil. Pastikan koneksi internet aktif.',
      });
    } finally {
      setProfileSaving(false);
    }
  }

  async function handleSavePassword(e) {
    e.preventDefault();
    setPwdMsg({ type: '', text: '' });

    if (newPassword !== confirmPassword) {
      setPwdMsg({ type: 'error', text: 'Konfirmasi kata sandi baru tidak cocok.' });
      return;
    }
    if (!pwdChecks.minLength || !pwdChecks.hasLetter || !pwdChecks.hasNumber) {
      setPwdMsg({
        type: 'error',
        text: 'Kata sandi baru minimal 8 karakter dan mengandung huruf serta angka.',
      });
      return;
    }

    setPwdSaving(true);
    try {
      await changePassword({ currentPassword, newPassword });
      setCurrentPassword('');
      setNewPassword('');
      setConfirmPassword('');
      setPwdMsg({ type: 'success', text: 'Kata sandi berhasil diperbarui!' });
    } catch (err) {
      setPwdMsg({
        type: 'error',
        text: err.message || 'Gagal memperbarui kata sandi. Periksa kata sandi saat ini.',
      });
    } finally {
      setPwdSaving(false);
    }
  }

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          onClick={onClose}
          className="fixed inset-0 z-[1250] flex items-center justify-center bg-black/50 p-4 backdrop-blur-xs"
        >
          <motion.div
            initial={{ opacity: 0, scale: 0.95, y: 12 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.95, y: 12 }}
            transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
            onClick={(e) => e.stopPropagation()}
            className="flex max-h-[88vh] w-full max-w-md flex-col overflow-hidden rounded-3xl border border-[#E5E7E3] bg-white shadow-2xl"
          >
            {/* Header */}
            <div className="flex items-center justify-between border-b border-[#ECEEE9] px-5 py-4 sm:px-6">
              <div>
                <h3 className="text-base font-extrabold text-[#1F261E]">Pengaturan Akun</h3>
                <p className="text-xs text-neutral-500">{user?.email || ''}</p>
              </div>
              <button
                type="button"
                onClick={onClose}
                aria-label="Tutup pengaturan akun"
                className="cursor-pointer rounded-lg p-1.5 text-neutral-400 hover:bg-neutral-100 hover:text-neutral-700"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            {/* 2-Tab Switcher (+ Admin Panel shortcut for admin role only) */}
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#ECEEE9] bg-[#F8F9F7] px-5 py-2.5 sm:px-6">
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => setTab('profile')}
                  className={`inline-flex cursor-pointer items-center gap-1.5 rounded-full px-4 py-1.5 text-xs font-semibold transition-colors sm:text-sm ${
                    tab === 'profile'
                      ? 'bg-[#263024] text-white'
                      : 'bg-white text-neutral-600 hover:bg-neutral-100'
                  }`}
                >
                  <User className="h-3.5 w-3.5" />
                  <span>Edit Profil</span>
                </button>
                <button
                  type="button"
                  onClick={() => setTab('password')}
                  className={`inline-flex cursor-pointer items-center gap-1.5 rounded-full px-4 py-1.5 text-xs font-semibold transition-colors sm:text-sm ${
                    tab === 'password'
                      ? 'bg-[#263024] text-white'
                      : 'bg-white text-neutral-600 hover:bg-neutral-100'
                  }`}
                >
                  <Lock className="h-3.5 w-3.5" />
                  <span>Ganti Kata Sandi</span>
                </button>
              </div>
              {user?.role === 'admin' && (
                <Link
                  to="/admin"
                  onClick={onClose}
                  className="inline-flex items-center gap-1.5 rounded-full bg-[#263024] px-3 py-1.5 text-xs font-bold text-[#F3DF7C] transition-colors hover:bg-[#1B231A]"
                >
                  <ShieldCheck className="h-3.5 w-3.5" />
                  <span>Panel Admin</span>
                </Link>
              )}
            </div>

            {/* Body */}
            <div className="flex-1 overflow-y-auto px-5 py-5 sm:px-6">
              {tab === 'profile' ? (
                <form onSubmit={handleSaveProfile} className="space-y-4">
                  {/* Avatar Picker */}
                  <div className="flex flex-col items-center">
                    <div className="relative">
                      {avatarUrl ? (
                        <img
                          src={avatarUrl}
                          alt={fullName || 'Foto Profil'}
                          className="h-24 w-24 rounded-full border-2 border-[#DCE2D8] object-cover shadow-xs"
                        />
                      ) : (
                        <div className="flex h-24 w-24 items-center justify-center rounded-full border-2 border-[#DCE2D8] bg-[#6B855D] text-2xl font-extrabold text-white shadow-xs">
                          {getInitials(fullName || user?.fullName)}
                        </div>
                      )}
                      <button
                        type="button"
                        onClick={() => fileInputRef.current?.click()}
                        title="Ganti foto profil"
                        className="absolute right-0 bottom-0 flex h-8 w-8 cursor-pointer items-center justify-center rounded-full border-2 border-white bg-[#263024] text-[#F3DF7C] shadow-sm transition-transform hover:scale-105"
                      >
                        <Camera className="h-4 w-4" />
                      </button>
                    </div>

                    <input
                      ref={fileInputRef}
                      type="file"
                      accept="image/jpeg,image/png,image/webp"
                      onChange={handleAvatarChange}
                      className="hidden"
                    />

                    <div className="mt-3 flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => fileInputRef.current?.click()}
                        className="cursor-pointer rounded-full border border-[#D8DFD4] bg-[#F8FAF6] px-3.5 py-1.5 text-xs font-bold text-[#263024] transition-colors hover:bg-[#EDF2EA]"
                      >
                        Pilih Foto
                      </button>
                      {avatarUrl && (
                        <button
                          type="button"
                          onClick={() => setAvatarUrl('')}
                          className="inline-flex cursor-pointer items-center gap-1 rounded-full border border-neutral-200 bg-white px-3 py-1.5 text-xs font-semibold text-neutral-600 hover:bg-neutral-100"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                          <span>Hapus</span>
                        </button>
                      )}
                    </div>
                  </div>

                  {/* Full Name */}
                  <div>
                    <label className="mb-1.5 block text-xs font-semibold text-neutral-700">
                      Nama Lengkap
                    </label>
                    <input
                      type="text"
                      required
                      value={fullName}
                      onChange={(e) => setFullName(e.target.value)}
                      placeholder="Masukkan nama lengkap"
                      className="w-full rounded-xl border border-[#D8DFD4] bg-[#FAFBF9] px-3.5 py-3 text-sm text-[#1F261E] focus:border-[#6B855D] focus:bg-white focus:ring-3 focus:ring-[#6B855D]/15 focus:outline-none"
                    />
                  </div>

                  {/* Email (read-only) */}
                  <div>
                    <label className="mb-1.5 block text-xs font-semibold text-neutral-500">
                      Email Akun
                    </label>
                    <input
                      type="email"
                      disabled
                      value={user?.email || ''}
                      className="w-full cursor-not-allowed rounded-xl border border-[#ECEEE9] bg-[#F3F5F1] px-3.5 py-3 text-sm text-neutral-500"
                    />
                  </div>

                  {profileMsg.text && (
                    <div
                      className={`flex items-start gap-2 rounded-xl border px-3.5 py-2.5 text-xs font-medium ${
                        profileMsg.type === 'success'
                          ? 'border-[#CFE0C9] bg-[#F2F8F0] text-[#2E6B2B]'
                          : 'border-red-200 bg-red-50 text-red-700'
                      }`}
                    >
                      {profileMsg.type === 'success' ? (
                        <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" />
                      ) : (
                        <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                      )}
                      <span>{profileMsg.text}</span>
                    </div>
                  )}

                  <button
                    type="submit"
                    disabled={profileSaving}
                    className="flex w-full cursor-pointer items-center justify-center gap-2 rounded-xl bg-[#F3DF7C] py-3 text-sm font-bold text-[#1F261E] shadow-xs transition-colors hover:bg-[#EAD260] active:scale-[0.99] disabled:opacity-65"
                  >
                    {profileSaving ? (
                      <>
                        <Loader2 className="h-4 w-4 animate-spin" />
                        <span>Menyimpan...</span>
                      </>
                    ) : (
                      <span>Simpan Perubahan</span>
                    )}
                  </button>
                </form>
              ) : (
                <form onSubmit={handleSavePassword} className="space-y-4">
                  {/* Current Password */}
                  <div>
                    <label className="mb-1.5 block text-xs font-semibold text-neutral-700">
                      Kata Sandi Saat Ini
                    </label>
                    <div className="relative">
                      <input
                        type={showCurrent ? 'text' : 'password'}
                        required
                        autoComplete="current-password"
                        value={currentPassword}
                        onChange={(e) => setCurrentPassword(e.target.value)}
                        placeholder="Masukkan kata sandi saat ini"
                        className="w-full rounded-xl border border-[#D8DFD4] bg-[#FAFBF9] py-3 pr-11 pl-3.5 text-sm text-[#1F261E] focus:border-[#6B855D] focus:bg-white focus:ring-3 focus:ring-[#6B855D]/15 focus:outline-none"
                      />
                      <button
                        type="button"
                        onClick={() => setShowCurrent((p) => !p)}
                        className="absolute top-1/2 right-3 -translate-y-1/2 cursor-pointer p-1 text-neutral-400 hover:text-neutral-600"
                      >
                        {showCurrent ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                      </button>
                    </div>
                  </div>

                  {/* New Password */}
                  <div>
                    <label className="mb-1.5 block text-xs font-semibold text-neutral-700">
                      Kata Sandi Baru
                    </label>
                    <div className="relative">
                      <input
                        type={showNew ? 'text' : 'password'}
                        required
                        autoComplete="new-password"
                        value={newPassword}
                        onChange={(e) => setNewPassword(e.target.value)}
                        placeholder="Minimal 8 karakter (huruf & angka)"
                        className="w-full rounded-xl border border-[#D8DFD4] bg-[#FAFBF9] py-3 pr-11 pl-3.5 text-sm text-[#1F261E] focus:border-[#6B855D] focus:bg-white focus:ring-3 focus:ring-[#6B855D]/15 focus:outline-none"
                      />
                      <button
                        type="button"
                        onClick={() => setShowNew((p) => !p)}
                        className="absolute top-1/2 right-3 -translate-y-1/2 cursor-pointer p-1 text-neutral-400 hover:text-neutral-600"
                      >
                        {showNew ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                      </button>
                    </div>

                    {newPassword.length > 0 && (
                      <div className="mt-2 flex flex-wrap gap-1.5 text-[11px]">
                        <PwdPill met={pwdChecks.minLength} label="Min. 8 karakter" />
                        <PwdPill met={pwdChecks.hasLetter} label="Huruf" />
                        <PwdPill met={pwdChecks.hasNumber} label="Angka" />
                      </div>
                    )}
                  </div>

                  {/* Confirm New Password */}
                  <div>
                    <label className="mb-1.5 block text-xs font-semibold text-neutral-700">
                      Konfirmasi Kata Sandi Baru
                    </label>
                    <div className="relative">
                      <input
                        type={showConfirm ? 'text' : 'password'}
                        required
                        autoComplete="new-password"
                        value={confirmPassword}
                        onChange={(e) => setConfirmPassword(e.target.value)}
                        placeholder="Ulangi kata sandi baru"
                        className="w-full rounded-xl border border-[#D8DFD4] bg-[#FAFBF9] py-3 pr-11 pl-3.5 text-sm text-[#1F261E] focus:border-[#6B855D] focus:bg-white focus:ring-3 focus:ring-[#6B855D]/15 focus:outline-none"
                      />
                      <button
                        type="button"
                        onClick={() => setShowConfirm((p) => !p)}
                        className="absolute top-1/2 right-3 -translate-y-1/2 cursor-pointer p-1 text-neutral-400 hover:text-neutral-600"
                      >
                        {showConfirm ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                      </button>
                    </div>
                  </div>

                  {pwdMsg.text && (
                    <div
                      className={`flex items-start gap-2 rounded-xl border px-3.5 py-2.5 text-xs font-medium ${
                        pwdMsg.type === 'success'
                          ? 'border-[#CFE0C9] bg-[#F2F8F0] text-[#2E6B2B]'
                          : 'border-red-200 bg-red-50 text-red-700'
                      }`}
                    >
                      {pwdMsg.type === 'success' ? (
                        <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" />
                      ) : (
                        <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                      )}
                      <span>{pwdMsg.text}</span>
                    </div>
                  )}

                  <button
                    type="submit"
                    disabled={pwdSaving}
                    className="flex w-full cursor-pointer items-center justify-center gap-2 rounded-xl bg-[#F3DF7C] py-3 text-sm font-bold text-[#1F261E] shadow-xs transition-colors hover:bg-[#EAD260] active:scale-[0.99] disabled:opacity-65"
                  >
                    {pwdSaving ? (
                      <>
                        <Loader2 className="h-4 w-4 animate-spin" />
                        <span>Memperbarui...</span>
                      </>
                    ) : (
                      <span>Perbarui Kata Sandi</span>
                    )}
                  </button>
                </form>
              )}
            </div>

            {/* Footer with Logout shortcut */}
            <div className="flex items-center justify-between gap-3 border-t border-[#ECEEE9] bg-[#FAFBF9] px-5 py-3.5 sm:px-6">
              <button
                type="button"
                onClick={() => setConfirmLogoutOpen(true)}
                className="inline-flex cursor-pointer items-center justify-center gap-2 rounded-xl bg-red-600 px-4 py-2.5 text-sm font-bold text-white shadow-xs transition-colors hover:bg-red-700 active:scale-[0.99]"
              >
                <LogOut className="h-4 w-4" />
                <span>Keluar Akun</span>
              </button>
              <button
                type="button"
                onClick={onClose}
                className="inline-flex cursor-pointer items-center justify-center rounded-xl border border-neutral-300 bg-white px-5 py-2.5 text-sm font-semibold text-neutral-700 shadow-2xs transition-colors hover:bg-neutral-100 active:scale-[0.99]"
              >
                Tutup
              </button>
            </div>
          </motion.div>

          {/* Compact Logout Confirmation Alert */}
          <AnimatePresence>
            {confirmLogoutOpen && (
              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                onClick={(e) => {
                  e.stopPropagation();
                  setConfirmLogoutOpen(false);
                }}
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
                  aria-labelledby="logout-confirm-title"
                  className="w-full max-w-[320px] rounded-2xl border border-[#E5E7E3] bg-white p-5 text-center shadow-2xl"
                >
                  <div className="mx-auto mb-3 flex h-11 w-11 items-center justify-center rounded-full bg-red-50 text-red-600">
                    <LogOut className="h-5 w-5" />
                  </div>
                  <h4
                    id="logout-confirm-title"
                    className="text-base font-extrabold text-[#1F261E]"
                  >
                    Keluar dari Akun?
                  </h4>
                  <p className="mt-1.5 text-xs leading-relaxed text-neutral-600">
                    Apakah Anda yakin ingin keluar dari akun TaniLereng saat ini?
                  </p>
                  <div className="mt-4 flex items-center gap-2.5">
                    <button
                      type="button"
                      onClick={() => setConfirmLogoutOpen(false)}
                      className="flex-1 cursor-pointer rounded-xl border border-neutral-300 bg-white py-2.5 text-xs font-semibold text-neutral-700 transition-colors hover:bg-neutral-50 sm:text-sm"
                    >
                      Batal
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setConfirmLogoutOpen(false);
                        onClose();
                        onLogout?.();
                      }}
                      className="flex-1 cursor-pointer rounded-xl bg-red-600 py-2.5 text-xs font-bold text-white shadow-xs transition-colors hover:bg-red-700 sm:text-sm"
                    >
                      Ya, Keluar
                    </button>
                  </div>
                </motion.div>
              </motion.div>
            )}
          </AnimatePresence>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

function PwdPill({ met, label }) {
  return (
    <span
      className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 font-medium ${
        met ? 'bg-[#F0F4EE] text-[#4E6642]' : 'bg-neutral-100 text-neutral-500'
      }`}
    >
      <Check className={`h-3 w-3 ${met ? 'opacity-100' : 'opacity-40'}`} />
      {label}
    </span>
  );
}
