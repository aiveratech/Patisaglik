import React, { useState, useEffect } from 'react';
import { ChevronLeft, Loader2, FileText, Sparkles, Users, Search } from 'lucide-react';
import { chatWithAI } from '../services/gemini';
import { PremiumGate } from './PremiumGate';
import { db } from '../lib/firebase';
import { collection, query, where, getDocs } from 'firebase/firestore';
import { useAuth } from '../context/AuthContext';

interface Patient {
  id: string;
  name: string;
  type: string;
  owner: string;
}

interface Props {
  onBack?: () => void;
}

export const PrescriptionGenerator: React.FC<Props> = ({ onBack }) => {
  const { user } = useAuth();
  const [petName, setPetName] = useState('');
  const [symptoms, setSymptoms] = useState('');
  const [prescription, setPrescription] = useState('');
  const [loading, setLoading] = useState(false);
  const [patients, setPatients] = useState<Patient[]>([]);
  const [loadingPatients, setLoadingPatients] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');
  const [showPatientList, setShowPatientList] = useState(false);

  useEffect(() => {
    const fetchPatients = async () => {
      if (!user?.uid) return;
      setLoadingPatients(true);
      try {
        const q = query(
          collection(db, 'consultations'),
          where('clinicId', '==', user.uid)
        );
        const snapshot = await getDocs(q);
        const docs = snapshot.docs
          .map(d => ({ id: d.id, ...d.data() } as any))
          .sort((a, b) => (b.createdAt?.seconds || 0) - (a.createdAt?.seconds || 0));
        const uniquePatients = new Map<string, Patient>();
        docs.forEach(data => {
          if (data.petName && !uniquePatients.has(data.petName)) {
            uniquePatients.set(data.petName, {
              id: data.id,
              name: data.petName,
              type: data.petType || 'Bilinmiyor',
              owner: data.ownerName || 'Bilinmiyor'
            });
          }
        });
        setPatients(Array.from(uniquePatients.values()));
      } catch (error) {
        console.error('Error fetching patients:', error);
      } finally {
        setLoadingPatients(false);
      }
    };

    fetchPatients();
  }, [user?.uid]);

  const filteredPatients = patients.filter(p => 
    p.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
    p.owner.toLowerCase().includes(searchTerm.toLowerCase())
  );

  const selectPatient = (patient: Patient) => {
    setPetName(patient.name);
    setShowPatientList(false);
    setSearchTerm('');
  };

  const generatePrescription = async () => {
    setLoading(true);
    try {
      const prompt = `Veteriner olarak ${petName} adlı evcil hayvan için şu semptomlara göre profesyonel bir reçete taslağı hazırla: ${symptoms}. Türkçe olacak.`;
      const response = await chatWithAI(prompt, [], undefined, undefined, 'veteriner', 'prescription_generator');
      setPrescription(response.text || 'Reçete oluşturulamadı.');
    } catch (error) {
      console.error('Prescription generation error:', error);
      setPrescription('Reçete oluşturulurken bir hata oluştu. Lütfen tekrar deneyin.');
    } finally { setLoading(false); }
  };

  return (
    <PremiumGate feature="prescription">
      <div className="max-w-5xl mx-auto space-y-8 pb-10">
        <div className="flex items-center gap-4">
          <button onClick={onBack} className="p-3 bg-white border rounded-2xl"><ChevronLeft className="w-5 h-5"/></button>
          <h1 className="text-3xl font-display font-black">Reçete Oluşturucu (Veteriner)</h1>
        </div>
        
        <div className="grid lg:grid-cols-2 gap-8">
          <div className="space-y-6">
            <div className="bg-white p-8 rounded-[40px] border shadow-sm space-y-6">
              <div className="flex items-center gap-3 mb-2">
                <div className="p-2 bg-indigo-50 text-indigo-600 rounded-xl">
                  <Users className="w-5 h-5"/>
                </div>
                <h3 className="font-bold text-slate-800">Hasta Seçimi</h3>
              </div>

              <div className="relative">
                <div className="absolute inset-y-0 left-4 flex items-center pointer-events-none">
                  <Search className="w-4 h-4 text-slate-400" />
                </div>
                <input 
                  className="w-full pl-10 pr-4 py-4 rounded-2xl border bg-slate-50 focus:ring-2 focus:ring-indigo-500/20 outline-none transition-all font-medium" 
                  placeholder="Klinik hastalarında ara..." 
                  value={searchTerm}
                  onChange={e => {
                    setSearchTerm(e.target.value);
                    setShowPatientList(true);
                  }}
                  onFocus={() => setShowPatientList(true)}
                />

                {showPatientList && searchTerm && (
                  <div className="absolute z-10 w-full mt-2 bg-white border rounded-2xl shadow-xl overflow-hidden max-h-60 overflow-y-auto">
                    {loadingPatients ? (
                      <div className="p-4 flex justify-center"><Loader2 className="animate-spin text-indigo-500"/></div>
                    ) : filteredPatients.length > 0 ? (
                      filteredPatients.map(p => (
                        <button 
                          key={p.id}
                          onClick={() => selectPatient(p)}
                          className="w-full p-4 hover:bg-slate-50 text-left border-b last:border-0 flex justify-between items-center transition-colors"
                        >
                          <div>
                            <span className="font-bold text-slate-900">{p.name}</span>
                            <span className="text-xs text-slate-500 ml-2">({p.type})</span>
                          </div>
                          <span className="text-xs font-medium text-slate-400">Sahibi: {p.owner}</span>
                        </button>
                      ))
                    ) : (
                      <div className="p-4 text-center text-sm text-slate-500 italic">Sonuç bulunamadı</div>
                    )}
                  </div>
                )}
              </div>

              <div className="pt-4 border-t border-slate-100">
                <label className="text-[10px] font-bold text-slate-400 uppercase tracking-widest block mb-2 px-1">Seçili Hasta Adı</label>
                <input 
                  className="w-full px-5 py-4 rounded-2xl border bg-white focus:ring-2 focus:ring-indigo-500/20 outline-none transition-all font-bold text-slate-900" 
                  placeholder="Hasta adını buraya da yazabilirsiniz..." 
                  value={petName} 
                  onChange={e => setPetName(e.target.value)}
                />
              </div>

              <div>
                <label className="text-[10px] font-bold text-slate-400 uppercase tracking-widest block mb-2 px-1">Semptomlar ve Klinik Bulgular</label>
                <textarea 
                  className="w-full px-5 py-4 rounded-2xl border bg-white focus:ring-2 focus:ring-indigo-500/20 outline-none transition-all font-medium text-slate-700 min-h-[120px]" 
                  placeholder="Örn: İştahsızlık, hafif ateş, kusma..." 
                  value={symptoms} 
                  onChange={e => setSymptoms(e.target.value)}
                />
              </div>

              <button 
                onClick={generatePrescription} 
                disabled={!petName || !symptoms || loading}
                className="w-full bg-indigo-600 text-white p-5 rounded-2xl font-black text-sm flex items-center justify-center gap-3 hover:bg-indigo-700 transition-all shadow-xl shadow-indigo-100 disabled:opacity-50 disabled:shadow-none uppercase tracking-widest"
              >
                {loading ? <Loader2 className="animate-spin w-5 h-5"/> : <Sparkles className="w-5 h-5"/>} 
                AI Reçete Taslağı Oluştur
              </button>
            </div>
          </div>
          
          <div className="space-y-6">
            {prescription ? (
              <div className="bg-white p-10 rounded-[40px] border shadow-xl prose prose-slate max-w-none relative animate-in fade-in slide-in-from-bottom-4">
                <div className="absolute top-8 right-8">
                  <FileText className="w-8 h-8 text-indigo-100" />
                </div>
                <h3 className="text-xs font-bold text-slate-400 uppercase tracking-[0.2em] mb-8">AI REÇETE ÖNERİSİ</h3>
                <div className="whitespace-pre-wrap font-medium text-slate-800 leading-relaxed">
                  {prescription}
                </div>
                <div className="mt-10 pt-8 border-t border-slate-100 flex justify-between items-center">
                  <span className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">Taslak Olarak Oluşturuldu</span>
                  <button type="button" onClick={() => window.print()} className="text-indigo-600 font-bold text-sm hover:underline">PDF'ye Aktar</button>
                </div>
              </div>
            ) : (
              <div className="h-full min-h-[400px] bg-slate-50 border-4 border-dashed border-slate-100 rounded-[48px] flex flex-col items-center justify-center text-center p-12 text-slate-300">
                <div className="w-20 h-20 bg-white rounded-3xl flex items-center justify-center mb-6 shadow-sm">
                  <FileText className="w-10 h-10 opacity-20" />
                </div>
                <h4 className="font-bold text-slate-400 uppercase tracking-widest text-sm">Rapor Bekleniyor</h4>
                <p className="text-xs mt-2 max-w-[200px]">Hasta bilgilerini ve semptomları girerek AI destekli reçete önerisi alın.</p>
              </div>
            )}
          </div>
        </div>
      </div>
    </PremiumGate>
  );
};
