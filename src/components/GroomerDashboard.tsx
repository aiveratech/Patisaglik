import React, { useEffect, useState } from 'react';
import { 
  Scissors, 
  Sparkles, 
  Calendar, 
  Users, 
  Camera,
  Layers,
  LayoutGrid,
  Palette,
  CheckCircle2,
  Clock,
  ChevronRight,
  ArrowRight,
  Star,
  ShieldCheck,
  AlertCircle,
  Plus,
  X,
  Loader2,
  Save,
  Trash2,
  TrendingUp
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { db, auth } from '../lib/firebase';
import { collection, query, where, onSnapshot, addDoc, serverTimestamp, deleteDoc, doc } from 'firebase/firestore';
import { logFirestoreError, OperationType } from '../lib/firestore-errors';
import { useAuth } from '../context/AuthContext';
import { chatWithAI, extractJsonObject } from '../services/gemini';
import { PremiumBadge } from './PremiumBadge';

export const GroomerDashboard: React.FC<{ onOpenAI?: () => void }> = ({ onOpenAI }) => {
  const { user } = useAuth();
  const [activeTab, setActiveTab] = useState<'overview' | 'appointments' | 'lookbook' | 'clients' | 'services' | 'portfolio' | 'team'>('overview');
  const [showAnalysisModal, setShowAnalysisModal] = useState(false);
  const [showGuideModal, setShowGuideModal] = useState(false);
  const [showAddStyleModal, setShowAddStyleModal] = useState(false);
  const [showPortfolioModal, setShowPortfolioModal] = useState(false);
  const [showServiceModal, setShowServiceModal] = useState(false);
  const [showStaffModal, setShowStaffModal] = useState(false);
  const [portfolioData, setPortfolioData] = useState<{before?: string, after?: string, petName?: string}>({});
  const [analysisResult, setAnalysisResult] = useState<any>(null);
  const [analysisImage, setAnalysisImage] = useState<string | null>(null);
  const [analysisError, setAnalysisError] = useState<string | null>(null);
  const [analyzing, setAnalyzing] = useState(false);
  const [saving, setSaving] = useState(false);
  const [appointments, setAppointments] = useState<any[]>([]);
  const [lookbookStyles, setLookbookStyles] = useState<any[]>([]);
  const [services, setServices] = useState<any[]>([]);
  const [staff, setStaff] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  const [newStyle, setNewStyle] = useState({
    name: '',
    breed: '',
    difficulty: 'Orta',
    time: '',
    image: '',
    notes: ''
  });

  const [newService, setNewService] = useState({
    name: '',
    price: 0,
    duration: '60 dk',
    description: ''
  });

  const [newStaff, setNewStaff] = useState({
    name: '',
    role: 'Groomer',
    specialties: '',
    avatar: ''
  });

  useEffect(() => {
    if (!user?.uid) {
      setAppointments([]);
      setLookbookStyles([]);
      setServices([]);
      setStaff([]);
      setLoading(false);
      return;
    }

    // Fetch Appointments
    const aptQuery = query(
      collection(db, 'grooming_appointments'),
      where('clinicId', '==', user.uid)
    );

    const unsubApts = onSnapshot(aptQuery, (snapshot) => {
      const rows = snapshot.docs.map(d => ({ id: d.id, ...d.data() } as any));
      rows.sort((a, b) => String(a.time || '').localeCompare(String(b.time || '')));
      setAppointments(rows);
    }, error => {
      logFirestoreError(error, OperationType.LIST, 'grooming_appointments');
      setLoading(false);
    });

    // Fetch Lookbook
    const lbQuery = query(
      collection(db, 'grooming_lookbook'),
      where('clinicId', '==', user.uid)
    );

    const unsubLookbook = onSnapshot(lbQuery, (snapshot) => {
      setLookbookStyles(snapshot.docs.map(d => ({ id: d.id, ...d.data() })));
    }, error => {
      logFirestoreError(error, OperationType.LIST, 'grooming_lookbook');
      setLoading(false);
    });

    // Fetch Services
    const srvQuery = query(
      collection(db, 'grooming_services'),
      where('clinicId', '==', user.uid)
    );

    const unsubServices = onSnapshot(srvQuery, (snapshot) => {
      setServices(snapshot.docs.map(d => ({ id: d.id, ...d.data() })));
    }, error => {
      logFirestoreError(error, OperationType.LIST, 'grooming_services');
      setLoading(false);
    });

    // Fetch Staff
    const staffQuery = query(
      collection(db, 'grooming_staff'),
      where('clinicId', '==', user.uid)
    );

    const unsubStaff = onSnapshot(staffQuery, (snapshot) => {
      setStaff(snapshot.docs.map(d => ({ id: d.id, ...d.data() })));
      setLoading(false);
    }, error => {
      logFirestoreError(error, OperationType.LIST, 'grooming_staff');
      setLoading(false);
    });

    return () => {
      unsubApts();
      unsubLookbook();
      unsubServices();
      unsubStaff();
    };
  }, [user?.uid]);

  const handleAddStaff = async (e: React.FormEvent) => {
    e.preventDefault();
    const uid = user?.uid || auth.currentUser?.uid;
    if (!uid) return;
    setSaving(true);
    try {
      await addDoc(collection(db, 'grooming_staff'), {
        ...newStaff,
        specialties: newStaff.specialties.split(',').map(s => s.trim()).filter(Boolean),
        clinicId: uid,
        isActive: true,
        createdAt: serverTimestamp()
      });
      setShowStaffModal(false);
      setNewStaff({ name: '', role: 'Groomer', specialties: '', avatar: '' });
    } catch (error) {
      logFirestoreError(error, OperationType.CREATE, 'grooming_staff');
    } finally {
      setSaving(false);
    }
  };

  const handleAddStyle = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!auth.currentUser) return;
    setSaving(true);
    try {
      await addDoc(collection(db, 'grooming_lookbook'), {
        ...newStyle,
        clinicId: auth.currentUser.uid,
        createdAt: serverTimestamp()
      });
      setShowAddStyleModal(false);
      setNewStyle({ name: '', breed: '', difficulty: 'Orta', time: '', image: '', notes: '' });
    } catch (error) {
      console.error('Error adding style:', error);
    } finally {
      setSaving(false);
    }
  };

  const handleAddService = async (e: React.FormEvent) => {
    e.preventDefault();
    const uid = user?.uid || auth.currentUser?.uid;
    if (!uid) return;
    setSaving(true);
    try {
      await addDoc(collection(db, 'grooming_services'), {
        ...newService,
        price: Number(newService.price) || 0,
        clinicId: uid,
        createdAt: serverTimestamp()
      });
      setShowServiceModal(false);
      setNewService({ name: '', price: 0, duration: '60 dk', description: '' });
    } catch (error) {
      logFirestoreError(error, OperationType.CREATE, 'grooming_services');
    } finally {
      setSaving(false);
    }
  };

  const handleAnalysisFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      setAnalysisError('Lütfen yalnızca görsel dosyası seçin.');
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      setAnalysisError('Fotoğraf boyutu en fazla 5 MB olabilir.');
      return;
    }
    setAnalysisError(null);
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setAnalysisImage(reader.result);
      }
    };
    reader.readAsDataURL(file);
  };

  const handleAIAnalysis = async () => {
    if (!analysisImage) {
      setAnalysisError('Lütfen önce evcil hayvanın fotoğrafını yükleyin.');
      return;
    }
    setAnalyzing(true);
    setAnalysisError(null);
    setAnalysisResult(null);
    try {
      const prompt = `Veteriner groomer gözüyle bu evcil hayvanın tüy yapısını analiz et. 1. Tüy tipi, 2. Deri durumu (kuruluk, dermatit vb.), 3. En uygun 3 kesim stilini (Teddy, Continental vb.) öner. Yanıtı JSON formatında ver: { "tüyTipi": "", "durum": "", "oneriler": ["", "", ""] }`;
      const response = await chatWithAI(prompt, [], analysisImage, undefined, 'kuafor', 'groomer_panel');
      const parsed = extractJsonObject(response.rawText || response.text);
      if (!parsed) {
        setAnalysisError('Analiz sonucu okunamadı. Lütfen tekrar deneyin.');
        return;
      }
      setAnalysisResult(parsed);
    } catch (error) {
      console.error('Analysis error:', error);
      setAnalysisError('Analiz sırasında bir hata oluştu. Lütfen tekrar deneyin.');
    } finally {
      setAnalyzing(false);
    }
  };

  const deleteStyle = async (id: string) => {
    if (!confirm('Silmek istediğinize emin misiniz?')) return;
    try {
      await deleteDoc(doc(db, 'grooming_lookbook', id));
    } catch (error) {
      logFirestoreError(error, OperationType.DELETE, 'grooming_lookbook');
    }
  };

  const deleteService = async (id: string) => {
    if (!confirm('Hizmeti silmek istediğinize emin misiniz?')) return;
    try {
      await deleteDoc(doc(db, 'grooming_services', id));
    } catch (error) {
      logFirestoreError(error, OperationType.DELETE, 'grooming_services');
    }
  };

  return (
    <div className="flex flex-col lg:flex-row h-screen lg:h-[calc(100vh-200px)] lg:-m-8 bg-white overflow-hidden lg:rounded-[40px] border-x border-b border-slate-200 lg:shadow-2xl relative">
      {/* Sidebar - Local to GroomerDashboard */}
      <aside className="w-full lg:w-72 border-b lg:border-r border-slate-100 flex flex-col bg-slate-50/30 shrink-0">
        <div className="p-4 lg:p-8 lg:pb-4 flex flex-row lg:flex-col items-center lg:items-start justify-between lg:justify-start">
          <div className="flex items-center gap-3 mb-0 lg:mb-2 text-left">
            <div className="w-8 h-8 lg:w-10 lg:h-10 bg-amber-500 rounded-xl lg:rounded-2xl flex items-center justify-center text-white shadow-lg shadow-amber-200">
              <Scissors className="w-5 h-5 lg:w-6 lg:h-6" />
            </div>
            <div>
              <h2 className="text-sm lg:text-xl font-display font-black text-slate-900 leading-none">Vera Groom</h2>
              <span className="text-[8px] lg:text-[10px] font-black text-amber-600 uppercase tracking-widest leading-none">Enterprise</span>
            </div>
          </div>
          <p className="hidden lg:block text-[10px] font-bold text-slate-400 uppercase tracking-[0.2em] mt-6 mb-4">Ana Menü</p>
        </div>

        <nav className="flex-1 px-2 lg:px-4 flex lg:flex-col items-center gap-1 overflow-x-auto lg:overflow-y-auto no-scrollbar pb-2 lg:pb-0">
          {[
            { id: 'overview', label: 'Genel', icon: LayoutGrid },
            { id: 'appointments', label: 'Randevu', icon: Calendar },
            { id: 'clients', label: 'Müşteri', icon: Users },
            { id: 'lookbook', label: 'Stil', icon: Palette },
            { id: 'services', label: 'Hizmet', icon: Layers },
            { id: 'portfolio', label: 'Foto', icon: Camera },
            { id: 'team', label: 'Ekip', icon: Users },
          ].map((item) => (
            <button
              key={item.id}
              onClick={() => setActiveTab(item.id as any)}
              className={`flex-1 lg:w-full flex items-center justify-center lg:justify-between px-3 lg:px-6 py-2.5 lg:py-4 rounded-xl lg:rounded-2xl transition-all group shrink-0 ${
                activeTab === item.id 
                  ? 'bg-white text-amber-600 shadow-sm border border-slate-100' 
                  : 'text-slate-500 hover:bg-white/50 lg:hover:text-slate-900'
              }`}
            >
              <div className="flex flex-col lg:flex-row items-center gap-1 lg:gap-4 text-center lg:text-left">
                <item.icon className={`w-4 h-4 lg:w-5 lg:h-5 ${activeTab === item.id ? 'text-amber-500' : 'text-slate-400 lg:group-hover:text-slate-600'}`} />
                <span className="text-[9px] lg:text-xs font-black uppercase tracking-tight whitespace-nowrap">{item.label}</span>
              </div>
              {activeTab === item.id && <div className="hidden lg:block w-1.5 h-1.5 bg-amber-500 rounded-full" />}
            </button>
          ))}
        </nav>

        <div className="hidden lg:block p-6">
           <div className="bg-slate-900 rounded-[32px] p-6 text-white overflow-hidden relative group cursor-pointer hover:scale-[1.02] transition-transform">
              <div className="absolute top-0 right-0 w-24 h-24 bg-amber-500/10 rounded-full -mr-12 -mt-12 group-hover:scale-150 transition-transform duration-700" />
              <Sparkles className="w-6 h-6 text-amber-400 mb-4" />
              <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-1">AI GÜCÜ</p>
              <p className="text-xs font-bold leading-tight">Yapay zeka ile<br/>tüy analizi yapın.</p>
              <button 
                onClick={() => setShowAnalysisModal(true)}
                className="mt-4 w-full py-2 bg-white/10 hover:bg-white/20 text-white rounded-xl text-[10px] font-black uppercase tracking-widest transition-colors"
              >
                HEMEN DENE
              </button>
           </div>
        </div>
      </aside>

      {/* Main Content */}
      <main className="flex-1 flex flex-col bg-white overflow-hidden">
        {/* Content Header */}
        <header className="px-4 lg:px-8 py-4 lg:py-6 border-b border-slate-50 flex items-center justify-between bg-white relative z-10">
          <div className="flex items-center gap-3 lg:gap-4">
            <div className="p-2 lg:p-3 bg-slate-50 rounded-xl lg:rounded-2xl text-slate-400">
               {activeTab === 'overview' && <LayoutGrid className="w-5 h-5 lg:w-6 lg:h-6" />}
               {activeTab === 'appointments' && <Calendar className="w-5 h-5 lg:w-6 lg:h-6" />}
               {activeTab === 'lookbook' && <Palette className="w-5 h-5 lg:w-6 lg:h-6" />}
               {activeTab === 'clients' && <Users className="w-5 h-5 lg:w-6 lg:h-6" />}
               {activeTab === 'services' && <Layers className="w-5 h-5 lg:w-6 lg:h-6" />}
               {activeTab === 'portfolio' && <Camera className="w-5 h-5 lg:w-6 lg:h-6" />}
               {activeTab === 'team' && <Users className="w-5 h-5 lg:w-6 lg:h-6" />}
            </div>
            <div>
               <h2 className="text-sm lg:text-xl font-display font-black text-slate-900 uppercase tracking-tight">
                  {activeTab === 'overview' ? 'Sisteme Genel Bakış' : activeTab === 'appointments' ? 'Randevu Akışı' : activeTab === 'lookbook' ? 'Stil Kataloğu' : activeTab === 'clients' ? 'Müşteri Veritabanı' : activeTab === 'services' ? 'Bakım Hizmetleri' : activeTab === 'portfolio' ? 'Karşılaştırmalar' : 'Grooming Ekibi'}
               </h2>
               <p className="text-[8px] lg:text-[10px] font-black text-amber-600 uppercase tracking-[0.2em] leading-none mt-1">v4.0</p>
            </div>
          </div>

          <div className="flex items-center gap-2 lg:gap-3">
             <div className="hidden lg:block">
               {activeTab === 'overview' && (
                 <div className="flex items-center gap-2 px-4 py-2 bg-slate-50 border border-slate-100 rounded-xl text-[9px] font-black text-slate-500 uppercase tracking-widest">
                    <Clock className="w-3.5 h-3.5" /> Son Güncelleme: Az Önce
                 </div>
               )}
             </div>
             {activeTab === 'team' && (
               <button onClick={() => setShowStaffModal(true)} className="flex items-center justify-center p-2 lg:px-6 lg:py-3 bg-slate-900 text-white rounded-xl lg:rounded-2xl font-black text-[10px] uppercase tracking-widest hover:bg-slate-800 transition-all shadow-xl shadow-slate-100">
                 <Plus className="w-4 h-4" /> <span className="hidden lg:inline ml-2">Personel Ekle</span>
               </button>
             )}
             {activeTab === 'services' && (
               <button onClick={() => setShowServiceModal(true)} className="flex items-center justify-center p-2 lg:px-6 lg:py-3 bg-emerald-600 text-white rounded-xl lg:rounded-2xl font-black text-[10px] uppercase tracking-widest hover:bg-emerald-700 transition-all shadow-xl shadow-emerald-100">
                 <Plus className="w-4 h-4" /> <span className="hidden lg:inline ml-2">Hizmet Ekle</span>
               </button>
             )}
             {activeTab === 'lookbook' && (
               <button onClick={() => setShowAddStyleModal(true)} className="flex items-center justify-center p-2 lg:px-6 lg:py-3 bg-indigo-600 text-white rounded-xl lg:rounded-2xl font-black text-[10px] uppercase tracking-widest hover:bg-indigo-700 transition-all shadow-xl shadow-indigo-100">
                 <Plus className="w-4 h-4" /> <span className="hidden lg:inline ml-2">Stil Ekle</span>
               </button>
             )}
             <PremiumBadge />
          </div>
        </header>

        {/* Scrollable Content */}
        <div className="flex-1 overflow-y-auto p-4 lg:p-8 bg-slate-50/10 pb-24 lg:pb-8">
          {/* Stats Bar within Content area - Contextual or Global for dashboard */}
          {activeTab === 'appointments' && (
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 lg:gap-6 mb-6 lg:mb-8">
              {[
                { label: 'Bugün', value: appointments.length.toString(), textClass: 'text-amber-600' },
                { label: 'Bu Hafta', value: (appointments.length * 5).toString(), textClass: 'text-indigo-600' },
                { label: 'Ekip Üyesi', value: staff.length.toString(), textClass: 'text-emerald-600' },
                { label: 'Hizmet Sayısı', value: services.length.toString(), textClass: 'text-rose-600' },
              ].map((s, i) => (
                <div key={i} className="p-4 lg:p-6 bg-white border border-slate-100 rounded-2xl lg:rounded-[32px] shadow-sm">
                   <p className="text-[8px] lg:text-[10px] font-black text-slate-400 uppercase tracking-widest mb-1">{s.label}</p>
                   <p className={`text-lg lg:text-2xl font-display font-black ${s.textClass}`}>{s.value}</p>
                </div>
              ))}
            </div>
          )}

          <div className="max-w-[1200px] mx-auto">
            <AnimatePresence mode="wait">
              <motion.div
                key={activeTab}
                initial={{ opacity: 0, x: 10 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -10 }}
                transition={{ duration: 0.2 }}
              >
                 {activeTab === 'overview' && (
                   <div className="space-y-6 lg:space-y-8">
                      {/* Top Row - Stats Bento */}
                      <div className="grid grid-cols-1 md:grid-cols-3 gap-4 lg:gap-6">
                         <div className="col-span-1 md:col-span-2 p-6 lg:p-10 bg-white border border-slate-100 rounded-[32px] lg:rounded-[56px] shadow-sm flex items-center justify-between overflow-hidden relative group">
                            <div className="absolute top-0 right-0 w-32 h-32 lg:w-64 lg:h-64 bg-amber-500/5 rounded-full -mr-16 -mt-16 lg:-mr-32 lg:-mt-32 group-hover:scale-110 transition-transform duration-1000" />
                            <div className="relative z-10 flex-1">
                               <p className="text-[8px] lg:text-[10px] font-black text-amber-600 uppercase tracking-[0.3em] mb-2">BU AYIN PERFORMANSI</p>
                               <h3 className="text-xl lg:text-4xl font-display font-black text-slate-900 mb-4 lg:mb-6 tracking-tight italic">Mükemmel Gidiyorsunuz!</h3>
                               <div className="flex gap-4 lg:gap-8">
                                  <div>
                                     <p className="text-[8px] lg:text-[9px] font-black text-slate-400 uppercase tracking-widest mb-1">TAMAMLANAN</p>
                                     <p className="text-lg lg:text-2xl font-display font-black text-slate-900">142 Bakım</p>
                                  </div>
                                  <div className="w-px h-8 lg:h-10 bg-slate-100" />
                                  <div>
                                     <p className="text-[8px] lg:text-[9px] font-black text-slate-400 uppercase tracking-widest mb-1">CİRO (TAHMİNİ)</p>
                                     <p className="text-lg lg:text-2xl font-display font-black text-emerald-600">₺42.800</p>
                                  </div>
                               </div>
                            </div>
                            <div className="hidden lg:block relative z-10 scale-125">
                               <TrendingUp className="w-24 h-24 text-amber-200" />
                            </div>
                         </div>
                         
                         <div className="p-6 lg:p-10 bg-slate-900 rounded-[32px] lg:rounded-[56px] text-white flex flex-col justify-between group cursor-pointer overflow-hidden relative">
                            <div className="absolute inset-0 bg-gradient-to-br from-amber-500/20 to-transparent opacity-0 group-hover:opacity-100 transition-opacity" />
                            <div>
                               <Sparkles className="w-8 h-8 lg:w-10 lg:h-10 text-amber-400 mb-4 lg:mb-6 group-hover:rotate-12 transition-transform" />
                               <p className="text-[8px] lg:text-[10px] font-black text-slate-400 uppercase tracking-widest mb-1 lg:mb-2">YENİ ÖZELLİK</p>
                               <h4 className="text-lg lg:text-xl font-bold leading-tight">AI Göz Analizi<br/><span className="text-amber-500">Beta Yayında!</span></h4>
                            </div>
                            <button className="mt-6 lg:mt-8 flex items-center gap-2 text-[10px] font-black uppercase tracking-widest group-hover:gap-4 transition-all">
                               ŞİMDİ İNCELE <ArrowRight className="w-4 h-4" />
                            </button>
                         </div>
                      </div>

                      {/* Middle Row - Two Sections */}
                      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 lg:gap-8">
                         {/* Upcoming Tasks */}
                         <div className="space-y-4 lg:space-y-6">
                            <div className="flex items-center justify-between px-2">
                               <h4 className="text-[10px] lg:text-xs font-black text-slate-900 uppercase tracking-widest">Yaklaşan Randevular</h4>
                               <button onClick={() => setActiveTab('appointments')} className="text-[9px] lg:text-[10px] font-black text-amber-600 uppercase tracking-widest hover:underline">TÜMÜ</button>
                            </div>
                            <div className="bg-white border border-slate-100 rounded-[32px] lg:rounded-[48px] overflow-hidden divide-y divide-slate-50">
                               {appointments.slice(0, 3).map((apt, i) => (
                                 <div key={i} className="p-4 lg:p-6 flex items-center justify-between hover:bg-slate-50 transition-colors group">
                                    <div className="flex items-center gap-3 lg:gap-4">
                                       <div className="w-10 h-10 lg:w-12 lg:h-12 bg-slate-50 rounded-xl flex items-center justify-center text-xs lg:text-sm font-black text-slate-400 group-hover:text-amber-500 transition-colors">
                                          {apt.time}
                                       </div>
                                       <div>
                                          <p className="text-xs lg:text-sm font-black text-slate-900">{apt.name}</p>
                                          <p className="text-[9px] lg:text-[10px] font-bold text-slate-400 uppercase">{apt.service}</p>
                                       </div>
                                    </div>
                                    <ChevronRight className="w-4 h-4 lg:w-5 lg:h-5 text-slate-200 group-hover:text-amber-500 transition-colors" />
                                 </div>
                               ))}
                               <button onClick={() => setActiveTab('appointments')} className="w-full p-4 lg:p-6 text-center text-[9px] lg:text-[10px] font-black text-slate-400 uppercase tracking-widest hover:text-slate-900 transition-colors">
                                  DİĞER RANDEVULARI GÖR
                               </button>
                            </div>
                         </div>

                         {/* Recent Lookbook Additions */}
                         <div className="space-y-4 lg:space-y-6">
                            <div className="flex items-center justify-between px-2">
                               <h4 className="text-[10px] lg:text-xs font-black text-slate-900 uppercase tracking-widest">Son Eklenen Stiller</h4>
                               <button onClick={() => setActiveTab('lookbook')} className="text-[9px] lg:text-[10px] font-black text-amber-600 uppercase tracking-widest hover:underline">KATALOG</button>
                            </div>
                            <div className="grid grid-cols-2 gap-3 lg:gap-4">
                               {lookbookStyles.slice(0, 2).map((style, i) => (
                                 <div key={i} className="aspect-[4/3] rounded-2xl lg:rounded-[32px] overflow-hidden relative group cursor-pointer">
                                    <img src={style.image} className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-700" alt={style.name} />
                                    <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-transparent to-transparent flex flex-col justify-end p-4 lg:p-6 text-left">
                                       <p className="text-[8px] lg:text-[10px] font-black text-amber-400 uppercase tracking-widest mb-1">{style.breed}</p>
                                       <p className="text-[10px] lg:text-xs font-bold text-white leading-tight">{style.name}</p>
                                    </div>
                                 </div>
                               ))}
                            </div>
                         </div>
                      </div>
                   </div>
                 )}
                 {activeTab === 'appointments' && (
                   <div className="space-y-4">
                      {appointments.length === 0 ? (
                        <div className="text-center py-32 bg-white border border-dashed border-slate-200 rounded-[48px]">
                           <Calendar className="w-16 h-16 text-slate-100 mx-auto mb-4" />
                           <p className="text-slate-400 font-black uppercase tracking-widest text-xs">Planlanmış randevu bulunmuyor</p>
                        </div>
                      ) : (
                        appointments.map((apt, i) => (
                          <div key={apt.id || i} className="p-6 bg-white border border-slate-100 rounded-[32px] flex items-center justify-between hover:border-amber-200 hover:shadow-xl transition-all group">
                             <div className="flex items-center gap-6">
                                <div className="w-16 h-16 bg-slate-50 rounded-2xl flex flex-col items-center justify-center border border-slate-100 group-hover:bg-amber-50 transition-colors">
                                   <span className="text-lg font-black text-slate-900">{apt.time?.split(':')[0]}</span>
                                   <span className="text-[9px] font-black text-slate-400 uppercase tracking-tighter">{apt.time?.split(':')[1]} dk</span>
                                </div>
                                <div>
                                   <div className="flex items-center gap-2 mb-1">
                                      <h4 className="font-black text-slate-900 text-lg">{apt.name}</h4>
                                      <span className="px-2 py-0.5 bg-slate-100 text-slate-500 text-[9px] font-black rounded-lg uppercase tracking-tight">{apt.breed}</span>
                                   </div>
                                   <div className="flex items-center gap-3">
                                      <p className="text-xs text-slate-500 font-medium flex items-center gap-1.5">
                                         <Scissors className="w-3.5 h-3.5 text-amber-500" /> {apt.service}
                                      </p>
                                   </div>
                                </div>
                             </div>
                             <div className="flex items-center gap-6">
                                <div className="text-right hidden md:block">
                                   <p className="text-[9px] font-black text-slate-400 uppercase tracking-widest">Durum</p>
                                   <p className={`text-xs font-bold leading-none ${apt.status === 'Tamamlandı' ? 'text-emerald-500' : 'text-amber-500'}`}>{apt.status}</p>
                                </div>
                                <button className="px-6 py-3 bg-slate-50 text-slate-900 rounded-2xl font-black text-[10px] uppercase tracking-widest border border-slate-100 group-hover:bg-slate-900 group-hover:text-white transition-all flex items-center gap-2">
                                   Yönet <ChevronRight className="w-4 h-4" />
                                </button>
                             </div>
                          </div>
                        ))
                      )}
                   </div>
                 )}

                 {activeTab === 'services' && (
                   <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                      {services.length === 0 ? (
                        <div className="col-span-full py-32 text-center bg-white border border-dashed border-slate-200 rounded-[48px]">
                           <Palette className="w-16 h-16 text-slate-100 mx-auto mb-4" />
                           <p className="text-slate-400 font-black uppercase tracking-widest text-xs">Hizmet tanımlanmamış</p>
                        </div>
                      ) : (
                        services.map((srv, i) => (
                          <div key={srv.id || i} className="p-8 bg-white border border-slate-100 rounded-[40px] group hover:border-emerald-200 hover:shadow-xl transition-all relative">
                             <button onClick={() => deleteService(srv.id)} className="absolute top-6 right-6 p-2 bg-slate-50 text-slate-300 hover:text-rose-500 hover:bg-rose-50 rounded-xl transition-all opacity-0 group-hover:opacity-100">
                                <Trash2 className="w-4 h-4" />
                             </button>
                             <div className="w-14 h-14 bg-emerald-50 text-emerald-600 rounded-2xl flex items-center justify-center mb-6 group-hover:scale-110 transition-transform">
                                <Sparkles className="w-8 h-8" />
                             </div>
                             <h4 className="text-lg font-black text-slate-900 mb-2">{srv.name}</h4>
                             <p className="text-xs text-slate-500 font-medium mb-8 min-h-[40px] leading-relaxed">{srv.description || 'Profesyonel bakım hizmeti.'}</p>
                             <div className="flex items-center justify-between pt-6 border-t border-slate-50">
                                <div>
                                   <span className="text-[9px] font-black text-slate-400 uppercase tracking-[0.2em] block mb-1">Fiyat</span>
                                   <span className="text-2xl font-display font-black text-slate-900 tracking-tight">₺{srv.price}</span>
                                </div>
                                <div className="text-right">
                                   <span className="text-[9px] font-black text-slate-400 uppercase tracking-[0.2em] block mb-1">Ort. Süre</span>
                                   <span className="text-sm font-bold text-slate-600">{srv.duration}</span>
                                </div>
                             </div>
                          </div>
                        ))
                      )}
                   </div>
                 )}

                 {activeTab === 'lookbook' && (
                   <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
                      {lookbookStyles.map((style, i) => (
                        <div key={style.id || i} className="group rounded-[40px] overflow-hidden bg-white border border-slate-100 hover:border-amber-200 hover:shadow-2xl transition-all animate-in zoom-in-95 duration-300">
                          <div className="aspect-[4/5] relative">
                             <img src={style.image || 'https://images.unsplash.com/photo-1516734212186-a967f81ad0d7?w=400&fit=crop'} className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-700" alt={style.name} />
                             <div className="absolute top-4 left-4">
                                <span className="px-4 py-1.5 bg-white/90 backdrop-blur-md text-[10px] font-black uppercase tracking-widest rounded-xl shadow-xl">{style.difficulty}</span>
                             </div>
                             <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-transparent to-transparent opacity-0 group-hover:opacity-100 transition-opacity flex flex-col justify-end p-8">
                                 <button onClick={() => deleteStyle(style.id)} className="w-full py-3 bg-rose-600 text-white rounded-2xl text-[10px] font-black uppercase tracking-[0.2em] mb-2 hover:bg-rose-700 transition-colors">YAYINDAN KALDIR</button>
                             </div>
                          </div>
                          <div className="p-8">
                             <h4 className="text-lg font-black text-slate-900 mb-1">{style.name}</h4>
                             <p className="text-[10px] text-amber-600 font-black uppercase tracking-wider mb-6">{style.breed}</p>
                             <div className="flex items-center justify-between pt-6 border-t border-slate-50">
                                <span className="text-[10px] font-black text-slate-400 uppercase tracking-widest flex items-center gap-2">
                                   <Clock className="w-4 h-4 text-amber-500" /> {style.time}
                                </span>
                                <button className="text-[10px] font-black text-indigo-600 uppercase tracking-widest underline underline-offset-8 decoration-indigo-200 hover:decoration-indigo-500 transition-all">DETAYLAR</button>
                             </div>
                          </div>
                        </div>
                      ))}
                   </div>
                 )}

                 {activeTab === 'clients' && (
                   <div className="grid grid-cols-1 md:grid-cols-2 gap-6 pb-12">
                      {[
                        { name: 'Ayşe Yılmaz', pet: 'Pamuk (Poodle)', lastVisit: '12 May', totalVisit: 8, note: 'Tırnak kesilirken pati uclarına fıstık ezmesi sürülmeli.' },
                        { name: 'Canberk Öz', pet: 'Duman (British)', lastVisit: '05 May', totalVisit: 3, note: 'Su ile temastan çok korkuyor, kuru şampuan tercih edilmeli.' },
                        { name: 'Merve Aras', pet: 'Zeytin (Terrier)', lastVisit: 'Bugün', totalVisit: 14, note: 'Kulak çevresi çok hassas, nazik davranılmalı.' },
                      ].map((client, i) => (
                        <div key={i} className="p-8 bg-white border border-slate-100 rounded-[48px] group hover:border-amber-100 hover:shadow-2xl transition-all">
                            <div className="flex items-center justify-between mb-8">
                               <div className="flex items-center gap-5">
                                  <div className="w-16 h-16 bg-slate-50 rounded-[20px] flex items-center justify-center text-2xl font-black text-slate-900 border border-slate-100 group-hover:bg-amber-500 group-hover:text-white transition-all shadow-sm">
                                     {client.name[0]}
                                  </div>
                                  <div>
                                     <h4 className="text-xl font-black text-slate-900 mb-1">{client.name}</h4>
                                     <div className="px-3 py-1 bg-amber-50 text-amber-600 text-[10px] font-black rounded-lg uppercase tracking-wider inline-block">{client.pet}</div>
                                  </div>
                               </div>
                               <div className="text-right">
                                   <p className="text-[10px] font-black text-slate-400 uppercase tracking-[0.2em] leading-none mb-1">Hizmet Skoru</p>
                                   <div className="flex items-center justify-end gap-1">
                                      <Star className="w-4 h-4 text-amber-400 fill-amber-400" />
                                      <span className="text-2xl font-display font-black text-slate-900">5.0</span>
                                   </div>
                               </div>
                            </div>
                            <div className="p-6 bg-slate-50 rounded-[32px] border border-slate-100 group-hover:bg-amber-50 group-hover:border-amber-100 transition-colors mb-8 relative">
                               <div className="flex items-center gap-2 text-[10px] font-black text-slate-400 uppercase tracking-widest mb-3 group-hover:text-amber-600">
                                  <ShieldCheck className="w-4 h-4" /> Uzman Notu
                               </div>
                               <p className="text-sm text-slate-600 font-medium leading-relaxed italic">"{client.note}"</p>
                            </div>
                            <div className="flex items-center justify-between">
                               <div className="flex flex-col">
                                  <span className="text-[9px] font-black text-slate-400 uppercase tracking-widest">Son Ziyaret</span>
                                  <span className="text-sm font-bold text-slate-900">{client.lastVisit}</span>
                               </div>
                               <button className="px-8 py-3 bg-slate-900 text-white rounded-2xl text-[10px] font-black uppercase tracking-widest flex items-center gap-3 group-hover:scale-105 transition-all">
                                  TAM PROFİLE GİT <ArrowRight className="w-4 h-4" />
                                </button>
                            </div>
                        </div>
                      ))}
                   </div>
                 )}

                 {activeTab === 'team' && (
                   <div className="space-y-12">
                      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
                         {staff.length === 0 ? (
                            <div className="col-span-full py-32 text-center bg-white border border-dashed border-slate-200 rounded-[48px]">
                               <Users className="w-16 h-16 text-slate-100 mx-auto mb-4" />
                               <p className="text-slate-400 font-black uppercase tracking-widest text-xs">Ekip listesi boş</p>
                            </div>
                         ) : (
                           staff.map((member, i) => (
                              <div key={member.id || i} className="p-8 bg-white border border-slate-100 rounded-[48px] group hover:border-indigo-200 hover:shadow-2xl transition-all text-center">
                                 <div className="relative w-32 h-32 mx-auto mb-8">
                                    <div className="w-full h-full rounded-[40px] overflow-hidden border-4 border-white shadow-2xl relative z-10">
                                       <img src={member.avatar || `https://api.dicebear.com/7.x/avataaars/svg?seed=${member.name}`} className="w-full h-full object-cover" />
                                    </div>
                                    <div className="absolute inset-0 bg-indigo-500 rounded-[40px] rotate-6 -z-0 group-hover:rotate-12 transition-transform shadow-lg" />
                                 </div>
                                 
                                 <h4 className="text-2xl font-display font-black text-slate-900 mb-1">{member.name}</h4>
                                 <p className="text-[10px] font-black text-indigo-600 uppercase tracking-[0.3em] mb-6">{member.role}</p>
                                 
                                 <div className="flex flex-wrap justify-center gap-2 mb-8">
                                    {member.specialties?.map((spec: string, j: number) => (
                                       <span key={j} className="px-4 py-1.5 bg-slate-50 text-slate-600 text-[10px] font-black rounded-xl border border-slate-100 uppercase tracking-tight">{spec}</span>
                                    ))}
                                 </div>
                                 
                                 <div className="pt-8 border-t border-slate-50 flex items-center justify-center gap-8">
                                    <div className="text-center">
                                       <p className="text-[9px] font-black text-slate-400 uppercase mb-1">Skor</p>
                                       <div className="flex items-center gap-1">
                                          <Star className="w-3 h-3 text-amber-400 fill-amber-400" />
                                          <span className="text-sm font-black text-slate-900">4.9</span>
                                       </div>
                                    </div>
                                    <div className="text-center">
                                       <p className="text-[9px] font-black text-slate-400 uppercase mb-1">Sertifika</p>
                                       <ShieldCheck className="w-5 h-5 text-emerald-500 mx-auto" />
                                    </div>
                                 </div>
                              </div>
                           ))
                         )}
                      </div>
                   </div>
                 )}

                 {activeTab === 'portfolio' && (
                   <div className="space-y-12 pb-20">
                      <div className="bg-slate-900 p-12 rounded-[56px] text-center space-y-6 relative overflow-hidden">
                         <div className="absolute top-0 left-0 w-64 h-64 bg-amber-500/10 rounded-full -ml-32 -mt-32 blur-3xl" />
                         <div className="absolute bottom-0 right-0 w-64 h-64 bg-indigo-500/10 rounded-full -mr-32 -mb-32 blur-3xl" />
                         
                         <h2 className="text-4xl font-display font-black text-white relative z-10 leading-tight">Yapay Zeka Destekli<br/>Grooming Portfolyo</h2>
                         <p className="text-slate-400 font-medium max-w-lg mx-auto relative z-10">Tıraş öncesi ve sonrası görsellerini yükleyin, AI otomatik olarak karşılaştırma kolajı hazırlasın ve stil analizini çıkarsın.</p>
                         <button onClick={() => setShowPortfolioModal(true)} className="px-12 py-5 bg-white text-slate-900 rounded-[28px] font-black text-xs uppercase tracking-[0.2em] hover:bg-amber-400 hover:text-white transition-all shadow-2xl shadow-black relative z-10">
                            YENİ ANALİZ OLUŞTUR
                         </button>
                      </div>

                      <div className="grid grid-cols-1 md:grid-cols-2 gap-10">
                         {[1, 2].map(i => (
                           <div key={i} className="group p-10 bg-white border border-slate-100 rounded-[56px] space-y-8 hover:shadow-2xl transition-all">
                              <div className="relative aspect-[16/10] rounded-[40px] overflow-hidden border-8 border-slate-50 shadow-inner">
                                  <div className="absolute inset-0 grid grid-cols-2">
                                     <img src="https://images.unsplash.com/photo-1583511655857-d19b40a7a54e?w=800" className="w-full h-full object-cover grayscale group-hover:grayscale-0 transition-all duration-700" />
                                     <img src="https://images.unsplash.com/photo-1537151608828-ea2b11777ee8?w=800" className="w-full h-full object-cover border-l-4 border-white" />
                                  </div>
                                  <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
                                     <div className="w-12 h-12 bg-white/20 backdrop-blur-xl rounded-full flex items-center justify-center border border-white/30 text-white font-black text-[10px]">VS</div>
                                  </div>
                                  <div className="absolute bottom-6 left-1/2 -translate-x-1/2 flex gap-4">
                                     <span className="px-4 py-1.5 bg-black/60 backdrop-blur-md text-white text-[9px] font-black uppercase tracking-widest rounded-xl">ÖNCESİ</span>
                                     <span className="px-4 py-1.5 bg-amber-500 text-white text-[9px] font-black uppercase tracking-widest rounded-xl shadow-xl">SONRASI</span>
                                  </div>
                              </div>
                              <div className="flex items-center justify-between">
                                 <div>
                                    <h4 className="text-2xl font-display font-black text-slate-900 mb-1 italic">Pamuk</h4>
                                    <p className="text-[11px] text-amber-600 font-black uppercase tracking-widest">Modern Teddy Bear Kesim</p>
                                 </div>
                                 <div className="flex items-center gap-3 text-slate-400">
                                    <div className="text-right">
                                       <div className="text-[10px] font-black uppercase tracking-widest">Tarih</div>
                                       <div className="text-xs font-bold text-slate-900">12 May 2024</div>
                                    </div>
                                    <button className="p-4 bg-slate-50 text-slate-400 hover:text-amber-500 hover:bg-amber-50 rounded-[20px] transition-all">
                                       <Star className="w-6 h-6" />
                                    </button>
                                 </div>
                              </div>
                           </div>
                         ))}
                      </div>
                   </div>
                 )}
              </motion.div>
            </AnimatePresence>
          </div>
        </div>
      </main>

      {/* Staff Modal */}
      <AnimatePresence>
        {showStaffModal && (
          <div className="fixed inset-0 z-[140] flex items-center justify-center p-6 bg-slate-900/60 backdrop-blur-md">
            <motion.div 
              initial={{ opacity: 0, scale: 0.9, y: 20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.9, y: 20 }}
              className="w-full max-w-lg bg-white rounded-[40px] shadow-2xl overflow-hidden"
            >
              <form onSubmit={handleAddStaff}>
                <div className="p-8 border-b border-slate-100 flex items-center justify-between bg-indigo-600 text-white">
                  <h3 className="text-xl font-display font-black">Yeni Personel Kaydı</h3>
                  <button type="button" onClick={() => setShowStaffModal(false)} className="p-2 hover:bg-white/10 rounded-xl transition-colors">
                    <X className="w-5 h-5" />
                  </button>
                </div>
                <div className="p-8 space-y-6">
                  <div>
                    <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest block mb-2 ml-2">Ad Soyad</label>
                    <input 
                      required
                      type="text" 
                      value={newStaff.name}
                      onChange={e => setNewStaff({...newStaff, name: e.target.value})}
                      className="w-full px-6 py-4 bg-slate-50 border border-slate-100 rounded-2xl outline-none focus:bg-white focus:ring-4 focus:ring-indigo-100 transition-all font-bold text-sm"
                    />
                  </div>
                  <div>
                    <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest block mb-2 ml-2">Pozisyon</label>
                    <select 
                      value={newStaff.role}
                      onChange={e => setNewStaff({...newStaff, role: e.target.value})}
                      className="w-full px-6 py-4 bg-slate-50 border border-slate-100 rounded-2xl outline-none focus:bg-white focus:ring-4 focus:ring-indigo-100 transition-all font-bold text-sm appearance-none"
                    >
                      <option>Baş Groomer</option>
                      <option>Groomer</option>
                      <option>Asistan</option>
                      <option>Resepsiyon</option>
                    </select>
                  </div>
                  <div>
                    <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest block mb-2 ml-2">Uzmanlıklar (Virgülle ayırın)</label>
                    <input 
                      type="text" 
                      value={newStaff.specialties}
                      onChange={e => setNewStaff({...newStaff, specialties: e.target.value})}
                      className="w-full px-6 py-4 bg-slate-50 border border-slate-100 rounded-2xl outline-none focus:bg-white focus:ring-4 focus:ring-indigo-100 transition-all font-bold text-sm"
                      placeholder="Teddy Kesim, Trimming, Anestezi"
                    />
                  </div>
                  <button disabled={saving} type="submit" className="w-full py-5 bg-indigo-600 text-white rounded-3xl font-black text-xs uppercase tracking-widest shadow-xl shadow-indigo-100 hover:bg-indigo-700 transition-all">
                    {saving ? <Loader2 className="w-5 h-5 animate-spin mx-auto" /> : 'Personeli Kaydet'}
                  </button>
                </div>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Services Modal */}
      <AnimatePresence>
        {showServiceModal && (
          <div className="fixed inset-0 z-[140] flex items-center justify-center p-6 bg-slate-900/60 backdrop-blur-md">
            <motion.div 
              initial={{ opacity: 0, scale: 0.9, y: 20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.9, y: 20 }}
              className="w-full max-w-lg bg-white rounded-[40px] shadow-2xl overflow-hidden"
            >
              <form onSubmit={handleAddService}>
                <div className="p-8 border-b border-slate-100 flex items-center justify-between bg-emerald-600 text-white">
                  <h3 className="text-xl font-display font-black">Yeni Hizmet Kaydı</h3>
                  <button type="button" onClick={() => setShowServiceModal(false)} className="p-2 hover:bg-white/10 rounded-xl transition-colors">
                    <X className="w-5 h-5" />
                  </button>
                </div>
                <div className="p-8 space-y-6">
                  <div>
                    <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest block mb-2 ml-2">Hizmet Adı</label>
                    <input 
                      required
                      type="text" 
                      value={newService.name}
                      onChange={e => setNewService({...newService, name: e.target.value})}
                      className="w-full px-6 py-4 bg-slate-50 border border-slate-100 rounded-2xl outline-none focus:bg-white focus:ring-4 focus:ring-emerald-100 transition-all font-bold text-sm"
                      placeholder="Örn: Profesyonel Kırpma"
                    />
                  </div>
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest block mb-2 ml-2">Fiyat (₺)</label>
                      <input 
                        required
                        type="number" 
                        value={newService.price}
                        onChange={e => setNewService({...newService, price: parseInt(e.target.value)})}
                        className="w-full px-6 py-4 bg-slate-50 border border-slate-100 rounded-2xl outline-none focus:bg-white focus:ring-4 focus:ring-emerald-100 transition-all font-bold text-sm"
                      />
                    </div>
                    <div>
                      <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest block mb-2 ml-2">Süre</label>
                      <select 
                        value={newService.duration}
                        onChange={e => setNewService({...newService, duration: e.target.value})}
                        className="w-full px-6 py-4 bg-slate-50 border border-slate-100 rounded-2xl outline-none focus:bg-white focus:ring-4 focus:ring-emerald-100 transition-all font-bold text-sm appearance-none"
                      >
                        <option>30 dk</option>
                        <option>60 dk</option>
                        <option>90 dk</option>
                        <option>120 dk</option>
                        <option>180 dk+</option>
                      </select>
                    </div>
                  </div>
                  <div>
                    <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest block mb-2 ml-2">Açıklama</label>
                    <textarea 
                      value={newService.description}
                      onChange={e => setNewService({...newService, description: e.target.value})}
                      className="w-full px-6 py-4 bg-slate-50 border border-slate-100 rounded-2xl outline-none focus:bg-white focus:ring-4 focus:ring-emerald-100 transition-all font-bold text-sm h-32 resize-none"
                      placeholder="Hizmet detaylarını yazın..."
                    />
                  </div>
                  <button disabled={saving} type="submit" className="w-full py-5 bg-emerald-600 text-white rounded-3xl font-black text-xs uppercase tracking-widest shadow-xl shadow-emerald-100 hover:bg-emerald-700 transition-all active:scale-95">
                    {saving ? <Loader2 className="w-5 h-5 animate-spin mx-auto" /> : 'Hizmeti Yayınla'}
                  </button>
                </div>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Existing modals like Style, Analysis etc. continue here... */}
       <AnimatePresence>
        {showAddStyleModal && (
          <div className="fixed inset-0 z-[130] flex items-center justify-center p-6 bg-slate-900/60 backdrop-blur-md">
            <motion.div 
              initial={{ opacity: 0, scale: 0.9, y: 20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.9, y: 20 }}
              className="w-full max-w-xl bg-white rounded-[40px] shadow-2xl overflow-hidden"
            >
              <form onSubmit={handleAddStyle}>
                <div className="px-8 py-6 border-b border-slate-100 flex items-center justify-between bg-indigo-600 text-white">
                  <h3 className="text-xl font-display font-black text-white">Yeni Stil Ekle</h3>
                  <button type="button" onClick={() => setShowAddStyleModal(false)} className="p-2 hover:bg-white/10 rounded-xl transition-colors">
                    <X className="w-5 h-5" />
                  </button>
                </div>
                
                <div className="p-8 space-y-4">
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <label className="text-[10px] font-bold text-slate-400 uppercase tracking-widest block mb-2">Stil Adı</label>
                      <input 
                        required
                        type="text" 
                        value={newStyle.name}
                        onChange={e => setNewStyle({...newStyle, name: e.target.value})}
                        className="w-full px-4 py-3 bg-slate-50 border border-slate-200 rounded-xl outline-none text-sm font-medium"
                        placeholder="Örn: Teddy Bear Kesim"
                      />
                    </div>
                    <div>
                      <label className="text-[10px] font-bold text-slate-400 uppercase tracking-widest block mb-2">Uygun Irklar</label>
                      <input 
                        required
                        type="text" 
                        value={newStyle.breed}
                        onChange={e => setNewStyle({...newStyle, breed: e.target.value})}
                        className="w-full px-4 py-3 bg-slate-50 border border-slate-200 rounded-xl outline-none text-sm font-medium"
                        placeholder="Örn: Poodle, Malta"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <label className="text-[10px] font-bold text-slate-400 uppercase tracking-widest block mb-2">Zorluk</label>
                      <select 
                        value={newStyle.difficulty}
                        onChange={e => setNewStyle({...newStyle, difficulty: e.target.value})}
                        className="w-full px-4 py-3 bg-slate-50 border border-slate-200 rounded-xl outline-none text-sm font-medium"
                      >
                        <option>Kolay</option>
                        <option>Orta</option>
                        <option>Zor</option>
                        <option>Profesyonel</option>
                      </select>
                    </div>
                    <div>
                      <label className="text-[10px] font-bold text-slate-400 uppercase tracking-widest block mb-2">Süre (Dk)</label>
                      <input 
                        required
                        type="text" 
                        value={newStyle.time}
                        onChange={e => setNewStyle({...newStyle, time: e.target.value})}
                        className="w-full px-4 py-3 bg-slate-50 border border-slate-200 rounded-xl outline-none text-sm font-medium"
                        placeholder="Örn: 90 dk"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="text-[10px] font-bold text-slate-400 uppercase tracking-widest block mb-2">Fotoğraf URL</label>
                    <input 
                      type="url" 
                      value={newStyle.image}
                      onChange={e => setNewStyle({...newStyle, image: e.target.value})}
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
                    Stili Kaydet
                  </button>
                </div>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
      <AnimatePresence>
        {showAnalysisModal && (
          <div className="fixed inset-0 z-[120] flex items-center justify-center p-6 bg-slate-900/60 backdrop-blur-md">
            <motion.div 
              initial={{ opacity: 0, scale: 0.9, y: 20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.9, y: 20 }}
              className="w-full max-w-xl bg-white rounded-[40px] shadow-2xl overflow-hidden"
            >
              <div className="px-8 py-6 border-b border-slate-100 flex items-center justify-between bg-amber-500 text-white">
                <div className="flex items-center gap-3">
                  <Sparkles className="w-5 h-5" />
                  <h3 className="text-xl font-display font-black uppercase tracking-tight">AI Stil & Cilt Analizi</h3>
                </div>
                <button onClick={() => setShowAnalysisModal(false)} className="p-2 hover:bg-white/10 rounded-xl transition-colors">
                  <X className="w-5 h-5" />
                </button>
              </div>
              <div className="p-8">
                {!analysisResult ? (
                  <>
                    <label className="flex flex-col items-center justify-center p-10 border-2 border-dashed border-slate-200 rounded-[32px] bg-slate-50 mb-4 group hover:border-amber-400 transition-all cursor-pointer">
                      <input
                        type="file"
                        accept="image/*"
                        className="hidden"
                        onChange={handleAnalysisFileChange}
                      />
                      {analysisImage ? (
                        <img src={analysisImage} alt="Analiz fotoğrafı" className="w-40 h-40 object-cover rounded-2xl mb-4 border border-slate-200" />
                      ) : (
                        <Camera className="w-12 h-12 text-slate-300 mb-4 group-hover:text-amber-500 transition-colors" />
                      )}
                      <p className="text-sm font-bold text-slate-500 group-hover:text-amber-600 transition-colors">
                        {analysisImage ? 'Fotoğrafı Değiştir' : 'Evcil Hayvanın Fotoğrafını Yükleyin'}
                      </p>
                      <p className="text-[10px] text-slate-400 mt-2 italic">Derideki lezyonlar veya tüy kalitesi analiz edilir (max 5 MB).</p>
                    </label>
                    {analysisError && (
                      <p className="mb-4 text-xs font-bold text-rose-600 bg-rose-50 border border-rose-100 rounded-xl px-4 py-3">
                        {analysisError}
                      </p>
                    )}
                    <button 
                      disabled={analyzing || !analysisImage}
                      onClick={handleAIAnalysis} 
                      className="w-full py-4 bg-slate-900 text-white rounded-2xl font-bold shadow-xl shadow-slate-200 hover:bg-slate-800 transition-all flex items-center justify-center gap-2 disabled:opacity-50"
                    >
                      {analyzing ? <Loader2 className="w-5 h-5 animate-spin" /> : <Sparkles className="w-5 h-5 text-amber-400" />}
                      Analizi Başlat
                    </button>
                  </>
                ) : (
                  <div className="space-y-6">
                    <div className="p-6 bg-slate-50 rounded-3xl border border-slate-100">
                      <h4 className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-4">Analiz Bulguları</h4>
                      <div className="space-y-4 text-sm font-medium">
                        <p className="flex items-center justify-between gap-4">
                           <span className="text-slate-500">Tüy Tipi:</span>
                           <span className="text-slate-900 text-right">{analysisResult.tüyTipi || analysisResult.tuyTipi || '-'}</span>
                        </p>
                        <p className="flex items-center justify-between gap-4">
                           <span className="text-slate-500">Deri Durumu:</span>
                           <span className="text-slate-900 text-right">{analysisResult.durum || '-'}</span>
                        </p>
                      </div>
                    </div>
                    
                    <div>
                      <h4 className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-3">Önerilen Stiller</h4>
                      <div className="grid grid-cols-1 gap-2">
                         {(Array.isArray(analysisResult.oneriler) ? analysisResult.oneriler : []).map((s: string, idx: number) => (
                           <div key={idx} className="p-4 bg-white border border-slate-200 rounded-2xl flex items-center justify-between group hover:border-amber-500 transition-all">
                              <span className="text-sm font-bold text-slate-700">{s}</span>
                              <CheckCircle2 className="w-4 h-4 text-emerald-500" />
                           </div>
                         ))}
                      </div>
                    </div>
                    
                    <button 
                      onClick={() => { setAnalysisResult(null); setAnalysisImage(null); setAnalysisError(null); }}
                      className="w-full py-4 bg-slate-100 text-slate-600 rounded-2xl font-bold hover:bg-slate-200 transition-all"
                    >
                      Yeni Analiz
                    </button>
                  </div>
                )}
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Portfolio Modal */}
      <AnimatePresence>
        {showPortfolioModal && (
          <div className="fixed inset-0 z-[130] flex items-center justify-center p-6 bg-slate-900/60 backdrop-blur-md">
            <motion.div 
              initial={{ opacity: 0, scale: 0.9, y: 20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.9, y: 20 }}
              className="w-full max-w-lg bg-white rounded-[40px] shadow-2xl overflow-hidden"
            >
              <div className="px-8 py-6 border-b border-slate-100 flex items-center justify-between bg-indigo-600 text-white">
                <h3 className="text-xl font-display font-black text-white">Yeni Portfolyo</h3>
                <button onClick={() => setShowPortfolioModal(false)} className="p-2 hover:bg-white/10 rounded-xl transition-colors">
                  <X className="w-5 h-5" />
                </button>
              </div>
              <div className="p-8 space-y-4">
                 <div>
                    <label className="text-[10px] font-bold text-slate-400 uppercase tracking-widest block mb-2">Pet İsmi</label>
                    <input type="text" className="w-full px-4 py-3 bg-slate-50 border border-slate-200 rounded-xl outline-none" />
                 </div>
                 <div className="grid grid-cols-2 gap-4">
                    <div className="text-center p-6 bg-slate-50 border-2 border-dashed border-slate-200 rounded-3xl">
                       <Camera className="w-8 h-8 text-slate-300 mx-auto mb-2" />
                       <p className="text-[10px] font-bold text-slate-400 uppercase">Öncesi</p>
                    </div>
                    <div className="text-center p-6 bg-slate-50 border-2 border-dashed border-slate-200 rounded-3xl">
                       <Camera className="w-8 h-8 text-slate-300 mx-auto mb-2" />
                       <p className="text-[10px] font-bold text-slate-400 uppercase">Sonrası</p>
                    </div>
                 </div>
                 <button className="w-full py-4 bg-indigo-600 text-white rounded-2xl font-bold shadow-xl shadow-indigo-100 hover:bg-indigo-700 transition-all">Portfolyoyu Kaydet</button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* AI Care Guide Modal */}
      <AnimatePresence>
        {showGuideModal && (
          <div className="fixed inset-0 z-[120] flex items-center justify-center p-6 bg-slate-900/60 backdrop-blur-md">
            <motion.div 
              initial={{ opacity: 0, scale: 0.9, y: 20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.9, y: 20 }}
              className="w-full max-w-xl bg-white rounded-[40px] shadow-2xl overflow-hidden"
            >
              <div className="px-8 py-6 border-b border-slate-100 flex items-center justify-between bg-indigo-600 text-white">
                <div className="flex items-center gap-3">
                  <Layers className="w-5 h-5" />
                  <h3 className="text-xl font-display font-black uppercase tracking-tight">AI Bakım Rehberi</h3>
                </div>
                <button onClick={() => setShowGuideModal(false)} className="p-2 hover:bg-white/10 rounded-xl transition-colors">
                  <AlertCircle className="w-5 h-5 rotate-45" />
                </button>
              </div>
              <div className="p-8">
                <div className="space-y-4 mb-8">
                   <div>
                      <label className="text-[10px] font-bold text-slate-400 uppercase tracking-widest block mb-2">Uygulanan İşlem</label>
                      <select className="w-full px-4 py-3 bg-slate-50 border border-slate-200 rounded-xl outline-none font-medium text-sm">
                         <option>Komple Tıraş</option>
                         <option>Makine Tıraşı</option>
                         <option>Teddy Kesim</option>
                         <option>Banyo & Tarama</option>
                      </select>
                   </div>
                   <div className="p-4 bg-amber-50 rounded-2xl border border-amber-100">
                      <p className="text-[10px] text-amber-600 font-medium leading-relaxed italic">
                         "Her patiye özel, şampuan önerisi ve tarama sıklığı içeren kişiselleştirilmiş rehber."
                      </p>
                   </div>
                </div>
                <button onClick={() => { setShowGuideModal(false); onOpenAI?.(); }} className="w-full py-4 bg-slate-900 text-white rounded-2xl font-bold shadow-xl shadow-slate-200 hover:bg-slate-800 transition-all">
                   Rehberi Hazırla & SMS Gönder
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
};
