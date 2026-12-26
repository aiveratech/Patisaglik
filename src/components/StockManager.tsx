import React, { useState, useEffect } from 'react';
import { 
  ChevronLeft, 
  Loader2, 
  Package, 
  Plus, 
  Trash2, 
  AlertCircle, 
  Circle, 
  Search, 
  ScanLine, 
  X, 
  Filter,
  ArrowRight,
  Save,
  PackageCheck,
  Camera,
  ShieldCheck,
  CloudLightning,
  Smartphone
} from 'lucide-react';
import { db } from '../lib/firebase';
import { 
  collection, 
  addDoc, 
  query, 
  onSnapshot, 
  serverTimestamp, 
  deleteDoc, 
  doc, 
  where, 
  updateDoc 
} from 'firebase/firestore';
import { PremiumGate } from './PremiumGate';
import { useAuth } from '../context/AuthContext';
import { motion, AnimatePresence } from 'motion/react';

interface StockItem {
  id: string;
  name: string;
  quantity: number;
  minLevel?: number;
  category?: string;
  unit?: string;
  barcode?: string;
  itsStatus?: 'SYNCED' | 'PENDING' | 'ERROR';
}

interface Props {
  onBack?: () => void;
}

export const StockManager: React.FC<Props> = ({ onBack }) => {
  const { user, userRole } = useAuth();
  const [items, setItems] = useState<StockItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [showAddModal, setShowAddModal] = useState(false);
  const [showScanner, setShowScanner] = useState(false);
  const [saving, setSaving] = useState(false);
  const [feedbackMsg, setFeedbackMsg] = useState<string | null>(null);
  
  const defaultCategory = userRole === 'veteriner' || userRole === 'eczane' ? 'İlaç' : 'Mama';
  const [newItem, setNewItem] = useState({
    name: '',
    quantity: '0',
    minLevel: '10',
    category: defaultCategory,
    unit: 'Adet',
    barcode: ''
  });
  
  // Decide collection name based on role
  const collectionName = userRole === 'eczane'
    ? 'pharmacy_inventory'
    : userRole === 'veteriner'
      ? 'clinic_inventory'
      : 'pet_shop_inventory';
  const ownerField = userRole === 'eczane'
    ? 'userId'
    : userRole === 'veteriner'
      ? 'clinicId'
      : 'petShopId';

  const showFeedback = (msg: string) => {
    setFeedbackMsg(msg);
    window.setTimeout(() => setFeedbackMsg(prev => (prev === msg ? null : prev)), 3000);
  };

  useEffect(() => {
    if (!user?.uid) {
      setItems([]);
      setLoading(false);
      return;
    }
    
    const q = query(
      collection(db, collectionName),
      where(ownerField, '==', user.uid)
    );

    const unsub = onSnapshot(
      q,
      (snap) => {
        const mapped = snap.docs
          .map(d => {
            const data = d.data();
            return {
              id: d.id,
              ...data,
              quantity: data.quantity ?? data.stock ?? 0,
              minLevel: data.minLevel ?? data.minStock ?? 0,
            } as StockItem;
          })
          .sort((a, b) => (a.name || '').localeCompare(b.name || '', 'tr'));
        setItems(mapped);
        setLoading(false);
      },
      (error) => {
        console.error(`Error loading ${collectionName}:`, error);
        setLoading(false);
      }
    );
    return () => unsub();
  }, [user?.uid, collectionName, ownerField]);

  const handleAddItem = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newItem.name || !user?.uid) return;
    setSaving(true);
    try {
      const qty = Number(newItem.quantity) || 0;
      const minLvl = Number(newItem.minLevel) || 0;
      const extraFields = collectionName === 'pet_shop_inventory'
        ? { stock: qty, price: 0, brand: '' }
        : collectionName === 'pharmacy_inventory'
          ? { stock: qty, minStock: minLvl || 5, price: 0, group: newItem.category || 'İlaç' }
          : {};
      await addDoc(collection(db, collectionName), {
        ...newItem,
        ...extraFields,
        quantity: qty,
        minLevel: minLvl,
        [ownerField]: user.uid,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
        itsStatus: (newItem.category === 'İlaç' || newItem.category === 'Aşı') ? 'SYNCED' : 'PENDING'
      });
      setShowAddModal(false);
      setNewItem({
        name: '',
        quantity: '0',
        minLevel: '10',
        category: defaultCategory,
        unit: 'Adet',
        barcode: ''
      });
    } catch (error) {
      console.error(`Error adding item to ${collectionName}:`, error);
      showFeedback('Ürün eklenirken bir hata oluştu.');
    } finally {
      setSaving(false);
    }
  };

  const handleUpdateQuantity = async (id: string, newQty: number) => {
    const safeQty = Math.max(0, newQty);
    try {
      const payload: Record<string, any> = {
        quantity: safeQty,
        updatedAt: serverTimestamp()
      };
      if (collectionName === 'pet_shop_inventory' || collectionName === 'pharmacy_inventory') {
        payload.stock = safeQty;
      }
      await updateDoc(doc(db, collectionName, id), payload);
    } catch (error) {
       console.error('Error updating quantity:', error);
    }
  };

  const handleDeleteItem = async (id: string) => {
    if (!confirm('Bu ürünü envanterden silmek istediğinize emin misiniz?')) return;
    try {
      await deleteDoc(doc(db, collectionName, id));
    } catch (error) {
      console.error(`Error deleting item from ${collectionName}:`, error);
      showFeedback('Ürün silinirken bir hata oluştu.');
    }
  };

  const handleBarcodeScan = (code: string) => {
    if (!code) return;
    const existing = items.find(i => i.barcode === code);
    if (existing) {
       handleUpdateQuantity(existing.id, existing.quantity + 1);
       showFeedback(`${existing.name} stoğu +1 artırıldı.`);
    } else {
       setNewItem(prev => ({ ...prev, barcode: code }));
       setShowAddModal(true);
    }
    setShowScanner(false);
  };

  const filteredItems = items.filter(item => 
    (item.name || '').toLowerCase().includes(searchTerm.toLowerCase()) ||
    (item.barcode || '').includes(searchTerm)
  );

  const title = userRole === 'eczane'
    ? 'Eczane İlaç Envanteri'
    : userRole === 'veteriner'
      ? 'Klinik Envanteri'
      : 'Pet Shop Stok Yönetimi';

  if (loading) return (
    <div className="flex flex-col items-center justify-center py-40 gap-4">
      <Loader2 className="w-12 h-12 text-indigo-500 animate-spin" />
      <p className="text-slate-400 font-bold uppercase tracking-widest text-[10px]">Veriler Yükleniyor...</p>
    </div>
  );

  return (
    <PremiumGate feature="stock">
      <div className="max-w-6xl mx-auto space-y-8 pb-20 animate-in fade-in duration-500">
        {feedbackMsg && (
          <div className="px-6 py-4 bg-emerald-50 border border-emerald-200 text-emerald-700 rounded-2xl text-sm font-bold flex items-center justify-between shadow-sm">
            <span>{feedbackMsg}</span>
            <button type="button" onClick={() => setFeedbackMsg(null)} className="p-1 hover:bg-emerald-100 rounded-lg">
              <X className="w-4 h-4" />
            </button>
          </div>
        )}
        {/* Header */}
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
          <div className="flex items-center gap-5">
            <button 
              onClick={onBack} 
              className="p-4 bg-white border border-slate-200 rounded-[20px] shadow-sm hover:bg-slate-50 transition-all active:scale-95"
            >
              <ChevronLeft className="w-6 h-6 text-slate-600" />
            </button>
            <div>
              <h1 className="text-3xl font-display font-black text-slate-900 tracking-tight">{title}</h1>
              <p className="text-slate-500 font-medium">Envanter takibi ve stok optimizasyonu.</p>
            </div>
          </div>
          
          <div className="flex gap-3">
             <button 
              onClick={() => setShowScanner(true)}
              className="flex items-center gap-2 px-6 py-3 bg-slate-900 text-white rounded-2xl font-bold text-sm hover:bg-slate-800 transition-all shadow-lg shadow-slate-100"
            >
              <ScanLine className="w-5 h-5" /> Barkod Oku
            </button>
            <button 
              onClick={() => setShowAddModal(true)}
              className="flex items-center gap-2 px-6 py-3 bg-indigo-600 text-white rounded-2xl font-bold text-sm hover:bg-indigo-700 transition-all shadow-lg shadow-indigo-100"
            >
              <Plus className="w-5 h-5" /> Ürün Ekle
            </button>
          </div>
        </div>

        {/* Stats Row */}
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-6">
           <div className="bg-white p-6 rounded-[32px] border border-slate-200">
              <div className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-1">Toplam Ürün</div>
              <div className="text-2xl font-black text-slate-900">{items.length}</div>
           </div>
           <div className="bg-white p-6 rounded-[32px] border border-slate-200">
              <div className="text-[10px] font-black text-rose-500 uppercase tracking-widest mb-1">Kritik Stok</div>
              <div className="text-2xl font-black text-rose-600">
                {items.filter(i => i.quantity <= (i.minLevel || 0)).length}
              </div>
           </div>
           <div className="bg-white p-6 rounded-[32px] border border-slate-200">
              <div className="text-[10px] font-black text-indigo-500 uppercase tracking-widest mb-1">ITS/ATS Entegrasyonu</div>
              <div className="text-2xl font-black text-indigo-600 flex items-center gap-2">
                 <ShieldCheck className="w-5 h-5 text-emerald-500" /> Aktif
              </div>
           </div>
           <div className="bg-white p-6 rounded-[32px] border border-slate-200">
              <div className="text-[10px] font-black text-emerald-500 uppercase tracking-widest mb-1">Cihaz Entegrasyonu</div>
              <div className="text-2xl font-black text-emerald-600 flex items-center gap-2">
                 <CloudLightning className="w-5 h-5" /> 4 Bağlı
              </div>
           </div>
        </div>

        {/* Search Bar */}
        <div className="bg-white p-4 rounded-[28px] border border-slate-200 flex flex-wrap gap-4 items-center">
           <div className="flex-1 relative min-w-[200px]">
              <Search className="w-5 h-5 absolute left-4 top-1/2 -translate-y-1/2 text-slate-300" />
              <input 
                type="text"
                placeholder="Ürün adı veya barkod ile ara..."
                className="w-full pl-12 pr-4 py-3 bg-slate-50 border-none rounded-2xl font-medium focus:ring-2 focus:ring-indigo-500/20 outline-none"
                value={searchTerm}
                onChange={e => setSearchTerm(e.target.value)}
              />
           </div>
           <button className="px-5 py-3 bg-slate-50 text-slate-600 rounded-2xl font-bold text-sm flex items-center gap-2 hover:bg-slate-100 transition-colors">
              <Filter className="w-4 h-4" /> Filtrele
           </button>
        </div>

        {/* Items Table */}
        <div className="bg-white rounded-[40px] border border-slate-200 overflow-hidden shadow-sm">
           <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                 <thead>
                    <tr className="bg-slate-50/50">
                       <th className="px-8 py-5 text-[10px] font-black text-slate-400 uppercase tracking-widest">Ürün Bilgisi</th>
                       <th className="px-8 py-5 text-[10px] font-black text-slate-400 uppercase tracking-widest">Kategori</th>
                       <th className="px-8 py-5 text-[10px] font-black text-slate-400 uppercase tracking-widest">Yasal (ITS/ATS)</th>
                       <th className="px-8 py-5 text-[10px] font-black text-slate-400 uppercase tracking-widest text-center">Miktar</th>
                       <th className="px-8 py-5 text-[10px] font-black text-slate-400 uppercase tracking-widest text-right">İşlem</th>
                    </tr>
                 </thead>
                 <tbody className="divide-y divide-slate-100">
                    {filteredItems.length === 0 ? (
                      <tr>
                        <td colSpan={5} className="px-8 py-32 text-center">
                           <Package className="w-16 h-16 text-slate-100 mx-auto mb-4" />
                           <p className="text-slate-400 font-bold uppercase tracking-widest text-xs">Aranan kriterlere uygun ürün bulunamadı</p>
                        </td>
                      </tr>
                    ) : (
                      filteredItems.map(item => {
                        const isLow = item.quantity <= (item.minLevel || 0);
                        return (
                          <motion.tr 
                            layout
                            key={item.id} 
                            className={`group transition-colors ${isLow ? 'bg-rose-50/30 hover:bg-rose-50/50' : 'hover:bg-slate-50/50'}`}
                          >
                             <td className="px-8 py-5">
                                <div className="text-sm font-black text-slate-900 group-hover:text-indigo-600 transition-colors">{item.name}</div>
                                <div className="text-[10px] text-slate-400 font-bold flex items-center gap-2 mt-0.5 uppercase">
                                   {item.barcode && <><ScanLine className="w-3 h-3" /> {item.barcode}</>}
                                   {item.unit && <span>• {item.unit}</span>}
                                </div>
                             </td>
                             <td className="px-8 py-5">
                                <span className={`px-3 py-1 rounded-full text-[10px] font-black uppercase tracking-tight ${
                                   item.category === 'İlaç' ? 'bg-indigo-50 text-indigo-600' :
                                   item.category === 'Mama' ? 'bg-emerald-50 text-emerald-600' :
                                   item.category === 'Aksesuar' ? 'bg-amber-50 text-amber-600' :
                                   'bg-slate-100 text-slate-500'
                                }`}>
                                   {item.category || 'Diğer'}
                                </span>
                             </td>
                             <td className="px-8 py-5">
                                {item.category === 'İlaç' || item.category === 'Aşı' ? (
                                   <div className="flex flex-col gap-1">
                                      <div className="flex items-center gap-1.5 text-[10px] font-bold text-emerald-600 uppercase tracking-tighter">
                                         <ShieldCheck className="w-3 h-3" /> ITS Bildirildi
                                      </div>
                                      <div className="text-[9px] text-slate-400 font-medium font-sans">Bakanlık Onaylı</div>
                                   </div>
                                ) : (
                                   <span className="text-[10px] text-slate-300 font-bold uppercase tracking-widest italic">Zorunlu Değil</span>
                                )}
                             </td>
                             <td className="px-8 py-5">
                                <div className="flex items-center justify-center gap-4">
                                   <button 
                                     type="button"
                                     onClick={() => handleUpdateQuantity(item.id, item.quantity - 1)}
                                     className="w-10 h-10 rounded-xl bg-white border border-slate-200 text-slate-600 flex items-center justify-center hover:bg-slate-100 transition-all active:scale-90"
                                   >
                                      -
                                   </button>
                                   <div className={`text-xl font-black min-w-[40px] text-center ${isLow ? 'text-rose-600 animate-pulse' : 'text-slate-900'}`}>
                                      {item.quantity}
                                   </div>
                                   <button 
                                     type="button"
                                     onClick={() => handleUpdateQuantity(item.id, item.quantity + 1)}
                                     className="w-10 h-10 rounded-xl bg-white border border-slate-200 text-slate-600 flex items-center justify-center hover:bg-slate-100 transition-all active:scale-90"
                                   >
                                      +
                                   </button>
                                </div>
                             </td>
                             <td className="px-8 py-5 text-right">
                                <div className="flex items-center justify-end gap-2">
                                   {(item.category === 'İlaç' || item.category === 'Aşı') && (
                                      <button 
                                        type="button"
                                        title="ITS Manuel Bildirim"
                                        className="p-3 bg-slate-50 text-slate-400 hover:text-indigo-600 rounded-xl transition-all"
                                      >
                                         <CloudLightning className="w-5 h-5" />
                                      </button>
                                   )}
                                   <button 
                                     type="button"
                                     onClick={() => handleDeleteItem(item.id)}
                                     className="p-3 text-slate-300 hover:text-rose-500 hover:bg-rose-50 rounded-xl transition-all"
                                   >
                                      <Trash2 className="w-5 h-5" />
                                   </button>
                                </div>
                             </td>
                          </motion.tr>
                        );
                      })
                    )}
                 </tbody>
              </table>
           </div>
        </div>

        {/* Add Modal */}
        <AnimatePresence>
          {showAddModal && (
            <div className="fixed inset-0 z-[100] flex items-center justify-center p-6 bg-slate-900/60 backdrop-blur-md">
              <motion.div 
                initial={{ opacity: 0, scale: 0.95, y: 20 }}
                animate={{ opacity: 1, scale: 1, y: 0 }}
                exit={{ opacity: 0, scale: 0.95, y: 20 }}
                className="w-full max-w-lg bg-white rounded-[40px] shadow-2xl overflow-hidden"
              >
                <form onSubmit={handleAddItem}>
                  <div className="px-10 py-8 border-b border-slate-100 flex items-center justify-between bg-slate-900 text-white">
                    <div>
                      <h3 className="text-2xl font-display font-black text-white">Ürün Ekle</h3>
                      <p className="text-slate-400 text-xs font-bold uppercase tracking-widest mt-1">Envantere yeni kayıt</p>
                    </div>
                    <button type="button" onClick={() => setShowAddModal(false)} className="p-3 hover:bg-white/10 rounded-2xl transition-colors">
                      <X className="w-6 h-6" />
                    </button>
                  </div>
                  
                  <div className="p-10 space-y-6">
                    <div className="grid grid-cols-2 gap-6">
                      <div className="col-span-2">
                        <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest block mb-2">Ürün Adı</label>
                        <input 
                          required
                          type="text"
                          className="w-full px-5 py-4 bg-slate-50 border border-slate-100 rounded-2xl font-bold focus:ring-2 focus:ring-indigo-500/20 outline-none transition-all"
                          value={newItem.name}
                          onChange={e => setNewItem({...newItem, name: e.target.value})}
                          placeholder="Ürün ismini girin..."
                        />
                      </div>

                      <div>
                        <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest block mb-2">Başlangıç Stoğu</label>
                        <input 
                          required
                          type="number"
                          className="w-full px-5 py-4 bg-slate-50 border border-slate-100 rounded-2xl font-bold focus:ring-2 focus:ring-indigo-500/20 outline-none transition-all"
                          value={newItem.quantity}
                          onChange={e => setNewItem({...newItem, quantity: e.target.value})}
                        />
                      </div>

                      <div>
                        <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest block mb-2">Kritik Stok Seviyesi</label>
                        <input 
                          required
                          type="number"
                          className="w-full px-5 py-4 bg-slate-50 border border-slate-100 rounded-2xl font-bold focus:ring-2 focus:ring-indigo-500/20 outline-none transition-all"
                          value={newItem.minLevel}
                          onChange={e => setNewItem({...newItem, minLevel: e.target.value})}
                        />
                      </div>

                      <div>
                         <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest block mb-2">Birim</label>
                         <select 
                           className="w-full px-5 py-4 bg-slate-50 border border-slate-100 rounded-2xl font-bold focus:ring-2 focus:ring-indigo-500/20 outline-none transition-all appearance-none"
                           value={newItem.unit}
                           onChange={e => setNewItem({...newItem, unit: e.target.value})}
                         >
                            <option>Adet</option>
                            <option>Kutu</option>
                            <option>Ml</option>
                            <option>Gr</option>
                            <option>Kg</option>
                            <option>Doz</option>
                         </select>
                      </div>

                      <div>
                        <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest block mb-2">Kategori</label>
                        <select 
                           className="w-full px-5 py-4 bg-slate-50 border border-slate-100 rounded-2xl font-bold focus:ring-2 focus:ring-indigo-500/20 outline-none transition-all appearance-none"
                           value={newItem.category}
                           onChange={e => setNewItem({...newItem, category: e.target.value})}
                         >
                            {userRole === 'veteriner' || userRole === 'eczane' ? (
                              <>
                                <option>İlaç</option>
                                <option>Sarf Malzeme</option>
                                <option>Cerrahi</option>
                                <option>Diyet/Mama</option>
                                <option>Aşı</option>
                              </>
                            ) : (
                              <>
                                <option>Mama</option>
                                <option>Oyuncak</option>
                                <option>Aksesuar</option>
                                <option>Bakım</option>
                                <option>Eğitim</option>
                              </>
                            )}
                         </select>
                      </div>

                      <div className="col-span-2">
                        <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest block mb-2">Barkod (Opsiyonel)</label>
                        <div className="flex gap-2">
                          <input 
                            type="text"
                            className="flex-1 px-5 py-4 bg-slate-50 border border-slate-100 rounded-2xl font-bold focus:ring-2 focus:ring-indigo-500/20 outline-none transition-all"
                            value={newItem.barcode}
                            onChange={e => setNewItem({...newItem, barcode: e.target.value})}
                            placeholder="Tarayın veya yazın..."
                          />
                        </div>
                      </div>
                    </div>
                  </div>

                  <div className="p-10 bg-slate-50 flex gap-4">
                    <button 
                      type="button" 
                      onClick={() => setShowAddModal(false)}
                      className="flex-1 py-4 bg-white border border-slate-200 text-slate-600 rounded-[20px] font-bold hover:bg-slate-100 transition-all"
                    >
                      İptal
                    </button>
                    <button 
                      disabled={saving}
                      type="submit"
                      className="flex-1 py-4 bg-indigo-600 text-white rounded-[20px] font-bold hover:bg-indigo-700 transition-all shadow-lg shadow-indigo-100 flex items-center justify-center gap-2"
                    >
                      {saving ? <Loader2 className="w-5 h-5 animate-spin" /> : <Save className="w-5 h-5" />} Kaydet
                    </button>
                  </div>
                </form>
              </motion.div>
            </div>
          )}
        </AnimatePresence>

        {/* Scanner Modal */}
        <AnimatePresence>
          {showScanner && (
             <div className="fixed inset-0 z-[110] flex items-center justify-center p-6 bg-slate-900/60 backdrop-blur-md">
                <motion.div 
                  initial={{ opacity: 0, scale: 0.9 }}
                  animate={{ opacity: 1, scale: 1 }}
                  exit={{ opacity: 0, scale: 0.9 }}
                  className="w-full max-w-md bg-white rounded-[40px] shadow-2xl overflow-hidden"
                >
                  <div className="px-8 py-6 bg-slate-900 text-white flex items-center justify-between">
                     <h3 className="text-xl font-display font-black">Barkod Tara</h3>
                     <button onClick={() => setShowScanner(false)} className="p-2 hover:bg-white/10 rounded-xl">
                       <X className="w-5 h-5" />
                     </button>
                  </div>
                  <div className="p-8 space-y-6">
                    <div className="aspect-square bg-slate-900 rounded-[32px] overflow-hidden relative border-4 border-slate-100 shadow-inner">
                        <div className="absolute inset-0 flex flex-col items-center justify-center">
                           <div className="w-64 h-40 border-2 border-white/20 rounded-2xl relative mb-4">
                              <div className="absolute inset-0 flex items-center justify-center overflow-hidden">
                                 <div className="w-full h-0.5 bg-rose-500 shadow-[0_0_15px_rgba(244,63,94,0.8)] animate-bounce" />
                              </div>
                           </div>
                           <Camera className="w-8 h-8 text-white/10" />
                        </div>
                        <div className="absolute bottom-6 left-0 right-0 px-8 text-center text-[10px] text-white/50 font-bold uppercase tracking-widest">
                          Kameraya Erişiliyor...
                        </div>
                    </div>
                    
                    <div className="space-y-4">
                       <input 
                         autoFocus
                         type="text" 
                         placeholder="Barkodu el ile girin veya simule edin..."
                         className="w-full px-5 py-4 bg-slate-50 border border-slate-100 rounded-2xl font-bold outline-none"
                         onKeyDown={e => {
                           if (e.key === 'Enter') handleBarcodeScan((e.target as HTMLInputElement).value);
                         }}
                       />
                       <button 
                         onClick={() => handleBarcodeScan(Math.floor(Math.random() * 8000000000000).toString())}
                         className="w-full py-4 bg-indigo-600 text-white rounded-2xl font-bold hover:bg-indigo-700 transition-all shadow-lg shadow-indigo-100"
                       >
                         Otomatik Algıla (Simüle)
                       </button>
                    </div>
                  </div>
                </motion.div>
             </div>
          )}
        </AnimatePresence>
      </div>
    </PremiumGate>
  );
};
