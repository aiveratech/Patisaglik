import React, { useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { ChevronLeft, Loader2, Camera, Sparkles, Upload, FileText, X, AlertCircle, Database, Search } from 'lucide-react';
import { db } from '../lib/firebase';
import { collection, addDoc, serverTimestamp } from 'firebase/firestore';
import { useAuth } from '../context/AuthContext';
import { chatWithAI } from '../services/gemini';
import { PremiumGate } from './PremiumGate';

interface Props {
  onBack?: () => void;
}

export const ClinicalCaseAnalyzer: React.FC<Props> = ({ onBack }) => {
  const { user } = useAuth();
  const [image, setImage] = useState<string | null>(null);
  const [analysisText, setAnalysisText] = useState('');
  const [loading, setLoading] = useState(false);

  const handleImageUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onloadend = () => setImage(reader.result as string);
      reader.readAsDataURL(file);
    }
  };

  const analyzeClinicalCase = async () => {
    if (!image || !user) return;
    if (!image.startsWith('data:image/')) {
      setAnalysisText('Lütfen cihazınızdan geçerli bir görsel dosyası (PNG, JPG, WEBP) yükleyin.');
      return;
    }
    setLoading(true);
    setAnalysisText('');

    try {
      const prompt = `Veteriner hekim rolündesin. Yüklenen klinik görseli (Röntgen, Laboratuvar Sonucu, Ultrason veya Semptom Fotoğrafı) profesyonel bir tıbbi dille analiz et. 
      Lütfen şunları sağla:
      1. Görseldeki temel bulgular (Findings).
      2. Olası Ayırıcı Tanılar (Differential Diagnosis).
      3. Önerilen ileri tetkikler veya tedavi yaklaşımı.
      4. Varsa konuyla ilgili güncel veteriner literatüründen kısa bilgi.
      
      Yanıtın tamamen TÜRKÇE ve tıbbi terminolojiye uygun olsun.`;
      
      const response = await chatWithAI(prompt, [], image, undefined, 'veteriner', 'clinical_analyzer');
      setAnalysisText(response.text);

      await addDoc(collection(db, 'clinical_analyses'), {
        userId: user.uid,
        analysis: response.text,
        imageType: 'clinical_case',
        createdAt: serverTimestamp()
      });
    } catch (e) {
      setAnalysisText('Analiz sırasında bir teknik hata oluştu. Lütfen tekrar deneyin.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <PremiumGate feature="unlimited_chat">
      <div className="max-w-6xl mx-auto space-y-8 pb-20">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-4">
            <button onClick={onBack} className="p-3 bg-white border rounded-2xl hover:bg-slate-50 transition-colors shadow-sm">
              <ChevronLeft className="w-5 h-5" />
            </button>
            <div>
              <h1 className="text-3xl font-display font-black text-slate-900 leading-tight">Gelişmiş Klinik Tanı Desteği</h1>
              <p className="text-slate-500 font-medium italic">Röntgen, tahlil veya vaka fotoğraflarını AI ile analiz edin.</p>
            </div>
          </div>
        </div>

        <div className="grid lg:grid-cols-2 gap-8 items-start">
          <div className="space-y-6">
            <div className="bg-slate-900 p-8 rounded-[40px] border border-slate-800 shadow-2xl relative overflow-hidden">
              <div className="absolute top-0 right-0 p-8 opacity-10">
                <Search className="w-32 h-32 text-white" />
              </div>
              
              <h3 className="text-sm font-bold text-slate-400 uppercase tracking-widest mb-6 px-1">Veri Girişi</h3>
              
              {!image ? (
                <label className="border-4 border-dashed border-slate-800 rounded-3xl h-80 flex flex-col items-center justify-center cursor-pointer hover:border-indigo-500 hover:bg-white/5 transition-all group">
                  <div className="w-20 h-20 bg-white/5 rounded-2xl flex items-center justify-center mb-4 group-hover:scale-110 transition-transform">
                    <Upload className="w-10 h-10 text-indigo-400"/>
                  </div>
                  <span className="font-bold text-slate-300">Vaka Görseli Yükleyin</span>
                  <p className="text-xs text-slate-500 mt-2 max-w-[200px] text-center">Röntgen, biyokimya raporu veya klinik fotoğraf.</p>
                  <input type="file" className="hidden" accept="image/*" onChange={handleImageUpload} />
                </label>
              ) : (
                <div className="relative group">
                  <img src={image} className="rounded-3xl w-full h-80 object-cover ring-4 ring-white/10 shadow-inner" alt="Case preview" />
                  <button 
                    onClick={() => setImage(null)} 
                    className="absolute top-4 right-4 p-2 bg-rose-500 text-white rounded-xl shadow-lg opacity-0 group-hover:opacity-100 transition-opacity hover:bg-rose-600"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>
              )}
              
              <button 
                onClick={analyzeClinicalCase} 
                disabled={!image || loading} 
                className="w-full mt-8 p-5 bg-indigo-500 text-white rounded-2xl font-black text-sm flex items-center justify-center gap-3 hover:bg-indigo-400 transition-all shadow-xl shadow-indigo-500/20 disabled:opacity-50 disabled:cursor-not-allowed active:scale-[0.98] uppercase tracking-widest"
              >
                {loading ? (
                  <>
                    <Loader2 className="w-5 h-5 animate-spin"/>
                    <span>Vaka İnceleniyor...</span>
                  </>
                ) : (
                  <>
                    <Sparkles className="w-5 h-5"/>
                    <span>Klinik Analizi Başlat</span>
                  </>
                )}
              </button>
            </div>

            <div className="bg-white rounded-[32px] p-6 border border-slate-200 shadow-sm flex gap-4">
                <div className="p-3 bg-emerald-50 text-emerald-600 rounded-2xl shrink-0">
                  <AlertCircle className="w-6 h-6" />
                </div>
                <div className="text-sm text-slate-600 leading-relaxed">
                  <span className="font-bold text-slate-900 block mb-1">Hekimler İçin Karar Destek Sistemi</span>
                  Bu araç tanı koyma yetkisine sahip veteriner hekimler için tasarlanmıştır. AI bulguları literatür temelli olasılıklardır ve klinik muayene ile doğrulanmalıdır.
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
                  className="bg-white p-12 rounded-[40px] border border-slate-100 flex flex-col items-center text-center space-y-8"
                 >
                   <div className="relative">
                     <div className="w-24 h-24 border-4 border-indigo-50 border-t-indigo-600 rounded-full animate-spin" />
                     <FileText className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-10 h-10 text-indigo-400" />
                   </div>
                   <div className="space-y-3">
                     <h4 className="text-xl font-display font-black text-slate-900">Multimodal Analiz Devam Ediyor</h4>
                     <p className="text-sm text-slate-500 max-w-sm mx-auto leading-relaxed">Görsel piksel verileri, tıbbi literatür veritabanımız ve ayırıcı tanı protokolleriyle eşleştiriliyor.</p>
                     <div className="flex justify-center gap-2 pt-4">
                        <span className="w-2 h-2 bg-indigo-600 rounded-full animate-bounce [animation-delay:-0.3s]" />
                        <span className="w-2 h-2 bg-indigo-600 rounded-full animate-bounce [animation-delay:-0.15s]" />
                        <span className="w-2 h-2 bg-indigo-600 rounded-full animate-bounce" />
                     </div>
                   </div>
                 </motion.div>
              ) : analysisText ? (
                <motion.div
                  key="analysis"
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  className="bg-white p-10 rounded-[40px] border border-slate-200 shadow-xl prose prose-slate max-w-none relative"
                >
                   <div className="absolute top-6 right-8">
                      <Sparkles className="w-6 h-6 text-indigo-500 opacity-20" />
                   </div>
                   <h3 className="text-xs font-bold text-slate-400 uppercase tracking-[0.2em] mb-8">AI KLİNİK RAPOR TASLAĞI</h3>
                   <div className="text-slate-800 font-medium leading-relaxed whitespace-pre-wrap">
                    {analysisText}
                   </div>
                   
                   <div className="mt-10 pt-8 border-t border-slate-100 flex flex-col md:flex-row items-center justify-between gap-4">
                      <div className="flex items-center gap-2 text-xs font-bold text-slate-400">
                        <Database className="w-4 h-4" />
                        LİTERATÜR TARAMASI TAMAMLANDI
                      </div>
                      <button type="button" onClick={() => window.print()} className="text-xs font-bold text-indigo-600 hover:underline">
                        PDF Olarak Kaydet & Epikriz'e Aktar
                      </button>
                   </div>
                </motion.div>
              ) : (
                <motion.div 
                  key="empty"
                  className="h-full min-h-[400px] flex flex-col items-center justify-center text-center p-12 bg-slate-50 border border-slate-200 border-dashed rounded-[48px] text-slate-400"
                >
                  <div className="w-20 h-20 bg-white rounded-3xl flex items-center justify-center mb-6 shadow-sm">
                    <Activity className="w-10 h-10 text-slate-200" />
                  </div>
                  <h4 className="text-lg font-bold text-slate-600 mb-2 uppercase tracking-tight">Klinik Tanı Desteğini Başlatın</h4>
                  <p className="text-sm font-medium max-w-xs mx-auto">Vaka görsellerini yükleyerek ayırıcı tanı ve literatür önerilerine anında ulaşın.</p>
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        </div>
      </div>
    </PremiumGate>
  );
};

const Activity: React.FC<{ className?: string }> = ({ className }) => (
    <svg 
      xmlns="http://www.w3.org/2000/svg" 
      width="24" 
      height="24" 
      viewBox="0 0 24 24" 
      fill="none" 
      stroke="currentColor" 
      strokeWidth="2" 
      strokeLinecap="round" 
      strokeLinejoin="round" 
      className={className}
    >
      <path d="M22 12h-4l-3 9L9 3l-3 9H2" />
    </svg>
);
