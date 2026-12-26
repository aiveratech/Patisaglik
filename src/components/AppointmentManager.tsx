import React, { useState, useEffect } from 'react';
import { 
  Calendar, 
  Clock, 
  CheckCircle2, 
  XCircle, 
  ChevronRight, 
  User, 
  MessageSquare,
  Loader2,
  Filter,
  Search,
  MoreVertical,
  Check,
  X,
  AlertCircle
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { db } from '../lib/firebase';
import { 
  collection, 
  query, 
  where, 
  onSnapshot, 
  doc, 
  updateDoc, 
  serverTimestamp,
  Timestamp 
} from 'firebase/firestore';
import { logFirestoreError, OperationType } from '../lib/firestore-errors';
import { useAuth } from '../context/AuthContext';

interface Appointment {
  id: string;
  petOwnerId: string;
  ownerName: string;
  clinicId: string;
  clinicName: string;
  petId: string;
  petName: string;
  petType: string;
  requestedDate: Timestamp;
  requestedTimeSlot: string;
  reason: string;
  status: 'pending' | 'confirmed' | 'rejected' | 'completed';
  vetNote?: string;
  createdAt: Timestamp;
}

export const AppointmentManager: React.FC = () => {
  const { user } = useAuth();
  const [appointments, setAppointments] = useState<Appointment[]>([]);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState<'pending' | 'confirmed' | 'all'>('pending');
  const [selectedAppt, setSelectedAppt] = useState<Appointment | null>(null);
  const [modalAction, setModalAction] = useState<'approve' | 'reject' | null>(null);
  const [vetNote, setVetNote] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  useEffect(() => {
    if (!user?.uid) {
      setAppointments([]);
      setLoading(false);
      return;
    }

    const q = query(
      collection(db, 'appointments'),
      where('clinicId', '==', user.uid)
    );

    const unsub = onSnapshot(q, (snapshot) => {
      const rows = snapshot.docs.map(d => ({ id: d.id, ...d.data() } as Appointment));
      rows.sort((a, b) => (b.createdAt?.seconds || 0) - (a.createdAt?.seconds || 0));
      setAppointments(rows);
      setLoading(false);
    }, (error) => {
      logFirestoreError(error, OperationType.LIST, 'appointments');
      setLoading(false);
    });

    return () => unsub();
  }, [user?.uid]);

  const handleStatusUpdate = async (apptId: string, status: 'confirmed' | 'rejected' | 'completed') => {
    setIsSubmitting(true);
    setErrorMsg(null);
    try {
      const payload: Record<string, any> = {
        status,
        updatedAt: serverTimestamp()
      };
      if (status !== 'completed') {
        payload.vetNote = vetNote;
      }
      await updateDoc(doc(db, 'appointments', apptId), payload);
      setModalAction(null);
      setSelectedAppt(null);
      setVetNote('');
    } catch (err) {
      console.error(err);
      setErrorMsg('İşlem sırasında bir hata oluştu. Lütfen tekrar deneyin.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const filteredAppts = appointments.filter(appt => {
    if (activeTab === 'pending') return appt.status === 'pending';
    if (activeTab === 'confirmed') return appt.status === 'confirmed';
    return true;
  });

  const statusLabels: Record<Appointment['status'], string> = {
    pending: 'Bekliyor',
    confirmed: 'Onaylı',
    completed: 'Tamamlandı',
    rejected: 'Reddedildi'
  };

  return (
    <div className="space-y-6">
      {errorMsg && (
        <div className="p-4 bg-rose-50 border border-rose-200 text-rose-700 rounded-2xl text-xs font-bold flex items-center justify-between gap-3">
          <span>{errorMsg}</span>
          <button type="button" onClick={() => setErrorMsg(null)} className="text-rose-500 hover:text-rose-700"><X className="w-4 h-4" /></button>
        </div>
      )}
      {/* Tabs */}
      <div className="flex bg-slate-100 p-1.5 rounded-[24px] w-fit">
        {[
          { id: 'pending', label: 'Bekleyenler' },
          { id: 'confirmed', label: 'Onaylılar' },
          { id: 'all', label: 'Tümü' }
        ].map(tab => (
          <button
            key={tab.id}
            onClick={() => setActiveTab(tab.id as any)}
            className={`px-6 py-2.5 rounded-2xl text-xs font-black uppercase tracking-widest transition-all ${
              activeTab === tab.id 
                ? 'bg-white text-slate-900 shadow-sm' 
                : 'text-slate-500 hover:text-slate-700'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {loading ? (
        <div className="py-20 flex flex-col items-center">
          <Loader2 className="w-8 h-8 text-rose-500 animate-spin mb-4" />
          <p className="text-slate-400 font-bold text-xs uppercase tracking-widest">Yükleniyor...</p>
        </div>
      ) : filteredAppts.length === 0 ? (
        <div className="p-20 bg-white rounded-[40px] border border-dashed border-slate-200 text-center">
          <Calendar className="w-12 h-12 text-slate-200 mx-auto mb-4" />
          <p className="text-slate-400 font-bold text-sm">Gösterilecek randevu bulunmamaktadır.</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          <AnimatePresence>
            {filteredAppts.map((appt) => (
              <motion.div
                key={appt.id}
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, scale: 0.95 }}
                className="bg-white p-6 rounded-[32px] border border-slate-200 shadow-sm hover:shadow-xl transition-all group flex flex-col"
              >
                <div className="flex items-start justify-between mb-4">
                  <div className={`p-3 rounded-2xl ${
                    appt.status === 'confirmed' ? 'bg-emerald-50 text-emerald-600' :
                    appt.status === 'pending' ? 'bg-amber-50 text-amber-600' :
                    'bg-slate-100 text-slate-500'
                  }`}>
                    <Calendar className="w-5 h-5" />
                  </div>
                  <span className={`px-3 py-1 rounded-full text-[9px] font-black uppercase tracking-widest ${
                    appt.status === 'confirmed' ? 'bg-emerald-100 text-emerald-600' :
                    appt.status === 'pending' ? 'bg-amber-100 text-amber-600' :
                    'bg-slate-100 text-slate-500'
                  }`}>
                    {statusLabels[appt.status] || appt.status}
                  </span>
                </div>

                <div className="space-y-4 flex-1">
                  <div>
                    <h4 className="text-lg font-black text-slate-900">{appt.petName}</h4>
                    <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">{appt.petType} | {appt.ownerName}</p>
                  </div>

                  <div className="grid grid-cols-2 gap-3">
                     <div className="bg-slate-50 p-3 rounded-2xl border border-slate-100">
                        <p className="text-[8px] font-black text-slate-400 uppercase tracking-widest mb-1">Tarih</p>
                        <p className="text-xs font-bold text-slate-700">{appt.requestedDate?.toDate?.()?.toLocaleDateString('tr-TR') || '-'}</p>
                     </div>
                     <div className="bg-slate-50 p-3 rounded-2xl border border-slate-100">
                        <p className="text-[8px] font-black text-slate-400 uppercase tracking-widest mb-1">Saat</p>
                        <p className="text-xs font-bold text-slate-700">{appt.requestedTimeSlot}</p>
                     </div>
                  </div>

                  {appt.reason && (
                    <div className="p-4 bg-slate-50 rounded-2xl text-[11px] font-medium text-slate-600 line-clamp-2">
                       "{appt.reason}"
                    </div>
                  )}
                </div>

                {appt.status === 'pending' && (
                  <div className="flex gap-2 mt-6">
                    <button 
                      onClick={() => { setSelectedAppt(appt); setModalAction('approve'); }}
                      className="flex-1 py-3 bg-emerald-600 text-white rounded-xl font-bold text-xs hover:bg-emerald-700 transition-all active:scale-95 flex items-center justify-center gap-2"
                    >
                      <Check className="w-4 h-4" /> Onayla
                    </button>
                    <button 
                      onClick={() => { setSelectedAppt(appt); setModalAction('reject'); }}
                      className="p-3 bg-white text-rose-500 border border-rose-100 rounded-xl hover:bg-rose-50 transition-all active:scale-95"
                    >
                      <X className="w-4 h-4" />
                    </button>
                  </div>
                )}

                {appt.status === 'confirmed' && (
                  <button
                    type="button"
                    disabled={isSubmitting}
                    onClick={() => handleStatusUpdate(appt.id, 'completed')}
                    className="w-full mt-6 py-3 bg-slate-900 text-white rounded-xl font-bold text-xs hover:bg-slate-800 transition-all flex items-center justify-center gap-2 disabled:opacity-50"
                  >
                    <CheckCircle2 className="w-4 h-4 text-emerald-400" /> Tamamla
                  </button>
                )}
              </motion.div>
            ))}
          </AnimatePresence>
        </div>
      )}

      {/* Action Modal */}
      <AnimatePresence>
        {modalAction && selectedAppt && (
          <div className="fixed inset-0 z-[200] flex items-center justify-center p-6 bg-slate-900/60 backdrop-blur-md">
            <motion.div 
              initial={{ opacity: 0, scale: 0.95, y: 20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 20 }}
              className="w-full max-w-lg bg-white rounded-[40px] shadow-2xl overflow-hidden"
            >
              <div className={`px-8 py-6 flex items-center justify-between text-white ${modalAction === 'approve' ? 'bg-emerald-600' : 'bg-rose-600'}`}>
                <div className="flex items-center gap-4">
                  {modalAction === 'approve' ? <CheckCircle2 className="w-6 h-6" /> : <AlertCircle className="w-6 h-6" />}
                  <h3 className="text-xl font-display font-black uppercase tracking-tight">
                    {modalAction === 'approve' ? 'Randevuyu Onayla' : 'Randevuyu Reddet'}
                  </h3>
                </div>
                <button onClick={() => setModalAction(null)} className="p-2 hover:bg-white/10 rounded-xl transition-colors">
                  <X className="w-6 h-6" />
                </button>
              </div>

              <div className="p-8 space-y-6">
                <div className="p-6 bg-slate-50 rounded-[32px] border border-slate-100">
                  <h4 className="font-bold text-slate-900">{selectedAppt.petName} <span className="text-xs text-slate-400">({selectedAppt.ownerName})</span></h4>
                  <p className="text-xs text-slate-500 font-bold tracking-widest mt-1">
                    {selectedAppt.requestedDate?.toDate?.()?.toLocaleDateString('tr-TR') || '-'} @ {selectedAppt.requestedTimeSlot}
                  </p>
                </div>

                <div>
                   <label className="text-[10px] font-black text-slate-400 uppercase tracking-[0.2em] mb-2 block">
                     {modalAction === 'approve' ? 'Hasta Sahibine Not (Opsiyonel)' : 'Red Nedeni (Zorunlu)'}
                   </label>
                   <textarea
                     required={modalAction === 'reject'}
                     value={vetNote}
                     onChange={(e) => setVetNote(e.target.value)}
                     placeholder={modalAction === 'approve' ? 'Kafese koyarak gelin, aç gelmesi önerilir vb.' : 'Klinik o saatte kapalı, hekim izinde vb.'}
                     className="w-full px-5 py-4 bg-slate-50 border border-slate-200 rounded-2xl font-bold text-slate-700 outline-none focus:ring-2 focus:ring-slate-500/20 focus:border-slate-500 transition-all resize-none h-32"
                   />
                </div>

                <div className="flex gap-3">
                   <button 
                     onClick={() => setModalAction(null)}
                     className="flex-1 py-4 bg-slate-100 text-slate-500 rounded-2xl font-bold text-sm hover:bg-slate-200 transition-all"
                   >
                     Vazgeç
                   </button>
                   <button 
                     onClick={() => handleStatusUpdate(selectedAppt.id, modalAction === 'approve' ? 'confirmed' : 'rejected')}
                     disabled={isSubmitting || (modalAction === 'reject' && !vetNote)}
                     className={`flex-[2] py-4 text-white rounded-2xl font-bold text-sm transition-all shadow-xl disabled:opacity-50 ${
                       modalAction === 'approve' ? 'bg-emerald-600 shadow-emerald-100 hover:bg-emerald-700' : 'bg-rose-600 shadow-rose-100 hover:bg-rose-700'
                     }`}
                   >
                     {isSubmitting ? <Loader2 className="w-5 h-5 animate-spin mx-auto" /> : (modalAction === 'approve' ? 'Onaylamayı Tamamla' : 'Reddetmeyi Tamamla')}
                   </button>
                </div>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
};
