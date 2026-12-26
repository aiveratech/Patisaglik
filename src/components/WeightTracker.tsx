import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { ChevronLeft, Loader2, Weight, Calendar, TrendingUp, Sparkles, Activity, Plus, Trash2, ArrowRight, X } from 'lucide-react';
import { db } from '../lib/firebase';
import { collection, addDoc, getDocs, deleteDoc, doc, query, orderBy, onSnapshot, serverTimestamp } from 'firebase/firestore';
import { logFirestoreError, OperationType } from '../lib/firestore-errors';
import { useAuth } from '../context/AuthContext';
import { chatWithAI } from '../services/gemini';
import { Pet } from '../types';
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';

interface WeightRecord {
  id: string;
  weight: number;
  date: string;
  notes?: string;
  createdAt: any;
}

interface Props {
  onBack?: () => void;
  initialPetId?: string;
}

export const WeightTracker: React.FC<Props> = ({ onBack, initialPetId }) => {
  const [loading, setLoading] = useState(true);
  const [pets, setPets] = useState<Pet[]>([]);
  const [selectedPetId, setSelectedPetId] = useState<string | undefined>(initialPetId);
  const [weights, setWeights] = useState<WeightRecord[]>([]);
  
  // Form state
  const [newWeight, setNewWeight] = useState('');
  const [newDate, setNewDate] = useState(new Date().toISOString().split('T')[0]);
  const [newNotes, setNewNotes] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [showAddForm, setShowAddForm] = useState(false);

  // AI State
  const [aiAnalysis, setAiAnalysis] = useState('');
  const [isAiAnalyzing, setIsAiAnalyzing] = useState(false);

  const { user } = useAuth();

  // Fetch Pets
  useEffect(() => {
    if (!user?.uid) {
      setPets([]);
      setLoading(false);
      return;
    }

    const petsRef = collection(db, 'users', user.uid, 'pets');
    const unsub = onSnapshot(petsRef, (snap) => {
      const petsData = snap.docs.map(d => ({ id: d.id, ...d.data() } as Pet));
      setPets(petsData);
      if (!selectedPetId && petsData.length > 0) {
        setSelectedPetId(petsData[0].id);
      }
      setLoading(false);
    }, (error) => {
      logFirestoreError(error, OperationType.LIST, 'users/pets');
      setLoading(false);
    });

    return () => unsub();
  }, [user?.uid, selectedPetId]);

  // Fetch Weights for selected pet
  useEffect(() => {
    if (!user?.uid || !selectedPetId) return;

    const weightsRef = collection(db, 'users', user.uid, 'pets', selectedPetId, 'weights');
    const q = query(weightsRef, orderBy('date', 'asc'));

    const unsub = onSnapshot(q, (snap) => {
      const weightData = snap.docs.map(d => ({ id: d.id, ...d.data() } as WeightRecord));
      setWeights(weightData);
    }, (error) => logFirestoreError(error, OperationType.LIST, `users/pets/weights`));

    return () => unsub();
  }, [user?.uid, selectedPetId]);

  const handleAddWeight = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user?.uid || !selectedPetId || !newWeight || !newDate) return;

    setIsSubmitting(true);
    try {
      const weightsRef = collection(db, 'users', user.uid, 'pets', selectedPetId, 'weights');
      await addDoc(weightsRef, {
        weight: parseFloat(newWeight) || 0,
        date: newDate,
        notes: newNotes,
        createdAt: serverTimestamp()
      });
      setNewWeight('');
      setNewNotes('');
      setShowAddForm(false);
      setAiAnalysis('');
    } catch (error) {
      logFirestoreError(error, OperationType.CREATE, 'users/pets/weights');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleDeleteWeight = async (id: string) => {
    if (!user?.uid || !selectedPetId) return;
    if (window.confirm('Bu kaydı silmek istediğinize emin misiniz?')) {
      try {
        await deleteDoc(doc(db, 'users', user.uid, 'pets', selectedPetId, 'weights', id));
        setAiAnalysis('');
      } catch (error) {
        logFirestoreError(error, OperationType.DELETE, `users/pets/weights`);
      }
    }
  };

  const analyzeWeightTrend = async () => {
    const selectedPet = pets.find(p => p.id === selectedPetId);
    if (!selectedPet || weights.length === 0) return;

    setIsAiAnalyzing(true);
    
    try {
       const weightHistory = weights.map(w => `${w.date}: ${w.weight} kg`).join('\n');
       
       const prompt = `Sen uzman bir veteriner asistanısın. Aşağıda profili ve kilo ölçüm geçmişi verilen evcil hayvanın kilosunu ve büyüme/kilo eğilimini analiz et.
       Eğer kilosu normalden az veya fazla ise bunu belirt, eğer sağlıklı bir aralıktaysa bunu doğrula. Yanıtını Türkçe, şefkatli bir tonla, güven verici olarak ver. 
       Kısa paragraflar ve madde işaretleri kullan. Çok uzun olmasın (max 150 kelime).

       Pet Profili:
       Tür: ${selectedPet.type}
       Irk: ${selectedPet.breed}
       Yaş: ${selectedPet.ageYears} yıl, ${selectedPet.ageMonths} ay
       Cinsiyet: ${selectedPet.gender}
       Kısırlaştırılmış mı: ${selectedPet.isNeutered ? 'Evet' : 'Hayır'}
       Aktivite Seviyesi: ${selectedPet.activityLevel}

       Kilo Geçmişi:
       ${weightHistory}`;

      const response = await chatWithAI(prompt, [], undefined, undefined, 'pet_sahibi', 'weight_tracker');
      
      setAiAnalysis(response.text || 'Analiz sonucu alınamadı.');
    } catch (error) {
      console.error("AI Analysis error:", error);
      setAiAnalysis("Analiz sırasında bir hata oluştu. Lütfen bağlantınızı kontrol edip tekrar deneyin.");
    } finally {
      setIsAiAnalyzing(false);
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center py-20">
        <Loader2 className="w-10 h-10 text-indigo-400 animate-spin" />
      </div>
    );
  }

  // Format data for chart
  const chartData = weights.map(w => ({
    ...w,
    dateStr: new Date(w.date).toLocaleDateString('tr-TR', { day: 'numeric', month: 'short' })
  }));

  return (
    <div className="max-w-5xl mx-auto space-y-8 pb-10">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="flex items-center gap-4">
          {onBack && (
            <button onClick={onBack} className="p-3 bg-white hover:bg-slate-50 border border-slate-200 rounded-2xl transition-colors">
              <ChevronLeft className="w-5 h-5 text-slate-500" />
            </button>
          )}
          <div>
            <h1 className="text-3xl font-display font-black text-slate-900 tracking-tight">Kilo & Büyüme Takibi</h1>
            <p className="text-slate-500 text-sm font-medium mt-1">Dostunuzun gelişimini kaydedin ve AI ile analiz edin.</p>
          </div>
        </div>
      </div>

      {pets.length === 0 ? (
        <div className="bg-white p-12 rounded-[40px] text-center border border-slate-200 shadow-sm">
          <div className="w-20 h-20 bg-indigo-50 text-indigo-500 rounded-3xl flex items-center justify-center mx-auto mb-6">
            <Weight className="w-10 h-10" />
          </div>
          <h2 className="text-2xl font-bold text-slate-900 mb-2">Henüz Pet Bulunmuyor</h2>
          <p className="text-slate-500 max-w-sm mx-auto">Kilo takibi yapabilmek için lütfen önce "Dijital Karne & Petler" bölümünden bir pet profilı oluşturun.</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          {/* Main content - Chart & Records */}
          <div className="lg:col-span-2 space-y-6">
            {/* Control Bar */}
            <div className="bg-white p-4 rounded-3xl border border-slate-200 shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-4">
               <div>
                  <label className="text-[10px] font-bold text-slate-400 uppercase tracking-widest pl-2 mb-1 block">Pet Seçin</label>
                  <select 
                    value={selectedPetId}
                    onChange={(e) => setSelectedPetId(e.target.value)}
                    className="pl-4 pr-10 py-3 bg-slate-50 border-none rounded-2xl text-sm font-bold text-slate-700 outline-none focus:ring-2 focus:ring-indigo-500/20"
                  >
                    {pets.map(pet => (
                      <option key={pet.id} value={pet.id}>{pet.name} ({pet.type})</option>
                    ))}
                  </select>
               </div>
               <button 
                 onClick={() => setShowAddForm(true)}
                 className="flex items-center gap-2 px-6 py-3 bg-indigo-600 text-white rounded-2xl font-bold text-sm hover:bg-indigo-700 transition-all shadow-lg hover:shadow-indigo-200"
               >
                  <Plus className="w-4 h-4" /> Ölçüm Ekle
               </button>
            </div>

            {showAddForm && (
              <motion.div 
                initial={{ opacity: 0, y: -20 }}
                animate={{ opacity: 1, y: 0 }}
                className="bg-indigo-50 p-6 rounded-[32px] border border-indigo-100"
              >
                <div className="flex items-center justify-between mb-6">
                  <h3 className="font-display font-black text-indigo-900 text-lg flex items-center gap-2">
                    <Weight className="w-5 h-5 text-indigo-600" /> Yeni Kilo Girişi
                  </h3>
                  <button onClick={() => setShowAddForm(false)} className="p-2 text-indigo-400 hover:text-indigo-600 hover:bg-indigo-100 rounded-xl transition-colors">
                    <X className="w-5 h-5" />
                  </button>
                </div>
                
                <form onSubmit={handleAddWeight} className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <label className="text-[10px] font-bold text-indigo-400 uppercase tracking-widest block mb-2">Tarih</label>
                    <input 
                      type="date" 
                      required
                      value={newDate}
                      max={new Date().toISOString().split('T')[0]} // prevent future dates
                      onChange={(e) => setNewDate(e.target.value)}
                      className="w-full px-4 py-3 bg-white border border-indigo-100 rounded-xl outline-none focus:ring-2 focus:ring-indigo-500/20 font-medium text-slate-700" 
                    />
                  </div>
                  <div>
                    <label className="text-[10px] font-bold text-indigo-400 uppercase tracking-widest block mb-2">Kilo (KG)</label>
                    <input 
                      type="number" 
                      step="0.01"
                      required
                      placeholder="Örn: 4.5"
                      value={newWeight}
                      onChange={(e) => setNewWeight(e.target.value)}
                      className="w-full px-4 py-3 bg-white border border-indigo-100 rounded-xl outline-none focus:ring-2 focus:ring-indigo-500/20 font-medium text-slate-700" 
                    />
                  </div>
                  <div className="md:col-span-2">
                    <label className="text-[10px] font-bold text-indigo-400 uppercase tracking-widest block mb-2">Not (Opsiyonel)</label>
                    <input 
                      type="text" 
                      placeholder="Örn: Diyet sonrası ölçüm, mama değişikliği vb."
                      value={newNotes}
                      onChange={(e) => setNewNotes(e.target.value)}
                      className="w-full px-4 py-3 bg-white border border-indigo-100 rounded-xl outline-none focus:ring-2 focus:ring-indigo-500/20 font-medium text-slate-700" 
                    />
                  </div>
                  <div className="md:col-span-2 mt-2">
                     <button 
                       type="submit" 
                       disabled={isSubmitting}
                       className="w-full py-4 bg-indigo-600 text-white rounded-2xl font-bold flex items-center justify-center gap-2 hover:bg-indigo-700 transition-colors disabled:opacity-70 disabled:cursor-not-allowed"
                     >
                       {isSubmitting ? <Loader2 className="w-5 h-5 animate-spin" /> : 'Kaydet'}
                     </button>
                  </div>
                </form>
              </motion.div>
            )}

            {weights.length > 0 ? (
              <div className="bg-white p-6 rounded-[32px] border border-slate-200 shadow-sm">
                <div className="flex items-center gap-3 mb-6">
                   <TrendingUp className="w-5 h-5 text-indigo-600" />
                   <h3 className="font-display font-black text-slate-900 text-xl">Büyüme Grafiği</h3>
                </div>
                
                <div className="h-72 w-full mt-4">
                  <ResponsiveContainer width="100%" height="100%" minWidth={1} minHeight={1}>
                    <LineChart data={chartData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                      <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#E2E8F0" />
                      <XAxis dataKey="dateStr" axisLine={false} tickLine={false} tick={{ fontSize: 12, fill: '#64748B' }} dy={10} />
                      <YAxis axisLine={false} tickLine={false} tick={{ fontSize: 12, fill: '#64748B' }} domain={['dataMin - 1', 'dataMax + 1']} />
                      <Tooltip 
                        contentStyle={{ borderRadius: '16px', border: 'none', boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.1), 0 2px 4px -2px rgb(0 0 0 / 0.1)' }}
                        labelStyle={{ color: '#64748B', fontWeight: 'bold', marginBottom: '4px' }}
                        itemStyle={{ color: '#4F46E5', fontWeight: '900' }}
                        formatter={(value: number) => [`${value} kg`, 'Kilo']}
                      />
                      <Line 
                        type="monotone" 
                        dataKey="weight" 
                        stroke="#4F46E5" 
                        strokeWidth={4} 
                        dot={{ fill: '#4F46E5', strokeWidth: 2, r: 4, stroke: '#fff' }} 
                        activeDot={{ r: 6, stroke: '#fff', strokeWidth: 2 }} 
                      />
                    </LineChart>
                  </ResponsiveContainer>
                </div>
              </div>
            ) : (
                <div className="bg-slate-50 border-2 border-dashed border-slate-200 p-12 rounded-[32px] text-center">
                    <TrendingUp className="w-12 h-12 text-slate-300 mx-auto mb-4" />
                    <h3 className="text-lg font-bold text-slate-700 mb-1">Henüz Veri Yok</h3>
                    <p className="text-slate-500 text-sm">Grafiği görmek için kilo ölçümleri eklemeye başlayın.</p>
                </div>
            )}
            
            {/* History List */}
            {weights.length > 0 && (
              <div className="bg-white rounded-[32px] border border-slate-200 shadow-sm overflow-hidden">
                <div className="px-6 py-5 border-b border-slate-100 flex items-center justify-between bg-slate-50/50">
                   <h3 className="font-display font-black text-slate-900 text-lg flex items-center gap-2">
                     <Calendar className="w-5 h-5 text-indigo-500" /> Ölçüm Geçmişi
                   </h3>
                </div>
                <div className="divide-y divide-slate-100">
                  {[...weights].reverse().map((record) => (
                    <div key={record.id} className="p-6 flex items-center justify-between hover:bg-slate-50/50 transition-colors">
                      <div className="flex items-center gap-4">
                        <div className="w-12 h-12 bg-indigo-50 text-indigo-600 rounded-2xl flex items-center justify-center font-black shadow-inner shadow-indigo-100 italic">
                          {record.weight.toFixed(1)}
                        </div>
                        <div>
                          <p className="font-bold text-slate-900 text-sm">{new Date(record.date).toLocaleDateString('tr-TR', { day: 'numeric', month: 'long', year: 'numeric' })}</p>
                          {record.notes && <p className="text-xs text-slate-500 mt-1">{record.notes}</p>}
                        </div>
                      </div>
                      <button 
                        onClick={() => handleDeleteWeight(record.id)}
                        className="p-3 text-slate-400 hover:text-rose-500 hover:bg-rose-50 rounded-xl transition-all"
                      >
                        <Trash2 className="w-5 h-5" />
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>

          {/* Side panel: AI Insights */}
          <div className="space-y-6">
            <div className="bg-indigo-600 rounded-[32px] p-8 text-white shadow-xl shadow-indigo-200 relative overflow-hidden">
              <Sparkles className="absolute -right-4 -bottom-4 w-32 h-32 text-indigo-500/30 rotate-12" />
              <div className="relative z-10">
                <div className="inline-flex items-center gap-1.5 px-3 py-1 bg-white/20 rounded-full mb-6">
                  <div className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
                  <span className="text-[10px] font-bold uppercase tracking-widest text-emerald-50">AI Destekli</span>
                </div>
                <h3 className="text-2xl font-display font-black leading-tight mb-2">Büyüme Analizi</h3>
                <p className="text-indigo-100 text-sm leading-relaxed mb-8">
                  Dostunuzun yaşına, ırkına ve ölçümlerine göre genel kilo ve büyüme durumu yapay zeka ile değerlendirilir.
                </p>
                <button 
                  onClick={analyzeWeightTrend}
                  disabled={weights.length === 0 || isAiAnalyzing}
                  className="w-full flex justify-between items-center bg-white text-indigo-600 p-4 rounded-2xl font-bold hover:bg-slate-50 hover:shadow-lg transition-all active:scale-95 disabled:opacity-50 disabled:cursor-not-allowed group"
                >
                  <span className="flex items-center gap-2">
                    {isAiAnalyzing ? <Loader2 className="w-5 h-5 animate-spin" /> : <Activity className="w-5 h-5" />}
                    {isAiAnalyzing ? 'Analiz Ediliyor...' : 'Analiz İste'}
                  </span>
                  <ArrowRight className="w-5 h-5 text-indigo-300 group-hover:text-indigo-600 transition-colors group-hover:translate-x-1" />
                </button>
              </div>
            </div>

            <AnimatePresence mode="wait">
              {aiAnalysis && (
                <motion.div 
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  className="bg-white p-6 rounded-[32px] border border-slate-200 shadow-sm"
                >
                  <div className="flex items-center gap-2 mb-4 text-indigo-600">
                    <Sparkles className="w-5 h-5" />
                    <h4 className="font-display font-black">AI Değerlendirmesi</h4>
                  </div>
                  <div className="prose prose-sm prose-slate max-w-none text-slate-700 leading-relaxed font-medium">
                    {aiAnalysis.split('\n').map((para, i) => (
                      <p key={i} className={para.startsWith('-') || para.startsWith('*') ? 'ml-4 my-1' : 'mb-3'}>
                        {para.replace(/\*\*/g, '')}
                      </p>
                    ))}
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        </div>
      )}
    </div>
  );
};
