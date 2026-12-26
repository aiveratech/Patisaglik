import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { 
  Plus, 
  Trash2, 
  Dog, 
  Cat, 
  Calendar, 
  Scale, 
  Activity,
  User,
  Heart,
  ChevronRight,
  X,
  ShieldAlert,
  AlertCircle,
  Loader2,
  Camera,
  Upload,
  Bird,
  Rabbit,
  Fish,
  PawPrint,
  Pencil,
  Syringe
} from 'lucide-react';
import { db, auth, storage } from '../lib/firebase';
import { collection, addDoc, getDocs, deleteDoc, doc, serverTimestamp, query, orderBy, updateDoc } from 'firebase/firestore';
import { ref, uploadBytes, getDownloadURL } from 'firebase/storage';
import { useAuth } from '../context/AuthContext';
import { usePremium } from '../hooks/usePremium';
import { PremiumGate } from './PremiumGate';
import { Pet } from '../types';

const PET_TYPES = [
  { id: 'Kedi', label: 'Kedi', icon: Cat, color: 'indigo' },
  { id: 'Köpek', label: 'Köpek', icon: Dog, color: 'rose' },
  { id: 'Kuş', label: 'Kuş', icon: Bird, color: 'sky' },
  { id: 'Tavşan', label: 'Tavşan', icon: Rabbit, color: 'amber' },
  { id: 'Balık', label: 'Balık', icon: Fish, color: 'blue' },
  { id: 'Diğer', label: 'Diğer', icon: PawPrint, color: 'slate' },
] as const;

export const PetManager: React.FC<{ 
  onNavigateToVaccines?: (id: string) => void;
  onStartTriage?: (id: string) => void;
}> = ({ onNavigateToVaccines, onStartTriage }) => {
  const { user } = useAuth();
  const [pets, setPets] = useState<Pet[]>([]);
  const [loading, setLoading] = useState(true);
  const [showAddModal, setShowAddModal] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);
  const [isEditing, setIsEditing] = useState(false);
  const [editingPetId, setEditingPetId] = useState<string | null>(null);
  const [newPet, setNewPet] = useState<Partial<Pet>>({
    type: 'Kedi',
    gender: 'Erkek',
    activityLevel: 'Orta',
    isNeutered: true,
    healthHistory: '',
    allergies: '',
    vaccinations: ''
  });
  const [imagePreview, setImagePreview] = useState<string | null>(null);
  const [imageFile, setImageFile] = useState<File | null>(null);
  const [uploading, setUploading] = useState(false);

  const getPetIcon = (type: string) => {
    switch(type) {
      case 'Kedi': return { Icon: Cat, color: 'bg-indigo-50 text-indigo-600' };
      case 'Köpek': return { Icon: Dog, color: 'bg-rose-50 text-rose-600' };
      case 'Kuş': return { Icon: Bird, color: 'bg-sky-50 text-sky-600' };
      case 'Tavşan': return { Icon: Rabbit, color: 'bg-amber-50 text-amber-600' };
      case 'Balık': return { Icon: Fish, color: 'bg-blue-50 text-blue-600' };
      default: return { Icon: PawPrint, color: 'bg-slate-50 text-slate-600' };
    }
  };

  const handleImageChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      setImageFile(file);
      const reader = new FileReader();
      reader.onloadend = () => {
        setImagePreview(reader.result as string);
      };
      reader.readAsDataURL(file);
    }
  };

  const fetchPets = async () => {
    const uid = user?.uid || auth.currentUser?.uid;
    if (!uid) {
      setPets([]);
      setLoading(false);
      return;
    }
    setLoading(true);
    try {
      const q = query(
        collection(db, 'users', uid, 'pets'),
        orderBy('createdAt', 'desc')
      );
      const snap = await getDocs(q);
      setPets(snap.docs.map(d => ({ id: d.id, ...d.data() } as Pet)));
    } catch (error) {
      console.error('Error fetching pets:', error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchPets();
  }, [user?.uid]);

  const handleSavePet = async (e: React.FormEvent) => {
    e.preventDefault();
    const uid = user?.uid || auth.currentUser?.uid;
    if (!uid) return;

    setUploading(true);
    setSaveError(null);
    try {
      let imageUrl = newPet.imageUrl;

      if (imageFile) {
        const storageRef = ref(storage, `users/${uid}/pets/${Date.now()}_${imageFile.name}`);
        const uploadResult = await uploadBytes(storageRef, imageFile);
        imageUrl = await getDownloadURL(uploadResult.ref);
      }

      const petData = {
        ...newPet,
        imageUrl: imageUrl || '',
        updatedAt: serverTimestamp()
      };

      if (isEditing && editingPetId) {
        await updateDoc(doc(db, 'users', uid, 'pets', editingPetId), petData);
      } else {
        await addDoc(collection(db, 'users', uid, 'pets'), {
          ...petData,
          createdAt: serverTimestamp()
        });
      }
      setShowAddModal(false);
      setIsEditing(false);
      setEditingPetId(null);
      setNewPet({ type: 'Kedi', gender: 'Erkek', activityLevel: 'Orta', isNeutered: true });
      setImagePreview(null);
      setImageFile(null);
      fetchPets();
    } catch (error) {
      console.error('Error saving pet:', error);
      setSaveError('Kaydedilirken bir hata oluştu. Lütfen tekrar deneyin.');
    } finally {
      setUploading(false);
    }
  };

  const handleEditClick = (pet: Pet) => {
    setNewPet({
      name: pet.name,
      type: pet.type,
      breed: pet.breed,
      ageYears: pet.ageYears,
      weight: pet.weight,
      isNeutered: pet.isNeutered,
      imageUrl: pet.imageUrl,
      gender: pet.gender,
      activityLevel: pet.activityLevel,
      healthHistory: pet.healthHistory || '',
      allergies: pet.allergies || '',
      vaccinations: pet.vaccinations || ''
    });
    setImagePreview(pet.imageUrl || null);
    setEditingPetId(pet.id);
    setIsEditing(true);
    setShowAddModal(true);
  };

  const handleDeletePet = async (id: string) => {
    if (!auth.currentUser || !confirm('Dostunuzu silmek istediğinize emin misiniz?')) return;
    try {
      await deleteDoc(doc(db, 'users', auth.currentUser.uid, 'pets', id));
      fetchPets();
    } catch (error) {
      console.error('Error deleting pet:', error);
    }
  };

  return (
    <div className="space-y-8 animate-in fade-in duration-500">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-display font-black text-slate-900 leading-tight">Dostlarım</h1>
          <p className="text-slate-500 font-medium">Kayıtlı evcil hayvanlarınızın listesi.</p>
        </div>
        <PremiumGate feature="unlimited_pets" currentCount={pets.length} compact>
          <button 
            onClick={() => {
              setIsEditing(false);
              setEditingPetId(null);
              setNewPet({ 
                type: 'Kedi', 
                gender: 'Erkek', 
                activityLevel: 'Orta', 
                isNeutered: true,
                healthHistory: '',
                allergies: '',
                vaccinations: ''
              });
              setImagePreview(null);
              setShowAddModal(true);
            }}
            className="flex items-center gap-2 px-6 py-3 bg-indigo-600 rounded-2xl font-bold text-white hover:bg-indigo-700 transition-all shadow-xl shadow-indigo-100 active:scale-95"
          >
            <Plus className="w-5 h-5" /> Yeni Dost Ekle
          </button>
        </PremiumGate>
      </div>

      {loading ? (
        <div className="flex justify-center py-20">
          <Loader2 className="w-8 h-8 text-indigo-600 animate-spin" />
        </div>
      ) : pets.length === 0 ? (
        <div className="bg-white border-2 border-dashed border-slate-200 rounded-[40px] p-20 text-center">
          <div className="w-20 h-20 bg-slate-50 rounded-3xl flex items-center justify-center text-slate-300 mx-auto mb-6">
            <Heart className="w-10 h-10" />
          </div>
          <h3 className="text-xl font-bold text-slate-900 mb-2">Henüz Dostunuz Yok</h3>
          <p className="text-slate-500 max-w-sm mx-auto mb-8">Buraya ilk dostunuzu ekleyerek daha hızlı analizler yapabilirsiniz.</p>
          <PremiumGate feature="unlimited_pets" currentCount={pets.length} compact>
            <button 
              onClick={() => {
                setIsEditing(false);
                setEditingPetId(null);
                setNewPet({ 
                  type: 'Kedi', 
                  gender: 'Erkek', 
                  activityLevel: 'Orta', 
                  isNeutered: true,
                  healthHistory: '',
                  allergies: '',
                  vaccinations: ''
                });
                setImagePreview(null);
                setShowAddModal(true);
              }}
              className="text-indigo-600 font-bold hover:underline"
            >
              Hemen Ekle
            </button>
          </PremiumGate>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {pets.map((pet, idx) => (
            <motion.div
              key={pet.id}
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: idx * 0.1 }}
              className="bg-white p-6 rounded-[32px] border border-slate-200 shadow-sm hover:shadow-xl transition-all group"
            >
              <div className="flex items-start justify-between mb-6">
                {pet.imageUrl ? (
                  <div className="w-14 h-14 rounded-2xl overflow-hidden shadow-md">
                    <img src={pet.imageUrl} alt={pet.name} className="w-full h-full object-cover" />
                  </div>
                ) : (
                  <div className={`w-14 h-14 rounded-2xl flex items-center justify-center ${getPetIcon(pet.type).color}`}>
                    {(() => {
                      const { Icon } = getPetIcon(pet.type);
                      return <Icon className="w-7 h-7" />;
                    })()}
                  </div>
                )}
                <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                  <button 
                    onClick={() => handleEditClick(pet)}
                    className="p-2 text-slate-400 hover:text-indigo-600 transition-colors"
                  >
                    <Pencil className="w-4 h-4" />
                  </button>
                  <button 
                    onClick={() => handleDeletePet(pet.id)}
                    className="p-2 text-slate-300 hover:text-rose-500 transition-colors"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>

              <div className="mb-6">
                <h3 className="text-xl font-display font-black text-slate-900 mb-1">{pet.name}</h3>
                <p className="text-xs font-bold text-slate-400 uppercase tracking-widest">{pet.breed || 'Karma Irk'}</p>
              </div>

              <div className="grid grid-cols-2 gap-3 mb-6">
                <div className="p-3 bg-slate-50 rounded-2xl">
                  <div className="flex items-center gap-1.5 text-[10px] font-bold text-slate-400 uppercase tracking-tighter mb-1">
                    <Calendar className="w-3 h-3 text-indigo-500" /> Yaş
                  </div>
                  <div className="text-sm font-bold text-slate-700">{pet.ageYears} Yıl</div>
                </div>
                <div className="p-3 bg-slate-50 rounded-2xl">
                  <div className="flex items-center gap-1.5 text-[10px] font-bold text-slate-400 uppercase tracking-tighter mb-1">
                    <Scale className="w-3 h-3 text-emerald-500" /> Kilo
                  </div>
                  <div className="text-sm font-bold text-slate-700">{pet.weight} KG</div>
                </div>
              </div>

              {/* BCS Visualization */}
              <div className="mb-6 p-4 bg-slate-50 rounded-2xl border border-slate-100">
                 <div className="flex justify-between items-center mb-2">
                    <span className="text-[10px] font-bold text-slate-400 uppercase">Vücut Kondisyonu (BCS)</span>
                    <span className="text-[10px] font-bold text-indigo-600">İdeal (5/9)</span>
                 </div>
                 <div className="flex gap-1 h-1.5 mb-2">
                    {[1,2,3,4,5,6,7,8,9].map(i => (
                      <div key={i} className={`flex-1 rounded-full ${i === 5 ? 'bg-emerald-500' : 'bg-slate-200'}`} />
                    ))}
                 </div>
                 <p className="text-[9px] text-slate-400 italic">"Kaburgalar rahat hissediliyor, bel hattı belirgin."</p>
              </div>

              {/* Health Timeline Preview */}
              <div className="mb-6 space-y-2">
                 <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest px-1">Son Sağlık Olayları</p>
                 <div className="space-y-2">
                    <div className="flex items-center gap-3 p-2 bg-white rounded-xl border border-slate-100">
                       <ShieldAlert className="w-3.5 h-3.5 text-amber-500" />
                       <div className="text-[10px]"><span className="font-bold">Karma Aşı</span> <span className="text-slate-400">- 12 Mar</span></div>
                    </div>
                    <div className="flex items-center gap-3 p-2 bg-white rounded-xl border border-slate-100">
                       <Activity className="w-3.5 h-3.5 text-sky-500" />
                       <div className="text-[10px]"><span className="font-bold">Kontrol</span> <span className="text-slate-400">- 05 Nis</span></div>
                    </div>
                 </div>
              </div>

              <div className="flex items-center justify-between pt-4 border-t border-slate-100 mt-auto gap-2">
                <div className="flex flex-col gap-1">
                  <div className="flex items-center gap-2">
                    <div className={`w-2 h-2 rounded-full ${pet.isNeutered ? 'bg-emerald-500' : 'bg-slate-300'}`} />
                    <span className="text-[10px] font-bold text-slate-500 uppercase tracking-wider">
                      {pet.isNeutered ? 'Kısır' : 'Kısır Değil'}
                    </span>
                  </div>
                  {(pet.healthHistory || pet.allergies) && (
                    <div className="flex items-center gap-2">
                      <ShieldAlert className="w-2.5 h-2.5 text-rose-500" />
                      <span className="text-[9px] font-bold text-rose-500 uppercase tracking-tight">
                        {pet.allergies ? 'Alerji Kaydı Var' : 'Hastalık Kaydı Var'}
                      </span>
                    </div>
                  )}
                </div>
                <div className="flex items-center gap-2">
                   <button 
                     onClick={() => onStartTriage?.(pet.id)}
                     className="p-2.5 bg-amber-50 text-amber-600 rounded-xl hover:bg-amber-100 transition-colors"
                     title="Triyaj Başlat"
                   >
                     <AlertCircle className="w-4 h-4" />
                   </button>
                   <button 
                     onClick={() => onNavigateToVaccines?.(pet.id)}
                     className="p-2.5 bg-rose-50 text-rose-600 rounded-xl hover:bg-rose-100 transition-colors"
                     title="Aşı Takvimi"
                   >
                     <Syringe className="w-4 h-4" />
                   </button>
                   <button className="p-2.5 bg-indigo-50 text-indigo-600 rounded-xl hover:bg-indigo-100 transition-colors">
                     <ChevronRight className="w-4 h-4" />
                   </button>
                </div>
              </div>
            </motion.div>
          ))}
        </div>
      )}

      {/* Add Pet Modal */}
      <AnimatePresence>
        {showAddModal && (
          <div className="fixed inset-0 z-[100] flex items-center justify-center p-6 bg-slate-900/40 backdrop-blur-sm">
            <motion.div 
              initial={{ opacity: 0, scale: 0.9, y: 20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.9, y: 20 }}
              className="w-full max-w-lg bg-white rounded-[40px] shadow-2xl overflow-hidden"
            >
              <form onSubmit={handleSavePet}>
                <div className="px-8 py-6 border-b border-slate-100 flex items-center justify-between bg-indigo-600 text-white">
                  <h3 className="text-xl font-display font-black">{isEditing ? 'Dostunu Düzenle' : 'Yeni Dost Ekle'}</h3>
                  <button type="button" onClick={() => setShowAddModal(false)} className="p-2 hover:bg-white/10 rounded-xl transition-colors">
                    <X className="w-5 h-5" />
                  </button>
                </div>

                <div className="p-8 space-y-6 max-h-[70vh] overflow-y-auto custom-scrollbar">
                  {saveError && (
                    <div className="p-3 bg-rose-50 border border-rose-200 text-rose-700 rounded-2xl text-xs font-bold flex items-center justify-between gap-2">
                      <span>{saveError}</span>
                      <button type="button" onClick={() => setSaveError(null)}><X className="w-4 h-4" /></button>
                    </div>
                  )}
                  {/* Image Upload */}
                  <div className="flex flex-col items-center justify-center py-4">
                    <div 
                      onClick={() => document.getElementById('pet-image-upload')?.click()}
                      className="group relative w-24 h-24 rounded-[32px] bg-slate-50 border-2 border-dashed border-slate-200 flex items-center justify-center cursor-pointer hover:border-indigo-500 hover:bg-indigo-50 transition-all overflow-hidden"
                    >
                      {imagePreview ? (
                        <img src={imagePreview} className="w-full h-full object-cover" alt="Preview" />
                      ) : (
                        <div className="text-slate-400 flex flex-col items-center">
                          <Camera className="w-6 h-6 mb-1" />
                          <span className="text-[8px] font-bold uppercase tracking-wider">Fotoğraf</span>
                        </div>
                      )}
                      <div className="absolute inset-0 bg-indigo-600/0 group-hover:bg-indigo-600/10 transition-colors flex items-center justify-center opacity-0 group-hover:opacity-100">
                        <Upload className="w-5 h-5 text-indigo-600" />
                      </div>
                    </div>
                    <input 
                      id="pet-image-upload"
                      type="file" 
                      accept="image/*"
                      className="hidden"
                      onChange={handleImageChange}
                    />
                  </div>

                  <div className="grid grid-cols-3 gap-3">
                    {PET_TYPES.map((type) => (
                      <button
                        key={type.id}
                        type="button"
                        onClick={() => setNewPet({...newPet, type: type.id})}
                        className={`p-3 rounded-2xl border-2 flex flex-col items-center gap-1.5 transition-all ${
                          newPet.type === type.id 
                            ? type.id === 'Kedi' ? 'border-indigo-600 bg-indigo-50 text-indigo-600'
                            : type.id === 'Köpek' ? 'border-rose-600 bg-rose-50 text-rose-600'
                            : type.id === 'Kuş' ? 'border-sky-600 bg-sky-50 text-sky-600'
                            : type.id === 'Tavşan' ? 'border-amber-600 bg-amber-50 text-amber-600'
                            : type.id === 'Balık' ? 'border-blue-600 bg-blue-50 text-blue-600'
                            : 'border-slate-600 bg-slate-50 text-slate-600'
                            : 'border-slate-100 text-slate-400 hover:border-slate-200'
                        }`}
                      >
                        <type.icon className="w-5 h-5" />
                        <span className="font-bold text-[10px] uppercase tracking-wider">{type.label}</span>
                      </button>
                    ))}
                  </div>

                  <div className="space-y-4">
                    <div>
                      <label className="text-[10px] font-bold text-slate-400 uppercase tracking-widest block mb-2">İsim</label>
                      <input 
                        required
                        type="text" 
                        className="w-full px-4 py-3 bg-slate-50 border border-slate-200 rounded-xl focus:ring-2 focus:ring-indigo-500/20 outline-none font-medium"
                        value={newPet.name || ''}
                        onChange={e => setNewPet({...newPet, name: e.target.value})}
                      />
                    </div>
                    <div>
                      <label className="text-[10px] font-bold text-slate-400 uppercase tracking-widest block mb-2">Irk</label>
                      <input 
                        required
                        type="text" 
                        className="w-full px-4 py-3 bg-slate-50 border border-slate-200 rounded-xl focus:ring-2 focus:ring-indigo-500/20 outline-none font-medium"
                        value={newPet.breed || ''}
                        onChange={e => setNewPet({...newPet, breed: e.target.value})}
                      />
                    </div>
                    <div className="grid grid-cols-2 gap-4">
                      <div>
                        <label className="text-[10px] font-bold text-slate-400 uppercase tracking-widest block mb-2">Yaş (Yıl)</label>
                        <input 
                          required
                          type="number" 
                          className="w-full px-4 py-3 bg-slate-50 border border-slate-200 rounded-xl focus:ring-2 focus:ring-indigo-500/20 outline-none font-medium"
                          value={newPet.ageYears || ''}
                          onChange={e => setNewPet({...newPet, ageYears: parseInt(e.target.value)})}
                        />
                      </div>
                      <div>
                        <label className="text-[10px] font-bold text-slate-400 uppercase tracking-widest block mb-2">Kilo (KG)</label>
                        <input 
                          required
                          type="number" 
                          step="0.1"
                          className="w-full px-4 py-3 bg-slate-50 border border-slate-200 rounded-xl focus:ring-2 focus:ring-indigo-500/20 outline-none font-medium"
                          value={newPet.weight || ''}
                          onChange={e => setNewPet({...newPet, weight: parseFloat(e.target.value)})}
                        />
                      </div>
                    </div>
                    <div className="flex items-center justify-between p-4 bg-slate-50 rounded-2xl border border-slate-200">
                      <div className="flex items-center gap-3">
                        <ShieldAlert className="w-5 h-5 text-indigo-600" />
                        <div>
                          <h4 className="text-xs font-bold text-slate-800">Kısırlaştırılmış</h4>
                        </div>
                      </div>
                      <button 
                        type="button"
                        onClick={() => setNewPet({...newPet, isNeutered: !newPet.isNeutered})}
                        className={`relative w-10 h-5 rounded-full transition-colors ${newPet.isNeutered ? 'bg-indigo-600' : 'bg-slate-300'}`}
                      >
                        <div className={`absolute top-0.5 left-0.5 w-4 h-4 bg-white rounded-full transition-transform ${newPet.isNeutered ? 'translate-x-5' : ''}`} />
                      </button>
                    </div>

                    <div className="space-y-4 pt-4 border-t border-slate-100">
                      <h4 className="text-xs font-bold text-slate-900 uppercase tracking-wider">Sağlık Bilgileri</h4>
                      
                      <div>
                        <label className="text-[10px] font-bold text-slate-400 uppercase tracking-widest block mb-2">Geçirdiği Hastalıklar</label>
                        <textarea 
                          className="w-full px-4 py-3 bg-slate-50 border border-slate-200 rounded-xl focus:ring-2 focus:ring-indigo-500/20 outline-none font-medium text-sm min-h-[80px]"
                          placeholder="Örn: Gençlik hastalığı atlattı, geçen yıl operasyon geçirdi..."
                          value={newPet.healthHistory || ''}
                          onChange={e => setNewPet({...newPet, healthHistory: e.target.value})}
                        />
                      </div>

                      <div>
                        <label className="text-[10px] font-bold text-slate-400 uppercase tracking-widest block mb-2">Alerjiler</label>
                        <input 
                          type="text" 
                          className="w-full px-4 py-3 bg-slate-50 border border-slate-200 rounded-xl focus:ring-2 focus:ring-indigo-500/20 outline-none font-medium text-sm"
                          placeholder="Örn: Tavuk eti, polen..."
                          value={newPet.allergies || ''}
                          onChange={e => setNewPet({...newPet, allergies: e.target.value})}
                        />
                      </div>

                      <div>
                        <label className="text-[10px] font-bold text-slate-400 uppercase tracking-widest block mb-2">Aşı Geçmişi / Notlar</label>
                        <textarea 
                          className="w-full px-4 py-3 bg-slate-50 border border-slate-200 rounded-xl focus:ring-2 focus:ring-indigo-500/20 outline-none font-medium text-sm min-h-[80px]"
                          placeholder="Örn: Karma aşıları tamam, her yıl haziranda iç-dış parazit..."
                          value={newPet.vaccinations || ''}
                          onChange={e => setNewPet({...newPet, vaccinations: e.target.value})}
                        />
                      </div>
                    </div>
                  </div>
                </div>

                <div className="p-8 pt-0">
                  <button 
                    type="submit"
                    disabled={uploading}
                    className="w-full py-4 bg-indigo-600 text-white rounded-2xl font-bold shadow-xl shadow-indigo-100 hover:bg-indigo-700 transition-all active:scale-95 disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2"
                  >
                    {uploading && <Loader2 className="w-5 h-5 animate-spin" />}
                    {isEditing ? 'Bilgileri Güncelle' : 'Kaydı Tamamla'}
                  </button>
                </div>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
};
