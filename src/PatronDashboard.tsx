import { useCallback, useEffect, useState } from 'react';
import {
  Shield,
  RefreshCw,
  UserCheck,
  UserX,
  KeyRound,
  Settings,
  Search,
  Users,
  PlayCircle,
  ToggleRight,
  ToggleLeft,
  Trash2,
  Lock,
  Delete,
} from 'lucide-react';
import { supabase } from '@/lib/supabase';
import { ScreenHeader } from '@/components/ScreenHeader';
import { EmptyState } from '@/components/EmptyState';
import { formatDate, formatPhoneDisplay, daysUntil } from '@/lib/format';
import type { AdminUser } from '@/lib/types';

interface PatronDashboardProps {
  onDemoMode: () => void;
  demoMode: boolean;
}

export function PatronDashboard({ onDemoMode, demoMode }: PatronDashboardProps) {
  const [users, setUsers] = useState<AdminUser[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [search, setSearch] = useState('');
  const [actingId, setActingId] = useState<string | null>(null);
  const [maintenance, setMaintenance] = useState(false);
  const [resetResult, setResetResult] = useState<{ name: string; password: string } | null>(null);
  const [resetTarget, setResetTarget] = useState<AdminUser | null>(null);
  const [resetPasswordValue, setResetPasswordValue] = useState('');
  const [resetBusy, setResetBusy] = useState(false);
  const [unlocked, setUnlocked] = useState(false);
  const [pin, setPin] = useState('');
  const [pinError, setPinError] = useState(false);
  const [verifying, setVerifying] = useState(false);
  const [setupPinValue, setSetupPinValue] = useState('');
  const [setupBusy, setSetupBusy] = useState(false);
  const [setupError, setSetupError] = useState('');
  const [deleteTarget, setDeleteTarget] = useState<AdminUser | null>(null);
  const [deleting, setDeleting] = useState(false);
  const [pinConfigured, setPinConfigured] = useState<boolean | null>(null);
  const [pinSheetOpen, setPinSheetOpen] = useState(false);
  const [pinOld, setPinOld] = useState('');
  const [pinNew, setPinNew] = useState('');
  const [pinBusy, setPinBusy] = useState(false);
  const [pinMsg, setPinMsg] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);

  const loadPinConfigured = useCallback(async () => {
    try {
      const { data, error } = await supabase.rpc('owner_pin_configured');
      if (error) throw error;
      setPinConfigured(data === true);
    } catch {
      setPinConfigured(null);
    }
  }, []);

  const loadUsers = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const { data, error: rpcError } = await supabase.rpc('admin_list_users');
      if (rpcError) throw rpcError;
      setUsers((data as AdminUser[]) ?? []);
    } catch {
      setError('Impossible de charger la liste des gérants.');
    } finally {
      setLoading(false);
    }
  }, []);

  const loadMaintenance = useCallback(async () => {
    try {
      const { data } = await supabase
        .from('app_config')
        .select('value')
        .eq('key', 'maintenance_mode')
        .maybeSingle();
      setMaintenance(data?.value === 'true');
    } catch {
      // leave default
    }
  }, []);

  useEffect(() => {
    loadUsers();
    loadMaintenance();
    loadPinConfigured();
  }, [loadUsers, loadMaintenance, loadPinConfigured]);

  async function activate(userId: string) {
    setActingId(userId);
    try {
      await supabase.rpc('admin_activate_user', { p_user_id: userId });
      await loadUsers();
    } catch {
      setError("Activation impossible. Veuillez réessayer.");
    } finally {
      setActingId(null);
    }
  }

  async function suspend(userId: string) {
    setActingId(userId);
    try {
      await supabase.rpc('admin_suspend_user', { p_user_id: userId });
      await loadUsers();
    } catch {
      setError('Suspension impossible. Veuillez réessayer.');
    } finally {
      setActingId(null);
    }
  }

  async function toggleMaintenance() {
    const next = !maintenance;
    setMaintenance(next);
    try {
      await supabase.rpc('admin_set_maintenance', { p_enabled: next });
    } catch {
      setMaintenance(!next);
      setError('Impossible de changer le mode maintenance.');
    }
  }

  async function resetPassword(u: AdminUser, newPassword: string) {
    const name = u.user_phone ? formatPhoneDisplay(u.user_phone) : u.user_email;
    setResetBusy(true);
    setError('');
    try {
      const apiUrl = `${import.meta.env.VITE_SUPABASE_URL}/functions/v1/reset-user-password`;
      const { data: sessionData } = await supabase.auth.getSession();
      const token = sessionData.session?.access_token;
      if (!token) throw new Error('no session');

      const response = await fetch(apiUrl, {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ p_user_id: u.user_id, p_password: newPassword }),
      });
      if (!response.ok) throw new Error(`Request failed (${response.status})`);
      const body = await response.json();
      if (!body.ok) throw new Error('reset failed');
      setResetTarget(null);
      setResetPasswordValue('');
      setResetResult({ name, password: newPassword });
    } catch {
      setError('Réinitialisation impossible pour ce compte. Vérifiez le mot de passe (6 caractères minimum) et réessayez.');
    } finally {
      setResetBusy(false);
      setActingId(null);
    }
  }

  const filtered = users.filter((u) => {
    if (!search.trim()) return true;
    const q = search.toLowerCase();
    return u.user_email?.toLowerCase().includes(q) || u.user_phone?.toLowerCase().includes(q);
  });

  function statusInfo(u: AdminUser): { label: string; color: string; days?: string } {
    if (u.user_is_admin) return { label: 'Patron', color: 'text-brand-700 bg-brand-50' };
    if (u.user_status === 'suspended') return { label: 'Suspendu', color: 'text-red-600 bg-red-50' };
    if (u.user_status === 'active') {
      const days = u.user_sub_ends ? daysUntil(u.user_sub_ends) : 0;
      return {
        label: 'Actif',
        color: 'text-emerald-600 bg-emerald-50',
        days: u.user_sub_ends ? `${days}j restants` : undefined,
      };
    }
    const days = daysUntil(u.user_trial_ends);
    if (days <= 0) return { label: 'Expiré', color: 'text-red-600 bg-red-50', days: 'Essai terminé' };
    return { label: 'Essai gratuit', color: 'text-amber-600 bg-amber-50', days: `${days}j restants` };
  }

  async function deleteUser() {
    if (!deleteTarget) return;
    setDeleting(true);
    setError('');
    try {
      await supabase.rpc('admin_delete_user', { p_user_id: deleteTarget.user_id });
      setDeleteTarget(null);
      await loadUsers();
    } catch {
      setError('Suppression impossible. Veuillez réessayer.');
    } finally {
      setDeleting(false);
    }
  }

  async function savePin() {
    const cleanOld = pinOld.trim();
    const cleanNew = pinNew.trim();
    if (!/\d{4}/.test(cleanNew) || cleanNew.length !== 4) {
      setPinMsg({ type: 'err', text: 'Le nouveau code doit contenir exactement 4 chiffres.' });
      return;
    }
    if (!pinConfigured) {
      // Première configuration : pas d'ancien code à vérifier
      setPinBusy(true);
      const { error } = await supabase.rpc('set_owner_pin', { p_pin: cleanNew });
      setPinBusy(false);
      if (error) {
        setPinMsg({ type: 'err', text: 'Configuration impossible. Veuillez réessayer.' });
        return;
      }
    } else {
      setPinBusy(true);
      const { error } = await supabase.rpc('change_owner_pin', {
        p_old_pin: cleanOld,
        p_new_pin: cleanNew,
      });
      setPinBusy(false);
      if (error) {
        setPinMsg({
          type: 'err',
          text: error.message?.includes('Ancien code PIN incorrect')
            ? 'Ancien code PIN incorrect.'
            : 'Modification impossible. Vérifiez vos codes et réessayez.',
        });
        return;
      }
    }
    setPinSheetOpen(false);
    setPinOld('');
    setPinNew('');
    setPinMsg(null);
    setPinConfigured(true);
    setPinMsg({ type: 'ok', text: 'Code PIN mis à jour.' });
    setTimeout(() => setPinMsg(null), 4000);
  }

  async function submitPin(code: string) {
    setVerifying(true);
    try {
      const { data, error } = await supabase.rpc('verify_owner_pin', { p_pin: code });
      if (!error && data === true) {
        setUnlocked(true);
        setPinError(false);
      } else {
        setPinError(true);
        setTimeout(() => { setPin(''); setPinError(false); }, 600);
      }
    } catch {
      setPinError(true);
      setTimeout(() => { setPin(''); setPinError(false); }, 600);
    } finally {
      setVerifying(false);
    }
  }

  async function setupPin(e: React.FormEvent) {
    e.preventDefault();
    if (!/\d{4}/.test(setupPinValue) || setupPinValue.length !== 4) {
      setSetupError('Le code doit contenir exactement 4 chiffres.');
      return;
    }
    setSetupBusy(true);
    setSetupError('');
    try {
      const { error } = await supabase.rpc('set_owner_pin', { p_pin: setupPinValue });
      if (error) throw error;
      setPinConfigured(true);
      setSetupPinValue('');
      setUnlocked(true);
    } catch {
      setSetupError('Configuration impossible. Veuillez réessayer.');
    } finally {
      setSetupBusy(false);
    }
  }

  function pressDigit(d: string) {
    if (pin.length >= 4) return;
    const next = pin + d;
    setPin(next);
    if (next.length === 4) setTimeout(() => submitPin(next), 150);
  }

  if (!unlocked) {
    // Première ouverture : aucun PIN encore défini — l'utilisateur choisit son code
    if (pinConfigured === false) {
      return (
        <div className="min-h-[70vh] flex flex-col items-center justify-center px-6 animate-fade-in">
          <div className="w-16 h-16 rounded-3xl bg-brand-700 text-white flex items-center justify-center shadow-lg shadow-brand-700/30 mb-4">
            <Lock size={28} />
          </div>
          <h2 className="font-bold text-slate-900 text-lg">Protégez votre espace</h2>
          <p className="text-sm text-slate-400 mt-1 mb-6 text-center max-w-xs">
            Choisissez un code PIN à 4 chiffres. Il vous sera demandé à chaque ouverture.
          </p>
          <form onSubmit={setupPin} className="w-full max-w-xs space-y-3">
            <input
              type="tel"
              inputMode="numeric"
              maxLength={4}
              autoFocus
              placeholder="••••"
              value={setupPinValue}
              onChange={(e) => setSetupPinValue(e.target.value.replace(/\D/g, '').slice(0, 4))}
              className="w-full rounded-2xl border-2 border-slate-200 bg-white px-4 py-4 text-center text-2xl font-mono font-bold tracking-[0.5em] outline-none transition focus:border-brand-500"
            />
            {setupError && <p className="text-xs text-red-500 text-center">{setupError}</p>}
            <button
              type="submit"
              disabled={setupBusy || setupPinValue.length !== 4}
              className="w-full rounded-xl bg-brand-700 text-white py-3.5 text-sm font-bold active:scale-[0.98] transition disabled:opacity-50"
            >
              {setupBusy ? '…' : 'Définir mon code et entrer'}
            </button>
          </form>
        </div>
      );
    }

    return (
      <div className="min-h-[70vh] flex flex-col items-center justify-center px-6 animate-fade-in">
        <div className="w-16 h-16 rounded-3xl bg-brand-700 text-white flex items-center justify-center shadow-lg shadow-brand-700/30 mb-4">
          <Lock size={28} />
        </div>
        <h2 className="font-bold text-slate-900 text-lg">Espace protégé</h2>
        <p className="text-sm text-slate-400 mt-1 mb-6">Entrez le code PIN à 4 chiffres</p>
        <div className={`flex gap-3 mb-2 ${pinError ? 'animate-shake' : ''}`}>
          {[0, 1, 2, 3].map((i) => (
            <div
              key={i}
              className={`w-14 h-14 rounded-2xl border-2 flex items-center justify-center text-2xl font-bold transition ${
                pinError
                  ? 'border-red-300 bg-red-50 text-red-400'
                  : pin[i]
                    ? 'border-brand-600 bg-brand-50 text-brand-700'
                    : 'border-slate-200 bg-white text-slate-300'
              }`}
            >
              {pin[i] ? '•' : ''}
            </div>
          ))}
        </div>
        {pinError && <p className="text-xs text-red-500 mb-2">Code incorrect</p>}
        {verifying && <p className="text-xs text-slate-400 mb-2">Vérification…</p>}
        <div className="grid grid-cols-3 gap-3 mt-4">
          {['1', '2', '3', '4', '5', '6', '7', '8', '9'].map((d) => (
            <button
              key={d}
              onClick={() => pressDigit(d)}
              className="w-16 h-16 rounded-2xl bg-white border border-slate-200 text-xl font-bold text-slate-700 shadow-sm active:scale-90 active:bg-brand-50 transition"
            >
              {d}
            </button>
          ))}
          <div />
          <button
            onClick={() => pressDigit('0')}
            className="w-16 h-16 rounded-2xl bg-white border border-slate-200 text-xl font-bold text-slate-700 shadow-sm active:scale-90 active:bg-brand-50 transition"
          >
            0
          </button>
          <button
            onClick={() => setPin(pin.slice(0, -1))}
            className="w-16 h-16 rounded-2xl flex items-center justify-center text-slate-400 active:scale-90 transition"
            aria-label="Effacer"
          >
            <Delete size={22} />
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="animate-fade-in pb-4">
      <ScreenHeader
        title="Tableau de bord Patron"
        subtitle="Gestion des gérants et de l'application"
        action={
          <button
            onClick={() => { loadUsers(); loadMaintenance(); }}
            className="w-10 h-10 rounded-full flex items-center justify-center text-slate-400 hover:bg-slate-100 active:scale-90 transition"
            aria-label="Rafraîchir"
          >
            <RefreshCw size={20} className={loading ? 'animate-spin' : ''} />
          </button>
        }
      />

      {demoMode && (
        <div className="px-5 mb-4">
          <div className="rounded-xl bg-amber-50 border border-amber-200 px-4 py-3 text-sm text-amber-800 flex items-center gap-2">
            <PlayCircle size={16} /> Mode Démo actif — vous voyez l'app comme un gérant.
          </div>
        </div>
      )}

      {/* Mode démo + maintenance */}
      <div className="px-5 mb-5 space-y-3">
        {!demoMode && (
          <button
            onClick={onDemoMode}
            className="w-full flex items-center justify-center gap-2 rounded-xl bg-brand-700 text-white py-3 text-sm font-bold shadow-sm shadow-brand-700/30 active:scale-[0.98] transition"
          >
            <PlayCircle size={18} /> Ouvrir le Mode Démo
          </button>
        )}

        <div className="flex items-center justify-between rounded-xl bg-white border border-slate-100 px-4 py-3.5 shadow-sm">
          <div>
            <p className="text-sm font-semibold text-slate-800 flex items-center gap-2">
              {maintenance ? <ToggleRight size={18} className="text-orange-500" /> : <ToggleLeft size={18} className="text-slate-400" />}
              Mode Maintenance
            </p>
            <p className="text-xs text-slate-400 mt-0.5">
              {maintenance ? 'Les clients voient "Mise à jour technique…"' : 'Application accessible normalement'}
            </p>
          </div>
          <button
            onClick={toggleMaintenance}
            className={`relative w-12 h-7 rounded-full transition shrink-0 ${
              maintenance ? 'bg-orange-500' : 'bg-slate-200'
            }`}
            aria-label="Mode maintenance"
          >
            <span
              className={`absolute top-1 w-5 h-5 rounded-full bg-white shadow transition-all ${
                maintenance ? 'left-6' : 'left-1'
              }`}
            />
          </button>
        </div>
      </div>

      {/* Paramètres patron */}
      <div className="px-5 mb-5">
        <h2 className="flex items-center gap-1.5 text-sm font-bold text-slate-800 mb-2 px-1">
          <Settings size={16} className="text-slate-500" /> Paramètres
        </h2>
        {pinMsg?.type === 'ok' && (
          <div className="rounded-xl bg-emerald-50 border border-emerald-100 px-4 py-3 text-sm text-emerald-700 mb-2 animate-fade-in">
            {pinMsg.text}
          </div>
        )}
        <div className="rounded-2xl bg-white border border-slate-100 px-4 py-3.5 shadow-sm flex items-center justify-between gap-3">
          <div className="min-w-0">
            <p className="text-sm font-semibold text-slate-800 flex items-center gap-2">
              <Lock size={16} className="text-brand-700" /> Code PIN de protection
            </p>
            <p className="text-xs text-slate-400 mt-0.5">
              Exigé pour annuler ou supprimer une réservation (nuitée ou passe-temps).
              {pinConfigured === false && ' Pas encore défini — il sera demandé à la première annulation.'}
            </p>
          </div>
          <button
            onClick={() => {
              setPinOld('');
              setPinNew('');
              setPinMsg(null);
              setPinSheetOpen(true);
            }}
            className="shrink-0 rounded-xl bg-brand-700 text-white px-4 py-2.5 text-sm font-bold active:scale-[0.98] transition"
          >
            {pinConfigured === false ? 'Définir' : 'Modifier'}
          </button>
        </div>
      </div>

      {/* Modification du PIN */}
      {pinSheetOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center px-6">
          <div className="absolute inset-0 bg-slate-900/50 backdrop-blur-sm" onClick={() => !pinBusy && setPinSheetOpen(false)} />
          <div className="relative w-full max-w-xs rounded-3xl bg-white p-6 shadow-2xl animate-scale-in">
            <div className="w-12 h-12 rounded-2xl bg-brand-50 text-brand-700 flex items-center justify-center mx-auto mb-3">
              <Lock size={22} />
            </div>
            <h3 className="text-center font-bold text-slate-900 mb-1">
              {pinConfigured ? 'Modifier le code PIN' : 'Définir le code PIN'}
            </h3>
            <p className="text-center text-xs text-slate-400 mb-4">
              Ce code à 4 chiffres protège l'annulation des réservations.
            </p>
            {pinConfigured && (
              <input
                type="tel"
                inputMode="numeric"
                maxLength={4}
                placeholder="Ancien code"
                value={pinOld}
                onChange={(e) => setPinOld(e.target.value.replace(/\D/g, '').slice(0, 4))}
                className="w-full rounded-xl border-2 border-slate-200 bg-slate-50 px-4 py-3 text-center text-lg font-mono font-bold tracking-[0.4em] outline-none transition focus:border-brand-500 mb-2"
              />
            )}
            <input
              type="tel"
              inputMode="numeric"
              maxLength={4}
              autoFocus
              placeholder="Nouveau code"
              value={pinNew}
              onChange={(e) => setPinNew(e.target.value.replace(/\D/g, '').slice(0, 4))}
              className="w-full rounded-xl border-2 border-slate-200 bg-slate-50 px-4 py-3 text-center text-lg font-mono font-bold tracking-[0.4em] outline-none transition focus:border-brand-500"
            />
            {pinMsg?.type === 'err' && (
              <p className="text-xs text-red-500 text-center mt-2">{pinMsg.text}</p>
            )}
            <div className="grid grid-cols-2 gap-2 mt-4">
              <button
                onClick={() => setPinSheetOpen(false)}
                disabled={pinBusy}
                className="rounded-xl bg-slate-100 text-slate-700 py-3 text-sm font-semibold active:scale-[0.98] transition disabled:opacity-50"
              >
                Annuler
              </button>
              <button
                onClick={savePin}
                disabled={pinBusy || pinNew.length !== 4 || (pinConfigured && pinOld.length !== 4)}
                className="rounded-xl bg-brand-700 text-white py-3 text-sm font-bold active:scale-[0.98] transition disabled:opacity-50"
              >
                {pinBusy ? '…' : 'Enregistrer'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Stats */}
      <div className="px-5 mb-4">
        <div className="grid grid-cols-3 gap-3">
          <StatCard
            count={users.filter((u) => !u.user_is_admin && u.user_status === 'trial' && daysUntil(u.user_trial_ends) > 0).length}
            label="Essais"
            color="amber"
          />
          <StatCard count={users.filter((u) => u.user_status === 'active' && !u.user_is_admin).length} label="Actifs" color="emerald" />
          <StatCard
            count={users.filter((u) => u.user_status === 'suspended' || (!u.user_is_admin && u.user_status === 'trial' && daysUntil(u.user_trial_ends) <= 0)).length}
            label="Expirés"
            color="red"
          />
        </div>
      </div>

      {/* Search */}
      <div className="px-5 mb-4">
        <div className="relative">
          <Search size={18} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            placeholder="Rechercher un gérant…"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full rounded-xl border border-slate-200 bg-white pl-11 pr-4 py-3 text-[15px] text-slate-900 placeholder:text-slate-400 outline-none transition focus:border-brand-500 focus:ring-2 focus:ring-brand-100"
          />
        </div>
      </div>

      {error && (
        <div className="px-5 mb-4">
          <div className="rounded-xl bg-red-50 border border-red-100 px-4 py-3 text-sm text-red-600">{error}</div>
        </div>
      )}

      {loading ? (
        <div className="flex items-center justify-center py-16">
          <RefreshCw size={24} className="text-brand-600 animate-spin" />
        </div>
      ) : filtered.length === 0 ? (
        <EmptyState
          icon={<Users size={28} />}
          title={search ? 'Aucun résultat' : 'Aucun gérant inscrit'}
          subtitle={search ? 'Essayez un autre terme.' : 'Les nouveaux gérants apparaîtront ici.'}
        />
      ) : (
        <div className="px-5 space-y-3">
          {filtered.map((u) => {
            const st = statusInfo(u);
            const identifier = u.user_phone ? formatPhoneDisplay(u.user_phone) : u.user_email;
            const busy = actingId === u.user_id;
            return (
              <div key={u.user_id} className="rounded-2xl bg-white border border-slate-100 p-4 shadow-sm animate-fade-in">
                <div className="flex items-start gap-3 mb-2">
                  <div className="w-10 h-10 rounded-xl bg-slate-100 text-slate-500 flex items-center justify-center shrink-0 font-bold text-sm">
                    {(u.user_phone || u.user_email || '?').charAt(0).toUpperCase()}
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="font-semibold text-slate-900 truncate">{identifier}</p>
                    <p className="text-xs text-slate-400">Inscrit le {formatDate(u.user_created.split('T')[0])}</p>
                  </div>
                  <div className="text-right shrink-0">
                    <span className={`text-xs font-semibold px-2.5 py-1 rounded-full ${st.color}`}>{st.label}</span>
                    {st.days && <p className="text-[11px] text-slate-400 mt-1">{st.days}</p>}
                  </div>
                </div>

                {u.user_is_admin ? (
                  <div className="flex items-center gap-1.5 text-xs text-brand-600 bg-brand-50 rounded-lg px-3 py-2">
                    <Shield size={14} /> Compte Patron — accès gratuit à vie
                  </div>
                ) : (
                  <div className="grid grid-cols-2 gap-2 mt-1">
                    <button
                      onClick={() => activate(u.user_id)}
                      disabled={busy}
                      className="flex items-center justify-center gap-1.5 rounded-xl bg-emerald-500 text-white py-2.5 text-sm font-semibold hover:bg-emerald-600 active:scale-[0.98] transition disabled:opacity-50"
                    >
                      <UserCheck size={16} /> Activer +30 j
                    </button>
                    <button
                      onClick={() => suspend(u.user_id)}
                      disabled={busy}
                      className="flex items-center justify-center gap-1.5 rounded-xl bg-red-500 text-white py-2.5 text-sm font-semibold hover:bg-red-600 active:scale-[0.98] transition disabled:opacity-50"
                    >
                      <UserX size={16} /> Suspendre
                    </button>
                    <button
                      onClick={() => {
                        setResetPasswordValue('');
                        setResetTarget(u);
                      }}
                      disabled={busy}
                      className="col-span-2 flex items-center justify-center gap-1.5 rounded-xl bg-slate-100 text-slate-700 py-2.5 text-sm font-semibold hover:bg-slate-200 active:scale-[0.98] transition disabled:opacity-50"
                    >
                      <KeyRound size={16} /> Réinitialiser le mot de passe
                    </button>
                    <button
                      onClick={() => setDeleteTarget(u)}
                      disabled={busy}
                      className="col-span-2 flex items-center justify-center gap-1.5 rounded-xl border border-red-200 bg-red-50 text-red-600 py-2.5 text-sm font-semibold hover:bg-red-100 active:scale-[0.98] transition disabled:opacity-50"
                    >
                      <Trash2 size={16} /> Supprimer
                    </button>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}

      {/* Suppression de compte : confirmation */}
      {deleteTarget && (
        <div className="fixed inset-0 z-50 flex items-center justify-center px-6">
          <div className="absolute inset-0 bg-slate-900/50 backdrop-blur-sm" onClick={() => !deleting && setDeleteTarget(null)} />
          <div className="relative w-full max-w-xs rounded-3xl bg-white p-6 shadow-2xl animate-scale-in">
            <div className="w-12 h-12 rounded-2xl bg-red-50 text-red-500 flex items-center justify-center mx-auto mb-3">
              <Trash2 size={22} />
            </div>
            <h3 className="text-center font-bold text-slate-900 mb-1">Supprimer ce compte ?</h3>
            <p className="text-center text-sm text-slate-500 mb-1">
              Êtes-vous sûr de vouloir supprimer ce compte ?
            </p>
            <p className="text-center text-xs text-slate-400 mb-5">
              {deleteTarget.user_phone ? formatPhoneDisplay(deleteTarget.user_phone) : deleteTarget.user_email}
              {' '}— logements, réservations et données seront effacés définitivement.
            </p>
            <div className="grid grid-cols-2 gap-2">
              <button
                onClick={() => setDeleteTarget(null)}
                disabled={deleting}
                className="rounded-xl bg-slate-100 text-slate-700 py-3 text-sm font-semibold active:scale-[0.98] transition disabled:opacity-50"
              >
                Annuler
              </button>
              <button
                onClick={deleteUser}
                disabled={deleting}
                className="rounded-xl bg-red-500 text-white py-3 text-sm font-bold active:scale-[0.98] transition disabled:opacity-50"
              >
                {deleting ? 'Suppression…' : 'Supprimer'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Définir le mot de passe temporaire */}
      {resetTarget && (
        <div className="fixed inset-0 z-50 flex items-center justify-center px-6">
          <div className="absolute inset-0 bg-slate-900/50 backdrop-blur-sm" onClick={() => !resetBusy && setResetTarget(null)} />
          <div className="relative w-full max-w-xs rounded-3xl bg-white p-6 shadow-2xl animate-scale-in">
            <div className="w-12 h-12 rounded-2xl bg-brand-50 text-brand-700 flex items-center justify-center mx-auto mb-3">
              <KeyRound size={22} />
            </div>
            <h3 className="text-center font-bold text-slate-900 mb-1">Nouveau mot de passe</h3>
            <p className="text-center text-xs text-slate-400 mb-4">
              Définissez un mot de passe temporaire pour{' '}
              <span className="font-semibold text-slate-600">
                {resetTarget.user_phone ? formatPhoneDisplay(resetTarget.user_phone) : resetTarget.user_email}
              </span>
              . Il l'utilisera pour se connecter, puis pourra le modifier.
            </p>
            <input
              type="text"
              autoFocus
              placeholder="ex: SunuVilla123"
              value={resetPasswordValue}
              onChange={(e) => setResetPasswordValue(e.target.value)}
              className="w-full rounded-xl border-2 border-slate-200 bg-slate-50 px-4 py-3 text-center text-lg font-mono font-bold tracking-wide text-slate-900 outline-none transition focus:border-brand-500"
            />
            {error && (
              <p className="text-xs text-red-500 text-center mt-2">{error}</p>
            )}
            <div className="grid grid-cols-2 gap-2 mt-4">
              <button
                onClick={() => setResetTarget(null)}
                disabled={resetBusy}
                className="rounded-xl bg-slate-100 text-slate-700 py-3 text-sm font-semibold active:scale-[0.98] transition disabled:opacity-50"
              >
                Annuler
              </button>
              <button
                onClick={() => resetPassword(resetTarget, resetPasswordValue.trim())}
                disabled={resetBusy || resetPasswordValue.trim().length < 6}
                className="rounded-xl bg-brand-700 text-white py-3 text-sm font-bold active:scale-[0.98] transition disabled:opacity-50"
              >
                {resetBusy ? 'Réinitialisation…' : 'Définir'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Temp password result */}
      {resetResult && (
        <div className="fixed inset-0 z-50 flex items-center justify-center px-6">
          <div className="absolute inset-0 bg-slate-900/50 backdrop-blur-sm" onClick={() => setResetResult(null)} />
          <div className="relative w-full max-w-xs rounded-3xl bg-white p-6 shadow-2xl animate-scale-in">
            <div className="w-12 h-12 rounded-2xl bg-brand-50 text-brand-700 flex items-center justify-center mx-auto mb-3">
              <KeyRound size={22} />
            </div>
            <h3 className="text-center font-bold text-slate-900 mb-1">Mot de passe réinitialisé</h3>
            <p className="text-center text-xs text-slate-400 mb-4">
              Communiquez ce code temporaire à {resetResult.name} :
            </p>
            <div className="rounded-xl bg-slate-50 border border-slate-100 py-3 text-center text-lg font-mono font-bold tracking-widest text-slate-900 mb-4 select-all">
              {resetResult.password}
            </div>
            <button
              onClick={() => { navigator.clipboard?.writeText(resetResult.password); setResetResult(null); }}
              className="w-full rounded-xl bg-brand-700 text-white py-3 text-sm font-bold active:scale-[0.98] transition"
            >
              Copier et fermer
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

function StatCard({ count, label, color }: { count: number; label: string; color: 'amber' | 'emerald' | 'red' }) {
  const colors = {
    amber: 'bg-amber-50 text-amber-600',
    emerald: 'bg-emerald-50 text-emerald-600',
    red: 'bg-red-50 text-red-600',
  };
  return (
    <div className="rounded-2xl bg-white p-3.5 border border-slate-100 shadow-sm text-center">
      <div className={`inline-flex w-8 h-8 rounded-lg items-center justify-center mb-1.5 ${colors[color]}`}>
        <Users size={16} />
      </div>
      <p className="text-xl font-bold text-slate-900 leading-none">{count}</p>
      <p className="text-[11px] text-slate-500 mt-1">{label}</p>
    </div>
  );
}
