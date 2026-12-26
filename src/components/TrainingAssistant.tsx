import React, { useState, useEffect } from 'react';
import { motion } from 'motion/react';
import { ChevronLeft, Loader2, BookOpen, Brain, Sparkles, Target } from 'lucide-react';
import { db } from '../lib/firebase';
import { collection, addDoc, query, orderBy, onSnapshot, serverTimestamp } from 'firebase/firestore';
import { logFirestoreError, OperationType } from '../lib/firestore-errors';
import { useAuth } from '../context/AuthContext';
import { chatWithAI } from '../services/gemini';

interface TrainingTip {
  id: string;
  topic: string;
  tip: string;
  createdAt: any;
}

interface Props {
  onBack?: () => void;
}

export const TrainingAssistant: React.FC<Props> = ({ onBack }) => {
  const [topic, setTopic] = useState('');
  const [tips, setTips] = useState<TrainingTip[]>([]);
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const { user } = useAuth();

  useEffect(() => {
    if (!user?.uid) {
      setTips([]);
      return;
    }
    const unsub = onSnapshot(
      query(collection(db, 'users', user.uid, 'training_tips'), orderBy('createdAt', 'desc')),
      (snap) => {
        setTips(snap.docs.map(d => ({ id: d.id, ...d.data() } as TrainingTip)));
      },
      (error) => logFirestoreError(error, OperationType.LIST, 'users/training_tips')
    );
    return () => unsub();
  }, [user?.uid]);

  const generateTip = async () => {
    if (!topic || !user?.uid) return;
    setLoading(true);
    setErrorMsg(null);
    try {
      const response = await chatWithAI(`Evcil hayvan eğitimi konusunda "${topic}" konusu için kısa, etkili ve Türkçe bir eğitim ipucu ver.`, [], undefined, undefined, 'pet_sahibi', 'training_assistant');
      const tipText = response.text || 'İpucu alınamadı.';
      await addDoc(collection(db, 'users', user.uid, 'training_tips'), {
        topic, tip: tipText, createdAt: serverTimestamp()
      });
      setTopic('');
    } catch (error) {
      console.error('Training tip error:', error);
      setErrorMsg('Eğitim ipucu oluşturulurken bir hata oluştu. Lütfen tekrar deneyin.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="max-w-5xl mx-auto space-y-8 pb-10">
      <div className="flex items-center gap-4">
        <button onClick={onBack} className="p-3 bg-white border rounded-2xl"><ChevronLeft className="w-5 h-5"/></button>
        <h1 className="text-3xl font-display font-black">Eğitim İpuçları Asistanı</h1>
      </div>

      {errorMsg && (
        <div className="p-4 bg-rose-50 border border-rose-200 text-rose-700 rounded-2xl text-xs font-bold">
          {errorMsg}
        </div>
      )}

      <div className="bg-white p-6 rounded-[32px] border shadow-sm">
        <input className="w-full p-4 rounded-xl border mb-4" placeholder="Hangi konuda eğitim istiyorsun? (örn: tuvalet eğitimi, otur komutu)" value={topic} onChange={e => setTopic(e.target.value)} />
        <button onClick={generateTip} disabled={loading || !topic} className="w-full p-4 bg-indigo-600 text-white rounded-2xl font-bold flex justify-center gap-2">
            {loading ? <Loader2 className="animate-spin"/> : <Sparkles/>} İpucu Oluştur
        </button>
      </div>

      <div className="space-y-4">
        {tips.map(t => (
            <div key={t.id} className="bg-white p-6 rounded-3xl border shadow-sm">
                <h3 className="font-bold text-indigo-600 mb-1">{t.topic}</h3>
                <p className="text-slate-700">{t.tip}</p>
            </div>
        ))}
      </div>
    </div>
  );
};
