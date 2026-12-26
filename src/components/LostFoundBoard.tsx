import React, { useState, useEffect, useMemo } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { ChevronLeft, Loader2, Search, Plus, MapPin, AlertCircle, Phone, X, Camera, Upload, Image as ImageIcon } from 'lucide-react';
import { db, storage } from '../lib/firebase';
import { collection, addDoc, query, orderBy, onSnapshot, serverTimestamp, deleteDoc, doc } from 'firebase/firestore';
import { ref, uploadBytes, getDownloadURL } from 'firebase/storage';
import { logFirestoreError, OperationType } from '../lib/firestore-errors';
import { useAuth } from '../context/AuthContext';
import { TURKEY_CITIES, DISTRICTS_BY_CITY } from '../lib/geography';

interface LostPetPost {
  id: string;
  type: 'lost' | 'found';
  petDescription: string;
  location: string;
  city: string;
  district: string;
  contactNumber: string;
  createdAt: any;
  userId: string;
  imageUrl?: string;
}

interface Props {
  onBack?: () => void;
}

export const LostFoundBoard: React.FC<Props> = ({ onBack }) => {
  const [posts, setPosts] = useState<LostPetPost[]>([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [postType, setPostType] = useState<'lost' | 'found'>('lost');
  
  const [desc, setDesc] = useState('');
  const [selectedCity, setSelectedCity] = useState('İstanbul');
  const [selectedDistrict, setSelectedDistrict] = useState('Beşiktaş');
  const [phone, setPhone] = useState('');
  const [imageFile, setImageFile] = useState<File | null>(null);
  const [imagePreview, setImagePreview] = useState<string | null>(null);
  const [uploading, setUploading] = useState(false);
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
      query(collection(db, 'lost_found_posts'), orderBy('createdAt', 'desc')),
      (snap) => {
        setPosts(snap.docs.map(d => ({ id: d.id, ...d.data() } as LostPetPost)));
        setLoading(false);
      },
      (error) => {
        logFirestoreError(error, OperationType.LIST, 'lost_found_posts');
        setLoading(false);
      }
    );
    return () => unsub();
  }, [user?.uid]);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      if (file.size > 5 * 1024 * 1024) {
        setErrorMsg("Dosya boyutu 5MB'dan küçük olmalıdır.");
        e.target.value = '';
        return;
      }
      setErrorMsg(null);
      setImageFile(file);
      const reader = new FileReader();
      reader.onloadend = () => {
        setImagePreview(reader.result as string);
      };
      reader.readAsDataURL(file);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) return;
    setUploading(true);
    try {
      let imageUrl = '';
      if (imageFile) {
        const fileRef = ref(storage, `lost_found/${Date.now()}_${imageFile.name}`);
        const uploadResult = await uploadBytes(fileRef, imageFile);
        imageUrl = await getDownloadURL(uploadResult.ref);
      }

      await addDoc(collection(db, 'lost_found_posts'), {
        type: postType,
        petDescription: desc,
        city: selectedCity,
        district: selectedDistrict,
        location: `${selectedDistrict}, ${selectedCity}`,
        contactNumber: phone,
        userId: user.uid,
        imageUrl: imageUrl,
        createdAt: serverTimestamp()
      });
      setShowForm(false);
      setDesc(''); setPhone(''); setImageFile(null); setImagePreview(null); setErrorMsg(null);
    } catch (error) {
      logFirestoreError(error, OperationType.CREATE, 'lost_found_posts');
      setErrorMsg('İlan oluşturulurken bir hata oluştu. Lütfen tekrar deneyin.');
    } finally {
      setUploading(false);
    }
  };

  if (loading) return <div className="flex items-center justify-center py-20"><Loader2 className="w-10 h-10 text-indigo-400 animate-spin" /></div>;

  return (
    <div className="max-w-5xl mx-auto space-y-8 pb-32 animate-in fade-in slide-in-from-bottom-4">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-4">
          <button onClick={onBack} className="p-4 bg-white border border-slate-200 rounded-[24px] hover:bg-slate-50 transition-all shadow-sm"><ChevronLeft className="w-5 h-5"/></button>
          <div>
            <h1 className="text-4xl font-display font-black text-slate-900 tracking-tight">Kayıp İlan Panosu</h1>
            <p className="text-slate-500 font-medium">Birlikte daha güçlüyüz, pati dostlarımızı bulalım.</p>
          </div>
        </div>
        <button 
          onClick={() => setShowForm(!showForm)} 
          className="px-8 py-5 bg-indigo-600 text-white rounded-[24px] font-black text-xs uppercase tracking-widest flex items-center gap-3 hover:bg-indigo-700 transition-all shadow-xl shadow-indigo-100 hover:-translate-y-1 active:translate-y-0"
        >
          {showForm ? <X className="w-5 h-5"/> : <Plus className="w-5 h-5"/>}
          {showForm ? 'Kapat' : 'İlan Oluştur'}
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
            <form onSubmit={handleSubmit} className="bg-white p-8 md:p-10 rounded-[48px] border border-slate-200 shadow-2xl shadow-indigo-500/5 grid gap-8">
              <div className="grid md:grid-cols-2 gap-8">
                <div className="space-y-6">
                  <div>
                    <label className="block text-[10px] font-black text-slate-400 uppercase tracking-widest mb-3 ml-4">İlan Türü</label>
                    <div className="grid grid-cols-2 gap-3 bg-slate-50 p-2 rounded-[24px]">
                      <button 
                        type="button" 
                        onClick={() => setPostType('lost')}
                        className={`py-3 rounded-[18px] font-bold transition-all ${postType === 'lost' ? 'bg-white shadow-sm text-rose-600' : 'text-slate-500'}`}
                      >
                        Kayıp
                      </button>
                      <button 
                        type="button" 
                        onClick={() => setPostType('found')}
                        className={`py-3 rounded-[18px] font-bold transition-all ${postType === 'found' ? 'bg-white shadow-sm text-emerald-600' : 'text-slate-500'}`}
                      >
                        Bulunan
                      </button>
                    </div>
                  </div>
                  <div>
                    <label className="block text-[10px] font-black text-slate-400 uppercase tracking-widest mb-3 ml-4">Pet Fotoğrafı</label>
                    <div className="relative">
                      <label 
                        className={`w-full aspect-video md:aspect-square flex flex-col items-center justify-center border-2 border-dashed rounded-[32px] cursor-pointer transition-all ${imagePreview ? 'border-indigo-500 bg-indigo-50/10' : 'border-slate-200 bg-slate-50/50 hover:bg-slate-100/80 hover:border-indigo-300'}`}
                      >
                        {imagePreview ? (
                          <div className="relative w-full h-full p-2">
                             <img src={imagePreview} className="w-full h-full object-cover rounded-[24px]" alt="Preview" />
                             <div className="absolute top-4 right-4 bg-white/90 backdrop-blur p-2 rounded-xl shadow-sm text-indigo-600">
                               <Camera className="w-4 h-4" />
                             </div>
                          </div>
                        ) : (
                          <div className="flex flex-col items-center gap-3 text-slate-400">
                            <div className="p-4 bg-white rounded-2xl shadow-sm">
                               <Upload className="w-6 h-6 text-indigo-500" />
                            </div>
                            <span className="text-xs font-bold uppercase tracking-widest">Resim Seç veya Sürükle</span>
                            <span className="text-[10px] font-medium opacity-60">(Maks. 5MB)</span>
                          </div>
                        )}
                        <input type="file" accept="image/*" className="hidden" onChange={handleFileChange} />
                      </label>
                    </div>
                  </div>
                  <div>
                    <label className="block text-[10px] font-black text-slate-400 uppercase tracking-widest mb-3 ml-4">Pet Tanımı</label>
                    <textarea 
                      className="w-full p-6 rounded-[24px] border border-slate-200 bg-slate-50/50 focus:bg-white focus:ring-4 focus:ring-indigo-500/10 outline-none transition-all font-medium h-32" 
                      placeholder="Tür, renk, cinsiyet, kolye, özel işaretler..." 
                      value={desc} 
                      onChange={e => setDesc(e.target.value)} 
                      required 
                    />
                  </div>
                </div>
                
                <div className="space-y-6">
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
                  <div>
                    <label className="block text-[10px] font-black text-slate-400 uppercase tracking-widest mb-3 ml-4">İletişim Telefonu</label>
                    <input 
                      className="w-full p-4.5 rounded-[24px] border border-slate-200 bg-slate-50/50 focus:bg-white focus:ring-4 focus:ring-indigo-500/10 outline-none transition-all font-bold" 
                      placeholder="05xx xxx xx xx" 
                      value={phone} 
                      onChange={e => setPhone(e.target.value)} 
                      required 
                    />
                  </div>
                  <button 
                    type="submit" 
                    disabled={uploading}
                    className="w-full p-5 bg-indigo-600 text-white rounded-[24px] font-black text-xs uppercase tracking-widest mt-auto hover:bg-indigo-700 shadow-xl shadow-indigo-100 transition-all active:scale-95 disabled:opacity-50 disabled:pointer-events-none flex items-center justify-center gap-3"
                  >
                    {uploading ? (
                      <>
                        <Loader2 className="w-5 h-5 animate-spin" />
                        Paylaşılıyor...
                      </>
                    ) : 'İlanı Paylaş'}
                  </button>
                </div>
              </div>
            </form>
          </motion.div>
        )}
      </AnimatePresence>

      <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
        {posts.map((p, index) => (
            <motion.div 
              key={p.id}
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: index * 0.05 }}
              className={`group rounded-[40px] border shadow-sm transition-all hover:shadow-xl hover:-translate-y-1 relative overflow-hidden flex flex-col ${p.type === 'lost' ? 'bg-rose-50/50 border-rose-100' : 'bg-emerald-50/50 border-emerald-100'}`}
            >
                {p.imageUrl && (
                  <div className="w-full aspect-video overflow-hidden">
                    <img src={p.imageUrl} alt="Pet" className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-700" />
                  </div>
                )}
                <div className="p-8 flex-1">
                  <div className="flex justify-between items-start mb-6">
                      <span className={`px-4 py-2 rounded-2xl text-[10px] font-black uppercase tracking-widest ${p.type === 'lost' ? 'bg-rose-500 text-white' : 'bg-emerald-500 text-white'}`}>
                          {p.type === 'lost' ? 'KAYIP' : 'BULUNDU'}
                      </span>
                      <div className={`p-2 rounded-xl bg-white shadow-sm ${p.type === 'lost' ? 'text-rose-500' : 'text-emerald-500'}`}>
                        <AlertCircle className="w-5 h-5" />
                      </div>
                  </div>
                  <h3 className="font-display font-black text-xl text-slate-900 mb-4 leading-tight">{p.petDescription}</h3>
                  <div className="space-y-3">
                    <div className="flex items-center gap-3 text-slate-500 font-medium text-sm">
                      <div className="p-1.5 bg-white rounded-lg shadow-sm">
                        <MapPin className="w-4 h-4 text-emerald-500"/>
                      </div>
                      {p.location || `${p.district}, ${p.city}`}
                    </div>
                    <a href={`tel:${p.contactNumber}`} className="flex items-center gap-3 text-indigo-600 font-bold text-sm bg-white p-3 rounded-2xl shadow-sm hover:scale-105 transition-transform inline-flex">
                      <div className="p-1.5 bg-indigo-50 rounded-lg">
                        <Phone className="w-4 h-4"/>
                      </div>
                      {p.contactNumber}
                    </a>
                  </div>
                </div>
            </motion.div>
        ))}
      </div>
    </div>
  );
};
