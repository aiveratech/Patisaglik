import React, { useState, useEffect } from 'react';
import { 
  Calendar, 
  Clock, 
  CheckCircle2, 
  AlertCircle, 
  ChevronLeft, 
  ChevronRight, 
  User, 
  Stethoscope, 
  MessageSquare,
  Loader2,
  X,
  Plus
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { db } from '../lib/firebase';
import { 
  collection, 
  addDoc, 
  getDocs, 
  query, 
  where, 
  Timestamp, 
  serverTimestamp,
  doc,
  getDoc
} from 'firebase/firestore';
import { useAuth } from '../context/AuthContext';
import { Pet } from '../types';

interface Props {
  clinicId?: string;
  clinicName?: string;
  onBack?: () => void;
  onSuccess?: () => void;
}

const TIME_SLOTS = [
  '09:00-10:00', '10:00-11:00', '11:00-12:00', 
  '13:00-14:00', '14:00-15:00', '15:00-16:00', 
  '16:00-17:00', '17:00-18:00', '18:00-19:00'
];

export const AppointmentBooking: React.FC<Props> = ({ clinicId, clinicName, onBack, onSuccess }) => {
  const { user } = useAuth();
  const [pets, setPets] = useState<Pet[]>([]);
  const [clinics, setClinics] = useState<any[]>([]);
  const [selectedClinicId, setSelectedClinicId] = useState(clinicId);
  const [selectedPetId, setSelectedPetId] = useState('');
  const [selectedDate, setSelectedDate] = useState(new Date().toISOString().split('T')[0]);
  const [selectedSlot, setSelectedSlot] = useState('');
  const [reason, setReason] = useState('');
  const [loading, setLoading] = useState(true);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [bookedSlots, setBookedSlots] = useState<string[]>([]);
  const [showSuccess, setShowSuccess] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  // Fetch Pets
  useEffect(() => {
    const fetchData = async () => {
      if (!user?.uid) {
        setLoading(false);
        return;
      }
      
      try {
        // Fetch Pets
        const petsSnap = await getDocs(collection(db, 'users', user.uid, 'pets'));
        setPets(petsSnap.docs.map(d => ({ id: d.id, ...d.data() } as Pet)));
        
        // Fetch Clinics if not provided
        if (!clinicId) {
          const clinicsSnap = await getDocs(query(collection(db, 'users'), where('role', '==', 'veteriner')));
          setClinics(clinicsSnap.docs.map(d => ({ id: d.id, ...d.data() })));
        }
      } catch (err) {
        console.error(err);
      } finally {
        setLoading(false);
      }
    };
    fetchData();
  }, [clinicId, user?.uid]);

  // Check current user's own booked slots (keeps other patients' appointments private)
  useEffect(() => {
    const checkAvailability = async () => {
      if (!user?.uid || !selectedClinicId || !selectedDate) {
        setBookedSlots([]);
        return;
      }
      
      try {
        const q = query(
          collection(db, 'appointments'),
          where('petOwnerId', '==', user.uid)
        );
        const snap = await getDocs(q);
        const slots = snap.docs
          .map(d => d.data())
          .filter(data => {
            if (data.clinicId !== selectedClinicId) return false;
            if (!['pending', 'confirmed'].includes(data.status)) return false;
            const reqDate = data.requestedDate?.toDate?.();
            if (!reqDate) return false;
            return reqDate.toISOString().split('T')[0] === selectedDate;
          })
          .map(data => data.requestedTimeSlot);
        setBookedSlots(slots);
      } catch (err) {
        console.error('Randevu müsaitlik kontrolü başarısız:', err);
        setBookedSlots([]);
      }
    };
    checkAvailability();
  }, [selectedClinicId, selectedDate, user?.uid]);

  const handleBooking = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user?.uid || !selectedClinicId || !selectedPetId || !selectedSlot) return;

    setIsSubmitting(true);
    setErrorMsg(null);
    try {
      const pet = pets.find(p => p.id === selectedPetId);
      const clinic = clinicId ? { clinicName, name: clinicName } : clinics.find(c => c.id === selectedClinicId);
      const userSnap = await getDoc(doc(db, 'users', user.uid));
      const userData = userSnap.data();
      const ownerName = userData?.displayName || userData?.name || user.displayName || 'Anonim';

      const apptData = {
        petOwnerId: user.uid,
        ownerName,
        clinicId: selectedClinicId,
        clinicName: clinic?.clinicName || clinic?.name || clinic?.displayName || 'Bilinmeyen Klinik',
        petId: selectedPetId,
        petName: pet?.name || 'Bilinmiyor',
        petType: pet?.type || 'Bilinmiyor',
        requestedDate: Timestamp.fromDate(new Date(selectedDate)),
        requestedTimeSlot: selectedSlot,
        reason: reason.slice(0, 300),
        status: 'pending',
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp()
      };

      await addDoc(collection(db, 'appointments'), apptData);
      setShowSuccess(true);
      setTimeout(() => {
        if (onSuccess) onSuccess();
      }, 3000);
    } catch (err) {
      console.error(err);
      setErrorMsg('Randevu alınırken bir hata oluştu. Lütfen tekrar deneyin.');
    } finally {
      setIsSubmitting(false);
    }
  };

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center py-20">
        <Loader2 className="w-10 h-10 text-rose-500 animate-spin mb-4" />
        <p className="text-slate-400 font-bold text-xs uppercase tracking-[0.2em]">Veriler Çekiliyor...</p>
      </div>
    );
  }

  return (
    <div className="max-w-4xl mx-auto p-4 pb-20">
      <AnimatePresence>
        {showSuccess ? (
          <motion.div 
            initial={{ opacity: 0, scale: 0.9 }}
            animate={{ opacity: 1, scale: 1 }}
            className="fixed inset-0 z-[200] flex items-center justify-center p-6 bg-slate-900/40 backdrop-blur-md"
          >
            <div className="bg-white rounded-[40px] p-12 text-center shadow-2xl relative overflow-hidden">
               {/* Confetti simulation (CSS) */}
               <div className="absolute inset-0 pointer-events-none">
                  {[...Array(20)].map((_, i) => (
                    <motion.div
                      key={i}
                      initial={{ y: -20, x: Math.random() * 400 - 200, rotate: 0 }}
                      animate={{ y: 600, rotate: 360 }}
                      transition={{ duration: 2.5, delay: Math.random(), repeat: Infinity }}
                      className={`absolute w-3 h-3 rounded-sm ${['bg-rose-400', 'bg-indigo-400', 'bg-amber-400', 'bg-emerald-400'][i % 4]}`}
                    />
                  ))}
               </div>
               
               <div className="w-20 h-20 bg-emerald-100 text-emerald-600 rounded-full flex items-center justify-center mx-auto mb-6">
                  <CheckCircle2 className="w-10 h-10" />
               </div>
               <h2 className="text-3xl font-display font-black text-slate-900 mb-4">Randevu Talebiniz Alındı!</h2>
               <p className="text-slate-500 font-medium mb-8">Klinik onayladığında size bildirim göndereceğiz.</p>
               <button 
                 onClick={onSuccess}
                 className="px-12 py-4 bg-slate-900 text-white rounded-2xl font-bold hover:bg-slate-800 transition-all shadow-xl shadow-slate-200"
               >
                 Tamam
               </button>
            </div>
          </motion.div>
        ) : null}
      </AnimatePresence>

      <div className="flex items-center gap-4 mb-8">
        <button 
          onClick={onBack}
          className="p-3 bg-white rounded-2xl border border-slate-200 text-slate-400 hover:text-slate-900 transition-colors"
        >
          <ChevronLeft className="w-5 h-5" />
        </button>
        <div>
          <h1 className="text-3xl font-display font-black text-slate-900 tracking-tight flex items-center gap-3">
             <Calendar className="w-8 h-8 text-rose-500" />
             Randevu Al
          </h1>
          <p className="text-slate-500 font-medium text-sm">Uzman veteriner hekiminizden randevu oluşturun.</p>
        </div>
      </div>

      {errorMsg && (
        <div className="mb-6 p-4 bg-rose-50 border border-rose-200 text-rose-700 rounded-2xl text-xs font-bold flex items-center justify-between gap-3">
          <span>{errorMsg}</span>
          <button type="button" onClick={() => setErrorMsg(null)} className="text-rose-500 hover:text-rose-700"><X className="w-4 h-4" /></button>
        </div>
      )}

      <form onSubmit={handleBooking} className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        {/* Left Col: Selections */}
        <div className="lg:col-span-12 space-y-8">
          <div className="bg-white p-8 rounded-[40px] border border-slate-200 shadow-sm space-y-10">
            
            {/* 1. Clinic Selection (if not provided) */}
            {!clinicId && (
              <section>
                <label className="text-[10px] font-black text-slate-400 uppercase tracking-[0.2em] mb-4 block">1. Klinik Seçin</label>
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
                  {clinics.map(c => (
                    <button
                      key={c.id}
                      type="button"
                      onClick={() => setSelectedClinicId(c.id)}
                      className={`p-4 rounded-2xl border-2 text-left transition-all hover:shadow-md ${
                        selectedClinicId === c.id 
                          ? 'bg-rose-50 border-rose-500' 
                          : 'bg-white border-slate-100 hover:border-rose-200'
                      }`}
                    >
                      <Stethoscope className={`w-5 h-5 mb-2 ${selectedClinicId === c.id ? 'text-rose-600' : 'text-slate-400'}`} />
                      <p className={`font-bold text-sm ${selectedClinicId === c.id ? 'text-rose-900' : 'text-slate-700'}`}>{c.clinicName || c.displayName || c.name || 'İsimsiz Klinik'}</p>
                      <p className="text-[10px] text-slate-500 uppercase font-black tracking-widest mt-1">{c.clinicType || 'Genel Veteriner'}</p>
                    </button>
                  ))}
                </div>
              </section>
            )}

            {/* 2. Pet Selection */}
            <section>
              <label className="text-[10px] font-black text-slate-400 uppercase tracking-[0.2em] mb-4 block">2. Evcil Hayvan Seçin</label>
              <div className="flex flex-wrap gap-3">
                {pets.length === 0 ? (
                  <p className="text-xs font-bold text-slate-400 bg-slate-50 p-4 rounded-2xl w-full border border-dashed border-slate-200">Henüz bir evcil hayvan kaydı oluşturmamışsınız.</p>
                ) : (
                  pets.map(pet => (
                    <button
                      key={pet.id}
                      type="button"
                      onClick={() => setSelectedPetId(pet.id)}
                      className={`flex items-center gap-3 px-6 py-3 rounded-2xl border-2 transition-all ${
                        selectedPetId === pet.id 
                          ? 'bg-indigo-50 border-indigo-500 text-indigo-900' 
                          : 'bg-white border-slate-100 text-slate-500 hover:border-indigo-200'
                      }`}
                    >
                      <User className={`w-4 h-4 ${selectedPetId === pet.id ? 'text-indigo-600' : 'text-slate-400'}`} />
                      <span className="font-bold text-sm">{pet.name}</span>
                    </button>
                  ))
                )}
              </div>
            </section>

            {/* 3. Date & Time */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
              <section>
                <label className="text-[10px] font-black text-slate-400 uppercase tracking-[0.2em] mb-4 block">3. Tarih</label>
                <input 
                  type="date"
                  required
                  min={new Date().toISOString().split('T')[0]}
                  max={new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString().split('T')[0]}
                  value={selectedDate}
                  onChange={(e) => setSelectedDate(e.target.value)}
                  className="w-full px-5 py-4 bg-slate-50 border border-slate-200 rounded-2xl font-bold text-slate-700 outline-none focus:ring-2 focus:ring-rose-500/20 focus:border-rose-500 transition-all"
                />
              </section>

              <section>
                <label className="text-[10px] font-black text-slate-400 uppercase tracking-[0.2em] mb-4 block">4. Saat</label>
                <div className="grid grid-cols-2 gap-2">
                  {TIME_SLOTS.map(slot => {
                    const isBooked = bookedSlots.includes(slot);
                    return (
                      <button
                        key={slot}
                        type="button"
                        disabled={isBooked}
                        onClick={() => setSelectedSlot(slot)}
                        className={`py-3 px-4 rounded-xl border-2 text-[10px] font-black uppercase tracking-widest transition-all ${
                          isBooked ? 'bg-slate-100 border-slate-100 text-slate-300 cursor-not-allowed' :
                          selectedSlot === slot 
                            ? 'bg-rose-500 border-rose-500 text-white shadow-lg shadow-rose-200' 
                            : 'bg-white border-slate-100 text-slate-500 hover:border-rose-200'
                        }`}
                      >
                        {slot}
                      </button>
                    );
                  })}
                </div>
              </section>
            </div>

            {/* 4. Reason */}
            <section>
              <label className="text-[10px] font-black text-slate-400 uppercase tracking-[0.2em] mb-4 block">5. Randevu Nedeni (Opsiyonel)</label>
              <div className="relative">
                <MessageSquare className="absolute left-5 top-5 w-5 h-5 text-slate-400" />
                <textarea 
                  value={reason}
                  onChange={(e) => setReason(e.target.value)}
                  placeholder="Kısaca randevu nedeninizi belirtin (Muayene, aşı, kontrol vb.)"
                  className="w-full pl-14 pr-5 py-5 bg-slate-50 border border-slate-200 rounded-[28px] font-bold text-slate-700 outline-none focus:ring-2 focus:ring-rose-500/20 focus:border-rose-500 transition-all resize-none h-32"
                />
              </div>
            </section>

            <button 
              type="submit"
              disabled={isSubmitting || !selectedClinicId || !selectedPetId || !selectedSlot}
              className="w-full py-5 bg-slate-900 text-white rounded-[24px] font-black uppercase tracking-widest text-sm hover:bg-slate-800 transition-all shadow-xl shadow-slate-200 active:scale-95 disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-3"
            >
              {isSubmitting ? <Loader2 className="w-5 h-5 animate-spin" /> : <CheckCircle2 className="w-5 h-5 text-emerald-400" />}
              Randevu Talebi Gönder
            </button>
          </div>
        </div>
      </form>
    </div>
  );
};
