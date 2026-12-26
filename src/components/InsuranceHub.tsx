import React, { useState } from 'react';
import { 
  Shield, 
  Check, 
  ArrowRight, 
  ShieldCheck, 
  Info, 
  BadgeCheck, 
  Star,
  FileText,
  Plus
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';

interface InsuranceProvider {
  id: string;
  name: string;
  logo: string;
  rating: number;
  price: number;
  features: string[];
  coverage: string; // e.g. "90%"
  color: string;
}

const providers: InsuranceProvider[] = [
  {
    id: 'aksigorta',
    name: 'Aksigorta',
    logo: '🛡️',
    rating: 4.8,
    price: 450,
    features: ['Pati Sigortası (Standart)', 'Yatarak Tedavi %100', 'Ayakta Tedavi %80', 'Yıllık Check-up'],
    coverage: '90%',
    color: 'bg-rose-500'
  },
  {
    id: 'anadolu',
    name: 'Anadolu Sigorta',
    logo: '🏥',
    rating: 4.7,
    price: 520,
    features: ['Mikroçip Zorunluluğu Yok', '7/24 Veteriner Destek', 'Kayıp İlanı Gideri', 'Hukuki Koruma'],
    coverage: '95%',
    color: 'bg-blue-600'
  }
];

export const InsuranceHub: React.FC = () => {
  const [selectedPet, setSelectedPet] = useState<string | null>(null);
  const [step, setStep] = useState<'selection' | 'comparison' | 'application'>('selection');

  return (
    <div className="max-w-6xl mx-auto p-4 md:p-8">
      <div className="text-center mb-12">
        <div className="inline-flex items-center gap-2 px-4 py-2 bg-amber-50 text-amber-600 rounded-2xl text-[10px] font-black uppercase tracking-[0.2em] mb-6">
          <Shield className="w-4 h-4" /> 2025 Mikrocip Uyumlu
        </div>
        <h1 className="text-4xl md:text-5xl font-display font-black text-slate-900 mb-4 italic">Pati Sigortası Merkezi</h1>
        <p className="text-slate-500 font-medium max-w-2xl mx-auto">
          31 Aralık 2025 mikrocip zorunluluğuna uygun, en iyi kapsamlı sigorta tekliflerini karşılaştırın ve hemen başvurun.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* Comparison Table / Left Side */}
        <div className="lg:col-span-2 space-y-6">
          <div className="bg-white rounded-[40px] border border-slate-100 p-8 shadow-sm">
            <h3 className="text-lg font-black text-slate-900 mb-8 flex items-center gap-3">
              <Star className="w-6 h-6 text-amber-400 fill-amber-400" /> Popüler Başvuru Paketleri
            </h3>
            
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {providers.map((p) => (
                <div key={p.id} className="p-8 bg-slate-50/50 rounded-[40px] border border-slate-100 hover:border-amber-200 hover:shadow-xl hover:bg-white transition-all group">
                  <div className="flex items-center justify-between mb-8">
                    <div className="flex items-center gap-3">
                       <span className="text-3xl">{p.logo}</span>
                       <div>
                          <h4 className="font-black text-slate-900">{p.name}</h4>
                          <div className="flex items-center gap-1">
                             <Star className="w-3 h-3 text-amber-400 fill-amber-400" />
                             <span className="text-[10px] font-black text-slate-400">{p.rating} / 5</span>
                          </div>
                       </div>
                    </div>
                    <div className="text-right">
                       <p className="text-[9px] font-black text-slate-400 uppercase tracking-widest">Aylık Başlayan</p>
                       <p className="text-xl font-display font-black text-slate-900">₺{p.price}</p>
                    </div>
                  </div>

                  <ul className="space-y-3 mb-8">
                    {p.features.map((f, i) => (
                      <li key={i} className="flex items-center gap-2 text-xs font-medium text-slate-600">
                        <BadgeCheck className="w-4 h-4 text-emerald-500" /> {f}
                      </li>
                    ))}
                  </ul>

                  <button className="w-full py-4 bg-slate-900 text-white rounded-2xl text-[10px] font-black uppercase tracking-widest group-hover:bg-amber-500 transition-colors shadow-lg active:scale-95 transition-transform">
                    ŞİMDİ BAŞVUR <ArrowRight className="w-4 h-4 inline ml-2" />
                  </button>
                </div>
              ))}
            </div>
          </div>

          <div className="bg-slate-900 rounded-[40px] p-10 text-white relative overflow-hidden">
             <div className="absolute top-0 right-0 w-64 h-64 bg-amber-500/10 rounded-full -mr-32 -mt-32 blur-3xl" />
             <div className="relative z-10">
                <div className="flex items-center gap-4 mb-6">
                   <div className="p-3 bg-white/10 rounded-2xl">
                      <ShieldCheck className="w-8 h-8 text-amber-400" />
                   </div>
                   <h3 className="text-2xl font-display font-black">Neden Sigorta Yaptırmalısınız?</h3>
                </div>
                <p className="text-slate-400 text-sm mb-8 leading-relaxed max-w-xl">
                   Türkiye'de mikrocip yasası ve artan sağlık maliyetleri göz önüne alındığında, pet sigortası artık bir lüks değil ihtiyaç. Vera üzerinden yapılan başvurularda <strong>PatiSağlık indirim kodu</strong> ile %10 ek indirim kazanırsınız.
                </p>
                <div className="grid grid-cols-2 gap-4">
                   <div className="p-4 bg-white/5 rounded-2xl border border-white/10">
                      <p className="text-xl font-black mb-1">₺0 Peşinat</p>
                      <p className="text-[10px] text-slate-400 uppercase tracking-widest">Kredi Kartsız Taksit</p>
                   </div>
                   <div className="p-4 bg-white/5 rounded-2xl border border-white/10">
                      <p className="text-xl font-black mb-1">Anında Aktif</p>
                      <p className="text-[10px] text-slate-400 uppercase tracking-widest">Bekleme Süresi Yok</p>
                   </div>
                </div>
             </div>
          </div>
        </div>

        {/* Info / Sidebar */}
        <div className="space-y-6">
           <div className="bg-white rounded-[40px] border border-slate-100 p-8 shadow-sm">
              <h4 className="text-xs font-black text-slate-900 uppercase tracking-widest mb-6 border-b border-slate-50 pb-4">Sigorta Rehberi</h4>
              <div className="space-y-6 text-left">
                 {[
                   { title: 'Mikrocip Gerekli mi?', text: '2025 itibariyle çoğu sigorta şirketi mikrocip numarası olmadan teklif vermemektedir.' },
                   { title: 'Kapsam Dışı Durumlar', text: 'Kronik hastalıklar ve genetik bozukluklar poliçe türüne göre değişkenlik gösterir.' },
                   { title: 'Hasar Başvurusu', text: 'Veteriner muayenesi sonrası fatura ile 5 gün içinde sistemden talepte bulunun.' }
                 ].map((item, i) => (
                   <div key={i} className="group">
                      <h5 className="text-xs font-bold text-slate-900 mb-1 flex items-center gap-2 group-hover:text-amber-600 transition-colors">
                        <Info className="w-4 h-4" /> {item.title}
                      </h5>
                      <p className="text-[11px] text-slate-500 leading-relaxed font-medium">{item.text}</p>
                   </div>
                 ))}
              </div>
           </div>

           <div className="p-8 bg-amber-500 rounded-[40px] text-white overflow-hidden relative group cursor-pointer active:scale-95 transition-all">
              <div className="absolute top-0 right-0 w-32 h-32 bg-white/10 rounded-full -mr-16 -mt-16 group-hover:scale-150 transition-transform duration-700" />
              <FileText className="w-10 h-10 mb-6" />
              <h4 className="text-xl font-display font-black leading-tight mb-4">Mevcut Poliçemi<br/>Yükle</h4>
              <p className="text-xs text-amber-50 font-medium mb-6">Poliçenizi yükleyin, AI kapsamınızı analiz etsin ve eksikleri size bildirsin.</p>
              <button className="px-6 py-3 bg-white text-amber-600 rounded-xl text-[10px] font-black uppercase tracking-widest shadow-xl">YÜKLEMEYE BAŞLA</button>
           </div>
        </div>
      </div>
    </div>
  );
};
