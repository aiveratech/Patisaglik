import React, { useState, useEffect } from 'react';
import { ChevronLeft, Loader2, FileText, Plus, Sparkles, X } from 'lucide-react';
import { db } from '../lib/firebase';
import { collection, addDoc, query, onSnapshot, serverTimestamp, where } from 'firebase/firestore';
import { chatWithAI } from '../services/gemini';
import { useAuth } from '../context/AuthContext';

interface Note {
  id: string;
  petId: string;
  content: string;
  createdAt: any;
}

interface Props {
  petId: string;
  petName: string;
  onBack?: () => void;
}

export const PatientNotes: React.FC<Props> = ({ petId, petName, onBack }) => {
  const [notes, setNotes] = useState<Note[]>([]);
  const [loading, setLoading] = useState(true);
  const [content, setContent] = useState('');
  const [summary, setSummary] = useState<string | null>(null);
  const [summarizing, setSummarizing] = useState(false);
  const { user } = useAuth();

  useEffect(() => {
    if (!user?.uid) {
      setNotes([]);
      setLoading(false);
      return;
    }
    setLoading(true);
    const unsub = onSnapshot(
      query(collection(db, 'patient_notes'), where('userId', '==', user.uid), where('petId', '==', petId)),
      (snap) => {
        const items = snap.docs
          .map(d => ({ id: d.id, ...d.data() } as Note))
          .sort((a, b) => (b.createdAt?.seconds ?? 0) - (a.createdAt?.seconds ?? 0));
        setNotes(items);
        setLoading(false);
      },
      (error) => {
        console.error('Firestore Error (patient_notes):', error.message);
        setLoading(false);
      }
    );
    return () => unsub();
  }, [user?.uid, petId]);

  const addNote = async () => {
    if (!content || !user) return;
    try {
      await addDoc(collection(db, 'patient_notes'), {
        content,
        petId,
        createdAt: serverTimestamp(),
        userId: user.uid
      });
      setContent('');
    } catch (error) {
      console.error('Error adding patient note:', error);
    }
  };

  const summarizeNotes = async () => {
    if (notes.length === 0) return;
    setSummarizing(true);
    try {
      const notesContent = notes.map(n => n.content).join('\n---\n');
      const prompt = `Aşağıda bir hastanın (Pet Adı: ${petName}) klinik notları bulunmaktadır. Lütfen bu notları profesyonel bir veteriner hekim diliyle özetle. Önemli semptomları, konulan tanıları (eğer varsa), uygulanan tedavileri ve dikkat edilmesi gereken noktaları maddeler halinde çıkar.\n\nNOTLAR:\n${notesContent}`;
      
      const result = await chatWithAI(prompt, [], undefined, undefined, 'veteriner', 'patient_notes');
      setSummary(result.text);
    } catch (error) {
      console.error('Error summarizing notes:', error);
    } finally {
      setSummarizing(false);
    }
  };

  if (loading) return <div className="flex items-center justify-center py-20"><Loader2 className="w-10 h-10 text-indigo-400 animate-spin"/></div>;

  return (
    <div className="max-w-5xl mx-auto space-y-8 pb-10">
      <div className="flex items-center justify-between gap-4">
        <div className="flex items-center gap-4">
          <button onClick={onBack} className="p-3 bg-white border rounded-2xl hover:bg-slate-50 transition-colors"><ChevronLeft className="w-5 h-5"/></button>
          <h1 className="text-3xl font-display font-black">Hasta Notları: {petName}</h1>
        </div>
        {notes.length > 0 && (
          <button 
            onClick={summarizeNotes} 
            disabled={summarizing}
            className="flex items-center gap-2 px-6 py-3 bg-gradient-to-r from-indigo-600 to-violet-600 text-white rounded-2xl font-bold hover:shadow-lg hover:shadow-indigo-100 transition-all active:scale-95 disabled:opacity-50"
          >
            {summarizing ? <Loader2 className="w-5 h-5 animate-spin" /> : <Sparkles className="w-5 h-5" />}
            AI ile Notları Özetle
          </button>
        )}
      </div>
      
      {summary && (
        <div className="bg-gradient-to-br from-indigo-50/50 to-violet-50/50 p-8 rounded-[40px] border border-indigo-100 relative animate-in fade-in slide-in-from-top-4">
          <button onClick={() => setSummary(null)} className="absolute top-6 right-6 p-2 hover:bg-white/50 rounded-xl transition-colors">
            <X className="w-5 h-5 text-indigo-400" />
          </button>
          <div className="flex items-center gap-3 mb-6">
            <div className="p-2 bg-white rounded-xl shadow-sm">
              <Sparkles className="w-5 h-5 text-indigo-600" />
            </div>
            <h3 className="font-display font-black text-slate-800">AI Klinik Özet</h3>
          </div>
          <div className="prose prose-slate max-w-none prose-sm font-medium text-slate-700 leading-relaxed whitespace-pre-wrap">
            {summary}
          </div>
        </div>
      )}

      <div className="bg-white p-8 rounded-[40px] border shadow-sm space-y-6">
        <div className="flex items-center gap-3 mb-2">
          <div className="p-2 bg-slate-50 text-slate-400 rounded-xl">
            <FileText className="w-5 h-5"/>
          </div>
          <h3 className="font-bold text-slate-800">Yeni Klinik Not</h3>
        </div>
        <textarea 
          className="w-full p-5 rounded-2xl border bg-slate-50 focus:ring-2 focus:ring-indigo-500/20 outline-none transition-all font-medium min-h-[120px]" 
          placeholder="Muayene bulguları, tedavi planı veya gözlemleri ekleyin..." 
          value={content} 
          onChange={e => setContent(e.target.value)} 
        />
        <div className="flex justify-end">
          <button onClick={addNote} className="bg-indigo-600 text-white px-8 py-4 rounded-xl font-bold flex items-center gap-2 hover:bg-indigo-700 transition-all shadow-lg shadow-indigo-100 active:scale-95">
            <Plus className="w-5 h-5"/> Notu Kaydet
          </button>
        </div>
      </div>
      
      <div className="space-y-4">
        <div className="flex items-center gap-2 px-2 text-[10px] font-bold text-slate-400 uppercase tracking-[0.2em]">
          Tüm Kayıtlar ({notes.length})
        </div>
        {notes.length === 0 ? (
          <div className="py-20 text-center bg-slate-50 border border-dashed rounded-[40px]">
            <FileText className="w-12 h-12 text-slate-200 mx-auto mb-4" />
            <p className="text-slate-400 font-medium">Henüz bir not eklenmemiş.</p>
          </div>
        ) : (
          notes.map(n => (
            <div key={n.id} className="bg-white p-8 rounded-[40px] border hover:shadow-md transition-shadow group">
              <div className="flex justify-between items-start mb-4">
                <div className="text-[10px] font-bold text-indigo-400 bg-indigo-50 px-3 py-1 rounded-full uppercase tracking-widest">
                  {n.createdAt?.seconds ? new Date(n.createdAt.seconds * 1000).toLocaleDateString('tr-TR', { day: 'numeric', month: 'long', year: 'numeric', hour: '2-digit', minute: '2-digit' }) : 'Az önce'}
                </div>
              </div>
              <div className="text-slate-700 leading-relaxed font-medium">
                {n.content}
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
};
