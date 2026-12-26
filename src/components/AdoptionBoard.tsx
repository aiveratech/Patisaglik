import React, { useState, useEffect, useMemo } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { ChevronLeft, Loader2, Heart, Plus, Users, MapPin, X, Info } from 'lucide-react';
import { db } from '../lib/firebase';
import { collection, addDoc, query, orderBy, onSnapshot, serverTimestamp } from 'firebase/firestore';
import { logFirestoreError, OperationType } from '../lib/firestore-errors';
import { useAuth } from '../context/AuthContext';
import { TURKEY_CITIES, DISTRICTS_BY_CITY } from '../lib/geography';

interface AdoptionPost {
  id: string;
  petName: string;
  description: string;
  city: string;
  district: string;
  createdAt: any;
}

interface Props {
  onBack?: () => void;
}

export const AdoptionBoard: React.FC<Props> = ({ onBack }) => {
  const [posts, setPosts] = useState<AdoptionPost[]>([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [petName, setPetName] = useState('');
  const [description, setDescription] = useState('');
  const [selectedCity, setSelectedCity] = useState('İstanbul');
  const [selectedDistrict, setSelectedDistrict] = useState('Beşiktaş');
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const { user } = useAuth();

  const districts = useMemo(() => DISTRICTS_BY_CITY[selectedCity] || ["Merkez"], [selectedCity]);

  useEffect(() => {
    if (!districts.includes(selectedDistrict)) {
      setSelectedDistrict(districts[0]);
    }
  }, [districts]);

  useEffect(() => {
    if (!user?.uid) {
      setPosts([]);
      setLoading(false);
      return;
    }
    const unsub = onSnapshot(
        query(collection(db, 'adoption_posts'), orderBy('createdAt', 'desc')),
        (snap) => {
            setPosts(snap.docs.map(d => ({id: d.id, ...d.data()} as AdoptionPost)));
            setLoading(false);
        },
        (error) => {
          logFirestoreError(error, OperationType.LIST, 'adoption_posts');
          setLoading(false);
        }
    );
    return () => unsub();
  }, [user?.uid]);

  const addPost = async () => {
    if (!petName || !description || !user?.uid) return;
    setErrorMsg(null);
    try {
        await addDoc(collection(db, 'adoption_posts'), { 
          petName, 
          description, 
          city: selectedCity, 
          district: selectedDistrict, 
          createdAt: serverTimestamp(), 
          userId: user.uid 
        });
        setPetName(''); setDescription('');
        setShowForm(false);
    } catch (error) {
        logFirestoreError(error, OperationType.CREATE, 'adoption_posts');
        setErrorMsg('İlan yayınlanırken bir hata oluştu. Lütfen tekrar deneyin.');
    }
  };

  if (loading) return <div className="flex items-center justify-center py-20"><Loader2 className="w-10 h-10 text-indigo-400 animate-spin"/></div>;

  return (
      <div className="max-w-5xl mx-auto space-y-8 pb-32 animate-in fade-in slide-in-from-bottom-4">
        <div className="flex items-center justify-between">
            <div className="flex items-center gap-4">
                <button onClick={onBack} className="p-4 bg-white border border-slate-200 rounded-[24px] hover:bg-slate-50 transition-all shadow-sm"><ChevronLeft className="w-5 h-5"/></button>
                <div>
                  <h1 className="text-4xl font-display font-black text-slate-900 tracking-tight">Sahiplendirme İlanları</h1>
                  <p className="text-slate-500 font-medium">Onlara ömürlük bir yuva kazandıralım.</p>
                </div>
            </div>
            <button 
              onClick={() => setShowForm(!showForm)} 
              className="px-8 py-5 bg-rose-600 text-white rounded-[24px] font-black text-xs uppercase tracking-widest flex items-center gap-3 hover:bg-rose-700 transition-all shadow-xl shadow-rose-100 hover:-translate-y-1 active:translate-y-0"
            >
              {showForm ? <X className="w-5 h-5"/> : <Heart className="w-5 h-5"/>}
              {showForm ? 'Kapat' : 'İlan Ver'}
            </button>
        </div>

        {errorMsg && (
          <div className="p-4 bg-rose-50 border border-rose-200 text-rose-700 rounded-2xl text-xs font-bold flex items-center justify-between gap-3">
            <span>{errorMsg}</span>
            <button type="button" onClick={() => setErrorMsg(null)}><X className="w-4 h-4" /></button>
          </div>
        )}

        <AnimatePresence>
          {showForm && (
            <motion.div
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: 'auto' }}
              exit={{ opacity: 0, height: 0 }}
              className="overflow-hidden"
            >
              <div className="bg-white p-8 md:p-10 rounded-[48px] border border-slate-200 shadow-2xl shadow-indigo-500/5 space-y-8">
                <div className="grid md:grid-cols-2 gap-8">
                  <div className="space-y-6">
                    <div>
                      <label className="block text-[10px] font-black text-slate-400 uppercase tracking-widest mb-3 ml-4">Pet Adı</label>
                      <input 
                        className="w-full p-4.5 rounded-[24px] border border-slate-200 bg-slate-50/50 focus:bg-white focus:ring-4 focus:ring-indigo-500/10 outline-none transition-all font-bold" 
                        placeholder="Örn: Pamuk" 
                        value={petName} 
                        onChange={e => setPetName(e.target.value)} 
                      />
                    </div>
                    <div>
                      <label className="block text-[10px] font-black text-slate-400 uppercase tracking-widest mb-3 ml-4">Hikayesi / Açıklama</label>
                      <textarea 
                        className="w-full p-6 rounded-[24px] border border-slate-200 bg-slate-50/50 focus:bg-white focus:ring-4 focus:ring-indigo-500/10 outline-none transition-all font-medium h-32" 
                        placeholder="Karakteri, aşıları, kısırlaştırma durumu vb." 
                        value={description} 
                        onChange={e => setDescription(e.target.value)} 
                      />
                    </div>
                  </div>
                  
                  <div className="space-y-6 flex flex-col">
                    <div className="grid grid-cols-2 gap-4">
                      <div>
                        <label className="block text-[10px] font-black text-slate-400 uppercase tracking-widest mb-3 ml-4">Şehir</label>
                        <select 
                          value={selectedCity} 
                          onChange={e => setSelectedCity(e.target.value)} 
                          className="w-full p-4.5 rounded-[24px] border border-slate-200 bg-slate-50/50 focus:bg-white focus:ring-4 focus:ring-indigo-500/10 outline-none transition-all font-bold text-slate-700 appearance-none cursor-pointer"
                        >
                          {TURKEY_CITIES.map(c => <option key={c} value={c}>{c}</option>)}
                        </select>
                      </div>
                      <div>
                        <label className="block text-[10px] font-black text-slate-400 uppercase tracking-widest mb-3 ml-4">İlçe</label>
                        <select 
                          value={selectedDistrict} 
                          onChange={e => setSelectedDistrict(e.target.value)} 
                          className="w-full p-4.5 rounded-[24px] border border-slate-200 bg-slate-50/50 focus:bg-white focus:ring-4 focus:ring-indigo-500/10 outline-none transition-all font-bold text-slate-700 appearance-none cursor-pointer"
                        >
                          {districts.map(d => <option key={d} value={d}>{d}</option>)}
                        </select>
                      </div>
                    </div>
                    <div className="mt-auto bg-slate-50 p-6 rounded-[32px] border border-slate-100 flex gap-4 items-center">
                      <div className="p-3 bg-white rounded-2xl shadow-sm text-indigo-500">
                        <Info className="w-5 h-5" />
                      </div>
                      <p className="text-[10px] text-slate-500 font-bold leading-relaxed uppercase tracking-widest">Lütfen iletişim bilgilerinizi açıklama kısmına eklemeyi unutmayın.</p>
                    </div>
                    <button 
                      onClick={addPost} 
                      className="w-full mt-4 bg-rose-600 text-white p-5 rounded-[24px] font-black text-xs uppercase tracking-widest hover:bg-rose-700 transition-all shadow-xl shadow-rose-100 active:scale-95 flex items-center justify-center gap-3"
                    >
                      <Heart className="w-5 h-5" /> İlanı Yayınla
                    </button>
                  </div>
                </div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-8">
            {posts.map((post, index) => (
                <motion.div 
                  key={post.id}
                  initial={{ opacity: 0, scale: 0.95 }}
                  animate={{ opacity: 1, scale: 1 }}
                  transition={{ delay: index * 0.05 }}
                  className="bg-white p-8 rounded-[48px] border border-slate-100 shadow-sm hover:shadow-2xl hover:shadow-rose-500/5 transition-all group relative overflow-hidden"
                >
                    <div className="w-16 h-16 bg-rose-50 text-rose-500 rounded-3xl flex items-center justify-center mb-6 group-hover:scale-110 transition-transform">
                      <Heart className="w-8 h-8 fill-current" />
                    </div>
                    <h3 className="font-display font-black text-2xl text-slate-900 mb-2">{post.petName}</h3>
                    <div className="flex items-center gap-2 text-slate-400 text-xs font-bold uppercase tracking-widest mb-6">
                      <MapPin className="w-3.5 h-3.5 text-emerald-500" />
                      {post.district}, {post.city}
                    </div>
                    <p className="text-slate-600 font-medium leading-relaxed line-clamp-4">{post.description}</p>
                    
                    <button className="w-full mt-8 py-4 px-6 bg-slate-50 text-slate-700 rounded-2xl font-bold text-sm hover:bg-slate-100 transition-colors flex items-center justify-center gap-2">
                       <Users className="w-5 h-5" /> Detayları Gör
                    </button>
                </motion.div>
            ))}
        </div>
      </div>
  );
};
