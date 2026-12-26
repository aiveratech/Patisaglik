import React, { useState } from 'react';
import {
  X,
  Crown,
  Sparkles,
  CheckCircle2,
  ArrowRight,
  User as UserIcon
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { usePremium, UserPlan } from '../hooks/usePremium';
import { usePayment, PaidPlan } from '../hooks/usePayment';
import { useLandingConfig } from '../hooks/useLandingConfig';
import { PaymentModal } from './PaymentModal';

interface Props {
  feature: string;
  children: React.ReactNode;
  compact?: boolean;
  currentCount?: number;
}

function resolvePlanId(name: string): UserPlan {
  const normalized = (name || '').toLocaleLowerCase('tr-TR');
  if (normalized.includes('kurumsal')) return 'enterprise';
  if (normalized.includes('klinik')) return 'clinic';
  if (normalized.includes('pro')) return 'pro';
  return 'free';
}

interface UpgradeModalProps {
  userPlan: UserPlan;
  onClose: () => void;
  onSelectPlan: (plan: PaidPlan) => void;
}

const UpgradeModal: React.FC<UpgradeModalProps> = ({ userPlan, onClose, onSelectPlan }) => {
  const { config } = useLandingConfig();

  return (
    <div className="fixed inset-0 z-[300] flex items-center justify-center p-4 sm:p-6 bg-slate-900/60 backdrop-blur-md">
      <motion.div
        initial={{ opacity: 0, scale: 0.95, y: 20 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        exit={{ opacity: 0, scale: 0.95, y: 20 }}
        className="w-full max-w-5xl bg-white rounded-[40px] shadow-2xl overflow-hidden flex flex-col md:flex-row max-h-[88vh]"
      >
        {/* Left Side: Plans */}
        <div className="flex-1 overflow-y-auto p-6 md:p-10 bg-slate-50 relative">
          <button
            type="button"
            onClick={onClose}
            className="md:hidden absolute top-4 right-4 p-2 bg-white text-slate-900 rounded-xl shadow-sm border border-slate-200 z-10"
          >
            <X className="w-5 h-5" />
          </button>
          <div className="mb-8 mt-4 md:mt-0">
            <h2 className="text-3xl font-display font-black text-slate-900 mb-2">Planını Seç</h2>
            <p className="text-slate-500 font-medium text-sm">Dostunuzun sağlığı için en uygun deneyimi seçin.</p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            {config.pricingPlans.map((plan, idx) => {
              const planId = resolvePlanId(plan.name);
              const isUserCurrent = userPlan === planId;

              return (
                <div
                  key={idx}
                  className={`bg-white p-6 rounded-[28px] border-2 flex flex-col relative transition-all ${
                    plan.highlighted ? 'border-indigo-600 shadow-xl' : 'border-slate-100'
                  }`}
                >
                  {plan.highlighted && (
                    <div className="absolute top-0 right-0 bg-indigo-600 text-white px-4 py-1.5 rounded-bl-2xl rounded-tr-[26px] text-[9px] font-black uppercase tracking-widest">
                      En Popüler
                    </div>
                  )}
                  <h3 className={`text-lg font-bold mb-1 ${plan.highlighted ? 'text-indigo-600' : 'text-slate-600'}`}>
                    {plan.name}
                  </h3>
                  <div className="flex items-baseline gap-1 mb-4">
                    <span className="text-3xl font-black text-slate-900">{plan.price}</span>
                    {plan.period && <span className="text-[11px] font-bold text-slate-400">{plan.period}</span>}
                  </div>

                  <div className="space-y-2.5 mb-6 flex-1">
                    {plan.features.map((f, fi) => (
                      <div key={fi} className="flex items-start gap-2 text-xs font-semibold text-slate-600 leading-tight">
                        <CheckCircle2 className={`w-4 h-4 mt-0.5 flex-shrink-0 ${plan.highlighted ? 'text-indigo-500' : 'text-emerald-500'}`} />
                        {f}
                      </div>
                    ))}
                  </div>

                  <button
                    type="button"
                    disabled={isUserCurrent || planId === 'free'}
                    onClick={() => {
                      if (planId !== 'free') onSelectPlan(planId);
                    }}
                    className={`w-full py-3 rounded-2xl font-bold text-xs uppercase tracking-wider transition-all shadow-sm active:scale-95 flex items-center justify-center gap-2 ${
                      isUserCurrent
                        ? 'bg-slate-100 text-slate-400 cursor-default shadow-none'
                        : plan.highlighted
                        ? 'bg-indigo-600 text-white hover:bg-indigo-700 shadow-indigo-200'
                        : 'bg-slate-900 text-white hover:bg-slate-800'
                    }`}
                  >
                    {isUserCurrent ? 'Şu Anki Planın' : plan.ctaText || 'Hemen Başla'}
                    {!isUserCurrent && planId !== 'free' && <ArrowRight className="w-3.5 h-3.5" />}
                  </button>
                </div>
              );
            })}
          </div>
        </div>

        {/* Right Side: Visual/Close */}
        <div className="hidden md:flex md:w-1/4 bg-slate-900 p-8 flex-col justify-between items-center text-center relative overflow-hidden">
          <div className="absolute top-0 left-0 w-full h-full opacity-10 bg-[radial-gradient(circle_at_center,_var(--tw-gradient-stops))] from-indigo-500 via-transparent to-transparent" />
          <button
            type="button"
            onClick={onClose}
            className="self-end p-2 bg-white/10 text-white rounded-xl hover:bg-white/20 transition-colors relative z-10"
          >
            <X className="w-6 h-6" />
          </button>

          <div className="space-y-6 relative">
            <div className="w-28 h-28 mx-auto bg-indigo-600/20 rounded-full flex items-center justify-center">
              <Sparkles className="w-12 h-12 text-indigo-400" />
            </div>
            <h3 className="text-xl font-display font-black text-white px-2 uppercase tracking-tight">Hemen Başla, Farkı Hisset!</h3>
            <p className="text-slate-400 text-[10px] font-bold uppercase tracking-widest leading-relaxed">
              Güvenli ödeme altyapısıyla anında aktifleştirilir.
            </p>
          </div>

          <div className="w-full pt-8 border-t border-white/10">
            <p className="text-[10px] font-black text-slate-500 uppercase tracking-widest mb-4">Mutlu Kullanıcılar</p>
            <div className="flex -space-x-2 justify-center">
              {[...Array(5)].map((_, i) => (
                <div key={i} className="w-8 h-8 rounded-full border-2 border-slate-900 bg-slate-800 flex items-center justify-center overflow-hidden">
                  <UserIcon className="w-4 h-4 text-slate-400" />
                </div>
              ))}
            </div>
          </div>
        </div>
      </motion.div>
    </div>
  );
};

export const PremiumGate: React.FC<Props> = ({ feature, currentCount = 0, compact = false, children }) => {
  const { isPro, remainingMessages, loading: premiumLoading, plan: userPlan } = usePremium();
  const [showModal, setShowModal] = useState(false);
  const [shouldShake, setShouldShake] = useState(false);
  const { isModalOpen, openPayment, closePayment, selectedPlan } = usePayment();

  let isLocked = !isPro;
  if (feature === 'unlimited_chat') {
    isLocked = !isPro && remainingMessages <= 0;
  } else if (feature === 'unlimited_pets') {
    isLocked = !isPro && currentCount >= 2;
  }

  const handleLockedClick = (e: React.MouseEvent) => {
    if (isLocked) {
      e.preventDefault();
      e.stopPropagation();
      setShouldShake(true);
      setTimeout(() => setShouldShake(false), 500);
      setShowModal(true);
    }
  };

  if (premiumLoading) return <>{children}</>;

  return (
    <>
      <div className="relative group">
        <div className={`transition-all duration-300 ${isLocked ? 'blur-[4px] pointer-events-none select-none opacity-60' : ''}`}>
          {children}
        </div>

        {isLocked && (
          <motion.div
            animate={shouldShake ? { x: [-4, 4, -4, 4, 0] } : {}}
            transition={{ duration: 0.4 }}
            className={`absolute inset-0 z-10 flex flex-col items-center justify-center cursor-pointer ${compact ? '' : 'p-4'}`}
            onClick={handleLockedClick}
          >
            {compact ? (
              <div className="bg-slate-900/90 backdrop-blur-sm border border-slate-700/50 absolute inset-0 rounded-xl flex items-center justify-center shadow-inner gap-2 group-hover:bg-slate-800 transition-colors">
                <Crown className="w-4 h-4 text-amber-500" />
                <span className="text-[10px] font-bold text-slate-300 uppercase tracking-widest">KİLİTLİ</span>
              </div>
            ) : (
              <div className="bg-slate-900 border border-slate-700 p-4 rounded-3xl shadow-2xl flex flex-col items-center gap-3">
                <div className="w-12 h-12 bg-amber-500 rounded-2xl flex items-center justify-center text-white shadow-lg shadow-amber-500/20">
                  <Crown className="w-6 h-6" />
                </div>
                <div className="text-center">
                  <p className="text-white font-black text-xs uppercase tracking-widest mb-1">PRO Özellik</p>
                  <p className="text-slate-400 text-[10px] font-bold">Kilidi açmak için tıklayın</p>
                </div>
              </div>
            )}
          </motion.div>
        )}
      </div>

      <AnimatePresence>
        {showModal && (
          <UpgradeModal
            userPlan={userPlan}
            onClose={() => setShowModal(false)}
            onSelectPlan={(plan) => openPayment(plan)}
          />
        )}
      </AnimatePresence>
      <PaymentModal isOpen={isModalOpen} onClose={closePayment} planType={selectedPlan} />
    </>
  );
};
