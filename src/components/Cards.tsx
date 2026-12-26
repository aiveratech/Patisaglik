import React from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { 
  AlertTriangle, 
  CheckCircle, 
  Clock, 
  MapPin, 
  XOctagon, 
  Info,
  ChevronRight,
  Stethoscope,
  Utensils
} from 'lucide-react';
import { TriageResult, NutritionResult, UrgencyLevel, NutritionOption } from '../types';

interface TriageCardProps {
  data: TriageResult;
}

export const TriageCard: React.FC<TriageCardProps> = ({ data }) => {
  const urgencyConfig: Record<UrgencyLevel, { color: string; bg: string; icon: any; label: string }> = {
    KIRMIZI: { color: 'text-red-600', bg: 'bg-red-50 border-red-200', icon: XOctagon, label: 'ACİL DURUM' },
    TURUNCU: { color: 'text-orange-600', bg: 'bg-orange-50 border-orange-200', icon: AlertTriangle, label: 'YÜKSEK RİSK' },
    SARI: { color: 'text-yellow-600', bg: 'bg-yellow-50 border-yellow-200', icon: Clock, label: 'KONTROL ÖNERİLİR' },
    YEŞİL: { color: 'text-green-600', bg: 'bg-green-50 border-green-200', icon: CheckCircle, label: 'STABİL' }
  };

  const config = urgencyConfig[data.aciliyet_seviyesi] || urgencyConfig.SARI;

  const getSafeMapsUrl = (raw?: string): string => {
    const fallback = 'https://www.google.com/maps/search/veteriner+klini%C4%9Fi';
    if (!raw) return fallback;
    try {
      const parsed = new URL(raw);
      const allowedHosts = ['www.google.com', 'google.com', 'maps.google.com', 'maps.app.goo.gl', 'goo.gl'];
      if (parsed.protocol === 'https:' && allowedHosts.includes(parsed.hostname)) {
        return parsed.toString();
      }
    } catch {
      // ignore invalid URL
    }
    return fallback;
  };

  const mapsHref = getSafeMapsUrl(data.harita_linki);

  return (
    <motion.div 
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      className={`p-4 rounded-2xl border ${config.bg} shadow-sm my-3 font-sans`}
    >
      <div className="flex items-center gap-2 mb-3">
        <config.icon className={`w-6 h-6 ${config.color}`} />
        <span className={`font-display font-bold text-lg ${config.color}`}>{config.label}</span>
      </div>

      <p className="text-slate-800 font-medium mb-4 leading-relaxed">
        {data.aciliyet_metni}
      </p>

      <div className="space-y-4">
        <div>
          <h4 className="flex items-center gap-1.5 text-sm font-bold text-slate-700 uppercase tracking-wider mb-2">
            <Info className="w-4 h-4" /> Olası Sebepler
          </h4>
          <ul className="grid grid-cols-1 gap-1.5">
            {(data.olası_sebepler || []).map((sebep, i) => (
              <li key={i} className="flex items-start gap-2 text-sm text-slate-600 bg-white/50 p-2 rounded-lg">
                <div className="w-1.5 h-1.5 rounded-full bg-slate-300 mt-1.5 shrink-0" />
                {sebep}
              </li>
            ))}
          </ul>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="bg-emerald-50/50 p-3 rounded-xl border border-emerald-100">
            <h4 className="text-sm font-bold text-emerald-700 mb-2">Evde Yapılabilecekler</h4>
            <ul className="text-xs text-emerald-800 space-y-1">
              {(data.evde_yapilabilecekler || []).map((item, i) => (
                <li key={i} className="flex gap-1"><span>•</span>{item}</li>
              ))}
            </ul>
          </div>
          <div className="bg-rose-50/50 p-3 rounded-xl border border-rose-100">
            <h4 className="text-sm font-bold text-rose-700 mb-2">Asla Yapılmamalı</h4>
            <ul className="text-xs text-rose-800 space-y-1">
              {(data.kesinlikle_yapilmamasi_gerekenler || []).map((item, i) => (
                <li key={i} className="flex gap-1"><span>•</span>{item}</li>
              ))}
            </ul>
          </div>
        </div>

        <div className="pt-2 border-t border-slate-200">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="text-sm">
              <span className="text-slate-500">Zamanlama:</span>{' '}
              <span className="font-bold text-slate-800">
                {(data.veterinere_gitme_zamani || '').replace(/_/g, ' ')}
              </span>
            </div>
            <a
              href={mapsHref}
              target="_blank"
              rel="noopener noreferrer"
              className="flex items-center gap-2 px-4 py-2 bg-slate-900 text-white rounded-xl text-sm font-medium hover:bg-slate-800 transition-colors"
            >
              <MapPin className="w-4 h-4" /> Yakın Klinik Bul
            </a>
          </div>
        </div>
      </div>
    </motion.div>
  );
};

interface NutritionCardProps {
  data: NutritionResult;
}

export const NutritionCard: React.FC<NutritionCardProps> = ({ data }) => {
  return (
    <motion.div 
      initial={{ opacity: 0, scale: 0.95 }}
      animate={{ opacity: 1, scale: 1 }}
      className="p-4 rounded-2xl bg-indigo-50 border border-indigo-100 shadow-sm my-3"
    >
      <div className="flex items-center gap-2 mb-4">
        <Utensils className="w-6 h-6 text-indigo-600" />
        <h3 className="font-display font-bold text-lg text-indigo-900">Beslenme Önerileri</h3>
      </div>
      
      <div className="bg-white/80 p-3 rounded-xl mb-4 text-sm border border-indigo-50">
        <span className="font-bold text-indigo-800">Pet Profili:</span> {data.pet_profili_ozet}
      </div>

      <div className="space-y-3">
        {[data.oneri1, data.oneri2, data.oneri3].map((oneri, i) => (
          <NutritionOptionItem key={i} index={i + 1} oneri={oneri} />
        ))}
      </div>

      <div className="mt-4 p-3 bg-amber-50 rounded-xl border border-amber-100">
        <h4 className="text-xs font-bold text-amber-700 uppercase tracking-widest mb-2 flex items-center gap-1">
          <Info className="w-3 h-3" /> Önemli Notlar
        </h4>
        <ul className="text-xs text-amber-800 space-y-1">
          {(data.uyari_notlari || []).map((not, i) => (
            <li key={i} className="flex gap-1"><span>•</span>{not}</li>
          ))}
        </ul>
      </div>
    </motion.div>
  );
};

const NutritionOptionItem: React.FC<{ index: number; oneri: NutritionOption }> = ({ index, oneri }) => {
  return (
    <div className="bg-white p-3 rounded-xl border border-indigo-100 shadow-sm">
      <div className="flex justify-between items-start mb-2">
        <div className="flex items-center gap-2">
          <span className="w-6 h-6 flex items-center justify-center bg-indigo-600 text-white text-xs font-bold rounded-full">
            {index}
          </span>
          <h4 className="font-bold text-slate-800">{oneri.marka_urun}</h4>
        </div>
        <span className="text-xs font-bold px-2 py-1 bg-indigo-50 text-indigo-600 rounded-lg">
          {oneri.ortalama_fiyat_tl}
        </span>
      </div>
      
      <p className="text-xs text-slate-600 mb-2 italic">"{oneri.neden_bu_mama}"</p>
      
      <div className="grid grid-cols-2 gap-2 text-[10px]">
        <div className="p-1.5 bg-slate-50 rounded-lg">
          <div className="text-slate-400 uppercase font-bold mb-0.5">İçerik Özeti</div>
          <div className="text-slate-700 font-medium truncate">{oneri.tam_icerik_ozeti}</div>
        </div>
        <div className="p-1.5 bg-slate-50 rounded-lg">
          <div className="text-slate-400 uppercase font-bold mb-0.5">Alerji Kontrol</div>
          <div className="text-slate-700 font-medium">{oneri.alerji_kontrol}</div>
        </div>
        <div className="p-1.5 bg-slate-50 rounded-lg">
          <div className="text-slate-400 uppercase font-bold mb-0.5">Tahıl</div>
          <div className="text-slate-700 font-medium">{oneri.tahil_durumu}</div>
        </div>
        <div className="p-1.5 bg-slate-50 rounded-lg">
          <div className="text-slate-400 uppercase font-bold mb-0.5">Satın Alım</div>
          <div className="text-slate-700 font-medium truncate">{oneri.nereden_alinir}</div>
        </div>
      </div>
    </div>
  );
};
