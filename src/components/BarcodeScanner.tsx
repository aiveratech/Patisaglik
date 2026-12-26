import React, { useState, useEffect, useRef, useCallback } from 'react';
import { 
  Camera, 
  Search, 
  X, 
  ChevronLeft, 
  Sparkles, 
  AlertCircle, 
  CheckCircle2, 
  Loader2, 
  Maximize2,
  ScanLine,
  Image as ImageIcon,
  Info,
  ExternalLink,
  MessageSquare
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { getProductByBarcode, PetFoodProduct } from '../services/nutritionService';
import { chatWithAI } from '../services/gemini';
import { db } from '../lib/firebase';
import { collection, getDocs, query } from 'firebase/firestore';
import { useAuth } from '../context/AuthContext';
import { PremiumGate } from './PremiumGate';

interface Props {
  preSelectedPetId?: string;
  onBack?: () => void;
}

// Custom Hook for Camera Logic
const useBarcodeScanner = (onScan: (barcode: string) => void) => {
  const [stream, setStream] = useState<MediaStream | null>(null);
  const [error, setError] = useState<string | null>(null);
  const videoRef = useRef<HTMLVideoElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const intervalRef = useRef<number | null>(null);

  const stopCamera = useCallback(() => {
    if (stream) {
      stream.getTracks().forEach(track => track.stop());
      setStream(null);
    }
    if (intervalRef.current) {
      window.clearInterval(intervalRef.current);
    }
  }, [stream]);

  const startCamera = async () => {
    try {
      const mediaStream = await navigator.mediaDevices.getUserMedia({ 
        video: { facingMode: 'environment', width: { ideal: 1280 }, height: { ideal: 720 } } 
      });
      setStream(mediaStream);
      if (videoRef.current) {
        videoRef.current.srcObject = mediaStream;
      }
      setError(null);
    } catch (err) {
      console.error("Camera error:", err);
      setError("Kamera erişimi reddedildi veya cihazda kamera bulunmuyor.");
    }
  };

  // Mock scanning logic (in a real app, I'd use a library like quagga or zxing)
  // For this environment, we'll simulate scanning if a specific condition is met 
  // or just provide the manual fallback.
  useEffect(() => {
    return () => stopCamera();
  }, [stopCamera]);

  return { videoRef, canvasRef, stream, error, startCamera, stopCamera };
};

export const BarcodeScanner: React.FC<Props> = ({ preSelectedPetId, onBack }) => {
  const { user } = useAuth();
  const [manualBarcode, setManualBarcode] = useState('');
  const [product, setProduct] = useState<PetFoodProduct | null>(null);
  const [notFound, setNotFound] = useState(false);
  const [searching, setSearching] = useState(false);
  const [analysis, setAnalysis] = useState<string | null>(null);
  const [analyzing, setAnalyzing] = useState(false);
  const [pets, setPets] = useState<any[]>([]);
  const [isCameraActive, setIsCameraActive] = useState(false);

  const { videoRef, stream, error, startCamera, stopCamera } = useBarcodeScanner((barcode) => {
    handleSearch(barcode);
    setIsCameraActive(false);
    stopCamera();
  });

  useEffect(() => {
    if (videoRef.current) {
      videoRef.current.srcObject = isCameraActive ? stream : null;
    }
  }, [stream, isCameraActive, videoRef]);

  useEffect(() => {
    const fetchPets = async () => {
      if (!user?.uid) {
        setPets([]);
        return;
      }
      const q = query(collection(db, 'users', user.uid, 'pets'));
      const snap = await getDocs(q);
      setPets(snap.docs.map(doc => ({ id: doc.id, ...doc.data() })));
    };
    fetchPets();
  }, [user?.uid]);

  const handleSearch = async (barcode: string) => {
    const trimmed = barcode.trim();
    if (!trimmed) return;
    setSearching(true);
    setProduct(null);
    setNotFound(false);
    setAnalysis(null);
    try {
      const res = await getProductByBarcode(trimmed);
      setProduct(res);
      setNotFound(!res);
    } catch (err) {
      console.error(err);
      setNotFound(true);
    } finally {
      setSearching(false);
    }
  };

  const handleAIAnalyze = async () => {
    if (!product) return;
    setAnalyzing(true);
    try {
      const petContext = preSelectedPetId 
        ? pets.find(p => p.id === preSelectedPetId) 
        : pets.length > 0 ? pets[0] : null;

      const context = `
        Ürün Bilgileri: ${JSON.stringify(product)}
        Evcil Hayvan Bilgileri: ${petContext ? JSON.stringify(petContext) : 'Bilinmiyor'}
      `;

      const result = await chatWithAI(
        "Bu mama ürününü analiz et ve evcil hayvanım için uygunluğunu değerlendir. İçeriğindeki iyi ve kötü maddeleri belirt.",
        [],
        undefined,
        context,
        'pet_sahibi',
        'barcode_scanner'
      );
      setAnalysis(result.text);
    } catch (err) {
      console.error(err);
    } finally {
      setAnalyzing(false);
    }
  };

  const toggleCamera = () => {
    if (isCameraActive) {
      stopCamera();
      setIsCameraActive(false);
    } else {
      startCamera();
      setIsCameraActive(true);
    }
  };

  return (
    <PremiumGate feature="barcode_scanner">
    <div className="max-w-4xl mx-auto space-y-6 pb-20 p-4 min-h-screen">
      {/* Header */}
      <div className="flex items-center gap-4 mb-8">
        <button 
          onClick={onBack}
          className="p-3 bg-white rounded-2xl border border-slate-200 text-slate-400 hover:text-slate-900 transition-colors"
        >
          <ChevronLeft className="w-5 h-5" />
        </button>
        <div>
          <h1 className="text-3xl font-display font-black text-slate-900 tracking-tight flex items-center gap-3">
             <ScanLine className="w-8 h-8 text-indigo-600" />
             Barkod Tarayıcı
          </h1>
          <p className="text-slate-500 font-medium text-sm">Mama içeriklerini anında analiz edin.</p>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        {/* Left Column: Scanner/Input */}
        <div className="lg:col-span-5 space-y-6">
          <div className="bg-white p-6 rounded-[32px] border border-slate-200 shadow-sm space-y-6">
            {/* Camera View */}
            <div className="aspect-[4/3] bg-slate-900 rounded-[24px] overflow-hidden relative group">
              {isCameraActive && !error ? (
                <>
                  <video 
                    ref={videoRef} 
                    autoPlay 
                    playsInline 
                    className="w-full h-full object-cover"
                  />
                  <div className="absolute inset-0 border-2 border-indigo-400/50 flex items-center justify-center">
                    <div className="w-64 h-32 border-2 border-white/80 rounded-xl relative">
                       <div className="absolute inset-0 flex items-center justify-center">
                         <div className="w-full h-0.5 bg-red-500/50 animate-pulse" />
                       </div>
                    </div>
                  </div>
                </>
              ) : (
                <div className="absolute inset-0 flex flex-col items-center justify-center text-slate-500 gap-4 p-8 text-center">
                  <div className="p-4 bg-slate-800 rounded-full">
                    <Camera className="w-8 h-8 text-slate-400" />
                  </div>
                  <p className="text-sm font-bold text-slate-400">
                    {error || "Kamerayı başlatarak barkodu tarayın."}
                  </p>
                </div>
              )}
              
              <button 
                onClick={toggleCamera}
                className="absolute bottom-4 left-1/2 -translate-x-1/2 px-6 py-3 bg-white/10 backdrop-blur-md border border-white/20 text-white rounded-2xl font-bold text-xs hover:bg-white/20 transition-all flex items-center gap-2"
              >
                {isCameraActive ? <X className="w-4 h-4" /> : <Maximize2 className="w-4 h-4" />}
                {isCameraActive ? 'Durdur' : 'Kamerayı Aç'}
              </button>
            </div>

            <div className="relative">
              <div className="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none">
                <Search className="h-5 w-5 text-slate-400" />
              </div>
              <input
                type="text"
                placeholder="Veya barkod numarasını girin..."
                className="block w-full pl-11 pr-4 py-4 bg-slate-50 border border-slate-200 rounded-2xl text-slate-900 font-bold focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 transition-all outline-none text-sm"
                value={manualBarcode}
                onChange={(e) => setManualBarcode(e.target.value)}
                onKeyDown={(e) => e.key === 'Enter' && handleSearch(manualBarcode)}
              />
              <button 
                onClick={() => handleSearch(manualBarcode)}
                disabled={searching || !manualBarcode}
                className="absolute right-2 top-2 bottom-2 px-4 bg-slate-900 text-white rounded-xl font-bold text-[10px] uppercase hover:bg-slate-800 transition-all disabled:opacity-50"
              >
                {searching ? <Loader2 className="w-4 h-4 animate-spin" /> : 'Sorgula'}
              </button>
            </div>
          </div>

          {/* Quick Tips */}
          <div className="p-6 bg-indigo-50 rounded-[32px] space-y-4">
             <div className="flex items-center gap-3">
                <div className="p-2 bg-indigo-100 rounded-xl text-indigo-600">
                  <Info className="w-4 h-4" />
                </div>
                <h4 className="text-sm font-bold text-indigo-900 uppercase tracking-widest">İpucu</h4>
             </div>
             <p className="text-xs text-indigo-700 leading-relaxed font-medium">
               "Yüksek tahıllı" ve "türev ürünler" içeren mamalar alerji riskini artırabilir. Barkodu tarayarak AI analizimizi başlatın.
             </p>
          </div>
        </div>

        {/* Right Column: Results & Analysis */}
        <div className="lg:col-span-7">
          <AnimatePresence mode="wait">
            {searching ? (
              <motion.div 
                key="skeleton"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                className="space-y-6"
              >
                <div className="bg-white p-8 rounded-[40px] animate-pulse border border-slate-100 space-y-6">
                  <div className="flex gap-6">
                    <div className="w-32 h-32 bg-slate-100 rounded-3xl" />
                    <div className="flex-1 space-y-4 py-2">
                       <div className="h-4 bg-slate-100 rounded w-3/4" />
                       <div className="h-3 bg-slate-100 rounded w-1/2" />
                       <div className="h-8 bg-slate-100 rounded-[12px] w-full mt-4" />
                    </div>
                  </div>
                  <div className="space-y-3 pt-4">
                     <div className="h-3 bg-slate-100 rounded w-full" />
                     <div className="h-3 bg-slate-100 rounded w-full" />
                     <div className="h-3 bg-slate-100 rounded w-2/3" />
                  </div>
                </div>
              </motion.div>
            ) : product ? (
              <motion.div 
                key="result"
                initial={{ opacity: 0, scale: 0.95 }}
                animate={{ opacity: 1, scale: 1 }}
                className="space-y-6"
              >
                <div className="bg-white rounded-[40px] border border-slate-200 shadow-xl shadow-slate-100/50 overflow-hidden">
                  <div className="p-8 pb-0">
                    <div className="flex gap-8 flex-col md:flex-row">
                      <div className="w-full md:w-36 h-36 bg-slate-50 rounded-[32px] border border-slate-100 flex items-center justify-center group overflow-hidden flex-shrink-0">
                        {product.imageUrl ? (
                          <img src={product.imageUrl} alt={product.name} className="w-full h-full object-contain group-hover:scale-110 transition-transform p-4" />
                        ) : (
                          <ImageIcon className="w-10 h-10 text-slate-300" />
                        )}
                      </div>
                      <div className="flex-1">
                        <div className="flex flex-wrap gap-2 mb-2">
                           {product.categories?.slice(0, 3).map((cat, i) => (
                             <span key={i} className="px-2 py-1 bg-slate-100 text-slate-500 rounded-lg text-[9px] font-black uppercase tracking-widest">{cat.split(':').pop()?.replace(/-/g, ' ')}</span>
                           ))}
                        </div>
                        <h2 className="text-2xl font-display font-black text-slate-900 leading-tight mb-1">{product.name}</h2>
                        <p className="text-indigo-600 font-bold text-sm tracking-wide mb-4">{product.brand}</p>
                        
                        <button 
                          onClick={handleAIAnalyze}
                          disabled={analyzing}
                          className="w-full md:w-auto px-6 py-3 bg-slate-900 text-white rounded-2xl font-bold text-xs flex items-center justify-center gap-2 hover:bg-slate-800 transition-all shadow-xl shadow-slate-200 active:scale-95 disabled:opacity-50"
                        >
                          {analyzing ? <Loader2 className="w-4 h-4 animate-spin" /> : <Sparkles className="w-4 h-4 text-amber-400" />}
                          AI ile İçerik Analizi Yap
                        </button>
                      </div>
                    </div>
                  </div>

                  <div className="p-8 space-y-8">
                    {/* Ingredients */}
                    <div>
                       <h4 className="text-[10px] font-black text-slate-400 uppercase tracking-[0.2em] mb-4 flex items-center gap-2">
                          İçerik Listesi
                          <div className="flex-1 h-px bg-slate-100" />
                       </h4>
                       <p className="text-sm text-slate-600 leading-relaxed font-medium bg-slate-50 p-6 rounded-[28px] border border-slate-100">
                         {product.ingredients}
                       </p>
                    </div>

                    {/* Nutriments */}
                    {product.nutriments && Object.keys(product.nutriments).length > 0 && (
                      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                        {[
                          { label: 'Protein', value: product.nutriments.proteins_100g || product.nutriments.proteins, cardClass: 'border-rose-100 bg-rose-50/30', labelClass: 'text-rose-500' },
                          { label: 'Yağ', value: product.nutriments.fat_100g || product.nutriments.fat, cardClass: 'border-amber-100 bg-amber-50/30', labelClass: 'text-amber-500' },
                          { label: 'Lif', value: product.nutriments.fiber_100g || product.nutriments.fiber, cardClass: 'border-emerald-100 bg-emerald-50/30', labelClass: 'text-emerald-500' },
                          { label: 'Enerji', value: product.nutriments['energy-kcal_100g'] || product.nutriments.energy_100g, cardClass: 'border-indigo-100 bg-indigo-50/30', labelClass: 'text-indigo-500', unit: 'kcal' }
                        ].map((nut, i) => (
                          <div key={i} className={`p-4 rounded-3xl border ${nut.cardClass}`}>
                             <p className={`text-[9px] font-black uppercase tracking-widest ${nut.labelClass} mb-1`}>{nut.label}</p>
                             <p className="text-xl font-display font-black text-slate-900">
                               {nut.value ? `${parseFloat(nut.value as any).toFixed(1)}${nut.unit || '%'}` : '-'}
                             </p>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                </div>

                {/* AI Analysis View */}
                <AnimatePresence>
                   {analysis && (
                     <motion.div 
                       initial={{ opacity: 0, y: 30 }}
                       animate={{ opacity: 1, y: 0 }}
                       className="bg-indigo-600 rounded-[40px] p-8 text-white shadow-2xl relative overflow-hidden"
                     >
                        <Sparkles className="absolute top-0 right-0 w-32 h-32 -mr-8 -mt-8 opacity-20" />
                        <div className="flex items-center gap-3 mb-6">
                           <div className="p-2 bg-white/20 rounded-xl">
                              <MessageSquare className="w-5 h-5" />
                           </div>
                           <h3 className="text-xl font-display font-black uppercase tracking-tight">AI Beslenme Analizi</h3>
                        </div>
                        <div className="space-y-4 text-indigo-100 text-sm leading-loose bg-white/10 p-6 rounded-[32px] backdrop-blur-sm border border-white/10 whitespace-pre-line font-medium">
                           {analysis}
                        </div>
                        <div className="mt-8 flex items-center justify-between">
                           <div className="flex items-center gap-2">
                              <CheckCircle2 className="w-5 h-5 text-emerald-400" />
                              <p className="text-[10px] font-bold uppercase tracking-widest text-indigo-200">PatiSağlık AI ile analiz edildi</p>
                           </div>
                           <button
                             type="button"
                             onClick={() => window.print()}
                             className="text-[10px] font-black uppercase tracking-[0.2em] border-b border-indigo-400 pb-1 hover:text-white transition-colors"
                           >
                             Raporu Kaydet
                           </button>
                        </div>
                     </motion.div>
                   )}
                </AnimatePresence>
              </motion.div>
            ) : notFound ? (
              <motion.div
                key="not-found"
                initial={{ opacity: 0, scale: 0.95 }}
                animate={{ opacity: 1, scale: 1 }}
                className="bg-white border border-slate-200 rounded-[40px] p-16 text-center space-y-4"
              >
                <div className="w-20 h-20 bg-amber-50 text-amber-500 rounded-full flex items-center justify-center mx-auto">
                  <AlertCircle className="w-10 h-10" />
                </div>
                <h3 className="text-xl font-display font-black text-slate-900">Ürün Bulunamadı</h3>
                <p className="text-sm text-slate-500 max-w-sm mx-auto">
                  Girdiğiniz barkoda ait mama kaydı açık ürün veritabanında bulunamadı. Barkod numarasını kontrol edip tekrar deneyebilirsiniz.
                </p>
              </motion.div>
            ) : (
              <motion.div 
                key="empty"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                className="h-full flex flex-col items-center justify-center py-20 text-center gap-6"
              >
                <div className="w-24 h-24 bg-slate-100 rounded-full flex items-center justify-center text-slate-300">
                   <ScanLine className="w-12 h-12" />
                </div>
                <div className="max-w-xs">
                  <h3 className="text-lg font-bold text-slate-900 mb-2">Ürün Bilgisi Bekleniyor</h3>
                  <p className="text-sm text-slate-500">Barkod tarayarak veya manuel giriş yaparak mamayı analiz etmeye başlayabilirsiniz.</p>
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </div>
    </div>
    </PremiumGate>
  );
};
