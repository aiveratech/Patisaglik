import React, { useState, useEffect } from 'react';
import { ChevronLeft, Loader2, Activity, Plus, Trash2 } from 'lucide-react';
import { db } from '../lib/firebase';
import { collection, addDoc, query, orderBy, onSnapshot, serverTimestamp, deleteDoc, doc } from 'firebase/firestore';
import { logFirestoreError, OperationType } from '../lib/firestore-errors';
import { useAuth } from '../context/AuthContext';

interface Activity {
  id: string;
  activity: string;
  duration: number;
  date: string;
  createdAt: any;
}

interface Props {
  onBack?: () => void;
}

export const ActivityTracker: React.FC<Props> = ({ onBack }) => {
  const [activities, setActivities] = useState<Activity[]>([]);
  const [loading, setLoading] = useState(true);
  const [activity, setActivity] = useState('');
  const [duration, setDuration] = useState(0);
  const { user } = useAuth();

  useEffect(() => {
    if (!user?.uid) {
      setActivities([]);
      setLoading(false);
      return;
    }
    const unsub = onSnapshot(
        query(collection(db, 'users', user.uid, 'activities'), orderBy('date', 'desc')),
        (snap) => {
            setActivities(snap.docs.map(d => ({id: d.id, ...d.data()} as Activity)));
            setLoading(false);
        },
        (error) => {
          logFirestoreError(error, OperationType.LIST, 'users/activities');
          setLoading(false);
        }
    );
    return () => unsub();
  }, [user?.uid]);

  const addActivity = async () => {
    if (!activity || duration <= 0 || !user?.uid) return;
    try {
        await addDoc(collection(db, 'users', user.uid, 'activities'), { activity, duration, date: new Date().toISOString().split('T')[0], createdAt: serverTimestamp() });
        setActivity(''); setDuration(0);
    } catch (error) {
        logFirestoreError(error, OperationType.CREATE, 'users/activities');
    }
  };

  const deleteActivity = async (id: string) => {
    if (!user?.uid) return;
    try {
        await deleteDoc(doc(db, 'users', user.uid, 'activities', id));
    } catch (error) {
        logFirestoreError(error, OperationType.DELETE, 'users/activities');
    }
  };

  if (loading) return <div className="flex items-center justify-center py-20"><Loader2 className="w-10 h-10 text-indigo-400 animate-spin"/></div>;

  return (
      <div className="max-w-5xl mx-auto space-y-8 pb-10">
        <div className="flex items-center gap-4">
            <button onClick={onBack} className="p-3 bg-white border rounded-2xl"><ChevronLeft className="w-5 h-5"/></button>
            <h1 className="text-3xl font-display font-black">Aktivite & Egzersiz Takibi</h1>
        </div>
        <div className="bg-white p-6 rounded-[32px] border grid grid-cols-2 gap-4">
            <input className="p-4 rounded-xl border col-span-2" placeholder="Aktivite (örn: Yürüyüş)" value={activity} onChange={e => setActivity(e.target.value)} />
            <input className="p-4 rounded-xl border" type="number" placeholder="Süre (dk)" value={duration} onChange={e => setDuration(Number(e.target.value))} />
            <button onClick={addActivity} className="bg-indigo-600 text-white p-4 rounded-xl font-bold flex gap-2 justify-center"><Plus/> Ekle</button>
        </div>
        <div className="space-y-4">
            {activities.map(item => (
                <div key={item.id} className="bg-white p-6 rounded-3xl border flex justify-between items-center">
                    <div><h3 className="font-bold">{item.activity}</h3> <p className="text-sm text-slate-500">Süre: {item.duration} dk</p></div>
                    <button onClick={() => deleteActivity(item.id)} className="text-rose-500"><Trash2 className="w-5 h-5"/></button>
                </div>
            ))}
        </div>
      </div>
  );
};
