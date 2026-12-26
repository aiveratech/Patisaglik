import React, { useState, useEffect } from 'react';
import { ChevronLeft, Loader2, Scissors, Plus, Trash2 } from 'lucide-react';
import { db } from '../lib/firebase';
import { collection, addDoc, query, orderBy, onSnapshot, serverTimestamp, deleteDoc, doc } from 'firebase/firestore';
import { logFirestoreError, OperationType } from '../lib/firestore-errors';
import { useAuth } from '../context/AuthContext';

interface History {
  id: string;
  service: string;
  date: string;
  notes?: string;
  createdAt: any;
}

interface Props {
  onBack?: () => void;
}

export const GroomingHistory: React.FC<Props> = ({ onBack }) => {
  const [history, setHistory] = useState<History[]>([]);
  const [loading, setLoading] = useState(true);
  const [service, setService] = useState('');
  const [date, setDate] = useState(new Date().toISOString().split('T')[0]);
  const { user } = useAuth();

  useEffect(() => {
    if (!user?.uid) {
      setHistory([]);
      setLoading(false);
      return;
    }
    const unsub = onSnapshot(
        query(collection(db, 'users', user.uid, 'grooming_history'), orderBy('date', 'desc')),
        (snap) => {
            setHistory(snap.docs.map(d => ({id: d.id, ...d.data()} as History)));
            setLoading(false);
        },
        (error) => {
          logFirestoreError(error, OperationType.LIST, 'users/grooming_history');
          setLoading(false);
        }
    );
    return () => unsub();
  }, [user?.uid]);

  const addHistory = async () => {
    if (!service || !user?.uid) return;
    try {
        await addDoc(collection(db, 'users', user.uid, 'grooming_history'), { service, date, createdAt: serverTimestamp() });
        setService('');
    } catch (error) {
        logFirestoreError(error, OperationType.CREATE, 'users/grooming_history');
    }
  };

  const deleteHistory = async (id: string) => {
      if (!user?.uid) return;
      try {
        await deleteDoc(doc(db, 'users', user.uid, 'grooming_history', id));
      } catch (error) {
        logFirestoreError(error, OperationType.DELETE, 'users/grooming_history');
      }
  };

  if (loading) return <div className="flex items-center justify-center py-20"><Loader2 className="w-10 h-10 text-indigo-400 animate-spin"/></div>;

  return (
      <div className="max-w-5xl mx-auto space-y-8 pb-10">
        <div className="flex items-center gap-4">
            <button onClick={onBack} className="p-3 bg-white border rounded-2xl"><ChevronLeft className="w-5 h-5"/></button>
            <h1 className="text-3xl font-display font-black">Bakım Geçmişi (Kuaför)</h1>
        </div>
        <div className="bg-white p-6 rounded-[32px] border grid gap-4">
            <input className="p-4 rounded-xl border" placeholder="Hizmet (örn: Tıraş, Yıkama)" value={service} onChange={e => setService(e.target.value)} />
            <input className="p-4 rounded-xl border" type="date" value={date} onChange={e => setDate(e.target.value)} />
            <button onClick={addHistory} className="bg-indigo-600 text-white p-4 rounded-xl font-bold flex gap-2 justify-center"><Plus/> Kaydet</button>
        </div>
        <div className="space-y-4">
            {history.map(item => (
                <div key={item.id} className="bg-white p-6 rounded-3xl border flex justify-between items-center">
                    <div><h3 className="font-bold">{item.service}</h3> <p className="text-sm text-slate-500">{new Date(item.date).toLocaleDateString('tr-TR')}</p></div>
                    <button onClick={() => deleteHistory(item.id)} className="text-rose-500"><Trash2 className="w-5 h-5"/></button>
                </div>
            ))}
        </div>
      </div>
  );
};
