import React, { useEffect, useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { usePremium } from '../hooks/usePremium';
import { Zap } from 'lucide-react';
import { motion, useAnimation } from 'motion/react';
import { usePayment } from '../hooks/usePayment';
import { PaymentModal } from './PaymentModal';

export const UsageMeter: React.FC<{ compact?: boolean }> = ({ compact = false }) => {
  const { user } = useAuth();
  const { isPro, messageCount, loading } = usePremium();
  const { isModalOpen, selectedPlan, openPayment, closePayment } = usePayment();
  const [limit] = useState(5);
  const controls = useAnimation();
  
  useEffect(() => {
    const handleFlash = () => {
      controls.start({
        scale: [1, 1.1, 1],
        backgroundColor: ['rgba(255, 255, 255, 1)', 'rgba(254, 226, 226, 1)', 'rgba(255, 255, 255, 1)'],
        transition: { duration: 0.5 }
      });
    };

    window.addEventListener('flash-usage-meter', handleFlash);
    return () => window.removeEventListener('flash-usage-meter', handleFlash);
  }, [controls]);

  if (loading || !user) return null;

  if (isPro) {
    if (compact) return null;
    return (
      <div className="bg-gradient-to-r from-amber-50 to-amber-100 p-4 rounded-2xl border border-amber-200 shadow-sm flex items-center justify-between">
        <span className="text-sm font-bold text-amber-800 flex items-center gap-2">
          <Zap className="w-4 h-4 text-amber-600" /> Premium Aktif
        </span>
        <span className="text-xs font-black text-amber-700 bg-amber-200/50 px-2 py-1 rounded-md">∞</span>
      </div>
    );
  }

  const percentage = Math.min((messageCount / limit) * 100, 100);
  const isNearLimit = percentage >= 80;
  
  if (compact) {
    return (
      <motion.div animate={controls} className="flex items-center gap-2 p-2 bg-slate-50 rounded-xl border border-slate-100">
        <div className="relative w-8 h-8 rounded-full bg-slate-200 overflow-hidden flex items-center justify-center">
          <div className={`absolute bottom-0 left-0 w-full ${isNearLimit ? 'bg-rose-500' : 'bg-indigo-500'} transition-all`} style={{ height: `${percentage}%`}}></div>
           <span className="relative z-10 text-[10px] font-black text-slate-900">{messageCount}/{limit}</span>
        </div>
      </motion.div>
    );
  }

  return (
    <motion.div animate={controls} className="bg-white p-4 rounded-2xl border border-slate-100 shadow-sm">
      <div className="flex justify-between items-center mb-3">
        <span className="text-sm font-bold text-slate-700 flex items-center gap-2">
          <Zap className="w-4 h-4 text-amber-500" /> Günlük Kullanım
        </span>
        <span className="text-xs font-black text-slate-900 bg-slate-100 px-2 py-1 rounded-md">
          {messageCount} / {limit}
        </span>
      </div>
      <div className="w-full h-2 bg-slate-100 rounded-full overflow-hidden mb-4">
        <div 
          className={`h-full rounded-full transition-all duration-500 ${isNearLimit ? 'bg-rose-500' : 'bg-indigo-500'}`}
          style={{ width: `${percentage}%` }}
        />
      </div>
      {isNearLimit && (
        <p className="text-xs font-bold text-rose-500 mb-2">Limitinize yaklaştınız!</p>
      )}
      <button onClick={() => openPayment('pro')} className="w-full py-2 bg-indigo-50 text-indigo-700 font-bold text-xs rounded-xl hover:bg-indigo-100 transition-colors">
        Pro'ya Geç → Sınırsız Mesaj
      </button>
      <PaymentModal isOpen={isModalOpen} onClose={closePayment} planType={selectedPlan} />
    </motion.div>
  );
};
