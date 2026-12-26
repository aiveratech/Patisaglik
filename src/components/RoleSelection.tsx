import React from 'react';
import { motion } from 'motion/react';
import { 
  User, 
  Stethoscope, 
  ShoppingBag, 
  Scissors,
  CheckCircle2,
  Pill
} from 'lucide-react';
import { UserRole } from '../types';
import { BrandLogo } from './BrandLogo';

interface RoleSelectionProps {
  onSelect: (role: UserRole) => void;
}

const roles = [
  {
    id: 'pet_sahibi' as UserRole,
    title: 'Pet Sahibi',
    desc: 'Dostunuzun sağlığını ve beslenmesini takip edin.',
    icon: User,
    textColor: 'text-indigo-600',
    light: 'bg-indigo-50'
  },
  {
    id: 'veteriner' as UserRole,
    title: 'Veteriner Klinik',
    desc: 'Vaka analizi ve teşhis desteği alın.',
    icon: Stethoscope,
    textColor: 'text-rose-500',
    light: 'bg-rose-50'
  },
  {
    id: 'pet_shop' as UserRole,
    title: 'Pet Shop',
    desc: 'Ürün danışmanlığı ve pazar analizi.',
    icon: ShoppingBag,
    textColor: 'text-emerald-600',
    light: 'bg-emerald-50'
  },
  {
    id: 'kuafor' as UserRole,
    title: 'Pet Kuaför',
    desc: 'Bakım stilleri ve tüy sağlığı analizi.',
    icon: Scissors,
    textColor: 'text-amber-500',
    light: 'bg-amber-50'
  },
  {
    id: 'eczane' as UserRole,
    title: 'Eczane',
    desc: 'İlaç danışmanlığı ve nöbet sistemi.',
    icon: Pill,
    textColor: 'text-blue-600',
    light: 'bg-blue-50'
  }
];

export const RoleSelection: React.FC<RoleSelectionProps> = ({ onSelect }) => {
  return (
    <div className="max-w-7xl mx-auto px-6 py-20 relative overflow-hidden">
      {/* Background Ornaments */}
      <div className="absolute top-0 right-0 -translate-y-1/2 translate-x-1/4 w-96 h-96 bg-indigo-50 rounded-full blur-3xl opacity-50 -z-10" />
      <div className="absolute bottom-0 left-0 translate-y-1/2 -translate-x-1/4 w-96 h-96 bg-rose-50 rounded-full blur-3xl opacity-50 -z-10" />

      <motion.div 
        initial={{ opacity: 0, y: -20 }}
        animate={{ opacity: 1, y: 0 }}
        className="text-center mb-16 space-y-6"
      >
        <div className="flex justify-center mb-8">
          <BrandLogo size="xl" />
        </div>
        <h2 className="text-5xl md:text-6xl font-display font-black text-slate-900 tracking-tight">
          Hoş Geldiniz
        </h2>
        <p className="text-slate-500 font-medium text-lg max-w-2xl mx-auto leading-relaxed">
          PatiSağlık ekosistemine katılın. Size en uygun profili seçerek akıllı asistanınızı kişiselleştirin.
        </p>
      </motion.div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5 gap-6">
        {roles.map((role, idx) => (
          <motion.button
            key={role.id}
            initial={{ opacity: 0, scale: 0.9, y: 20 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            whileHover={{ 
              scale: 1.02, 
              y: -8,
              transition: { type: "spring", stiffness: 300 }
            }}
            whileTap={{ scale: 0.98 }}
            transition={{ 
              delay: idx * 0.08,
              type: "spring",
              stiffness: 100,
              damping: 15
            }}
            onClick={() => onSelect(role.id)}
            className="group relative bg-white p-8 rounded-[40px] border border-slate-200 shadow-sm hover:shadow-2xl hover:border-indigo-100 transition-colors text-left flex flex-col items-start gap-6 h-full"
          >
            {/* Hover Backdrop Glow */}
            <div className={`absolute inset-0 ${role.light} opacity-0 group-hover:opacity-20 transition-opacity rounded-[40px] -z-10`} />
            
            <div className={`w-16 h-16 ${role.light} rounded-3xl flex items-center justify-center ${role.textColor} transition-all group-hover:scale-110 group-hover:rotate-3 shadow-sm`}>
              <role.icon className="w-8 h-8" />
            </div>
            
            <div className="space-y-3 flex-grow">
              <h3 className="text-2xl font-display font-black text-slate-900 group-hover:text-indigo-600 transition-colors">
                {role.title}
              </h3>
              <p className="text-sm text-slate-500 font-medium leading-relaxed opacity-80 group-hover:opacity-100 transition-opacity">
                {role.desc}
              </p>
            </div>

            <div className="w-full pt-4 border-t border-slate-50 flex items-center justify-between">
              <span className="text-[10px] font-black uppercase tracking-[0.2em] text-slate-400 group-hover:text-indigo-600 transition-colors">
                GİRİŞ YAP
              </span>
              <motion.div 
                animate={{ x: [0, 4, 0] }}
                transition={{ repeat: Infinity, duration: 1.5, ease: "easeInOut" }}
                className="p-2 bg-slate-50 rounded-xl group-hover:bg-indigo-50 group-hover:text-indigo-600 transition-colors"
              >
                <CheckCircle2 className="w-4 h-4 opacity-0 group-hover:opacity-100 transition-opacity" />
              </motion.div>
            </div>
          </motion.button>
        ))}
      </div>

      <motion.div 
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ delay: 0.8 }}
        className="mt-20 text-center"
      >
        <p className="text-xs font-black text-slate-400 uppercase tracking-[0.3em] mb-4">VERA TEKNOLOJİ GÜVENCESİYLE</p>
        <div className="flex justify-center gap-8 grayscale opacity-30 hover:grayscale-0 hover:opacity-100 transition-all">
           {/* Add subtle logos or trust indicators if needed */}
        </div>
      </motion.div>
    </div>
  );
};
