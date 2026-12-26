import React from 'react';
import { 
  Crown, 
  Stethoscope, 
  ShoppingBag, 
  Scissors, 
  Pill,
  ShieldCheck, 
  PawPrint,
  Shield,
  Star
} from 'lucide-react';
import { usePremium } from '../hooks/usePremium';
import { useAuth } from '../context/AuthContext';
import { motion } from 'motion/react';

const ROLE_ICONS = {
  veteriner: Stethoscope,
  pet_shop: ShoppingBag,
  kuafor: Scissors,
  eczane: Pill,
  pet_sahibi: PawPrint,
  admin: Shield
};

const ROLE_LABELS = {
  veteriner: 'KLİNİK',
  pet_shop: 'PET SHOP',
  kuafor: 'KUAFÖR',
  eczane: 'ECZANE',
  pet_sahibi: 'PREMIUM',
  admin: 'SİSTEM'
};

export const PremiumBadge: React.FC = () => {
  const { plan, isPro } = usePremium();
  const { userRole } = useAuth();

  if (!isPro) return null;

  const Icon = ROLE_ICONS[userRole as keyof typeof ROLE_ICONS] || Crown;
  const label = plan === 'enterprise' ? 'KURUMSAL' : 
                plan === 'pro' ? 'PROFESYONEL' : 
                (ROLE_LABELS[userRole as keyof typeof ROLE_LABELS] || 'PREMIUM');

  return (
    <motion.div 
      initial={{ opacity: 0, scale: 0.9 }}
      animate={{ opacity: 1, scale: 1 }}
      className="flex items-center gap-2 px-3 py-1.5 bg-gradient-to-r from-amber-50 to-orange-50 rounded-full border border-amber-200 shadow-sm shadow-amber-100 flex-shrink-0 group hover:shadow-md hover:border-amber-300 transition-all cursor-default"
    >
      <div className="relative">
        <Icon className="w-3.5 h-3.5 text-amber-600 group-hover:scale-110 transition-transform" />
        <motion.div 
          animate={{ scale: [1, 1.2, 1] }}
          transition={{ repeat: Infinity, duration: 2 }}
          className="absolute -top-1 -right-1"
        >
          <Star className="w-1.5 h-1.5 text-amber-500 fill-amber-500" />
        </motion.div>
      </div>
      <span className="text-[10px] font-black text-amber-700 uppercase tracking-[0.1em]">
        {label}
      </span>
    </motion.div>
  );
};
