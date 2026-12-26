import React, { useState } from 'react';
import { motion } from 'motion/react';
import { LogIn, Stethoscope, ShoppingBag, Scissors, Pill, User, Loader2 } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { UserRole } from '../types';
import { BrandLogo } from './BrandLogo';

type LoginRole = Exclude<UserRole, 'admin'>;

interface RoleMeta {
  title: string;
  desc: string;
  icon: React.ComponentType<{ className?: string }>;
  pillActive: string;
  badgeBg: string;
}

const ROLE_INFO: Record<LoginRole, RoleMeta> = {
  pet_sahibi: {
    title: 'Pet Sahibi',
    desc: 'Dostunuzun sağlığını ve beslenmesini yapay zeka ile takip edin.',
    icon: User,
    pillActive: 'bg-indigo-100 text-indigo-700 border-indigo-200 shadow-sm',
    badgeBg: 'bg-indigo-600 shadow-indigo-600/25',
  },
  veteriner: {
    title: 'Veteriner',
    desc: 'Kliniğinizi dijitalleştirin ve vakalarınızı yapay zeka desteğiyle yönetin.',
    icon: Stethoscope,
    pillActive: 'bg-rose-100 text-rose-700 border-rose-200 shadow-sm',
    badgeBg: 'bg-rose-600 shadow-rose-600/25',
  },
  pet_shop: {
    title: 'Pet Shop',
    desc: 'Stok zekası ve pazar analizi ile işletmenizi büyütün.',
    icon: ShoppingBag,
    pillActive: 'bg-emerald-100 text-emerald-700 border-emerald-200 shadow-sm',
    badgeBg: 'bg-emerald-600 shadow-emerald-600/25',
  },
  kuafor: {
    title: 'Kuaför',
    desc: 'Bakım stilleri ve randevu yönetimi her an cebinizde.',
    icon: Scissors,
    pillActive: 'bg-amber-100 text-amber-700 border-amber-200 shadow-sm',
    badgeBg: 'bg-amber-500 shadow-amber-500/25',
  },
  eczane: {
    title: 'Eczane',
    desc: 'İlaç danışmanlığı, nöbet takibi ve akıllı stok yönetimi ile yanınızdayız.',
    icon: Pill,
    pillActive: 'bg-blue-100 text-blue-700 border-blue-200 shadow-sm',
    badgeBg: 'bg-blue-600 shadow-blue-600/25',
  },
};

const ROLE_KEYS: LoginRole[] = ['pet_sahibi', 'veteriner', 'pet_shop', 'kuafor', 'eczane'];

export const Login: React.FC = () => {
  const { login } = useAuth();
  const [activeRole, setActiveRole] = useState<LoginRole>('pet_sahibi');
  const [isSignUp, setIsSignUp] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);

  const handleAuth = async () => {
    setAuthError(null);
    setSubmitting(true);
    localStorage.setItem('pendingRole', activeRole);
    try {
      await login();
    } catch {
      setAuthError('Giriş yapılırken bir sorun oluştu. Lütfen tekrar deneyin.');
    } finally {
      setSubmitting(false);
    }
  };

  const current = ROLE_INFO[activeRole];
  const ActiveIcon = current.icon;
  const actionText = isSignUp ? 'Kayıt Ol' : 'Giriş Yap';
  const titleText = `${current.title} ${isSignUp ? 'Kaydı' : 'Girişi'}`;
  const descText = `${current.desc} Devam etmek için ${isSignUp ? 'Google hesabınızla kayıt olun' : 'Google hesabınızla giriş yapın'}.`;

  return (
    <div className="w-full">
      <motion.div
        initial={{ opacity: 0, scale: 0.96 }}
        animate={{ opacity: 1, scale: 1 }}
        className="max-w-md w-full mx-auto bg-white rounded-[40px] shadow-2xl border border-slate-200 p-8 sm:p-10 text-center relative overflow-hidden"
      >
        <div className="absolute top-0 inset-x-0 h-32 bg-gradient-to-b from-indigo-50 to-white pointer-events-none" />

        {/* Brand Logo */}
        <div className="relative z-10 flex flex-col items-center mb-7">
          <BrandLogo size="xl" className="mb-3" />
          <p className="text-[10px] font-black text-slate-400 uppercase tracking-[0.35em]">PatiSağlık AI</p>
        </div>

        {/* Toggle Login/Signup */}
        <div className="relative z-10 flex bg-slate-100 p-1 rounded-2xl mb-6">
          <button
            type="button"
            onClick={() => setIsSignUp(false)}
            className={`flex-1 py-2 text-sm font-bold rounded-xl transition-all ${!isSignUp ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-500 hover:text-slate-700'}`}
          >
            Giriş Yap
          </button>
          <button
            type="button"
            onClick={() => setIsSignUp(true)}
            className={`flex-1 py-2 text-sm font-bold rounded-xl transition-all ${isSignUp ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-500 hover:text-slate-700'}`}
          >
            Kayıt Ol
          </button>
        </div>

        {/* Role Selector */}
        <div className="relative z-10 grid grid-cols-5 gap-1.5 mb-7">
          {ROLE_KEYS.map((roleKey) => {
            const meta = ROLE_INFO[roleKey];
            const IconCmp = meta.icon;
            const isSelected = activeRole === roleKey;
            return (
              <button
                key={roleKey}
                type="button"
                onClick={() => setActiveRole(roleKey)}
                aria-pressed={isSelected}
                className={`py-2.5 px-1 rounded-2xl transition-all flex flex-col items-center justify-center gap-1 border ${
                  isSelected
                    ? meta.pillActive
                    : 'bg-slate-50 text-slate-400 hover:bg-slate-100 hover:text-slate-600 border-transparent'
                }`}
              >
                <IconCmp className="w-4 h-4" />
                <span className="text-[9px] font-bold leading-tight truncate max-w-full">
                  {meta.title === 'Pet Sahibi' ? 'Sahip' : meta.title}
                </span>
              </button>
            );
          })}
        </div>

        <div className={`relative z-10 w-18 h-18 ${current.badgeBg} rounded-[22px] flex items-center justify-center text-white mx-auto mb-6 shadow-xl transition-colors duration-300`}>
          <ActiveIcon className="w-9 h-9" />
        </div>

        <h1 className="relative z-10 text-2xl sm:text-3xl font-display font-black text-slate-900 mb-2">{titleText}</h1>
        <p className="relative z-10 text-slate-500 text-sm font-medium mb-8 min-h-[44px] leading-relaxed">{descText}</p>

        {authError && (
          <div className="relative z-10 mb-4 p-3 rounded-2xl bg-rose-50 border border-rose-200 text-rose-700 text-xs font-bold">
            {authError}
          </div>
        )}

        <button
          type="button"
          onClick={handleAuth}
          disabled={submitting}
          className="relative z-10 w-full flex items-center justify-center gap-3 bg-slate-900 text-white py-4 px-6 rounded-2xl font-bold hover:bg-slate-800 transition-all active:scale-95 shadow-xl shadow-slate-900/10 disabled:opacity-60 disabled:cursor-not-allowed"
        >
          {submitting ? (
            <Loader2 className="w-5 h-5 animate-spin" />
          ) : (
            <img src="https://www.gstatic.com/firebasejs/ui/2.0.0/images/auth/google.svg" className="w-5 h-5 invert brightness-0" alt="Google" />
          )}
          {submitting ? 'Bağlanıyor...' : `Google ile ${actionText}`}
        </button>

        <div className="relative z-10 mt-10 pt-6 border-t border-slate-100 flex items-center justify-center gap-2 text-[10px] font-bold text-slate-400 uppercase tracking-widest">
          <LogIn className="w-3 h-3" /> Güvenli Giriş Sistemi
        </div>
      </motion.div>
    </div>
  );
};
