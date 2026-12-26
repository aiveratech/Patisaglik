import React, { useState } from 'react';
import { motion } from 'motion/react';
import { 
  ChevronRight, 
  ChevronLeft, 
  Check, 
  Dog, 
  Cat, 
  Scale, 
  Calendar, 
  Activity,
  ShieldAlert,
  Wallet,
  Info
} from 'lucide-react';

interface PetProfile {
  type: 'Kedi' | 'Köpek';
  breed: string;
  ageYears: string;
  ageMonths: string;
  weight: string;
  isNeutered: boolean;
  activityLevel: 'Düşük' | 'Orta' | 'Yüksek';
  allergies: string;
  currentFood: string;
  budget: 'Ekonomik' | 'Orta' | 'Premium' | 'Fark Etmez';
  specialCondition: string;
  microchipId?: string;
}

interface PetProfileFormProps {
  onSubmit: (profile: PetProfile) => void;
  onBack: () => void;
}

export const PetProfileForm: React.FC<PetProfileFormProps> = ({ onSubmit, onBack }) => {
  const [step, setStep] = useState(1);
  const [profile, setProfile] = useState<PetProfile>({
    type: 'Kedi',
    breed: '',
    ageYears: '',
    ageMonths: '',
    weight: '',
    isNeutered: true,
    activityLevel: 'Orta',
    allergies: '',
    currentFood: '',
    budget: 'Orta',
    specialCondition: '',
    microchipId: ''
  });

  const nextStep = () => setStep(s => s + 1);
  const prevStep = () => setStep(s => s - 1);

  const isStepValid = () => {
    if (step === 1) return true; // Type is pre-selected
    if (step === 2) return profile.breed.length > 0;
    if (step === 3) return profile.ageYears !== '' && profile.weight !== '';
    return true;
  };

  return (
    <div className="max-w-xl mx-auto bg-white rounded-[32px] border border-slate-200 shadow-2xl overflow-hidden">
      <div className="bg-indigo-600 px-8 py-6 text-white">
        <h2 className="text-2xl font-display font-black tracking-tight">MamaAkıl Profil Oluşturucu</h2>
        <p className="text-indigo-100 text-xs font-bold uppercase tracking-widest mt-1">Dostunuz için en iyi mamayı bulalım</p>
        
        <div className="flex gap-2 mt-6">
          {[1, 2, 3, 4].map(s => (
            <div 
              key={s} 
              className={`h-1.5 rounded-full flex-1 transition-all ${
                s <= step ? 'bg-white' : 'bg-white/20'
              }`} 
            />
          ))}
        </div>
      </div>

      <div className="p-8">
        <motion.div
          key={step}
          initial={{ opacity: 0, x: 20 }}
          animate={{ opacity: 1, x: 0 }}
          className="space-y-6"
        >
          {step === 1 && (
            <div className="space-y-6 text-center">
              <h3 className="text-xl font-display font-bold text-slate-900">Petinizin türü nedir?</h3>
              <div className="grid grid-cols-2 gap-4">
                <button
                  onClick={() => { setProfile({ ...profile, type: 'Kedi' }); nextStep(); }}
                  className={`p-6 rounded-3xl border-2 transition-all flex flex-col items-center gap-3 ${
                    profile.type === 'Kedi' ? 'border-indigo-600 bg-indigo-50 shadow-lg' : 'border-slate-100 hover:border-indigo-200'
                  }`}
                >
                  <div className={`w-16 h-16 rounded-2xl flex items-center justify-center ${profile.type === 'Kedi' ? 'bg-indigo-600 text-white' : 'bg-slate-100 text-slate-400'}`}>
                    <Cat className="w-8 h-8" />
                  </div>
                  <span className="font-bold text-slate-700">Kedi</span>
                </button>
                <button
                  onClick={() => { setProfile({ ...profile, type: 'Köpek' }); nextStep(); }}
                  className={`p-6 rounded-3xl border-2 transition-all flex flex-col items-center gap-3 ${
                    profile.type === 'Köpek' ? 'border-indigo-600 bg-indigo-50 shadow-lg' : 'border-slate-100 hover:border-indigo-200'
                  }`}
                >
                  <div className={`w-16 h-16 rounded-2xl flex items-center justify-center ${profile.type === 'Köpek' ? 'bg-indigo-600 text-white' : 'bg-slate-100 text-slate-400'}`}>
                    <Dog className="w-8 h-8" />
                  </div>
                  <span className="font-bold text-slate-700">Köpek</span>
                </button>
              </div>
            </div>
          )}

          {step === 2 && (
            <div className="space-y-6">
              <h3 className="text-xl font-display font-bold text-slate-900">Irkı ve Kısırlık Durumu</h3>
              <div className="space-y-4">
                <div>
                  <label className="text-[10px] font-bold text-slate-400 uppercase tracking-widest block mb-2">Petinizin Irkı</label>
                  <input 
                    type="text" 
                    placeholder="Örn: British Shorthair, Golden Retriever..."
                    className="w-full px-4 py-3 bg-slate-50 border border-slate-200 rounded-xl focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 outline-none font-medium"
                    value={profile.breed}
                    onChange={(e) => setProfile({...profile, breed: e.target.value})}
                  />
                </div>
                <div className="flex items-center justify-between p-4 bg-slate-50 rounded-2xl border border-slate-200">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 bg-white rounded-xl flex items-center justify-center text-indigo-600 border border-slate-100">
                      <ShieldAlert className="w-5 h-5" />
                    </div>
                    <div>
                      <h4 className="text-sm font-bold text-slate-800">Kısırlaştırılmış mı?</h4>
                      <p className="text-[10px] text-slate-400 uppercase font-bold tracking-tighter">İhtiyacı olan kaloriyi belirler</p>
                    </div>
                  </div>
                  <button 
                    onClick={() => setProfile({...profile, isNeutered: !profile.isNeutered})}
                    className={`relative w-12 h-6 rounded-full transition-colors ${profile.isNeutered ? 'bg-indigo-600' : 'bg-slate-200'}`}
                  >
                    <div className={`absolute top-1 left-1 w-4 h-4 bg-white rounded-full transition-transform ${profile.isNeutered ? 'translate-x-6' : ''}`} />
                  </button>
                </div>
                <div>
                  <label className="text-[10px] font-bold text-slate-400 uppercase tracking-widest block mb-2">Mikroçip Numarası (2025 Zorunlu)</label>
                  <input 
                    type="text" 
                    placeholder="15 Haneli Çip Numarası..."
                    className="w-full px-4 py-3 bg-slate-50 border border-slate-200 rounded-xl focus:ring-2 focus:ring-indigo-500/20 outline-none font-mono text-xs uppercase tracking-widest"
                    value={profile.microchipId}
                    maxLength={15}
                    onChange={(e) => setProfile({...profile, microchipId: e.target.value.replace(/\D/g, '')})}
                  />
                  <p className="mt-1.5 text-[9px] text-amber-600 font-bold uppercase flex items-center gap-1">
                    <Info className="w-3 h-3" /> 31 Aralık 2025'e kadar kayıt zorunludur.
                  </p>
                </div>
              </div>
            </div>
          )}

          {step === 3 && (
            <div className="space-y-6">
              <h3 className="text-xl font-display font-bold text-slate-900">Fiziksel Özellikler</h3>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="text-[10px] font-bold text-slate-400 uppercase tracking-widest block mb-2 flex items-center gap-1.5"><Calendar className="w-3 h-3" /> Yaş (Yıl)</label>
                  <input 
                    type="number" 
                    placeholder="0"
                    className="w-full px-4 py-3 bg-slate-50 border border-slate-200 rounded-xl focus:ring-2 focus:ring-indigo-500/20 outline-none"
                    value={profile.ageYears}
                    onChange={(e) => setProfile({...profile, ageYears: e.target.value})}
                  />
                </div>
                <div>
                  <label className="text-[10px] font-bold text-slate-400 uppercase tracking-widest block mb-2 flex items-center gap-1.5"><Scale className="w-3 h-3" /> Kilo (KG)</label>
                  <input 
                    type="number" 
                    placeholder="0.0"
                    step="0.1"
                    className="w-full px-4 py-3 bg-slate-50 border border-slate-200 rounded-xl focus:ring-2 focus:ring-indigo-500/20 outline-none"
                    value={profile.weight}
                    onChange={(e) => setProfile({...profile, weight: e.target.value})}
                  />
                </div>
              </div>
              <div>
                <label className="text-[10px] font-bold text-slate-400 uppercase tracking-widest block mb-2 flex items-center gap-1.5"><Activity className="w-3 h-3" /> Aktivite Seviyesi</label>
                <div className="grid grid-cols-3 gap-2">
                  {(['Düşük', 'Orta', 'Yüksek'] as const).map(level => (
                    <button
                      key={level}
                      onClick={() => setProfile({...profile, activityLevel: level})}
                      className={`py-2 rounded-xl text-xs font-bold border transition-all ${
                        profile.activityLevel === level 
                          ? 'bg-indigo-600 border-indigo-600 text-white shadow-md' 
                          : 'bg-white border-slate-200 text-slate-500'
                      }`}
                    >
                      {level}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          )}

          {step === 4 && (
            <div className="space-y-6">
              <h3 className="text-xl font-display font-bold text-slate-900">Tercihler ve Sağlık</h3>
              <div className="space-y-4">
                <div>
                  <label className="text-[10px] font-bold text-slate-400 uppercase tracking-widest block mb-1">Alerjiler veya Özel Durumlar</label>
                  <textarea 
                    placeholder="Tavuk alerjisi, böbrek taşı, hassas deri vb..."
                    className="w-full px-4 py-3 bg-slate-50 border border-slate-200 rounded-xl focus:ring-2 focus:ring-indigo-500/20 outline-none text-sm min-h-[80px]"
                    value={`${profile.allergies} ${profile.specialCondition}`.trim()}
                    onChange={(e) => setProfile({...profile, allergies: e.target.value})}
                  />
                </div>
                <div>
                  <label className="text-[10px] font-bold text-slate-400 uppercase tracking-widest block mb-2 flex items-center gap-1.5"><Wallet className="w-3 h-3" /> Bütçe Tercihi</label>
                  <div className="grid grid-cols-2 gap-2">
                    {(['Ekonomik', 'Orta', 'Premium', 'Fark Etmez'] as const).map(b => (
                      <button
                        key={b}
                        onClick={() => setProfile({...profile, budget: b})}
                        className={`py-2 rounded-xl text-xs font-bold border transition-all ${
                          profile.budget === b 
                            ? 'bg-indigo-600 border-indigo-600 text-white shadow-md' 
                            : 'bg-white border-slate-200 text-slate-500'
                        }`}
                      >
                        {b}
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          )}
        </motion.div>

        <div className="flex items-center justify-between mt-12 pt-6 border-t border-slate-100">
          <button 
            onClick={step === 1 ? onBack : prevStep}
            className="flex items-center gap-2 px-4 py-2 text-slate-400 font-bold text-sm hover:text-slate-600 transition-colors"
          >
            <ChevronLeft className="w-4 h-4" /> Geri
          </button>
          
          <button 
            onClick={step === 4 ? () => onSubmit(profile) : nextStep}
            disabled={!isStepValid()}
            className={`flex items-center gap-2 px-8 py-3 rounded-2xl font-bold text-white shadow-xl transition-all active:scale-95 disabled:opacity-50 ${
              step === 4 ? 'bg-emerald-600 shadow-emerald-200' : 'bg-indigo-600 shadow-indigo-200'
            }`}
          >
            {step === 4 ? 'Profili Tamamla' : 'Devam Et'} <ChevronRight className="w-4 h-4" />
          </button>
        </div>
      </div>
    </div>
  );
};
