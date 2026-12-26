import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { 
  Pill, 
  MapPin, 
  Clock, 
  AlertCircle, 
  Search, 
  Plus, 
  Activity, 
  TrendingUp, 
  ShieldCheck, 
  Package, 
  Users, 
  FileText,
  Calendar,
  Settings,
  Bell,
  Trash2,
  Edit2,
  Loader2,
  Sparkles,
  ChevronRight,
  Barcode,
  Truck,
  X
} from 'lucide-react';
import { PremiumBadge } from './PremiumBadge';
import { UsageMeter } from './UsageMeter';
import { db } from '../lib/firebase';
import { collection, query, where, onSnapshot, addDoc, updateDoc, deleteDoc, doc, serverTimestamp } from 'firebase/firestore';
import { useAuth } from '../context/AuthContext';
import { chatWithAI } from '../services/gemini';

interface InventoryItem {
  id: string;
  name: string;
  stock: number;
  minStock: number;
  group: string;
  price: number;
  expiryDate: string;
  barcode: string;
  updatedAt?: any;
}

export const PharmacyDashboard: React.FC = () => {
  const { user } = useAuth();
  const [activeTab, setActiveTab] = useState<'inventory' | 'duty' | 'orders' | 'ai_assistant'>('inventory');
  const [inventory, setInventory] = useState<InventoryItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [showAddModal, setShowAddModal] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [saveError, setSaveError] = useState<string | null>(null);
  const [newItem, setNewItem] = useState({ name: '', stock: 0, minStock: 5, group: 'Antibiyotik', price: 0, expiryDate: '', barcode: '' });
  const [aiReport, setAiReport] = useState<string | null>(null);
  const [analyzing, setAnalyzing] = useState(false);

  const emptyItem = { name: '', stock: 0, minStock: 5, group: 'Antibiyotik', price: 0, expiryDate: '', barcode: '' };
  const closeModal = () => {
    setShowAddModal(false);
    setEditingId(null);
    setSaveError(null);
    setNewItem(emptyItem);
  };

  useEffect(() => {
    if (!user?.uid) {
      setInventory([]);
      setLoading(false);
      return;
    }
    const q = query(
      collection(db, 'pharmacy_inventory'),
      where('userId', '==', user.uid)
    );

    const unsub = onSnapshot(q, (snap) => {
      const items = snap.docs
        .map(d => ({ id: d.id, ...d.data() } as InventoryItem & { createdAt?: any }))
        .sort((a, b) => (b.createdAt?.seconds ?? 0) - (a.createdAt?.seconds ?? 0));
      setInventory(items);
      setLoading(false);
    }, (err) => {
      console.error('Pharmacy inventory snapshot error:', err);
      setLoading(false);
    });

    return () => unsub();
  }, [user?.uid]);

  const handleAddItem = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user?.uid) return;
    setSaveError(null);
    const payload = {
      name: newItem.name.trim(),
      group: newItem.group,
      barcode: newItem.barcode.trim(),
      expiryDate: newItem.expiryDate,
      stock: Math.max(0, Number(newItem.stock) || 0),
      minStock: Math.max(0, Number(newItem.minStock) || 0),
      price: Math.max(0, Number(newItem.price) || 0),
      updatedAt: serverTimestamp(),
    };
    try {
      if (editingId) {
        await updateDoc(doc(db, 'pharmacy_inventory', editingId), payload);
      } else {
        await addDoc(collection(db, 'pharmacy_inventory'), {
          ...payload,
          userId: user.uid,
          createdAt: serverTimestamp()
        });
      }
      closeModal();
    } catch (err) {
      console.error('Pharmacy inventory save error:', err);
      setSaveError('İlaç kaydedilirken bir hata oluştu. Lütfen tekrar deneyin.');
    }
  };

  const deleteItem = async (id: string) => {
    if (!window.confirm('Bu ilacı silmek istediğinize emin misiniz?')) return;
    try {
      await deleteDoc(doc(db, 'pharmacy_inventory', id));
    } catch (err) {
      console.error('Pharmacy inventory delete error:', err);
    }
  };

  const generateAIReport = async () => {
    setAnalyzing(true);
    try {
      const stockSummary = inventory.map(i => `${i.name}: ${i.stock} adet (Kritik: ${i.minStock})`).join(', ');
      const prompt = `Sen bir eczane yönetim asistanısın. Şu anki stok durumuna göre (Stoklar: ${stockSummary}) bana stratejik bir analiz yap. Hangi ilaçlar bitmek üzere? Hangi ilaçların son kullanma tarihine (SKT) dikkat edilmeli? Gelecek ay için hangi ilaçlardan daha fazla sipariş verilmeli? Kısa ve öz, maddeler halinde profesyonel bir rapor ver.`;
      const result = await chatWithAI(prompt, [], undefined, undefined, 'eczane', 'pharmacy_panel');
      setAiReport(result.text); // result is object, need result.text
    } catch (err) {
      console.error(err);
    } finally {
      setAnalyzing(false);
    }
  };

  const filteredInventory = inventory.filter(i => 
    (i.name || '').toLowerCase().includes(searchTerm.toLowerCase()) || 
    (i.group || '').toLowerCase().includes(searchTerm.toLowerCase()) ||
    (i.barcode || '').includes(searchTerm)
  );

  const criticalItems = inventory.filter(i => i.stock <= i.minStock);

  return (
    <div className="space-y-8 animate-in fade-in duration-500 pb-20">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-3">
            <h1 className="text-3xl font-display font-black text-slate-900 leading-tight">Vera Eczane <span className="text-rose-600">Pro</span></h1>
            <PremiumBadge />
          </div>
          <p className="text-slate-500 font-medium">İleri Düzey Envanter & Akıllı Nöbet Yönetimi</p>
        </div>
        <div className="flex gap-2">
           <div className="flex items-center gap-1.5 px-4 py-2 bg-rose-50 text-rose-600 rounded-2xl text-xs font-black uppercase tracking-widest border border-rose-100 shadow-sm shadow-rose-100/50">
              <Clock className="w-4 h-4 animate-pulse" />
              Nöbetçi Modu: PASİF
           </div>
           <button onClick={() => { setEditingId(null); setSaveError(null); setNewItem(emptyItem); setShowAddModal(true); }} className="px-6 py-3 bg-indigo-600 text-white rounded-2xl font-bold text-xs uppercase tracking-widest shadow-xl shadow-indigo-100 hover:bg-indigo-700 transition-all flex items-center gap-2">
              <Plus className="w-4 h-4" /> İlaç Ekle
           </button>
        </div>
      </div>

      {/* Stats Overview */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        {[
          { label: 'Stoktaki İlaç', value: inventory.length.toString(), icon: Pill, color: 'text-indigo-600', bg: 'bg-indigo-50' },
          { label: 'Kritik Stok', value: criticalItems.length.toString(), icon: AlertCircle, color: 'text-rose-600', bg: 'bg-rose-50' },
          { label: 'Toplam Değer', value: `₺${inventory.reduce((acc, i) => acc + (i.price * i.stock), 0).toLocaleString('tr-TR')}`, icon: TrendingUp, color: 'text-emerald-600', bg: 'bg-emerald-50' },
          { label: 'Son Güncellenme', value: inventory.length > 0 ? 'Bugün' : '-', icon: Clock, color: 'text-amber-600', bg: 'bg-amber-50' },
        ].map((stat, i) => (
          <div key={i} className="bg-white p-6 rounded-[32px] border border-slate-100 shadow-sm flex items-center gap-4">
            <div className={`w-12 h-12 ${stat.bg} ${stat.color} rounded-2xl flex items-center justify-center`}>
              <stat.icon className="w-6 h-6" />
            </div>
            <div>
              <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest leading-none mb-1">{stat.label}</p>
              <h4 className="text-xl font-black text-slate-900">{stat.value}</h4>
            </div>
          </div>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        <div className="lg:col-span-2 space-y-6">
          <div className="bg-white rounded-[40px] border border-slate-200 overflow-hidden shadow-sm">
            <div className="p-8 border-b border-slate-100 flex items-center justify-between">
               <div className="flex bg-slate-50 p-1 rounded-2xl">
                  {['inventory', 'duty', 'orders', 'ai_assistant'].map((tab) => (
                    <button
                      key={tab}
                      onClick={() => setActiveTab(tab as any)}
                      className={`px-4 py-2 rounded-xl text-xs font-black uppercase tracking-widest transition-all ${activeTab === tab ? 'bg-white text-indigo-600 shadow-sm' : 'text-slate-400 hover:text-slate-600'}`}
                    >
                      {tab === 'inventory' ? 'ENVANTER' : tab === 'duty' ? 'NÖBET' : tab === 'orders' ? 'SİPARİŞLER' : 'AI ASİSTAN'}
                    </button>
                  ))}
               </div>
            </div>

            <div className="p-8">
               {activeTab === 'inventory' && (
                 <div className="space-y-4">
                    <div className="relative group mb-6">
                       <Search className="w-5 h-5 absolute left-4 top-1/2 -translate-y-1/2 text-slate-400 group-focus-within:text-indigo-600 transition-colors" />
                       <input 
                        type="text" 
                        value={searchTerm}
                        onChange={(e) => setSearchTerm(e.target.value)}
                        placeholder="İlaç adı, grubu veya barkod (000...)" 
                        className="w-full pl-12 pr-6 py-4 bg-slate-50 border border-slate-100 rounded-2xl outline-none focus:bg-white focus:ring-4 focus:ring-indigo-100 transition-all font-medium"
                       />
                    </div>
                    
                    {loading ? (
                      <div className="flex flex-col items-center justify-center py-20 gap-3">
                         <Loader2 className="w-10 h-10 text-indigo-200 animate-spin" />
                         <p className="text-xs font-black text-slate-400 uppercase tracking-widest">Envanter Yükleniyor...</p>
                      </div>
                    ) : filteredInventory.length === 0 ? (
                      <div className="text-center py-20 text-slate-400">
                         <Package className="w-16 h-16 mx-auto mb-4 opacity-20" />
                         <p className="text-sm font-medium">Aranan kriterlere uygun ilaç bulunamadı.</p>
                      </div>
                    ) : (
                      <div className="grid gap-3">
                        {filteredInventory.map((item) => (
                          <motion.div 
                            layout
                            key={item.id} 
                            className="p-4 bg-white border border-slate-100 rounded-2xl flex items-center justify-between hover:border-indigo-100 hover:shadow-md transition-all group"
                          >
                             <div className="flex items-center gap-4">
                                <div className={`w-12 h-12 ${item.stock <= item.minStock ? 'bg-rose-50 text-rose-500' : 'bg-indigo-50 text-indigo-500'} rounded-xl flex items-center justify-center shrink-0`}>
                                   <Pill className="w-6 h-6" />
                                </div>
                                <div>
                                   <h6 className="text-sm font-black text-slate-900">{item.name}</h6>
                                   <div className="flex items-center gap-2 mt-0.5">
                                      <span className="text-[10px] text-slate-400 font-bold uppercase tracking-widest">{item.group}</span>
                                      <span className="w-1 h-1 bg-slate-300 rounded-full" />
                                      <span className="text-[10px] text-slate-400 font-mono tracking-tighter">{item.barcode}</span>
                                   </div>
                                </div>
                             </div>
                             <div className="flex items-center gap-6">
                                <div className="text-right">
                                   <p className={`text-sm font-black ${item.stock <= item.minStock ? 'text-rose-600' : 'text-slate-900'}`}>{item.stock} ADET</p>
                                   <p className="text-[10px] text-slate-400 font-bold uppercase tracking-widest leading-none">SKT: {item.expiryDate || 'Belirtilmedi'}</p>
                                </div>
                                <div className="flex gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                                   <button
                                     type="button"
                                     onClick={() => {
                                       setEditingId(item.id);
                                       setSaveError(null);
                                       setNewItem({
                                         name: item.name || '',
                                         stock: Number(item.stock) || 0,
                                         minStock: Number(item.minStock) || 0,
                                         group: item.group || 'Antibiyotik',
                                         price: Number(item.price) || 0,
                                         expiryDate: item.expiryDate || '',
                                         barcode: item.barcode || '',
                                       });
                                       setShowAddModal(true);
                                     }}
                                     className="p-2 bg-slate-50 text-slate-400 hover:text-indigo-600 hover:bg-indigo-50 rounded-lg transition-all"
                                     aria-label="İlacı düzenle"
                                   >
                                      <Edit2 className="w-4 h-4" />
                                   </button>
                                   <button onClick={() => deleteItem(item.id)} className="p-2 bg-slate-50 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded-lg transition-all" aria-label="İlacı sil">
                                      <Trash2 className="w-4 h-4" />
                                   </button>
                                </div>
                             </div>
                          </motion.div>
                        ))}
                      </div>
                    )}
                 </div>
               )}
               {activeTab === 'duty' && (
                 <div className="space-y-6">
                    <div className="bg-slate-50 rounded-3xl p-6 border border-slate-100 flex items-center justify-between">
                       <div className="flex items-center gap-4">
                          <div className="w-12 h-12 bg-white rounded-2xl flex items-center justify-center shadow-sm text-rose-500">
                             <Clock className="w-6 h-6" />
                          </div>
                          <div>
                             <h4 className="text-base font-black text-slate-900">Nöbetçi Eczane Takvimi</h4>
                             <p className="text-xs text-slate-500 font-medium tracking-tight">İl Sağlık Müdürlüğü senkronizasyonu aktif.</p>
                          </div>
                       </div>
                       <button className="px-5 py-2 bg-white border border-slate-200 rounded-xl text-xs font-black uppercase tracking-widest text-slate-600 hover:bg-slate-100 transition-all">
                          Verileri Güncelle
                       </button>
                    </div>

                    <div className="grid grid-cols-7 gap-2">
                       {['Pzt', 'Sal', 'Çar', 'Per', 'Cum', 'Cmt', 'Paz'].map(d => (
                         <div key={d} className="text-center py-2 text-[9px] font-black text-slate-400 uppercase tracking-[0.2em]">{d}</div>
                       ))}
                       {Array.from({ length: 31 }).map((_, i) => {
                         const isDuty = i === 14 || i === 28;
                         return (
                            <div 
                              key={i} 
                              className={`aspect-square rounded-2xl border flex flex-col items-center justify-center gap-1 group cursor-pointer transition-all ${isDuty ? 'bg-rose-50 border-rose-200 text-rose-600 shadow-sm shadow-rose-100' : 'bg-white border-slate-100 hover:border-indigo-200'}`}
                            >
                               <span className={`text-xs font-black ${isDuty ? 'text-rose-700' : 'text-slate-400 group-hover:text-indigo-600'}`}>{i + 1}</span>
                               {isDuty && <div className="w-1 h-1 bg-rose-500 rounded-full animate-pulse" />}
                            </div>
                         );
                       })}
                    </div>

                    <div className="p-6 bg-indigo-50 border border-indigo-100 rounded-3xl">
                       <div className="flex items-center gap-2 text-indigo-600 mb-2">
                          <AlertCircle className="w-4 h-4" />
                          <span className="text-[10px] font-black uppercase tracking-widest">Bilgilendirme</span>
                       </div>
                       <p className="text-xs font-medium text-slate-600 leading-relaxed">
                          Sıradaki nöbetiniz <b>15 Mayıs</b> tarihinde başlayacaktır. Lütfen nöbet öncesi <b>Kritik Stok</b> seviyelerini kontrol ediniz ve levha aydınlatmalarını test ediniz.
                       </p>
                    </div>
                 </div>
               )}
               {activeTab === 'orders' && (
                 <div className="space-y-6">
                    <div className="flex items-center justify-between">
                       <h4 className="text-lg font-black text-slate-900">Depo Sipariş Yönetimi</h4>
                       <button className="flex items-center gap-2 text-indigo-600 text-xs font-black uppercase tracking-widest hover:translate-x-1 transition-transform">
                          Yeni Sipariş Oluştur <ChevronRight className="w-4 h-4" />
                       </button>
                    </div>
                    
                    <div className="space-y-3">
                       {[
                         { id: '#ORD-992', vendor: 'Hedef Ecza', count: 42, status: 'Yolda', date: 'Bugün' },
                         { id: '#ORD-988', vendor: 'Selçuk Ecza', count: 12, status: 'Onaylandı', date: 'Dün' },
                         { id: '#ORD-985', vendor: 'Hedef Ecza', count: 85, status: 'Tamamlandı', date: '3 gün önce' },
                       ].map((order, i) => (
                         <div key={i} className="p-5 bg-white border border-slate-100 rounded-[32px] flex items-center justify-between hover:shadow-lg transition-all group">
                            <div className="flex items-center gap-4">
                               <div className="w-12 h-12 bg-slate-50 text-slate-400 group-hover:text-indigo-600 group-hover:bg-indigo-50 rounded-2xl flex items-center justify-center transition-all">
                                  <Truck className="w-6 h-6" />
                               </div>
                               <div>
                                  <h6 className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-0.5">{order.id}</h6>
                                  <h4 className="text-sm font-bold text-slate-900">{order.vendor}</h4>
                               </div>
                            </div>
                            <div className="text-right">
                               <div className={`px-3 py-1 rounded-full text-[9px] font-black uppercase tracking-widest mb-1 ${order.status === 'Yolda' ? 'bg-amber-100 text-amber-600' : order.status === 'Tamamlandı' ? 'bg-emerald-100 text-emerald-600' : 'bg-slate-100 text-slate-600'}`}>
                                  {order.status}
                               </div>
                               <p className="text-[10px] text-slate-400 font-bold">{order.count} Kalem • {order.date}</p>
                            </div>
                         </div>
                       ))}
                    </div>
                 </div>
               )}
               {activeTab === 'ai_assistant' && (
                 <div className="space-y-6">
                    <div className="p-8 bg-gradient-to-br from-indigo-600 to-violet-700 rounded-[40px] text-white relative overflow-hidden shadow-2xl">
                       <div className="absolute top-0 right-0 p-8 opacity-20 ornament">
                          <Sparkles className="w-32 h-32" />
                       </div>
                       <div className="relative z-10 space-y-6">
                          <div>
                             <h4 className="text-2xl font-display font-black mb-2">PatiSağlık AI Envanter Analizi</h4>
                             <p className="text-indigo-100 text-sm font-medium max-w-lg opacity-80">
                                Tüm stok verilerini analiz ederek gelecek operasyonlarınız için size stratejik tavsiyeler verir.
                             </p>
                          </div>
                          
                          <button 
                            onClick={generateAIReport}
                            disabled={analyzing || inventory.length === 0}
                            className="px-10 py-5 bg-white text-indigo-600 rounded-3xl font-black text-xs uppercase tracking-widest shadow-xl hover:scale-105 transition-all active:scale-95 disabled:opacity-50 flex items-center gap-3"
                          >
                             {analyzing ? <Loader2 className="w-5 h-5 animate-spin" /> : <Activity className="w-5 h-5" />}
                             {analyzing ? 'ANALİZ EDİLİYOR...' : 'AKILLI RAPOR OLUŞTUR'}
                          </button>
                       </div>
                    </div>

                    <AnimatePresence mode="wait">
                      {aiReport && (
                        <motion.div 
                          initial={{ opacity: 0, y: 20 }}
                          animate={{ opacity: 1, y: 0 }}
                          className="p-8 bg-white border-2 border-indigo-50 rounded-[40px] shadow-sm relative"
                        >
                           <div className="absolute top-6 right-8 text-[9px] font-black text-indigo-300 uppercase tracking-widest">
                              PATİSAĞLIK AI • STOK ANALİZİ
                           </div>
                           <div className="prose prose-sm prose-indigo max-w-none">
                              <div className="whitespace-pre-wrap text-slate-600 font-medium leading-relaxed">
                                {aiReport}
                              </div>
                           </div>
                        </motion.div>
                      )}
                    </AnimatePresence>
                 </div>
               )}
            </div>
          </div>
        </div>

        <div className="space-y-6">
          <div className="bg-slate-900 rounded-[40px] p-8 text-white relative overflow-hidden shadow-xl">
             <div className="absolute top-0 right-0 p-4 opacity-10">
                <ShieldCheck className="w-32 h-32" />
             </div>
             <h4 className="text-lg font-black mb-1">Eczane Güvenliği</h4>
             <p className="text-slate-400 text-xs font-medium mb-6">ITS (İlaç Takip Sistemi) ile tam entegre.</p>
             <UsageMeter compact />
             <div className="mt-8 pt-6 border-t border-white/10 space-y-4">
                <div className="flex items-center justify-between text-[10px] font-black uppercase tracking-widest">
                   <span className="text-slate-400">Lisans Durumu</span>
                   <span className="text-emerald-400">AKTİF</span>
                </div>
                <div className="flex items-center justify-between text-[10px] font-black uppercase tracking-widest">
                   <span className="text-slate-400">Veri Yedekleme</span>
                   <span className="text-indigo-400">12 Dakika Önce</span>
                </div>
             </div>
          </div>

          <div className="bg-white rounded-[40px] border border-slate-200 p-8 shadow-sm">
             <div className="flex items-center justify-between mb-6">
               <h4 className="text-sm font-black text-slate-900 uppercase tracking-widest">Kritik Stok Uyarısı</h4>
               <span className="px-2 py-0.5 bg-rose-100 text-rose-600 rounded-lg text-[9px] font-black">{criticalItems.length}</span>
             </div>
             <div className="space-y-3">
                {criticalItems.length === 0 ? (
                   <div className="py-4 text-center">
                      <ShieldCheck className="w-8 h-8 text-emerald-200 mx-auto mb-2" />
                      <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">Tüm stoklar güvenli</p>
                   </div>
                ) : (
                  criticalItems.slice(0, 3).map((item, i) => (
                    <div key={i} className="group p-3 bg-rose-50/50 rounded-2xl border border-rose-100/50 flex flex-col gap-1">
                       <h6 className="text-xs font-black text-slate-800">{item.name}</h6>
                       <div className="flex items-center justify-between">
                          <p className="text-[10px] text-rose-600 font-bold uppercase">{item.stock} / {item.minStock} ADET</p>
                          <button type="button" onClick={() => setActiveTab('orders')} className="text-[9px] font-black text-indigo-600 uppercase tracking-widest hover:underline decoration-2 underline-offset-4">Sipariş ver</button>
                       </div>
                    </div>
                  ))
                )}
             </div>
          </div>

          <div className="bg-white rounded-[40px] border border-slate-200 p-8 shadow-sm">
             <div className="flex items-center justify-between mb-6">
                <h4 className="text-sm font-black text-slate-900 uppercase tracking-widest">Hızlı Kayıt</h4>
                <div className="p-1 px-2 bg-slate-50 rounded-lg text-[10px] font-black text-slate-400">LOG</div>
             </div>
             <div className="space-y-6">
                {inventory.length > 0 ? (
                  inventory.slice(0, 5).map((item, i) => (
                    <div key={i} className="flex gap-4">
                       <div className={`w-10 h-10 ${item.stock <= item.minStock ? 'bg-rose-50 text-rose-500' : 'bg-slate-50 text-slate-400'} rounded-xl flex items-center justify-center shrink-0`}>
                          {item.stock <= item.minStock ? <AlertCircle className="w-5 h-5" /> : <Package className="w-5 h-5" />}
                       </div>
                       <div>
                          <h6 className="text-[11px] font-black text-slate-800 leading-tight">{item.stock <= item.minStock ? 'Kritik Stok Uyarısı' : 'Envanter Güncelleme'}</h6>
                          <p className="text-[10px] text-slate-400 font-bold">{item.name} • {item.updatedAt ? (item.updatedAt.toDate ? item.updatedAt.toDate().toLocaleDateString('tr-TR') : 'Şimdi') : 'Şimdi'}</p>
                       </div>
                    </div>
                  ))
                ) : (
                  <p className="text-[10px] text-slate-400 font-black italic text-center py-4 uppercase">Henüz aktivite yok</p>
                )}
             </div>
          </div>
        </div>
      </div>

      {/* Add Item Modal */}
      <AnimatePresence>
        {showAddModal && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
            <motion.div 
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={closeModal}
              className="absolute inset-0 bg-slate-900/60 backdrop-blur-sm"
            />
            <motion.div 
              initial={{ opacity: 0, scale: 0.9, y: 20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.9, y: 20 }}
              className="relative w-full max-w-xl bg-white rounded-[40px] shadow-2xl overflow-hidden"
            >
              <div className="p-8 border-b border-slate-100 flex items-center justify-between">
                <div className="flex items-center gap-4">
                  <div className="w-12 h-12 bg-indigo-50 text-indigo-600 rounded-2xl flex items-center justify-center">
                    {editingId ? <Edit2 className="w-6 h-6" /> : <Plus className="w-6 h-6" />}
                  </div>
                  <div>
                    <h3 className="text-xl font-display font-black text-slate-900">{editingId ? 'İlaç Kaydını Düzenle' : 'Yeni İlaç Kaydı'}</h3>
                    <p className="text-xs text-slate-500 font-medium tracking-tight">Katalog verilerini eksiksiz doldurunuz.</p>
                  </div>
                </div>
                <button type="button" onClick={closeModal} className="p-2 hover:bg-slate-50 rounded-xl transition-colors">
                  <X className="w-5 h-5 text-slate-400" />
                </button>
              </div>

              <form onSubmit={handleAddItem} className="p-8 space-y-6">
                {saveError && (
                  <div className="p-4 bg-rose-50 border border-rose-200 rounded-2xl text-rose-700 text-xs font-bold">
                    {saveError}
                  </div>
                )}
                <div className="grid grid-cols-2 gap-4">
                  <div className="col-span-2">
                    <label className="block text-[10px] font-black text-slate-400 uppercase tracking-widest mb-2 ml-4">İlaç Adı</label>
                    <input 
                      type="text" 
                      required
                      value={newItem.name}
                      onChange={e => setNewItem({...newItem, name: e.target.value})}
                      className="w-full px-6 py-4 bg-slate-50 border border-slate-100 rounded-2xl outline-none focus:bg-white focus:ring-4 focus:ring-indigo-100 transition-all font-bold text-sm"
                      placeholder="Örn: Cefo 500mg"
                    />
                  </div>
                  <div>
                    <label className="block text-[10px] font-black text-slate-400 uppercase tracking-widest mb-2 ml-4">Grup</label>
                    <select 
                      value={newItem.group}
                      onChange={e => setNewItem({...newItem, group: e.target.value})}
                      className="w-full px-6 py-4 bg-slate-50 border border-slate-100 rounded-2xl outline-none focus:bg-white focus:ring-4 focus:ring-indigo-100 transition-all font-bold text-sm appearance-none"
                    >
                      <option>Antibiyotik</option>
                      <option>Analjezik</option>
                      <option>Vitamin</option>
                      <option>Oftalmik</option>
                      <option>Dermatolojik</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-[10px] font-black text-slate-400 uppercase tracking-widest mb-2 ml-4">Barkod</label>
                    <div className="relative">
                      <Barcode className="w-4 h-4 absolute left-4 top-1/2 -translate-y-1/2 text-slate-400" />
                      <input 
                        type="text" 
                        value={newItem.barcode}
                        onChange={e => setNewItem({...newItem, barcode: e.target.value})}
                        className="w-full pl-12 pr-6 py-4 bg-slate-50 border border-slate-100 rounded-2xl outline-none focus:bg-white focus:ring-4 focus:ring-indigo-100 transition-all font-bold text-sm"
                        placeholder="869..."
                      />
                    </div>
                  </div>
                  <div>
                     <label className="block text-[10px] font-black text-slate-400 uppercase tracking-widest mb-2 ml-4">Stok Miktarı</label>
                     <input 
                        type="number" 
                        min={0}
                        required
                        value={newItem.stock}
                        onChange={e => setNewItem({...newItem, stock: Math.max(0, parseInt(e.target.value, 10) || 0)})}
                        className="w-full px-6 py-4 bg-slate-50 border border-slate-100 rounded-2xl outline-none focus:bg-white focus:ring-4 focus:ring-indigo-100 transition-all font-bold text-sm"
                     />
                  </div>
                  <div>
                     <label className="block text-[10px] font-black text-slate-400 uppercase tracking-widest mb-2 ml-4">Min. Stok (Kritik)</label>
                     <input 
                        type="number" 
                        min={0}
                        required
                        value={newItem.minStock}
                        onChange={e => setNewItem({...newItem, minStock: Math.max(0, parseInt(e.target.value, 10) || 0)})}
                        className="w-full px-6 py-4 bg-slate-50 border border-slate-100 rounded-2xl outline-none focus:bg-white focus:ring-4 focus:ring-indigo-100 transition-all font-bold text-sm"
                     />
                  </div>
                  <div>
                     <label className="block text-[10px] font-black text-slate-400 uppercase tracking-widest mb-2 ml-4">Birim Fiyat (₺)</label>
                     <input 
                        type="number" 
                        min={0}
                        step="0.01"
                        required
                        value={newItem.price}
                        onChange={e => setNewItem({...newItem, price: Math.max(0, parseFloat(e.target.value) || 0)})}
                        className="w-full px-6 py-4 bg-slate-50 border border-slate-100 rounded-2xl outline-none focus:bg-white focus:ring-4 focus:ring-indigo-100 transition-all font-bold text-sm"
                     />
                  </div>
                  <div>
                     <label className="block text-[10px] font-black text-slate-400 uppercase tracking-widest mb-2 ml-4">SKT</label>
                     <input 
                        type="date" 
                        required
                        value={newItem.expiryDate}
                        onChange={e => setNewItem({...newItem, expiryDate: e.target.value})}
                        className="w-full px-6 py-4 bg-slate-50 border border-slate-100 rounded-2xl outline-none focus:bg-white focus:ring-4 focus:ring-indigo-100 transition-all font-bold text-sm"
                     />
                  </div>
                </div>

                <div className="flex gap-3">
                   <button 
                    type="button"
                    onClick={closeModal}
                    className="flex-1 py-5 bg-slate-100 text-slate-600 rounded-[24px] font-black text-xs uppercase tracking-widest hover:bg-slate-200 transition-all"
                   >
                    İPTAL
                   </button>
                   <button 
                    type="submit"
                    className="flex-[2] py-5 bg-indigo-600 text-white rounded-[24px] font-black text-xs uppercase tracking-widest hover:bg-indigo-700 shadow-xl shadow-indigo-100 transition-all active:scale-95"
                   >
                    {editingId ? 'DEĞİŞİKLİKLERİ KAYDET' : 'KAYDI TAMAMLA'}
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

