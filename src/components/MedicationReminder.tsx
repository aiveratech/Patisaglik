import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { ChevronLeft, Loader2, Pill, Calendar, Clock, Plus, Trash2, Sparkles, Activity, ArrowRight, X } from 'lucide-react';
import { db } from '../lib/firebase';
import { collection, addDoc, deleteDoc, doc, query, orderBy, onSnapshot, serverTimestamp } from 'firebase/firestore';
import { logFirestoreError, OperationType } from '../lib/firestore-errors';
import { useAuth } from '../context/AuthContext';
import { chatWithAI } from '../services/gemini';
import { usePremium } from '../hooks/usePremium';
import { Pet } from '../types';

interface Medication {
  id: string;
  name: string;
  dosage: string;
  frequency: string;
  startDate: string;
  endDate: string;
  notes?: string;
  createdAt: any;
}

interface Props {
  onBack?: () => void;
  initialPetId?: string;
}

export const MedicationReminder: React.FC<Props> = ({ onBack, initialPetId }) => {
  const [loading, setLoading] = useState(true);
  const [pets, setPets] = useState<Pet[]>([]);
  const [selectedPetId, setSelectedPetId] = useState<string | undefined>(initialPetId);
  const [medications, setMedications] = useState<Medication[]>([]);
  
  const [name, setName] = useState('');
  const [dosage, setDosage] = useState('');
  const [frequency, setFrequency] = useState('');
  const [startDate, setStartDate] = useState(new Date().toISOString().split('T')[0]);
  const [endDate, setEndDate] = useState('');
  const [notes, setNotes] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [showAddForm, setShowAddForm] = useState(false);

  const [aiTip, setAiTip] = useState('');
  const [isAiLoading, setIsAiLoading] = useState(false);

  const { user } = useAuth();

  useEffect(() => {
    if (!user?.uid) {
      setPets([]);
      setLoading(false);
      return;
    }
    const unsub = onSnapshot(
      collection(db, 'users', user.uid, 'pets'),
      (snap) => {
        const data = snap.docs.map(d => ({ id: d.id, ...d.data() } as Pet));
        setPets(data);
        if (!selectedPetId && data.length > 0) setSelectedPetId(data[0].id);
        setLoading(false);
      },
      (error) => {
        logFirestoreError(error, OperationType.LIST, 'users/pets');
        setLoading(false);
      }
    );
    return () => unsub();
  }, [user?.uid]);

  useEffect(() => {
    if (!user?.uid || !selectedPetId) return;
    const unsub = onSnapshot(
      query(collection(db, 'users', user.uid, 'pets', selectedPetId, 'medications'), orderBy('startDate', 'asc')),
      (snap) => {
        setMedications(snap.docs.map(d => ({ id: d.id, ...d.data() } as Medication)));
      },
      (error) => logFirestoreError(error, OperationType.LIST, `users/pets/${selectedPetId}/medications`)
    );
    return () => unsub();
  }, [user?.uid, selectedPetId]);

  const handleAddMedication = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user?.uid || !selectedPetId) return;

    setIsSubmitting(true);
    try {
      await addDoc(collection(db, 'users', user.uid, 'pets', selectedPetId, 'medications'), {
        name, dosage, frequency, startDate, endDate, notes, createdAt: serverTimestamp()
      });
      setName(''); setDosage(''); setFrequency(''); setNotes('');
      setShowAddForm(false);
    } catch (error) {
      logFirestoreError(error, OperationType.CREATE, `users/pets/${selectedPetId}/medications`);
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleDelete = async (id: string) => {
    if (!user?.uid || !selectedPetId || !window.confirm('Bu ilacı silmek istediğinize emin misiniz?')) return;
    try {
      await deleteDoc(doc(db, 'users', user.uid, 'pets', selectedPetId, 'medications', id));
    } catch (error) {
      logFirestoreError(error, OperationType.DELETE, `users/pets/${selectedPetId}/medications`);
    }
  };

  const getAiTip = async () => {
    if (medications.length === 0) return;
    setIsAiLoading(true);
    try {
      const prompt = `Veteriner asistanı olarak evcil hayvan ilacı kullanımı hakkında kısa, güven verici, Türkçe bir ipucu ver. 
      Örnek ilaçlar: ${medications.map(m => m.name).join(', ')}. Hap yutturma ipuçları veya genel ilaç saklama bilgisi verebilirsin. (Maks 100 kelime)`;
      const response = await chatWithAI(prompt, [], undefined, undefined, 'pet_sahibi', 'medication_reminder');
      setAiTip(response.text || 'İpucu alınamadı.');
    } catch (e) {
      setAiTip('İpucu alınamadı.');
    } finally { setIsAiLoading(false); }
  };

  if (loading) return (
    <div className="flex items-center justify-center py-20"><Loader2 className="w-10 h-10 text-indigo-400 animate-spin" /></div>
  );

  return (
    <div className="max-w-5xl mx-auto space-y-8 pb-10">
      <div className="flex items-center gap-4">
        {onBack && (
          <button onClick={onBack} className="p-3 bg-white hover:bg-slate-50 border border-slate-200 rounded-2xl"><ChevronLeft className="w-5 h-5" /></button>
        )}
        <div>
          <h1 className="text-3xl font-display font-black text-slate-900">İlaç & Doz Hatırlatıcı</h1>
          <p className="text-slate-500 font-medium">Tedavi süreçlerini takip edin.</p>
        </div>
      </div>

      {pets.length === 0 ? (
        <div className="bg-white p-12 rounded-[40px] text-center border">Pet yok.</div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          <div className="lg:col-span-2 space-y-6">
            <div className="bg-white p-4 rounded-3xl border flex justify-between items-center">
              <select value={selectedPetId} onChange={(e) => setSelectedPetId(e.target.value)} className="bg-slate-50 p-3 rounded-2xl text-sm font-bold">
                {pets.map(p => <option key={p.id} value={p.id}>{p.name}</option>)}
              </select>
              <button onClick={() => setShowAddForm(!showAddForm)} className="bg-indigo-600 text-white px-6 py-3 rounded-2xl font-bold flex gap-2"><Plus className="w-5 h-5"/> Ekle</button>
            </div>

            {showAddForm && (
              <form onSubmit={handleAddMedication} className="bg-indigo-50 p-6 rounded-[32px] grid grid-cols-2 gap-4">
                <input placeholder="İlaç Adı" className="p-4 rounded-xl" value={name} onChange={e => setName(e.target.value)} required />
                <input placeholder="Doz" className="p-4 rounded-xl" value={dosage} onChange={e => setDosage(e.target.value)} required />
                <input placeholder="Sıklık (örn: 2x1)" className="p-4 rounded-xl col-span-2" value={frequency} onChange={e => setFrequency(e.target.value)} required />
                <input type="date" className="p-4 rounded-xl" value={startDate} onChange={e => setStartDate(e.target.value)} required />
                <input type="date" className="p-4 rounded-xl" value={endDate} onChange={e => setEndDate(e.target.value)} />
                <button type="submit" className="col-span-2 bg-indigo-600 text-white p-4 rounded-xl font-bold">Kaydet</button>
              </form>
            )}

            <div className="space-y-4">
              {medications.map(m => (
                <div key={m.id} className="bg-white p-6 rounded-3xl border flex items-center justify-between">
                  <div>
                    <h3 className="font-bold">{m.name}</h3>
                    <p className="text-sm text-slate-500">{m.dosage} - {m.frequency}</p>
                  </div>
                  <button onClick={() => handleDelete(m.id)} className="text-rose-500"><Trash2 className="w-5 h-5"/></button>
                </div>
              ))}
            </div>
          </div>

          <div className="space-y-6">
            <div className="bg-indigo-600 rounded-[32px] p-8 text-white">
              <h3 className="text-xl font-black mb-4">AI İlaç İpucu</h3>
              <button onClick={getAiTip} disabled={isAiLoading || medications.length === 0} className="w-full bg-white text-indigo-600 p-4 rounded-2xl font-bold flex justify-center gap-2">
                {isAiLoading ? <Loader2 className="animate-spin" /> : 'İpucu Al'}
              </button>
              {aiTip && <p className="mt-4 text-indigo-100 text-sm">{aiTip}</p>}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
