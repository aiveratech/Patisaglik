import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { ChevronLeft, Loader2, DollarSign, Calendar, Plus, Trash2, CreditCard } from 'lucide-react';
import { db } from '../lib/firebase';
import { collection, addDoc, deleteDoc, doc, query, orderBy, onSnapshot, serverTimestamp } from 'firebase/firestore';
import { logFirestoreError, OperationType } from '../lib/firestore-errors';
import { useAuth } from '../context/AuthContext';
import { PremiumGate } from './PremiumGate';
import { Pet } from '../types';

interface Expense {
  id: string;
  category: string;
  amount: number;
  date: string;
  notes?: string;
  createdAt: any;
}

interface Props {
  onBack?: () => void;
  initialPetId?: string;
}

export const ExpenseTracker: React.FC<Props> = ({ onBack, initialPetId }) => {
  const [loading, setLoading] = useState(true);
  const [pets, setPets] = useState<Pet[]>([]);
  const [selectedPetId, setSelectedPetId] = useState<string | undefined>(initialPetId);
  const [expenses, setExpenses] = useState<Expense[]>([]);
  
  const [category, setCategory] = useState('');
  const [amount, setAmount] = useState('');
  const [date, setDate] = useState(new Date().toISOString().split('T')[0]);
  const [notes, setNotes] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [showAddForm, setShowAddForm] = useState(false);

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
      query(collection(db, 'users', user.uid, 'pets', selectedPetId, 'expenses'), orderBy('date', 'desc')),
      (snap) => {
        setExpenses(snap.docs.map(d => ({ id: d.id, ...d.data() } as Expense)));
      },
      (error) => logFirestoreError(error, OperationType.LIST, `users/pets/${selectedPetId}/expenses`)
    );
    return () => unsub();
  }, [user?.uid, selectedPetId]);

  const handleAddExpense = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user?.uid || !selectedPetId) return;
    setIsSubmitting(true);
    try {
      await addDoc(collection(db, 'users', user.uid, 'pets', selectedPetId, 'expenses'), {
        category, amount: parseFloat(amount) || 0, date, notes, createdAt: serverTimestamp()
      });
      setCategory(''); setAmount(''); setNotes('');
      setShowAddForm(false);
    } catch (error) {
      logFirestoreError(error, OperationType.CREATE, `users/pets/${selectedPetId}/expenses`);
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleDelete = async (id: string) => {
    if (!user?.uid || !selectedPetId || !window.confirm('Bu harcamayı silmek istediğinize emin misiniz?')) return;
    try {
      await deleteDoc(doc(db, 'users', user.uid, 'pets', selectedPetId, 'expenses', id));
    } catch (error) {
      logFirestoreError(error, OperationType.DELETE, `users/pets/${selectedPetId}/expenses`);
    }
  };

  if (loading) return (
    <div className="flex items-center justify-center py-20"><Loader2 className="w-10 h-10 text-indigo-400 animate-spin" /></div>
  );

  const total = expenses.reduce((sum, e) => sum + e.amount, 0);

  return (
    <PremiumGate feature="export">
      <div className="max-w-5xl mx-auto space-y-8 pb-10">
        <div className="flex items-center gap-4">
          {onBack && (
            <button onClick={onBack} className="p-3 bg-white hover:bg-slate-50 border border-slate-200 rounded-2xl"><ChevronLeft className="w-5 h-5" /></button>
          )}
          <div>
            <h1 className="text-3xl font-display font-black text-slate-900">Sigorta & Masraf Takibi</h1>
            <p className="text-slate-500 font-medium">Petinizin tüm giderlerini yönetin.</p>
          </div>
        </div>

        <div className="bg-white p-6 rounded-[32px] border shadow-sm">
          <p className="text-sm font-bold text-slate-500">Toplam Harcama</p>
          <h2 className="text-4xl font-black text-slate-900 tracking-tight">{total.toLocaleString('tr-TR', { style: 'currency', currency: 'TRY' })}</h2>
        </div>

        {pets.length === 0 ? (
          <div className="bg-white p-12 rounded-[40px] text-center border">Pet bulunmuyor.</div>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
            <div className="lg:col-span-2 space-y-6">
              <div className="bg-white p-4 rounded-3xl border flex justify-between items-center">
                <select value={selectedPetId} onChange={(e) => setSelectedPetId(e.target.value)} className="bg-slate-50 p-3 rounded-2xl text-sm font-bold">
                  {pets.map(p => <option key={p.id} value={p.id}>{p.name}</option>)}
                </select>
                <button onClick={() => setShowAddForm(!showAddForm)} className="bg-indigo-600 text-white px-6 py-3 rounded-2xl font-bold flex gap-2"><Plus className="w-5 h-5"/> Gider Ekle</button>
              </div>

              {showAddForm && (
                <form onSubmit={handleAddExpense} className="bg-indigo-50 p-6 rounded-[32px] grid grid-cols-2 gap-4">
                  <input placeholder="Kategori (örn: Klinik, Mama)" className="p-4 rounded-xl" value={category} onChange={e => setCategory(e.target.value)} required />
                  <input type="number" placeholder="Tutar (TL)" className="p-4 rounded-xl" value={amount} onChange={e => setAmount(e.target.value)} required />
                  <input type="date" className="p-4 rounded-xl" value={date} onChange={e => setDate(e.target.value)} required />
                  <input placeholder="Not" className="p-4 rounded-xl col-span-2" value={notes} onChange={e => setNotes(e.target.value)} />
                  <button type="submit" disabled={isSubmitting} className="col-span-2 bg-indigo-600 text-white p-4 rounded-xl font-bold">{isSubmitting ? 'Kaydediliyor...' : 'Kaydet'}</button>
                </form>
              )}

              <div className="space-y-4">
                {expenses.map(e => (
                  <div key={e.id} className="bg-white p-6 rounded-3xl border flex items-center justify-between">
                    <div>
                      <h3 className="font-bold">{e.category}</h3>
                      <p className="text-sm text-slate-500">{new Date(e.date).toLocaleDateString('tr-TR')} - {e.amount} TL</p>
                    </div>
                    <button onClick={() => handleDelete(e.id)} className="text-rose-500"><Trash2 className="w-5 h-5"/></button>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}
      </div>
    </PremiumGate>
  );
};
