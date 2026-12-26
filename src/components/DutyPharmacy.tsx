import React, { useState, useEffect, useMemo } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { ChevronLeft, MapPin, Phone, Clock, Search, ExternalLink, Pill, Navigation, AlertCircle, Info } from 'lucide-react';
import { getDutyPharmacies, Pharmacy } from '../services/pharmacyService';
import { TURKEY_CITIES, DISTRICTS_BY_CITY } from '../lib/geography';

interface Props {
  onBack: () => void;
}

export const DutyPharmacy: React.FC<Props> = ({ onBack }) => {
  const [loading, setLoading] = useState(false);
  const [pharmacies, setPharmacies] = useState<Pharmacy[]>([]);
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedCity, setSelectedCity] = useState('İstanbul');
  const [selectedDistrict, setSelectedDistrict] = useState('Beşiktaş');
  const [configured, setConfigured] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const districts = useMemo(() => DISTRICTS_BY_CITY[selectedCity] || ["Merkez"], [selectedCity]);

  useEffect(() => {
    if (!districts.includes(selectedDistrict)) {
      setSelectedDistrict(districts[0]);
    }
  }, [districts, selectedDistrict]);

  const fetchPharmacies = async () => {
    setLoading(true);
    setError(null);
    try {
      const { pharmacies: data, configured: isCfg } = await getDutyPharmacies(selectedCity, selectedDistrict);
      setPharmacies(data);
      setConfigured(isCfg);
    } catch (err) {
      console.error(err);
      setError("Veriler yüklenirken bir sorun oluştu. Lütfen tekrar deneyin.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (districts.includes(selectedDistrict)) {
      fetchPharmacies();
    }
  }, [selectedCity, selectedDistrict, districts]);

  const filteredPharmacies = pharmacies.filter(p => 
    p.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
    p.address.toLowerCase().includes(searchTerm.toLowerCase())
  );

  return (
    <div className="max-w-4xl mx-auto space-y-8 animate-in fade-in slide-in-from-bottom-4 mb-20">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
        <div className="flex items-center gap-4">
          <button 
            onClick={onBack} 
            className="p-4 bg-white border border-slate-200 rounded-[24px] hover:bg-slate-50 transition-all shadow-sm active:scale-95"
          >
            <ChevronLeft className="w-5 h-5 text-slate-600"/>
          </button>
          <div>
            <h1 className="text-4xl font-display font-black text-slate-900 tracking-tight">Nöbetçi Eczaneler</h1>
            <p className="text-slate-500 font-medium mt-1">Acil durumlar için yanınızdayız.</p>
          </div>
        </div>
        {configured && (
          <div className="flex items-center gap-3 px-5 py-3 bg-rose-50 text-rose-600 rounded-3xl font-black text-xs uppercase tracking-[0.2em] border border-rose-100 shadow-sm shadow-rose-100/50">
            <Clock className="w-4 h-4 animate-pulse" />
            Şu An Açık
          </div>
        )}
      </div>

      <div className="bg-white p-8 md:p-10 rounded-[48px] border border-slate-200 shadow-2xl shadow-indigo-500/5 space-y-8 relative overflow-hidden">
        {/* Decorative Background Elements */}
        <div className="absolute -top-24 -right-24 w-64 h-64 bg-indigo-50/30 rounded-full blur-3xl pointer-events-none" />
        <div className="absolute -bottom-24 -left-24 w-64 h-64 bg-rose-50/30 rounded-full blur-3xl pointer-events-none" />

        <div className="grid md:grid-cols-4 gap-4 relative">
          <div className="md:col-span-2">
            <label className="block text-[10px] font-black text-slate-400 uppercase tracking-widest mb-2 ml-4">Konum Ara</label>
            <div className="relative group">
              <div className="absolute inset-y-0 left-5 flex items-center pointer-events-none">
                <Search className="w-4 h-4 text-slate-400 group-focus-within:text-indigo-500 transition-colors" />
              </div>
              <input 
                type="text"
                placeholder="Eczane adı ara..."
                className="w-full pl-12 pr-6 py-4.5 rounded-[24px] border border-slate-200 bg-slate-50/50 focus:bg-white focus:ring-4 focus:ring-indigo-500/10 focus:border-indigo-500 outline-none transition-all font-medium"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
              />
            </div>
          </div>
          <div>
            <label className="block text-[10px] font-black text-slate-400 uppercase tracking-widest mb-2 ml-4">Şehir</label>
            <select 
              value={selectedCity}
              onChange={(e) => setSelectedCity(e.target.value)}
              className="w-full px-5 py-4.5 rounded-[24px] border border-slate-200 bg-slate-50/50 focus:bg-white focus:ring-4 focus:ring-indigo-500/10 outline-none transition-all font-bold text-slate-700 cursor-pointer appearance-none"
            >
              {TURKEY_CITIES.map(city => <option key={city} value={city}>{city}</option>)}
            </select>
          </div>
          <div>
            <label className="block text-[10px] font-black text-slate-400 uppercase tracking-widest mb-2 ml-4">İlçe</label>
            <select 
              value={selectedDistrict}
              onChange={(e) => setSelectedDistrict(e.target.value)}
              className="w-full px-5 py-4.5 rounded-[24px] border border-slate-200 bg-slate-50/50 focus:bg-white focus:ring-4 focus:ring-indigo-500/10 outline-none transition-all font-bold text-slate-700 cursor-pointer appearance-none"
            >
              {districts.map(d => <option key={d} value={d}>{d}</option>)}
            </select>
          </div>
        </div>

        <div className="space-y-5 relative">
          <AnimatePresence mode="wait">
            {loading ? (
              <motion.div 
                key="loading"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                className="py-32 text-center"
              >
                <div className="relative w-20 h-20 mx-auto mb-6">
                  <div className="absolute inset-0 border-4 border-slate-100 rounded-full" />
                  <div className="absolute inset-0 border-4 border-indigo-600 border-t-transparent rounded-full animate-spin" />
                  <Pill className="absolute inset-0 m-auto w-8 h-8 text-indigo-200 animate-pulse" />
                </div>
                <p className="text-slate-400 font-black uppercase tracking-[0.3em] text-[10px]">Veriler Getiriliyor</p>
                <p className="text-slate-300 text-xs mt-2 px-12">Resmi eczacı odaları sorgulanıyor...</p>
              </motion.div>
            ) : error ? (
              <motion.div 
                key="error"
                initial={{ opacity: 0, scale: 0.9 }}
                animate={{ opacity: 1, scale: 1 }}
                className="py-20 text-center bg-rose-50 border border-rose-100 rounded-[40px]"
              >
                <AlertCircle className="w-16 h-16 text-rose-500 mx-auto mb-4" />
                <h3 className="text-xl font-bold text-rose-900 mb-2">Hata Oluştu</h3>
                <p className="text-rose-600 mb-6 px-12">{error}</p>
                <button 
                  onClick={fetchPharmacies}
                  className="px-8 py-4 bg-rose-600 text-white rounded-2xl font-bold hover:bg-rose-700 transition-all shadow-lg shadow-rose-200 active:scale-95"
                >
                  Tekrar Dene
                </button>
              </motion.div>
            ) : !configured ? (
              <motion.div
                key="unconfigured"
                initial={{ opacity: 0, scale: 0.95 }}
                animate={{ opacity: 1, scale: 1 }}
                className="py-16 px-8 text-center bg-amber-50 border border-amber-200 rounded-[40px] space-y-4"
              >
                <Info className="w-12 h-12 text-amber-500 mx-auto" />
                <h3 className="text-xl font-display font-black text-amber-900">Canlı Eczane Servisi Yapılandırılmadı</h3>
                <p className="text-sm text-amber-800 max-w-md mx-auto leading-relaxed">
                  Canlı nöbetçi eczane API bağlantısı henüz tanımlanmadığı için liste doğrudan gösterilemiyor. Seçtiğiniz konum için güncel nöbetçi eczaneleri Google Haritalar üzerinden açabilirsiniz.
                </p>
                <div className="pt-2">
                  <a
                    href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`${selectedDistrict} ${selectedCity} nöbetçi eczane`)}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-2 px-8 py-4 bg-indigo-600 text-white rounded-2xl font-black text-xs uppercase tracking-widest hover:bg-indigo-700 transition-all shadow-lg shadow-indigo-200"
                  >
                    <ExternalLink className="w-4 h-4" />
                    Google Haritalar'da Ara
                  </a>
                </div>
              </motion.div>
            ) : filteredPharmacies.length > 0 ? (
              <div className="grid gap-5">
                {filteredPharmacies.map((pharmacy, index) => {
                  const cleanPhone = (pharmacy.phone || '').replace(/[^+\d]/g, '');
                  const mapsUrl =
                    typeof pharmacy.latitude === 'number' && typeof pharmacy.longitude === 'number'
                      ? `https://www.google.com/maps/search/?api=1&query=${pharmacy.latitude},${pharmacy.longitude}`
                      : `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`${pharmacy.name} ${pharmacy.address}`)}`;
                  return (
                  <motion.div 
                    key={pharmacy.id}
                    initial={{ opacity: 0, y: 30 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: index * 0.1 }}
                    className="group p-8 bg-white border border-slate-100 rounded-[40px] hover:border-indigo-200 hover:shadow-2xl hover:shadow-indigo-500/10 transition-all flex flex-col md:flex-row md:items-center justify-between gap-8 relative overflow-hidden"
                  >
                    <div className="absolute top-0 left-0 w-1.5 h-full bg-rose-500 opacity-0 group-hover:opacity-100 transition-opacity" />
                    
                    <div className="flex gap-6">
                      <div className="w-20 h-20 bg-rose-50 group-hover:bg-rose-500 text-rose-500 group-hover:text-white rounded-[32px] flex items-center justify-center shrink-0 transition-all duration-500 rotate-3 group-hover:rotate-0 shadow-sm group-hover:shadow-rose-200">
                        <Pill className="w-10 h-10" />
                      </div>
                      <div className="space-y-4">
                        <div>
                          <h3 className="text-2xl font-display font-black text-slate-900 group-hover:text-indigo-600 transition-colors uppercase tracking-tight">{pharmacy.name}</h3>
                          <div className="flex items-start gap-2 mt-2">
                            <MapPin className="w-5 h-5 text-emerald-500 shrink-0 mt-0.5" />
                            <p className="font-medium text-slate-500 leading-relaxed max-w-sm">{pharmacy.address}</p>
                          </div>
                        </div>
                        <div className="flex flex-wrap gap-2">
                          <span className="px-3 py-1 bg-slate-50 text-slate-400 text-[10px] font-black rounded-full uppercase tracking-widest border border-slate-100">{selectedCity}</span>
                          <span className="px-3 py-1 bg-emerald-50 text-emerald-600 text-[10px] font-black rounded-full uppercase tracking-widest border border-emerald-100">{selectedDistrict}</span>
                        </div>
                      </div>
                    </div>
                    
                    <div className="flex flex-row md:flex-col items-center md:items-end gap-6 border-t md:border-t-0 pt-6 md:pt-0">
                      {pharmacy.distance && (
                        <div className="flex-1 md:flex-none text-center md:text-right">
                          <p className="text-[10px] font-black text-slate-400 uppercase tracking-[0.2em] mb-1">Mesafe</p>
                          <div className="flex items-center gap-1.5 justify-center md:justify-end">
                            <Navigation className="w-4 h-4 text-indigo-500" />
                            <p className="text-xl font-black text-slate-800">{pharmacy.distance}</p>
                          </div>
                        </div>
                      )}
                      <div className="flex gap-3">
                        {cleanPhone && (
                          <a 
                            href={`tel:${cleanPhone}`}
                            aria-label={`${pharmacy.name} ara`}
                            className="w-14 h-14 bg-emerald-50 text-emerald-600 rounded-[20px] hover:bg-emerald-600 hover:text-white transition-all flex items-center justify-center shadow-lg shadow-emerald-500/5 hover:scale-105 active:scale-95"
                          >
                            <Phone className="w-6 h-6" />
                          </a>
                        )}
                        <a
                          href={mapsUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="px-8 py-4.5 bg-indigo-600 text-white rounded-[24px] font-black text-xs uppercase tracking-widest flex items-center gap-3 hover:bg-indigo-700 hover:shadow-2xl hover:shadow-indigo-500/40 transition-all hover:-translate-y-1 active:translate-y-0"
                        >
                          <Navigation className="w-5 h-5" />
                          Yol Tarifi
                        </a>
                      </div>
                    </div>
                  </motion.div>
                  );
                })}
              </div>
            ) : (
              <motion.div 
                key="empty"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                className="py-32 text-center bg-slate-50/50 border border-dashed border-slate-200 rounded-[48px]"
              >
                <div className="w-24 h-24 bg-white rounded-full flex items-center justify-center mx-auto mb-6 shadow-sm">
                  <Search className="w-10 h-10 text-slate-200" />
                </div>
                <p className="text-slate-500 font-black uppercase tracking-widest text-sm">Sonuç Bulunamadı</p>
                <p className="text-slate-400 text-xs mt-2 px-12">Aradığınız kriterlere uygun nöbetçi eczane kaydı yok.</p>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </div>

      <div className="flex flex-col md:flex-row gap-6">
        <div className="flex-1 bg-sky-50/80 backdrop-blur-sm border border-sky-100 p-8 rounded-[40px] flex gap-6 items-start">
          <div className="bg-white text-sky-500 p-4 rounded-2xl shadow-xl shadow-sky-500/10 shrink-0">
            <Info className="w-6 h-6" />
          </div>
          <div>
            <h4 className="font-black text-sky-900 text-sm uppercase tracking-widest mb-2">Bilgilendirme</h4>
            <p className="text-sky-700/80 text-xs leading-relaxed font-medium">
              Eczane nöbetleri İl Sağlık Müdürlükleri ve Eczacı Odaları tarafından belirlenir. Gitmeden önce telefonla teyit etmeniz önerilir.
            </p>
          </div>
        </div>
        <div className="flex-1 bg-indigo-50/80 backdrop-blur-sm border border-indigo-100 p-8 rounded-[40px] flex gap-6 items-start">
          <div className="bg-white text-indigo-500 p-4 rounded-2xl shadow-xl shadow-indigo-500/10 shrink-0">
            <ExternalLink className="w-6 h-6" />
          </div>
          <div>
            <h4 className="font-black text-indigo-900 text-sm uppercase tracking-widest mb-2">Resmi Kaynak</h4>
            <p className="text-indigo-700/80 text-xs leading-relaxed font-medium">
              Bu veriler dijital ortamda toplanmış olup güncelliği için Eczacı Odası sitelerini de kontrol edebilirsiniz.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
};

