import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { ChevronLeft, Loader2, Camera, Sparkles, Upload, ArrowRight, X, AlertCircle } from 'lucide-react';
import { db, auth } from '../lib/firebase';
import { collection, addDoc, serverTimestamp, doc, getDoc } from 'firebase/firestore';
import { PremiumGate } from './PremiumGate';
import { chatWithAI } from '../services/gemini';
import { TriageCard } from './Cards';
import { useAuth } from '../context/AuthContext';
import { TriageResult, Pet, UserRole, AppMode } from '../types';

interface Props {
  petId?: string;
  onBack?: () => void;
  activeMode?: AppMode;
}

export const SymptomPhotoAnalyzer: React.FC<Props> = ({ petId, onBack, activeMode = 'symptom_photo' }) => {
  const [image, setImage] = useState<string | null>(null);
  const [analysisText, setAnalysisText] = useState('');
  const [triageData, setTriageData] = useState<TriageResult | null>(null);
  const [loading, setLoading] = useState(false);
  const [pet, setPet] = useState<Pet | null>(null);
  const { user, userRole } = useAuth();

  useEffect(() => {
    const fetchPet = async () => {
      if (petId && user) {
        try {
          const petDoc = await getDoc(doc(db, 'users', user.uid, 'pets', petId));
          if (petDoc.exists()) {
            setPet({ id: petDoc.id, ...petDoc.data() } as Pet);
          }
        } catch (e) {
          console.error("Error fetching pet data", e);
        }
      }
    };
    fetchPet();
  }, [petId, user]);

  const handleImageUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onloadend = () => setImage(reader.result as string);
      reader.readAsDataURL(file);
    }
  };

  const analyzeSymptom = async () => {
    if (!image || !user) return;
    setLoading(true);
    setAnalysisText('');
    setTriageData(null);

    try {
      const petContext = pet ? `Analiz edilen pet: ${pet.name} (${pet.type}, ${pet.breed}, ${pet.ageYears} yaşında). ` : '';
      const prompt = `${petContext}Bu evcil hayvanın semptom fotoğrafını detaylı analiz et. Olası nedenleri, aciliyet durumunu ve yapılması gerekenleri TÜRKÇE olarak belirt. Yanıtında mutlaka patisaglik_triyaj JSON formatını kullan.`;
      
      const response = await chatWithAI(prompt, [], image, undefined, userRole || 'pet_sahibi', activeMode);
      
      setAnalysisText(response.text);
      if (response.triageData) {
        setTriageData(response.triageData);
      }

      await addDoc(collection(db, 'users', user.uid, 'symptom_analyses'), {
        analysis: response.text,
        triageData: response.triageData || null,
        petId: petId || null,
        petName: pet?.name || null,
        createdAt: serverTimestamp()
      });
    } catch (e) {
      setAnalysisText('Analiz sırasında bir hata oluştu. Lütfen tekrar deneyin.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <PremiumGate feature="unlimited_chat">
      <div className="max-w-5xl mx-auto space-y-8 pb-10">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-4">
            <button onClick={onBack} className="p-3 bg-white border rounded-2xl hover:bg-slate-50 transition-colors shadow-sm">
              <ChevronLeft className="w-5 h-5" />
            </button>
            <div>
              <h1 className="text-3xl font-display font-black text-slate-900 leading-tight">Semptom Analizi</h1>
              <p className="text-slate-500 font-medium italic">
                {pet ? `${pet.name} için analiz yapılıyor...` : 'Hızlı ve güvenilir semptom değerlendirmesi.'}
              </p>
            </div>
          </div>
        </div>

        <div className="grid lg:grid-cols-2 gap-8 items-start">
          <div className="space-y-6">
            <div className="bg-white p-6 rounded-[32px] border border-slate-200 shadow-sm">
              <h3 className="text-sm font-bold text-slate-400 uppercase tracking-widest mb-4 px-1">Görsel Yükleme</h3>
              {!image ? (
                <label className="border-4 border-dashed border-slate-100 rounded-3xl h-72 flex flex-col items-center justify-center cursor-pointer hover:border-indigo-100 hover:bg-indigo-50/30 transition-all group">
                  <div className="w-16 h-16 bg-slate-50 rounded-2xl flex items-center justify-center mb-4 group-hover:scale-110 transition-transform">
                    <Camera className="w-8 h-8 text-indigo-400"/>
                  </div>
                  <span className="font-bold text-slate-600">Fotoğraf Yükle veya Çek</span>
                  <p className="text-xs text-slate-400 mt-2">Daha net fotoğraflar daha iyi analiz sağlar.</p>
                  <input type="file" className="hidden" accept="image/*" onChange={handleImageUpload} />
                </label>
              ) : (
                <div className="relative group">
                  <img src={image} className="rounded-3xl w-full h-72 object-cover ring-4 ring-slate-50 shadow-inner" alt="Symptom preview" />
                  <button 
                    onClick={() => setImage(null)} 
                    className="absolute top-4 right-4 p-2 bg-rose-500 text-white rounded-xl shadow-lg opacity-0 group-hover:opacity-100 transition-opacity hover:bg-rose-600"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>
              )}
              
              <button 
                onClick={analyzeSymptom} 
                disabled={!image || loading} 
                className="w-full mt-6 p-4 bg-indigo-600 text-white rounded-2xl font-bold flex items-center justify-center gap-3 hover:bg-indigo-700 transition-all shadow-xl shadow-indigo-100 disabled:opacity-50 disabled:cursor-not-allowed active:scale-[0.98]"
              >
                {loading ? (
                  <>
                    <Loader2 className="w-5 h-5 animate-spin"/>
                    <span>Analiz Ediliyor...</span>
                  </>
                ) : (
                  <>
                    <Sparkles className="w-5 h-5"/>
                    <span>Yapay Zekayı Başlat</span>
                  </>
                )}
              </button>
            </div>

            <div className="bg-amber-50 rounded-[32px] p-6 border border-amber-100 border-dashed">
              <div className="flex gap-4">
                <AlertCircle className="w-6 h-6 text-amber-500 shrink-0" />
                <div className="text-sm text-amber-900 leading-relaxed">
                  <span className="font-bold">Önemli Uyarı:</span> Bu analiz PatiSağlık AI tarafından bilgilendirme amaçlı üretilir. Asla kesin bir teşhis değildir ve veteriner muayenesinin yerini tutamaz. Acil durumlarda vakit kaybetmeden kliniğe gidin.
                </div>
              </div>
            </div>
          </div>
          
          <div className="space-y-6">
            <AnimatePresence mode="wait">
              {loading ? (
                 <motion.div 
                  key="loading"
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0 }}
                  className="bg-white p-12 rounded-[32px] border border-slate-100 flex flex-col items-center text-center space-y-6"
                 >
                   <div className="relative">
                     <div className="w-20 h-20 border-4 border-indigo-100 border-t-indigo-600 rounded-full animate-spin" />
                     <Sparkles className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-8 h-8 text-indigo-400" />
                   </div>
                   <div>
                     <h4 className="text-lg font-bold text-slate-900">Analiz Tamamlanıyor</h4>
                     <p className="text-sm text-slate-500 max-w-xs mx-auto mt-2">Görsel veriler ve semptom bulguları uzman AI veritabanımızda taranıyor.</p>
                   </div>
                 </motion.div>
              ) : triageData ? (
                <motion.div
                  key="triage-result"
                  initial={{ opacity: 0, scale: 0.95 }}
                  animate={{ opacity: 1, scale: 1 }}
                >
                  <h3 className="text-sm font-bold text-slate-400 uppercase tracking-widest mb-4 px-1">Detaylı Triyaj Analizi</h3>
                  <TriageCard data={triageData} />
                  
                  {analysisText && (
                    <div className="mt-6 bg-white p-6 rounded-[32px] border border-slate-200 shadow-sm">
                       <h4 className="text-xs font-bold text-slate-400 uppercase tracking-widest mb-3">AI Detaylı Değerlendirme</h4>
                       <div className="text-sm text-slate-700 leading-relaxed whitespace-pre-wrap font-medium">
                         {analysisText}
                       </div>
                    </div>
                  )}
                </motion.div>
              ) : analysisText ? (
                <motion.div
                  key="text-analysis"
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  className="bg-white p-8 rounded-[32px] border border-slate-200 shadow-sm prose prose-sm max-w-none"
                >
                   <h3 className="text-xs font-bold text-slate-400 uppercase tracking-widest mb-4">Analiz Sonucu</h3>
                   <div className="text-slate-800 font-medium">
                    {analysisText}
                   </div>
                </motion.div>
              ) : (
                <motion.div 
                  key="empty"
                  className="h-full min-h-[300px] flex flex-col items-center justify-center text-center p-8 bg-slate-50 border border-slate-100 border-dashed rounded-[40px] text-slate-400"
                >
                  <Sparkles className="w-12 h-12 mb-4 opacity-20" />
                  <p className="font-bold text-sm uppercase tracking-widest">Sonuçları Görmek İçin Analizi Başlatın</p>
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        </div>
      </div>
    </PremiumGate>
  );
};
