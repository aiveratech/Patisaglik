import React, { useState, useEffect } from 'react';
import { 
  Calendar, 
  Syringe, 
  Plus, 
  ChevronLeft, 
  Trash2, 
  Edit3, 
  CheckCircle2, 
  AlertCircle, 
  Clock, 
  Filter, 
  ArrowRight,
  X,
  ChevronRight,
  TrendingUp,
  Activity,
  User,
  Loader2
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { 
  db, 
  auth 
} from '../lib/firebase';
import { 
  collection, 
  addDoc, 
  getDocs, 
  deleteDoc, 
  doc, 
  updateDoc, 
  query, 
  orderBy, 
  where,
  Timestamp,
  serverTimestamp,
  onSnapshot
} from 'firebase/firestore';
import { logFirestoreError, OperationType } from '../lib/firestore-errors';
import { useAuth } from '../context/AuthContext';
import { Pet } from '../types';

interface Vaccination {
  id: string;
  petId: string;
  vaccineName: string;
  administeredDate: Timestamp;
  nextDueDate: Timestamp;
  veterinarianNote?: string;
  reminderSent: boolean;
  status: 'completed' | 'upcoming' | 'overdue';
}

interface Props {
  petId?: string;
  onBack?: () => void;
}

const VACCINE_OPTIONS = [
  'Karma Aşı (DHPP)',
  'Kuduz (Rabies)',
  'Lösemi (FeLV)',
  'Mantar Aşısı',
  'Bordetella',
  'Leptospirosis',
  'İç Parazit',
  'Dış Parazit',
  'Karma (Kedi - FVRCP)',
  'Kuduz (Kedi)',
  'Diğer'
];

export const VaccinationCalendar: React.FC<Props> = ({ petId, onBack }) => {
  const { user } = useAuth();
  const [selectedPetId, setSelectedPetId] = useState<string | undefined>(petId);
  const [pets, setPets] = useState<Pet[]>([]);
  const [vaccinations, setVaccinations] = useState<Vaccination[]>([]);
  const [loading, setLoading] = useState(true);
  const [showAddModal, setShowAddModal] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);

  // New Vaccine Form State
  const [formData, setFormData] = useState({
    vaccineName: '',
    administeredDate: new Date().toISOString().split('T')[0],
    nextDueDate: '',
    veterinarianNote: '',
    customVaccineName: ''
  });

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
      } else if (petsData.length === 0) {
        setLoading(false);
      }
    }, (error) => {
      logFirestoreError(error, OperationType.LIST, 'users/pets');
      setLoading(false);
    });

    return () => unsub();
  }, [user?.uid]);

  // Fetch Vaccinations
  useEffect(() => {
    if (!user?.uid || !selectedPetId) {
      if (!selectedPetId) setVaccinations([]);
      return;
    }

    setLoading(true);
    const vacsRef = collection(db, 'users', user.uid, 'pets', selectedPetId, 'vaccinations');
    const q = query(vacsRef, orderBy('nextDueDate', 'asc'));

    const unsub = onSnapshot(q, (snap) => {
      const vacsData = snap.docs.map(d => {
        const data = d.data();
        let status: Vaccination['status'] = 'upcoming';
        const nextDue = data.nextDueDate as Timestamp | undefined;
        const today = Timestamp.now();

        if (data.status === 'completed') {
          status = 'completed';
        } else if (nextDue?.toMillis && nextDue.toMillis() < today.toMillis()) {
          status = 'overdue';
        }

        return { 
          id: d.id, 
          ...data,
          status 
        } as Vaccination;
      });
      setVaccinations(vacsData);
      setLoading(false);
    }, (error) => {
      logFirestoreError(error, OperationType.LIST, 'users/pets/vaccinations');
      setLoading(false);
    });

    return () => unsub();
  }, [selectedPetId, user?.uid]);

  const handleAddVaccine = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!auth.currentUser || !selectedPetId) return;

    setIsSubmitting(true);
    try {
      const name = formData.vaccineName === 'Diğer' ? formData.customVaccineName : formData.vaccineName;
      
      const adminDate = new Date(formData.administeredDate);
      const dueDate = new Date(formData.nextDueDate);

      const newVac = {
        petId: selectedPetId,
        vaccineName: name,
        administeredDate: Timestamp.fromDate(adminDate),
        nextDueDate: Timestamp.fromDate(dueDate),
        veterinarianNote: formData.veterinarianNote,
        reminderSent: false,
        status: 'upcoming',
        createdAt: serverTimestamp()
      };

      await addDoc(collection(db, 'users', auth.currentUser.uid, 'pets', selectedPetId, 'vaccinations'), newVac);
      
      setShowAddModal(false);
      setFormData({
        vaccineName: '',
        administeredDate: new Date().toISOString().split('T')[0],
        nextDueDate: '',
        veterinarianNote: '',
        customVaccineName: ''
      });
    } catch (error) {
      console.error('Error adding vaccine:', error);
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleDeleteVaccine = async (vacId: string) => {
    if (!auth.currentUser || !selectedPetId || !window.confirm('Bu aşı kaydını silmek istediğinize emin misiniz?')) return;

    try {
      await deleteDoc(doc(db, 'users', auth.currentUser.uid, 'pets', selectedPetId, 'vaccinations', vacId));
    } catch (error) {
      console.error('Error deleting vaccine:', error);
    }
  };

  const selectedPet = pets.find(p => p.id === selectedPetId);

  return (
    <div className="space-y-8 animate-in fade-in duration-500">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
        <div className="flex items-center gap-4">
          {onBack && (
            <button 
              onClick={onBack}
              className="p-3 bg-white rounded-2xl border border-slate-200 text-slate-400 hover:text-slate-900 transition-colors"
            >
              <ChevronLeft className="w-5 h-5" />
            </button>
          )}
          <div>
            <h1 className="text-4xl font-display font-black text-slate-900 tracking-tight flex items-center gap-3">
              <Syringe className="w-10 h-10 text-rose-500" />
              Aşı Takvimi
            </h1>
            <p className="text-slate-500 font-medium mt-1">Dostunuzun sağlığını dijital aşı kartı ile takip edin.</p>
          </div>
        </div>

        <button 
          onClick={() => setShowAddModal(true)}
          disabled={!selectedPetId}
          className="flex items-center gap-3 px-8 py-4 bg-slate-900 text-white rounded-[24px] font-bold text-sm hover:bg-slate-800 transition-all shadow-xl shadow-slate-200 active:scale-95 disabled:opacity-50 disabled:cursor-not-allowed"
        >
          <Plus className="w-5 h-5" /> Yeni Aşı Ekle
        </button>
      </div>

      {/* Pet Selector */}
      <div className="flex flex-wrap gap-3">
        {pets.map(pet => (
          <button
            key={pet.id}
            onClick={() => setSelectedPetId(pet.id)}
            className={`flex items-center gap-3 px-6 py-3 rounded-2xl border-2 transition-all ${
              selectedPetId === pet.id 
                ? 'bg-rose-50 border-rose-500 text-rose-900' 
                : 'bg-white border-slate-100 text-slate-500 hover:border-rose-200'
            }`}
          >
            <div className={`w-8 h-8 rounded-lg flex items-center justify-center ${selectedPetId === pet.id ? 'bg-rose-500 text-white' : 'bg-slate-100 text-slate-400'}`}>
              <User className="w-4 h-4" />
            </div>
            <span className="font-bold text-sm">{pet.name}</span>
          </button>
        ))}
      </div>

      {selectedPetId ? (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          {/* Timeline View */}
          <div className="lg:col-span-2 space-y-6">
            <div className="bg-white p-8 rounded-[40px] border border-slate-200 shadow-sm relative overflow-hidden">
               <div className="flex items-center justify-between mb-8">
                  <h3 className="text-xl font-bold text-slate-900 flex items-center gap-2">
                     <TrendingUp className="w-5 h-5 text-indigo-500" />
                     Zaman Çizelgesi
                  </h3>
                  <div className="flex items-center gap-2 text-xs font-bold text-slate-400">
                     <Clock className="w-4 h-4" />
                     {vaccinations.length} Toplam İşlem
                  </div>
               </div>

               {loading ? (
                 <div className="flex flex-col items-center justify-center py-12">
                   <Loader2 className="w-8 h-8 text-rose-500 animate-spin mb-4" />
                   <p className="text-slate-400 font-bold text-xs uppercase tracking-widest">Veriler Yükleniyor...</p>
                 </div>
               ) : vaccinations.length === 0 ? (
                 <div className="text-center py-16 bg-slate-50 rounded-[32px] border border-dashed border-slate-200">
                   <Calendar className="w-12 h-12 text-slate-300 mx-auto mb-4" />
                   <h4 className="text-slate-900 font-bold mb-1">Henüz Aşı Kaydı Yok</h4>
                   <p className="text-slate-500 text-sm">İlk aşı kaydını ekleyerek takibi başlatın.</p>
                 </div>
               ) : (
                 <div className="relative space-y-8 before:absolute before:left-[19px] before:top-2 before:bottom-2 before:w-0.5 before:bg-slate-100">
                   {vaccinations.map((vac, i) => (
                     <div key={vac.id} className="relative pl-12 group">
                        <div className={`absolute left-0 top-1 w-10 h-10 rounded-full border-4 border-white shadow-sm flex items-center justify-center z-10 transition-colors ${
                          vac.status === 'overdue' ? 'bg-rose-500' :
                          vac.status === 'completed' ? 'bg-emerald-500' : 'bg-indigo-500'
                        }`}>
                           {vac.status === 'overdue' ? <AlertCircle className="w-5 h-5 text-white" /> :
                            vac.status === 'completed' ? <CheckCircle2 className="w-5 h-5 text-white" /> :
                            <Clock className="w-5 h-5 text-white" />}
                        </div>
                        
                        <div className="p-6 bg-slate-50 rounded-[28px] border border-slate-100 hover:border-rose-100 hover:bg-white hover:shadow-xl hover:shadow-rose-500/5 transition-all">
                           <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                              <div>
                                 <div className="flex items-center gap-3 mb-2">
                                    <h4 className="text-lg font-black text-slate-900">{vac.vaccineName}</h4>
                                    <span className={`px-3 py-1 rounded-full text-[10px] font-black uppercase tracking-widest ${
                                      vac.status === 'overdue' ? 'bg-rose-100 text-rose-600' :
                                      vac.status === 'completed' ? 'bg-emerald-100 text-emerald-600' :
                                      'bg-indigo-100 text-indigo-600'
                                    }`}>
                                      {vac.status === 'overdue' ? 'Gecikti' :
                                       vac.status === 'completed' ? 'Tamamlandı' : 'Yaklaşıyor'}
                                    </span>
                                 </div>
                                 <div className="flex flex-wrap gap-4 text-xs font-bold text-slate-500">
                                    <div className="flex items-center gap-1.5">
                                       <Activity className="w-3.5 h-3.5 text-slate-400" />
                                       Uygulama: {vac.administeredDate.toDate().toLocaleDateString('tr-TR')}
                                    </div>
                                    <div className="flex items-center gap-1.5">
                                       <Calendar className="w-3.5 h-3.5 text-rose-400" />
                                       Gelecek Doz: {vac.nextDueDate.toDate().toLocaleDateString('tr-TR')}
                                    </div>
                                 </div>
                              </div>
                              <div className="flex items-center gap-2">
                                 <button 
                                   onClick={() => handleDeleteVaccine(vac.id)}
                                   className="p-2.5 text-slate-400 hover:text-rose-500 hover:bg-rose-50 rounded-xl transition-all"
                                 >
                                    <Trash2 className="w-4 h-4" />
                                 </button>
                                 <button className="p-2.5 text-slate-400 hover:text-indigo-500 hover:bg-indigo-50 rounded-xl transition-all">
                                    <Edit3 className="w-4 h-4" />
                                 </button>
                              </div>
                           </div>
                           {vac.veterinarianNote && (
                              <div className="mt-4 p-4 bg-white/60 rounded-2xl text-xs text-slate-600 italic border border-slate-100">
                                 "{vac.veterinarianNote}"
                              </div>
                           )}
                        </div>
                     </div>
                   ))}
                 </div>
               )}
            </div>
          </div>

          {/* Quick Info & Tips */}
          <div className="space-y-6">
             <div className="p-8 bg-slate-900 rounded-[40px] text-white shadow-2xl relative overflow-hidden group">
                <Syringe className="absolute top-0 right-0 w-32 h-32 -mr-8 -mt-8 opacity-20 group-hover:rotate-12 transition-transform duration-500" />
                <h4 className="text-xl font-display font-black mb-4">Aşı Takibi Neden Önemli?</h4>
                <p className="text-slate-400 text-sm leading-relaxed mb-6">
                   Aşılar sadece bugünü değil, yarını da korur. Zamanında yapılmayan tekrarlar bağışıklığın düşmesine neden olabilir.
                </p>
                <div className="space-y-4">
                   <div className="flex items-start gap-3">
                      <div className="w-6 h-6 rounded-lg bg-emerald-500/20 flex items-center justify-center flex-shrink-0">
                         <CheckCircle2 className="w-4 h-4 text-emerald-400" />
                      </div>
                      <p className="text-xs font-medium text-slate-300">Karma aşı her yıl düzenli tekrarlanmalıdır.</p>
                   </div>
                   <div className="flex items-start gap-3">
                      <div className="w-6 h-6 rounded-lg bg-emerald-500/20 flex items-center justify-center flex-shrink-0">
                         <CheckCircle2 className="w-4 h-4 text-emerald-400" />
                      </div>
                      <p className="text-xs font-medium text-slate-300">Kuduz aşısı yasal bir zorunluluktur.</p>
                   </div>
                </div>
             </div>

             <div className="p-8 bg-rose-50 rounded-[40px] border border-rose-100">
                <h4 className="text-lg font-black text-rose-900 mb-4">Uzman Notu</h4>
                <div className="flex items-center gap-4 mb-6">
                   <div className="w-12 h-12 rounded-full bg-rose-200 flex items-center justify-center">
                      <User className="w-6 h-6 text-rose-600" />
                   </div>
                   <div>
                      <p className="text-sm font-bold text-rose-900">Veteriner Asistanı</p>
                      <p className="text-[10px] uppercase font-black text-rose-500 tracking-widest">AI Destekli</p>
                   </div>
                </div>
                <p className="text-xs text-rose-800 font-medium leading-relaxed italic border-l-4 border-rose-200 pl-4">
                   "Takvimdeki gecikmiş aşılar (üstte kırmızı görünenler) için en kısa sürede randevu almanız hayati önem taşır. Bağışıklık hafızası 3 ay içinde zayıflamaya başlar."
                </p>
             </div>
          </div>
        </div>
      ) : (
        <div className="text-center py-20 bg-white rounded-[40px] border border-slate-200 shadow-sm">
          <Loader2 className="w-10 h-10 text-slate-200 animate-spin mx-auto mb-4" />
          <h3 className="text-slate-400 font-bold uppercase tracking-widest">Lütfen bir evcil hayvan seçin</h3>
        </div>
      )}

      {/* Add Vaccine Modal */}
      <AnimatePresence>
        {showAddModal && (
          <div className="fixed inset-0 z-[100] flex items-center justify-center p-6 bg-slate-900/60 backdrop-blur-md">
            <motion.div 
              initial={{ opacity: 0, scale: 0.95, y: 20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 20 }}
              className="w-full max-w-xl bg-white rounded-[40px] shadow-2xl overflow-hidden"
            >
              <div className="px-8 py-6 border-b border-slate-100 flex items-center justify-between bg-slate-900 text-white">
                <div className="flex items-center gap-4">
                  <div className="p-2 bg-rose-500 rounded-xl">
                    <Syringe className="w-5 h-5 text-white" />
                  </div>
                  <h3 className="text-xl font-display font-black uppercase tracking-tight">Yeni Aşı Kaydı</h3>
                </div>
                <button onClick={() => setShowAddModal(false)} className="p-2 hover:bg-white/10 rounded-xl transition-colors">
                  <X className="w-6 h-6" />
                </button>
              </div>

              <form onSubmit={handleAddVaccine} className="p-8 space-y-6">
                <div>
                  <label className="text-[10px] font-black text-slate-400 uppercase tracking-[0.2em] block mb-2">Hangi Aşı Uygulandı?</label>
                  <select 
                    required
                    value={formData.vaccineName}
                    onChange={(e) => setFormData({...formData, vaccineName: e.target.value})}
                    className="w-full px-5 py-4 bg-slate-50 border border-slate-200 rounded-2xl font-bold text-slate-700 outline-none focus:ring-2 focus:ring-rose-500/20 focus:border-rose-500 transition-all"
                  >
                    <option value="">Aşı Seçin...</option>
                    {VACCINE_OPTIONS.map(opt => <option key={opt} value={opt}>{opt}</option>)}
                  </select>
                </div>

                {formData.vaccineName === 'Diğer' && (
                  <motion.div initial={{ opacity: 0, y: -10 }} animate={{ opacity: 1, y: 0 }}>
                    <label className="text-[10px] font-black text-slate-400 uppercase tracking-[0.2em] block mb-2">Aşı Adını Yazın</label>
                    <input 
                      required
                      type="text"
                      value={formData.customVaccineName}
                      onChange={(e) => setFormData({...formData, customVaccineName: e.target.value})}
                      placeholder="Örn: Leishmaniasis"
                      className="w-full px-5 py-4 bg-slate-50 border border-slate-200 rounded-2xl font-bold text-slate-700 outline-none focus:ring-2 focus:ring-rose-500/20 focus:border-rose-500 transition-all"
                    />
                  </motion.div>
                )}

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                   <div>
                      <label className="text-[10px] font-black text-slate-400 uppercase tracking-[0.2em] block mb-2">Uygulama Tarihi</label>
                      <input 
                        required
                        type="date"
                        value={formData.administeredDate}
                        onChange={(e) => setFormData({...formData, administeredDate: e.target.value})}
                        className="w-full px-5 py-4 bg-slate-50 border border-slate-200 rounded-2xl font-bold text-slate-700 outline-none focus:ring-2 focus:ring-rose-500/20 focus:border-rose-500 transition-all"
                      />
                   </div>
                   <div>
                      <label className="text-[10px] font-black text-slate-400 uppercase tracking-[0.2em] block mb-2">Hatırlatıcı (Sıradaki)</label>
                      <input 
                        required
                        type="date"
                        value={formData.nextDueDate}
                        onChange={(e) => setFormData({...formData, nextDueDate: e.target.value})}
                        className="w-full px-5 py-4 bg-slate-50 border border-slate-200 rounded-2xl font-bold text-slate-700 outline-none focus:ring-2 focus:ring-rose-500/20 focus:border-rose-500 transition-all"
                      />
                   </div>
                </div>

                <div>
                  <label className="text-[10px] font-black text-slate-400 uppercase tracking-[0.2em] block mb-2">Veteriner Notu (Opsiyonel)</label>
                  <textarea 
                    rows={3}
                    value={formData.veterinarianNote}
                    onChange={(e) => setFormData({...formData, veterinarianNote: e.target.value})}
                    placeholder="Doz bilgisi, reaksiyon notu vb..."
                    className="w-full px-5 py-4 bg-slate-50 border border-slate-200 rounded-2xl font-bold text-slate-700 outline-none focus:ring-2 focus:ring-rose-500/20 focus:border-rose-500 transition-all resize-none"
                  />
                </div>

                <div className="pt-4">
                  <button 
                    type="submit"
                    disabled={isSubmitting}
                    className="w-full py-5 bg-slate-900 text-white rounded-[24px] font-black uppercase tracking-widest text-sm hover:bg-slate-800 transition-all shadow-xl shadow-slate-200 flex items-center justify-center gap-3 disabled:opacity-50"
                  >
                    {isSubmitting ? <Loader2 className="w-5 h-5 animate-spin" /> : <CheckCircle2 className="w-5 h-5" />}
                    Kayıt Et
                  </button>
                </div>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
};
