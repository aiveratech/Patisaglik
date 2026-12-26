import React, { useEffect, useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { 
  Search, 
  MapPin, 
  Phone, 
  Clock, 
  Stethoscope, 
  ShoppingBag,
  Pill,
  Scissors,
  MessageSquare,
  Navigation,
  Loader2,
  AlertCircle,
  ChevronLeft
} from 'lucide-react';
import { db } from '../lib/firebase';
import { collection, query, where, getDocs, setDoc, doc, serverTimestamp } from 'firebase/firestore';
import { LiveChat } from './LiveChat';
import { useAuth } from '../context/AuthContext';

interface Business {
  id: string;
  clinicName?: string;
  shopName?: string;
  groomerName?: string;
  pharmacyName?: string;
  clinicAddress?: string;
  shopAddress?: string;
  groomerAddress?: string;
  pharmacyAddress?: string;
  clinicPhone?: string;
  shopPhone?: string;
  groomerPhone?: string;
  pharmacyPhone?: string;
  workingHours?: string | Record<string, unknown>;
  specializations?: string | string[];
  displayName: string;
  photoURL?: string;
  role: 'veteriner' | 'pet_shop' | 'kuafor' | 'eczane';
}

interface Props {
  onBack?: () => void;
  onBookAppointment?: (clinic: { id: string, name: string }) => void;
  initialType?: 'veteriner' | 'pet_shop' | 'kuafor' | 'eczane';
}

export const BusinessFinder: React.FC<Props> = ({ onBack, onBookAppointment, initialType = 'veteriner' }) => {
  const { user } = useAuth();
  const [businesses, setBusinesses] = useState<Business[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [activeChat, setActiveChat] = useState<{id: string, name: string} | null>(null);
  const [businessType, setBusinessType] = useState<'veteriner' | 'pet_shop' | 'kuafor' | 'eczane'>(initialType);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  useEffect(() => {
    setBusinessType(initialType);
  }, [initialType]);

  const startChat = async (biz: Business) => {
    if (!user) return;
    setErrorMsg(null);
    
    const bName = biz.clinicName || biz.shopName || biz.groomerName || biz.pharmacyName || biz.displayName || 'İşletme';

    const chatId = [user.uid, biz.id].sort().join('_');
    
    try {
      await setDoc(doc(db, 'direct_chats', chatId), {
        participants: [user.uid, biz.id],
        petOwnerId: user.uid,
        businessId: biz.id,
        clinicId: biz.id, // For backward compatibility
        businessName: bName,
        clinicName: bName, // For backward compatibility
        businessRole: biz.role,
        ownerName: user.displayName || 'Evcil Hayvan Sahibi',
        updatedAt: serverTimestamp()
      }, { merge: true });

      setActiveChat({ id: chatId, name: bName });
    } catch (error) {
      console.error("Error starting chat:", error);
      setErrorMsg('Sohbet başlatılamadı. Lütfen tekrar deneyin.');
    }
  };

  useEffect(() => {
    const fetchBusinesses = async () => {
      setLoading(true);
      setErrorMsg(null);
      try {
        const q = query(collection(db, 'users'), where('role', '==', businessType));
        const snap = await getDocs(q);
        const businessData = snap.docs
          .map(doc => ({ id: doc.id, ...doc.data() } as Business))
          .filter(b => b.clinicName || b.shopName || b.groomerName || b.pharmacyName || b.displayName);
        setBusinesses(businessData);
      } catch (error) {
        console.error('Error fetching businesses:', error);
        setErrorMsg('İşletmeler yüklenirken bir hata oluştu.');
      } finally {
        setLoading(false);
      }
    };
    fetchBusinesses();
  }, [businessType]);

  const filteredBusinesses = businesses.filter(b => {
    const sTerm = searchTerm.toLowerCase();
    const nameStr = (b.clinicName || b.shopName || b.groomerName || b.pharmacyName || b.displayName || '').toLowerCase();
    const addressStr = (b.clinicAddress || b.shopAddress || b.groomerAddress || b.pharmacyAddress || '').toLowerCase();
    return nameStr.includes(sTerm) || addressStr.includes(sTerm);
  });

  const getRoleLabel = () => {
    switch(businessType) {
      case 'veteriner': return 'Veteriner Klinikler';
      case 'pet_shop': return 'Pet Shoplar';
      case 'kuafor': return 'Pet Kuaförler';
      case 'eczane': return 'Eczaneler';
    }
  };

  const getRoleIcon = () => {
    switch(businessType) {
      case 'veteriner': return Stethoscope;
      case 'pet_shop': return ShoppingBag;
      case 'kuafor': return Scissors;
      case 'eczane': return Pill;
    }
  };

  const RoleIcon = getRoleIcon();

  return (
    <div className="space-y-8 animate-in fade-in duration-500">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
        <div className="flex items-center gap-4">
          {onBack && (
            <button 
              onClick={onBack}
              className="p-3 bg-white rounded-2xl border border-slate-200 text-slate-400 hover:text-slate-900 transition-colors"
            >
              <ChevronLeft className="w-5 h-5" />
            </button>
          )}
          <div>
            <h1 className="text-3xl font-display font-black text-slate-900 leading-tight">{getRoleLabel()}</h1>
            <p className="text-slate-500 font-medium">Lütfen yakınınızdaki profesyonel işletmeleri bulun.</p>
          </div>
        </div>
        <div className="flex bg-white p-1.5 rounded-2xl border border-slate-200">
           {(['veteriner', 'pet_shop', 'kuafor', 'eczane'] as const).map(type => (
             <button
               key={type}
               onClick={() => setBusinessType(type)}
               className={`px-4 py-2 rounded-xl text-xs font-bold transition-all ${businessType === type ? 'bg-indigo-600 text-white shadow-lg shadow-indigo-100' : 'text-slate-500 hover:bg-slate-50'}`}
             >
               {type === 'veteriner' ? 'Veteriner' : type === 'pet_shop' ? 'Pet Shop' : type === 'kuafor' ? 'Kuaför' : 'Eczane'}
             </button>
           ))}
        </div>
        <div className="relative group w-full md:w-96">
          <Search className="w-5 h-5 absolute left-4 top-1/2 -translate-y-1/2 text-slate-400 group-focus-within:text-indigo-600 transition-colors" />
          <input 
            type="text" 
            placeholder="İsim veya ilçe ara..." 
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full pl-12 pr-4 py-4 bg-white border border-slate-200 rounded-[20px] shadow-sm outline-none focus:ring-4 focus:ring-indigo-100 focus:border-indigo-600 transition-all font-medium"
          />
        </div>
      </div>

      {errorMsg && (
        <div className="p-4 bg-rose-50 border border-rose-200 rounded-2xl text-rose-700 text-sm font-bold flex items-center gap-3">
          <AlertCircle className="w-5 h-5 shrink-0" />
          <span>{errorMsg}</span>
        </div>
      )}

      {loading ? (
        <div className="flex flex-col items-center justify-center py-20">
          <Loader2 className="w-10 h-10 text-indigo-600 animate-spin mb-4" />
          <p className="text-slate-500 font-bold animate-pulse">İşletmeler listeleniyor...</p>
        </div>
      ) : filteredBusinesses.length === 0 ? (
        <div className="bg-white border-2 border-dashed border-slate-200 rounded-[40px] p-20 text-center">
          <div className="w-20 h-20 bg-slate-50 rounded-3xl flex items-center justify-center text-slate-300 mx-auto mb-6">
            <RoleIcon className="w-10 h-10" />
          </div>
          <h3 className="text-xl font-bold text-slate-900 mb-2">İşletme Bulunamadı</h3>
          <p className="text-slate-500 max-w-sm mx-auto">Arama kriterlerinize uygun kayıtlı bir {businessType === 'veteriner' ? 'klinik' : businessType === 'pet_shop' ? 'pet shop' : businessType === 'eczane' ? 'eczane' : 'kuaför'} bulunamadı.</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {filteredBusinesses.map((biz, idx) => {
            const name = biz.clinicName || biz.shopName || biz.groomerName || biz.pharmacyName || biz.displayName;
            const address = biz.clinicAddress || biz.shopAddress || biz.groomerAddress || biz.pharmacyAddress;
            const phone = biz.clinicPhone || biz.shopPhone || biz.groomerPhone || biz.pharmacyPhone;
            
            return (
              <motion.div
                key={biz.id}
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: idx * 0.1 }}
                className="bg-white rounded-[32px] border border-slate-200 p-8 shadow-sm hover:shadow-xl transition-all group flex flex-col md:flex-row gap-8"
              >
                <div className="w-full md:w-40 h-40 bg-slate-100 rounded-[24px] overflow-hidden flex-shrink-0 relative">
                  {biz.photoURL ? (
                    <img src={biz.photoURL} alt={name} className="w-full h-full object-cover" />
                  ) : (
                    <div className="w-full h-full flex items-center justify-center text-slate-300">
                      <RoleIcon className="w-12 h-12" />
                    </div>
                  )}
                </div>

                <div className="flex-grow space-y-4">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <h3 className="text-xl font-display font-black text-slate-900 group-hover:text-indigo-600 transition-colors">{name}</h3>
                      <p className="text-xs font-bold text-slate-400 uppercase tracking-widest">{biz.displayName}</p>
                    </div>
                  </div>

                  <div className="space-y-2">
                    <div className="flex items-start gap-2">
                      <MapPin className="w-4 h-4 text-slate-400 flex-shrink-0 mt-0.5" />
                      <span className="text-xs font-medium text-slate-600 leading-relaxed">{address || 'Adres belirtilmedi'}</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <Phone className="w-4 h-4 text-slate-400 flex-shrink-0" />
                      <span className="text-xs font-bold text-slate-900">{phone || 'Telefon belirtilmedi'}</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <Clock className="w-4 h-4 text-emerald-500 flex-shrink-0" />
                      <span className="text-xs font-bold text-emerald-600">
                        {typeof biz.workingHours === 'string' && biz.workingHours.trim() ? biz.workingHours : 'Çalışma saatleri belirtilmedi'}
                      </span>
                    </div>
                  </div>

                  {biz.specializations && (
                    <div className="flex flex-wrap gap-1">
                      {(Array.isArray(biz.specializations) ? biz.specializations : biz.specializations.split(','))
                        .map((spec) => String(spec).trim())
                        .filter(Boolean)
                        .map((spec, i) => (
                          <span key={i} className="px-2 py-0.5 bg-indigo-50 text-indigo-600 rounded-md text-[9px] font-bold uppercase tracking-tight">
                            {spec}
                          </span>
                        ))}
                    </div>
                  )}

                  <div className="flex gap-2 pt-2">
                    {businessType === 'veteriner' ? (
                      <button
                        type="button"
                        onClick={() => onBookAppointment?.({ id: biz.id, name })}
                        className="flex-grow flex items-center justify-center gap-2 py-3 bg-indigo-600 text-white rounded-2xl font-bold text-xs shadow-lg shadow-indigo-100 hover:bg-indigo-700 transition-all"
                      >
                        Randevu Al
                      </button>
                    ) : phone ? (
                      <a
                        href={`tel:${phone.replace(/[^+\d]/g, '')}`}
                        className="flex-grow flex items-center justify-center gap-2 py-3 bg-slate-900 text-white rounded-2xl font-bold text-xs hover:bg-slate-800 transition-all"
                      >
                        <Phone className="w-4 h-4" /> Ara
                      </a>
                    ) : (
                      <span className="flex-grow flex items-center justify-center gap-2 py-3 bg-slate-100 text-slate-400 rounded-2xl font-bold text-xs cursor-not-allowed">
                        <Phone className="w-4 h-4" /> Telefon Yok
                      </span>
                    )}
                    <button
                      type="button"
                      onClick={() => startChat(biz)}
                      className="flex-grow flex items-center justify-center gap-2 py-3 bg-emerald-50 text-emerald-600 rounded-2xl font-bold text-xs hover:bg-emerald-100 transition-all"
                    >
                      <MessageSquare className="w-4 h-4" /> Sohbet Et
                    </button>
                    <a
                      href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(name + ' ' + (address || ''))}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      aria-label="Haritada aç"
                      className="px-4 py-3 bg-slate-100 text-slate-600 rounded-2xl font-bold text-xs hover:bg-slate-200 transition-all flex items-center justify-center"
                    >
                      <Navigation className="w-4 h-4" />
                    </a>
                  </div>
                </div>
              </motion.div>
            );
          })}
        </div>
      )}

      {/* Chat Overlay */}
      <AnimatePresence>
        {activeChat && (
          <div className="fixed bottom-6 right-6 z-[100] w-full max-w-sm h-[500px]">
             <LiveChat 
              chatId={activeChat.id} 
              recipientName={activeChat.name} 
              onClose={() => setActiveChat(null)} 
             />
          </div>
        )}
      </AnimatePresence>
    </div>
  );
};
