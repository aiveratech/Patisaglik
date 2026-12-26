import React, { useState, useEffect } from 'react';
import { 
  ShoppingBag, 
  Package, 
  TrendingUp, 
  Search, 
  BarChart3,
  Box,
  AlertCircle,
  Plus,
  Database,
  Upload,
  X,
  Loader2,
  Save,
  Trash2
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { db } from '../lib/firebase';
import { collection, query, where, onSnapshot, addDoc, deleteDoc, doc, serverTimestamp } from 'firebase/firestore';
import { useAuth } from '../context/AuthContext';
import { chatWithAI, extractJsonObject } from '../services/gemini';
import { PremiumBadge } from './PremiumBadge';

export const PetShopDashboard: React.FC<{ onOpenAI?: () => void }> = ({ onOpenAI }) => {
  const { user } = useAuth();
  const [inventory, setInventory] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [showAnalysisModal, setShowAnalysisModal] = useState(false);
  const [showAddModal, setShowAddModal] = useState(false);
  const [showCatalogModal, setShowCatalogModal] = useState(false);
  const [catalogImage, setCatalogImage] = useState('');
  const [catalogLoading, setCatalogLoading] = useState(false);
  const [catalogError, setCatalogError] = useState<string | null>(null);
  const [addError, setAddError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [newProduct, setNewProduct] = useState({
    name: '',
    brand: '',
    category: 'Mama',
    price: '',
    stock: '',
    imageUrl: '',
    description: ''
  });

  useEffect(() => {
    if (!user?.uid) {
      setInventory([]);
      setLoading(false);
      return;
    }

    const q = query(
      collection(db, 'pet_shop_inventory'),
      where('petShopId', '==', user.uid)
    );

    const unsubscribe = onSnapshot(q, (snapshot) => {
      const items = snapshot.docs.map(d => ({
        id: d.id,
        ...d.data()
      }));
      setInventory(items);
      setLoading(false);
    }, (error) => {
      console.error('Pet shop inventory snapshot error:', error);
      setLoading(false);
    });

    return () => unsubscribe();
  }, [user?.uid]);

  const handleAddProduct = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user?.uid) return;
    setAddError(null);
    setSaving(true);
    try {
      const stockNum = Math.max(0, parseInt(newProduct.stock, 10) || 0);
      await addDoc(collection(db, 'pet_shop_inventory'), {
        ...newProduct,
        petShopId: user.uid,
        price: Math.max(0, parseFloat(newProduct.price) || 0),
        stock: stockNum,
        quantity: stockNum,
        createdAt: serverTimestamp()
      });
      setShowAddModal(false);
      setNewProduct({ name: '', brand: '', category: 'Mama', price: '', stock: '', imageUrl: '', description: '' });
    } catch (error) {
      console.error('Error adding product:', error);
      setAddError('Ürün kaydedilirken bir hata oluştu. Lütfen tekrar deneyin.');
    } finally {
      setSaving(false);
    }
  };

  const handleCatalogFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      setCatalogError('Lütfen yalnızca görsel dosyası seçin.');
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      setCatalogError('Görsel boyutu en fazla 5 MB olabilir.');
      return;
    }
    setCatalogError(null);
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setCatalogImage(reader.result);
      }
    };
    reader.readAsDataURL(file);
  };

  const handleAICatalog = async () => {
    const imagePayload = catalogImage.startsWith('data:image/') ? catalogImage : undefined;
    if (!imagePayload) {
      setCatalogError('Lütfen cihazınızdan bir ürün fotoğrafı seçin (max 5 MB).');
      return;
    }
    setCatalogError(null);
    setCatalogLoading(true);
    try {
      const prompt = `Bu pet shop ürün görselini analiz et. Ürün adı, marka, kategori, bir satış fiyatı önerisi, stok adedi (varsayılan 50 yap) ve SEO uyumlu kısa bir açıklama oluştur. Yanıtı JSON formatında ver: { "name": "", "brand": "", "category": "", "price": 0, "stock": 50, "description": "" }`;
      
      const response = await chatWithAI(prompt, [], imagePayload, undefined, 'pet_shop', 'shop_panel');
      const data = extractJsonObject<{
        name?: string;
        brand?: string;
        category?: string;
        price?: number;
        stock?: number;
        description?: string;
      }>(response.rawText || response.text);
      if (!data) throw new Error('Invalid JSON');
      
      setNewProduct({
        name: data.name || '',
        brand: data.brand || '',
        category: data.category || 'Mama',
        price: String(data.price ?? 0),
        stock: String(data.stock ?? 50),
        imageUrl: '',
        description: data.description || ''
      });
      setAddError(null);
      setShowCatalogModal(false);
      setShowAddModal(true);
    } catch (error) {
      console.error('Error analyzing image:', error);
      setCatalogError('Analiz başarısız oldu. Lütfen geçerli bir ürün görseli yükleyin.');
    } finally {
      setCatalogLoading(false);
    }
  };

  const handleDeleteProduct = async (id: string) => {
    if (!confirm('Bu ürünü silmek istediğinize emin misiniz?')) return;
    try {
      await deleteDoc(doc(db, 'pet_shop_inventory', id));
    } catch (error) {
      console.error('Error deleting product:', error);
    }
  };

  const filteredInventory = inventory.filter(item => 
    (item.name || '').toLowerCase().includes(searchTerm.toLowerCase()) ||
    (item.brand || '').toLowerCase().includes(searchTerm.toLowerCase())
  );

  return (
    <div className="flex flex-col gap-6 animate-in fade-in duration-500 pb-20">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-display font-black text-slate-900">Pet Shop Yönetimi</h1>
          <p className="text-slate-500 font-medium text-sm">Envanter, Pazar Analizi & AI Destek</p>
        </div>
        <PremiumBadge />
      </div>

      {/* Metrics Row */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        {[
          { label: 'Stoktaki Ürünler', value: inventory.length.toString(), icon: Box, color: 'text-indigo-600', bg: 'bg-indigo-50' },
          { label: 'Toplam Stok', value: inventory.reduce((acc, item) => acc + Number(item.stock || 0), 0).toString(), icon: Package, color: 'text-emerald-600', bg: 'bg-emerald-50' },
          { label: 'Kritik Stok', value: inventory.filter(item => Number(item.stock || 0) < 10).length.toString(), icon: AlertCircle, color: 'text-rose-600', bg: 'bg-rose-50' },
          { label: 'Envanter Değeri', value: `₺${inventory.reduce((acc, item) => acc + (Number(item.price || 0) * Number(item.stock || 0)), 0).toLocaleString('tr-TR')}`, icon: BarChart3, color: 'text-amber-600', bg: 'bg-amber-50' },
        ].map((stat, i) => (
          <div key={i} className="bg-white p-6 rounded-[32px] border border-slate-100 shadow-sm group hover:border-indigo-100 transition-all">
            <div className={`w-12 h-12 ${stat.bg} ${stat.color} rounded-2xl flex items-center justify-center mb-4 transition-transform group-hover:scale-110`}>
              <stat.icon className="w-6 h-6" />
            </div>
            <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">{stat.label}</p>
            <h4 className="text-2xl font-display font-black text-slate-900 mt-1">{stat.value}</h4>
          </div>
        ))}
      </div>

      {/* Market Intelligence & Loyalty Row */}
      <div className="grid grid-cols-1 lg:grid-cols-4 gap-6">
        <div className="lg:col-span-2 bg-slate-900 text-white p-8 rounded-[40px] relative overflow-hidden group">
          <TrendingUp className="absolute right-0 bottom-0 w-64 h-64 -mb-16 -mr-16 text-white/5 group-hover:scale-110 transition-transform duration-700" />
          <div className="relative z-10">
            <div className="flex items-center gap-3 mb-6">
              <span className="px-3 py-1 bg-indigo-500 text-white text-[10px] font-bold rounded-full uppercase tracking-tighter">Pazar Zekası</span>
              <span className="text-indigo-300 text-[10px] font-bold uppercase tracking-widest">Canlı Fiyat Takibi</span>
            </div>
            <h3 className="text-3xl font-display font-black mb-4">Türkiye Mama Piyasası<br/>Fiyat Alarmı 🚨</h3>
            <p className="text-indigo-100/60 text-sm max-w-md mb-8 leading-relaxed">
              Mevcut stoklarınızdaki 4 kalem üründe pazar fiyatları %15 düştü. Şimdi alım yaparak karlılığınızı artırabilirsiniz.
            </p>
            <div className="flex flex-wrap gap-2">
              {['N&D Prime', 'Orijen Six Fish', 'Acana Grasslands'].map(brand => (
                <div key={brand} className="px-4 py-2 bg-white/10 rounded-2xl border border-white/10 flex items-center gap-3">
                  <span className="text-xs font-bold">{brand}</span>
                  <span className="text-[10px] font-bold text-emerald-400">-₺120</span>
                </div>
              ))}
            </div>
          </div>
        </div>

        <div className="bg-white p-8 rounded-[40px] border border-slate-200 shadow-sm flex flex-col">
          <h3 className="font-display font-black text-slate-900 mb-6 flex items-center gap-2">
            <Box className="w-5 h-5 text-indigo-500" /> Stok Tahmini
          </h3>
          <div className="space-y-4 flex-1">
            <div className="p-4 bg-rose-50 rounded-2xl border border-rose-100 animate-pulse">
               <p className="text-[10px] font-black text-rose-600 mb-1 leading-tight uppercase tracking-widest">Kritik Uyarı</p>
               <h5 className="text-xs font-bold text-slate-900">Pro Plan Sterilised Kuzu Eti</h5>
               <p className="text-[10px] text-slate-500 font-medium">Satış hızı: 12 paket/hafta. <br/>Stok 3 gün içinde bitebilir.</p>
               <button className="mt-3 w-full py-2 bg-rose-600 text-white rounded-xl text-[10px] font-black uppercase tracking-widest">Sipariş Ver</button>
            </div>
          </div>
        </div>
        
        <div className="bg-indigo-600 text-white p-8 rounded-[40px] shadow-xl shadow-indigo-100 flex flex-col relative overflow-hidden group">
          <ShoppingBag className="absolute -right-4 -bottom-4 w-32 h-32 text-white/10 group-hover:scale-110 transition-transform" />
          <h3 className="font-display font-black text-white mb-2">Dostum Paketi</h3>
          <p className="text-white/60 text-[10px] uppercase font-bold tracking-widest mb-6">Abonelik & Otomatik Teslimat</p>
          
          <div className="space-y-4 flex-1 relative z-10">
            <div className="flex items-center justify-between">
              <span className="text-xs font-medium">Aktif Abonelik</span>
              <span className="text-lg font-black">42</span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-xs font-medium">Bu Ayki Tahmini Gelir</span>
              <span className="text-lg font-black">₺18.200</span>
            </div>
            <div className="mt-4 p-4 bg-white/10 rounded-2xl border border-white/10 backdrop-blur-sm">
               <p className="text-[10px] font-bold text-indigo-200 mb-1 uppercase tracking-widest">Akıllı Öneri</p>
               <p className="text-xs font-bold">15 müşteri için mama bitiş zamanı yaklaşıyor. 🐾</p>
            </div>
          </div>
        </div>
      </div>

      {/* Main Content Area */}
      <div className="bg-white rounded-[40px] border border-slate-200 shadow-sm overflow-hidden min-h-[500px]">
        {/* Header/Filters */}
        <div className="p-8 border-b border-slate-100 flex items-center justify-between flex-wrap gap-4">
          <div className="flex items-center gap-4 flex-grow max-w-md">
            <div className="relative flex-grow">
              <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
              <input 
                type="text" 
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                placeholder="Ürün veya marka ara..." 
                className="w-full pl-12 pr-4 py-3 bg-slate-50 border border-slate-100 rounded-2xl text-sm focus:ring-2 focus:ring-indigo-500/10 outline-none"
              />
            </div>
          </div>
          <div className="flex items-center gap-2">
             <button 
              onClick={() => setShowCatalogModal(true)}
              className="flex items-center gap-2 px-6 py-3 bg-white border border-slate-200 text-slate-900 rounded-2xl font-bold text-sm hover:bg-slate-50 transition-all"
            >
              <Database className="w-4 h-4 text-indigo-500" /> Görselden Katalog
            </button>
            <button 
              onClick={() => setShowAnalysisModal(true)}
              className="flex items-center gap-2 px-6 py-3 bg-slate-900 text-white rounded-2xl font-bold text-sm hover:bg-slate-800 transition-all shadow-lg shadow-slate-200"
            >
              <ShoppingBag className="w-4 h-4" /> AI Ürün Analizi
            </button>
            <button 
              onClick={() => { setAddError(null); setShowAddModal(true); }}
              className="flex items-center gap-2 px-6 py-3 bg-indigo-600 text-white rounded-2xl font-bold text-sm hover:bg-indigo-700 transition-all shadow-lg shadow-indigo-100"
            >
              <Plus className="w-4 h-4" /> Yeni Ürün
            </button>
          </div>
        </div>

        {/* Inventory List */}
        <div className="p-8">
          <div className="flex items-center justify-between mb-6">
            <h3 className="font-display font-black text-slate-900 flex items-center gap-2">
              <Package className="w-5 h-5 text-indigo-500" /> Mevcut Envanter
            </h3>
            <span className="text-[10px] font-bold text-slate-400 uppercase">Toplam {filteredInventory.length} Barkod</span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {loading ? (
              [1, 2, 3].map(i => (
                <div key={i} className="h-48 bg-slate-50 animate-pulse rounded-[32px]" />
              ))
            ) : filteredInventory.length === 0 ? (
              <div className="col-span-full py-20 text-center">
                <Box className="w-16 h-16 text-slate-100 mx-auto mb-4" />
                <p className="text-slate-400 font-bold uppercase tracking-widest text-xs">Henüz ürün eklenmemiş</p>
              </div>
            ) : (
              filteredInventory.map((item) => (
                <motion.div 
                  key={item.id}
                  layoutId={item.id}
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  className="group bg-slate-50/50 p-6 rounded-[32px] border border-slate-100 hover:border-indigo-200 hover:bg-white transition-all hover:shadow-xl relative"
                >
                  <div className="flex justify-between items-start mb-4">
                    <div className="w-16 h-16 bg-white rounded-2xl border border-slate-100 overflow-hidden flex items-center justify-center">
                      {item.imageUrl ? (
                        <img src={item.imageUrl} alt={item.name} className="w-full h-full object-contain" />
                      ) : (
                        <ShoppingBag className="w-8 h-8 text-slate-200" />
                      )}
                    </div>
                    <div className="flex space-x-1">
                       <span className="px-3 py-1 bg-white text-[10px] font-bold text-slate-500 rounded-full border border-slate-100 uppercase">
                        {item.brand}
                      </span>
                      <button 
                        onClick={() => handleDeleteProduct(item.id)}
                        className="p-1.5 text-slate-300 hover:text-rose-500 transition-colors"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                  <h4 className="font-bold text-slate-900 mb-1 line-clamp-1">{item.name}</h4>
                  <div className="flex items-center gap-2 mb-4">
                    <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${item.stock < 10 ? 'bg-rose-50 text-rose-600' : 'bg-emerald-50 text-emerald-600'}`}>
                      Stok: {item.stock}
                    </span>
                    <span className="text-[10px] font-bold px-2 py-0.5 bg-slate-100 text-slate-500 rounded-full">
                      {item.category}
                    </span>
                  </div>
                  
                  <div className="flex items-center justify-between pt-4 border-t border-slate-100">
                    <div className="flex flex-col">
                      <span className="text-[10px] text-slate-400 font-bold uppercase tracking-tight">Liste Fiyatı</span>
                      <span className="text-sm font-black text-indigo-600">₺{Number(item.price || 0).toLocaleString('tr-TR')}</span>
                    </div>
                  </div>
                </motion.div>
              ))
            )}
          </div>
        </div>
      </div>

      {/* Add Product Modal */}
      <AnimatePresence>
        {showAddModal && (
          <div className="fixed inset-0 z-[130] flex items-center justify-center p-6 bg-slate-900/60 backdrop-blur-md">
            <motion.div 
              initial={{ opacity: 0, scale: 0.9, y: 20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.9, y: 20 }}
              className="w-full max-w-xl bg-white rounded-[40px] shadow-2xl overflow-hidden"
            >
              <form onSubmit={handleAddProduct}>
                <div className="px-8 py-6 border-b border-slate-100 flex items-center justify-between bg-indigo-600 text-white">
                  <h3 className="text-xl font-display font-black text-white">Yeni Ürün Ekle</h3>
                  <button type="button" onClick={() => setShowAddModal(false)} className="p-2 hover:bg-white/10 rounded-xl transition-colors">
                    <X className="w-5 h-5" />
                  </button>
                </div>
                
                <div className="p-8 space-y-4">
                  {addError && (
                    <p className="text-xs font-bold text-rose-600 bg-rose-50 border border-rose-100 rounded-xl px-4 py-3">
                      {addError}
                    </p>
                  )}
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <label className="text-[10px] font-bold text-slate-400 uppercase tracking-widest block mb-2">Ürün Adı</label>
                      <input 
                        required
                        type="text" 
                        value={newProduct.name}
                        onChange={e => setNewProduct({...newProduct, name: e.target.value})}
                        className="w-full px-4 py-3 bg-slate-50 border border-slate-200 rounded-xl outline-none text-sm font-medium"
                        placeholder="Örn: N&D Tavuklu Mama"
                      />
                    </div>
                    <div>
                      <label className="text-[10px] font-bold text-slate-400 uppercase tracking-widest block mb-2">Marka</label>
                      <input 
                        required
                        type="text" 
                        value={newProduct.brand}
                        onChange={e => setNewProduct({...newProduct, brand: e.target.value})}
                        className="w-full px-4 py-3 bg-slate-50 border border-slate-200 rounded-xl outline-none text-sm font-medium"
                        placeholder="Örn: Farmina"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-3 gap-4">
                    <div>
                      <label className="text-[10px] font-bold text-slate-400 uppercase tracking-widest block mb-2">Kategori</label>
                      <select 
                        value={newProduct.category}
                        onChange={e => setNewProduct({...newProduct, category: e.target.value})}
                        className="w-full px-4 py-3 bg-slate-50 border border-slate-200 rounded-xl outline-none text-sm font-medium"
                      >
                        <option>Mama</option>
                        <option>Aksesuar</option>
                        <option>Sağlık</option>
                        <option>Oyuncak</option>
                        <option>Diğer</option>
                      </select>
                    </div>
                    <div>
                      <label className="text-[10px] font-bold text-slate-400 uppercase tracking-widest block mb-2">Fiyat (₺)</label>
                      <input 
                        required
                        type="number" 
                        value={newProduct.price}
                        onChange={e => setNewProduct({...newProduct, price: e.target.value})}
                        className="w-full px-4 py-3 bg-slate-50 border border-slate-200 rounded-xl outline-none text-sm font-medium"
                        placeholder="0.00"
                      />
                    </div>
                    <div>
                      <label className="text-[10px] font-bold text-slate-400 uppercase tracking-widest block mb-2">Stok Adedi</label>
                      <input 
                        required
                        type="number" 
                        value={newProduct.stock}
                        onChange={e => setNewProduct({...newProduct, stock: e.target.value})}
                        className="w-full px-4 py-3 bg-slate-50 border border-slate-200 rounded-xl outline-none text-sm font-medium"
                        placeholder="0"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="text-[10px] font-bold text-slate-400 uppercase tracking-widest block mb-2">Görsel URL</label>
                    <input 
                      type="url" 
                      value={newProduct.imageUrl}
                      onChange={e => setNewProduct({...newProduct, imageUrl: e.target.value})}
                      className="w-full px-4 py-3 bg-slate-50 border border-slate-200 rounded-xl outline-none text-sm font-medium"
                      placeholder="https://..."
                    />
                  </div>
                </div>

                <div className="p-8 pt-0">
                  <button 
                    disabled={saving}
                    type="submit"
                    className="w-full py-4 bg-indigo-600 text-white rounded-2xl font-bold shadow-xl shadow-indigo-100 hover:bg-indigo-700 transition-all flex items-center justify-center gap-2"
                  >
                    {saving ? <Loader2 className="w-5 h-5 animate-spin" /> : <Save className="w-5 h-5" />}
                    Ürünü Kaydet
                  </button>
                </div>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* AI Catalog Modal */}
      <AnimatePresence>
        {showCatalogModal && (
          <div className="fixed inset-0 z-[130] flex items-center justify-center p-6 bg-slate-900/60 backdrop-blur-md">
            <motion.div 
              initial={{ opacity: 0, scale: 0.9, y: 20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.9, y: 20 }}
              className="w-full max-w-lg bg-white rounded-[40px] shadow-2xl overflow-hidden"
            >
              <div className="px-8 py-6 border-b border-slate-100 flex items-center justify-between bg-indigo-600 text-white">
                <h3 className="text-xl font-display font-black text-white">Görselden Katalog Oluştur</h3>
                <button onClick={() => setShowCatalogModal(false)} className="p-2 hover:bg-white/10 rounded-xl transition-colors">
                  <X className="w-5 h-5" />
                </button>
              </div>
              
              <div className="p-8 space-y-6">
                <label className="block text-center p-8 bg-slate-50 border-2 border-dashed border-slate-200 rounded-[32px] cursor-pointer hover:border-indigo-400 transition-colors">
                   <input
                     type="file"
                     accept="image/*"
                     className="hidden"
                     onChange={handleCatalogFileChange}
                   />
                   {catalogImage.startsWith('data:image/') ? (
                     <img src={catalogImage} alt="Seçilen ürün" className="w-36 h-36 object-contain mx-auto mb-4 rounded-2xl bg-white p-2 border border-slate-200" />
                   ) : (
                     <Upload className="w-12 h-12 text-slate-300 mx-auto mb-4" />
                   )}
                   <p className="text-sm font-bold text-slate-900 mb-1">
                     {catalogImage.startsWith('data:image/') ? 'Fotoğrafı Değiştir' : 'Ürün Fotoğrafı Seçin'}
                   </p>
                   <p className="text-[10px] text-slate-400 font-bold uppercase tracking-widest">
                     PNG, JPG veya WEBP (en fazla 5 MB)
                   </p>
                </label>
                {catalogError && (
                  <p className="text-xs font-bold text-rose-600 bg-rose-50 border border-rose-100 rounded-xl px-4 py-3">
                    {catalogError}
                  </p>
                )}
                
                <button 
                  disabled={catalogLoading || !catalogImage.startsWith('data:image/')}
                  onClick={handleAICatalog}
                  className="w-full py-4 bg-indigo-600 text-white rounded-2xl font-bold hover:bg-indigo-700 transition-all flex items-center justify-center gap-2 shadow-xl shadow-indigo-100 disabled:opacity-50"
                >
                  {catalogLoading ? <Loader2 className="w-5 h-5 animate-spin" /> : <TrendingUp className="w-5 h-5" />}
                  Analizi Başlat
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* AI Analysis Modal */}
      <AnimatePresence>
        {showAnalysisModal && (
          <div className="fixed inset-0 z-[120] flex items-center justify-center p-6 bg-slate-900/60 backdrop-blur-md">
            <motion.div 
              initial={{ opacity: 0, scale: 0.9, y: 20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.9, y: 20 }}
              className="w-full max-w-xl bg-white rounded-[40px] shadow-2xl overflow-hidden"
            >
              <div className="px-8 py-6 border-b border-slate-100 flex items-center justify-between bg-slate-900 text-white">
                <div className="flex items-center gap-3">
                  <ShoppingBag className="w-5 h-5 text-indigo-400" />
                  <h3 className="text-xl font-display font-black uppercase tracking-tight">AI Ürün Analizi</h3>
                </div>
                <button onClick={() => setShowAnalysisModal(false)} className="p-2 hover:bg-white/10 rounded-xl transition-colors">
                  <X className="w-5 h-5" />
                </button>
              </div>
              <div className="p-8">
                <div className="grid grid-cols-2 gap-4 mb-8">
                  <div className="p-6 bg-slate-50 border border-slate-200 rounded-[32px] text-center space-y-4">
                    <div className="w-12 h-12 bg-white rounded-2xl border border-slate-100 flex items-center justify-center mx-auto">
                       <Plus className="w-6 h-6 text-slate-300" />
                    </div>
                    <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Ürün A</p>
                    <button className="text-xs font-bold text-indigo-600">Seç veya Yükle</button>
                  </div>
                  <div className="p-6 bg-slate-50 border border-slate-200 rounded-[32px] text-center space-y-4">
                    <div className="w-12 h-12 bg-white rounded-2xl border border-slate-100 flex items-center justify-center mx-auto">
                       <Plus className="w-6 h-6 text-slate-300" />
                    </div>
                    <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Ürün B</p>
                    <button className="text-xs font-bold text-indigo-600">Seç veya Yükle</button>
                  </div>
                </div>
                <div className="space-y-4 mb-8">
                  <div className="flex items-center gap-3 p-4 bg-indigo-50 rounded-2xl border border-indigo-100">
                    <BarChart3 className="w-5 h-5 text-indigo-600" />
                    <p className="text-xs text-indigo-900 font-medium italic">
                      "İki ürün arasındaki protein farkını ve alerjen içerikleri otomatik analiz edin."
                    </p>
                  </div>
                </div>
                <button 
                  onClick={() => {
                    setShowAnalysisModal(false);
                    onOpenAI?.();
                  }} 
                  className="w-full py-4 bg-slate-900 text-white rounded-2xl font-bold shadow-xl shadow-slate-200 hover:bg-slate-800 transition-all flex items-center justify-center gap-2"
                >
                   <ShoppingBag className="w-4 h-4" /> AI Asistanına Sor
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
};
