import React, { useState, useRef, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { 
  Send, 
  Image as ImageIcon, 
  X, 
  PawPrint, 
  Loader2, 
  Stethoscope, 
  Utensils,
  ThumbsUp,
  ThumbsDown,
  CheckCircle2
} from 'lucide-react';
import { usePremium } from '../hooks/usePremium';
import { PremiumGate } from './PremiumGate';
import { Message, NutritionFilters, UserRole } from '../types';
import { chatWithAI } from '../services/gemini';
import { searchPetFood } from '../services/nutritionService';
import { TriageCard, NutritionCard } from './Cards';
import { NutritionFilterBar } from './Filters';
import { auth } from '../lib/firebase';
import { track, EVENTS } from '../lib/analytics';

const MessageBubble: React.FC<{ 
  message: Message; 
  onFeedback?: (id: string, feedback: 'positive' | 'negative') => void;
}> = ({ message, onFeedback }) => {
  const isUser = message.role === 'user';
  
  return (
    <motion.div
      initial={{ opacity: 0, x: isUser ? 20 : -20 }}
      animate={{ opacity: 1, x: 0 }}
      className={`flex ${isUser ? 'justify-end' : 'justify-start'} mb-4`}
    >
      <div className={`max-w-[85%] ${isUser ? 'items-end' : 'items-start'} flex flex-col group`}>
        <div className={`p-4 rounded-2xl ${
          isUser 
            ? 'bg-slate-900 text-white rounded-tr-none' 
            : 'bg-white border border-slate-200 text-slate-800 shadow-sm rounded-tl-none'
        }`}>
          {message.image && (
            <img 
              src={message.image} 
              alt="Pet" 
              className="w-full max-w-xs rounded-xl mb-3 border border-white/20" 
            />
          )}
          <p className="whitespace-pre-wrap leading-relaxed text-[15px]">{message.content}</p>
          
          {!isUser && !message.feedback && onFeedback && (
            <div className="flex items-center gap-2 mt-4 pt-3 border-t border-slate-100 opacity-0 group-hover:opacity-100 transition-opacity">
              <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Yardımcı oldu mu?</span>
              <button 
                onClick={() => onFeedback(message.id, 'positive')}
                className="p-1.5 hover:bg-slate-50 rounded-lg text-slate-400 hover:text-emerald-500 transition-colors"
                title="Evet"
              >
                <ThumbsUp className="w-3.5 h-3.5" />
              </button>
              <button 
                onClick={() => onFeedback(message.id, 'negative')}
                className="p-1.5 hover:bg-slate-50 rounded-lg text-slate-400 hover:text-rose-500 transition-colors"
                title="Hayır"
              >
                <ThumbsDown className="w-3.5 h-3.5" />
              </button>
            </div>
          )}

          {message.feedback && (
            <div className="flex items-center gap-1.5 mt-3 pt-2 border-t border-slate-100">
              <CheckCircle2 className={`w-3 h-3 ${message.feedback === 'positive' ? 'text-emerald-500' : 'text-slate-400'}`} />
              <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">
                {message.feedback === 'positive' ? 'Geri bildiriminiz için teşekkürler!' : 'Geri bildiriminiz alındı.'}
              </span>
            </div>
          )}
        </div>
        
        {message.triageData && <TriageCard data={message.triageData} />}
        {message.nutritionData && <NutritionCard data={message.nutritionData} />}
        
        <span className="text-[10px] text-slate-400 mt-1 px-1">
          {message.timestamp.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
        </span>
      </div>
    </motion.div>
  );
};

export const ChatContainer: React.FC<{ 
  initialMode: 'pet_sahibi' | 'veteriner_klinik' | 'pet_shop' | 'pet_kuafor' | 'nutrition';
  preDefinedProfile?: any;
  userRole?: UserRole | null;
}> = ({ initialMode, preDefinedProfile, userRole }) => {
  const getInitialMessage = () => {
    const roleLabels: Record<string, string> = {
      pet_sahibi: 'Pet Sahibi',
      veteriner: 'Veteriner',
      pet_shop: 'Pet Shop İşletmecisi',
      kuafor: 'Pet Kuaför',
      eczane: 'Eczacı',
      admin: 'Yönetici'
    };

    const roleLabel = (userRole && roleLabels[userRole]) || 'Kullanıcı';

    switch (initialMode) {
      case 'pet_sahibi':
        return {
          id: 'welcome-pet-owner',
          role: 'assistant',
          content: `🩺 PatiSağlık Pet Sahibi Modülüne Hoş Geldiniz.\n\nBir ${roleLabel} olarak dostunuzun sağlık takibi, semptom analizi veya beslenme danışmanlığı için bana her şeyi sorabilirsiniz. Fotoğraf yükleyerek anlık analiz başlatabilirsiniz.`,
          timestamp: new Date()
        };
      case 'veteriner_klinik':
        return {
          id: 'welcome-vet',
          role: 'assistant',
          content: `🏥 PatiSağlık Klinik Destek Modülü.\n\nDeğerli meslektaşım, tanı desteği, röntgen/kan tahlili analizi veya vaka tartışması için hazırım. Lütfen bulguları veya görselleri paylaşın.`,
          timestamp: new Date()
        };
      case 'pet_shop':
        return {
          id: 'welcome-shop',
          role: 'assistant',
          content: `🛒 PatiSağlık Pet Shop Modülü.\n\nÜrün karşılaştırması, içerik analizi ve Türkiye pazarı fiyat optimizasyonu için buradayım. Ürün etiketlerini fotoğraflayabilirsiniz.`,
          timestamp: new Date()
        };
      case 'pet_kuafor':
        return {
          id: 'welcome-groomer',
          role: 'assistant',
          content: `✂️ PatiSağlık Kuaför Modülü.\n\nTüy ve cilt ön değerlendirmesi, stil önerileri ve bakım rehberi için yardımcı olabilirim.`,
          timestamp: new Date()
        };
      case 'nutrition':
         if (preDefinedProfile) {
          return {
            id: 'welcome-nutrition-processing',
            role: 'assistant',
            content: `🍖 Profil bilgileri başarıyla alındı! ${preDefinedProfile.type} dostunuz için en uygun mamaları analiz ediyorum. Lütfen bekleyin...`,
            timestamp: new Date()
          };
        }
        return {
          id: 'welcome-nutrition',
          role: 'assistant',
          content: `🍖 MamaAkıl Beslenme Sistemine Hoş Geldiniz.\n\nEn ideal mamayı bulmak üzere profil oluşturmaya başlayabiliriz.`,
          timestamp: new Date()
        };
      default:
        return {
          id: 'welcome-default',
          role: 'assistant',
          content: `👋 Merhaba! Ben PatiSağlık AI. Size nasıl yardımcı olabilirim?`,
          timestamp: new Date()
        };
    }
  };

  const [messages, setMessages] = useState<Message[]>([getInitialMessage() as Message]);
  const [inputValue, setInputValue] = useState('');

  useEffect(() => {
    setMessages([getInitialMessage() as Message]);
  }, [initialMode]);

  const getTitle = () => {
    switch (initialMode) {
      case 'pet_sahibi': return 'Pet Sahibi Asistanı';
      case 'veteriner_klinik': return 'Klinik Destek Modülü';
      case 'pet_shop': return 'Mağaza & Fiyat Danışmanı';
      case 'pet_kuafor': return 'Grooming & Stil Rehberi';
      case 'nutrition': return 'MamaAkıl Beslenme Asistanı';
      default: return 'PatiSağlık AI';
    }
  };

  useEffect(() => {
    if (preDefinedProfile && messages.length === 1 && messages[0].id === 'welcome-nutrition-processing') {
      const startAnalysis = async () => {
        const profileString = JSON.stringify(preDefinedProfile);
        
        // Research: Fetch real data from Open Pet Food Facts
        const searchTerm = `${preDefinedProfile.type} ${preDefinedProfile.breed || ''} mama`.trim();
        const realProducts = await searchPetFood(searchTerm);
        
        const groundingContext = realProducts.length > 0 
          ? `GÜNCEL VERİTABANI ÖRNEKLERİ:\n${realProducts.map(p => `- ${p.brand} ${p.name}: ${p.ingredients.substring(0, 200)}...`).join('\n')}`
          : '';

        const prompt = `Yeni bir evcil hayvan profili oluşturuldu: ${profileString}. Lütfen bir ${userRole || 'pet_sahibi'} bakış açısıyla bu bilgilere göre Türkiye piyasasına uygun en iyi 3 mama önerisini sunar mısın?`;
        handleSend(prompt, true, groundingContext);
      };
      startAnalysis();
    }
  }, [preDefinedProfile]);

  const [selectedImage, setSelectedImage] = useState<string | null>(null);
  const [isTyping, setIsTyping] = useState(false);
  const [filters, setFilters] = useState<NutritionFilters>({
    priceRange: preDefinedProfile?.budget || 'Fark Etmez',
    grainFree: false,
    proteinSource: [],
    healthConditions: preDefinedProfile?.allergies ? [preDefinedProfile.allergies] : []
  });
  const [showFilters, setShowFilters] = useState(true);

  const scrollRef = useRef<HTMLDivElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [messages, isTyping]);

  const handleImageSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onloadend = () => {
        setSelectedImage(reader.result as string);
      };
      reader.readAsDataURL(file);
    }
  };

  const { isPro, canSendMessage, checkAndIncrementUsage, remainingMessages } = usePremium();

  const handleSend = async (customText?: string, silent: boolean = false, externalContext?: string) => {
    const textToSend = customText || inputValue;
    if (!textToSend.trim() && !selectedImage) return;

    if (!silent) {
       const usageCheck = await checkAndIncrementUsage('chat');
       if (!usageCheck.allowed) {
          window.dispatchEvent(new CustomEvent('flash-usage-meter'));
          return;
       }
    }

    const userMessage: Message = {
      id: Date.now().toString(),
      role: 'user',
      content: textToSend,
      image: selectedImage || undefined,
      timestamp: new Date()
    };

    if (!silent) {
      setMessages(prev => [...prev, userMessage]);
      setInputValue('');
      setSelectedImage(null);
    }
    
    setIsTyping(true);

    try {
      const history = messages
        .filter(m => !m.id.startsWith('welcome'))
        .map(m => ({
          role: (m.role === 'user' ? 'user' : 'model') as 'user' | 'model',
          content: m.content
        }));

      // Add mode, role and filter context to EVERY message to ensure persistence
      let fullMessage = textToSend;
      const modeLabel = {
        pet_sahibi: 'A (Pet Sahibi)',
        veteriner_klinik: 'B (Klinik)',
        pet_shop: 'C (Pet Shop)',
        pet_kuafor: 'D (Kuaför)',
        nutrition: 'MamaAkıl'
      }[initialMode] || initialMode;
      
      let context = `[MODÜL: ${modeLabel}] [ROL: ${userRole || 'pet_sahibi'}] `;
      
      if (initialMode === 'nutrition') {
        context += `[GÜNCEL FİLTRELER: Bütçe: ${filters.priceRange}, Tahılsız: ${filters.grainFree ? 'Evet' : 'Hayır'}, Proteinler: ${filters.proteinSource.join(', ') || 'Belirtilmedi'}, Özel Durumlar: ${filters.healthConditions.join(', ') || 'Yok'}] `;
      }
      
      fullMessage = context + textToSend;
      
      // If we don't have external context yet and it's a nutrition query, try to get some
      let finalContext = externalContext;
      if (!finalContext && initialMode === 'nutrition' && textToSend.length > 5 && !silent) {
        const brands = await searchPetFood(textToSend);
        if (brands.length > 0) {
           finalContext = `ARAMA SONUÇLARI:\n${brands.slice(0, 3).map(p => `- ${p.brand} ${p.name}: ${p.ingredients.substring(0, 150)}...`).join('\n')}`;
        }
      }

      const response = await chatWithAI(
        fullMessage, 
        history, 
        userMessage.image, 
        finalContext,
        userRole || 'pet_sahibi',
        initialMode as any
      );
      
      const assistantMessage: Message = {
        id: (Date.now() + 1).toString(),
        role: 'assistant',
        content: response.text,
        triageData: response.triageData,
        nutritionData: response.nutritionData,
        timestamp: new Date()
      };

      setMessages(prev => [...prev, assistantMessage]);
      track(EVENTS.AI_RESPONSE_RECEIVED, { module: initialMode, urgency: response.triageData?.aciliyet_seviyesi });
    } catch (error) {
      console.error(error);
      setMessages(prev => [...prev, {
        id: `error-${Date.now()}`,
        role: 'assistant',
        content: 'Üzgünüm, bir hata oluştu. Lütfen tekrar deneyin.',
        timestamp: new Date()
      }]);
    } finally {
      setIsTyping(false);
    }
  };

  const handleKeyPress = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  };

  const handleFeedback = (messageId: string, feedback: 'positive' | 'negative') => {
    setMessages(prev => prev.map(m => m.id === messageId ? { ...m, feedback } : m));
    if (auth.currentUser) {
      track(EVENTS.AI_RESPONSE_RECEIVED, { module: initialMode, feedback });
    }
  };

  return (
    <div className="flex flex-col h-[calc(100vh-200px)] min-h-[500px] w-full bg-white border border-slate-200 rounded-3xl shadow-xl overflow-hidden relative">
      {/* Module Indicator */}
      <div className={`flex items-center justify-between px-6 py-2 text-[10px] font-bold uppercase tracking-[0.2em] ${
        (() => {
          switch(initialMode) {
            case 'pet_sahibi': return 'bg-rose-500 text-white';
            case 'veteriner_klinik': return 'bg-emerald-600 text-white';
            case 'pet_shop': return 'bg-indigo-600 text-white';
            case 'pet_kuafor': return 'bg-amber-500 text-white';
            default: return 'bg-slate-900 text-white';
          }
        })()
      }`}>
        <span>
          {initialMode === 'pet_sahibi' && 'Sahip Modülü'}
          {initialMode === 'veteriner_klinik' && 'Klinik Modülü'}
          {initialMode === 'pet_shop' && 'Pazar Modülü'}
          {initialMode === 'pet_kuafor' && 'Kuaför Modülü'}
          {initialMode === 'nutrition' && 'Beslenme Modülü'}
          {!isPro && (
            <span className="ml-2 px-2 py-0.5 bg-white/20 rounded text-[9px]">
              Kalan Hak: {remainingMessages}
            </span>
          )}
        </span>
        {initialMode === 'nutrition' && (
          <button 
            onClick={() => setShowFilters(!showFilters)}
            className="px-2 py-1 bg-white/20 rounded-md hover:bg-white/30 transition-colors"
          >
            {showFilters ? 'Filtreleri Gizle' : 'Filtreleri Göster'}
          </button>
        )}
      </div>

      {initialMode === 'nutrition' && showFilters && (
        <NutritionFilterBar filters={filters} setFilters={setFilters} />
      )}

      {/* Messages */}
      <div 
        ref={scrollRef}
        className="flex-1 overflow-y-auto px-4 md:px-8 py-6 custom-scrollbar bg-slate-50/50"
      >
        <div className="flex flex-col space-y-2">
          {messages.map(m => (
            <MessageBubble 
              key={m.id} 
              message={m} 
              onFeedback={handleFeedback} 
            />
          ))}
          
          {messages.length === 1 && (
            <motion.div 
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ delay: 0.5 }}
              className="flex flex-wrap gap-2 pt-2"
            >
              {initialMode === 'pet_sahibi' ? (
                <>
                  <ActionButton label="📸 Fotoğraf Yükle" icon={ImageIcon} onClick={() => fileInputRef.current?.click()} />
                  <ActionButton label="👁️ Göz Problemi" onClick={() => handleSend("Kedimin gözlerinde kızarıklık var.")} />
                  <ActionButton label="🐾 Topallama" onClick={() => handleSend("Köpeğim yürürken sol ön ayağını tam basamıyor.")} />
                </>
              ) : initialMode === 'veteriner_klinik' ? (
                <>
                  <ActionButton label="📸 Görsel / Röntgen Yükle" icon={ImageIcon} onClick={() => fileInputRef.current?.click()} />
                  <ActionButton label="🩺 Ayırıcı Tanı" onClick={() => handleSend("Akut kusma ve halsizlik gösteren 4 yaşlı kedide ayırıcı tanı listesi hazırla.")} />
                  <ActionButton label="🧪 Tahlil Yorumla" onClick={() => handleSend("Yüksek ALT ve ALP değerleri için ileri tetkik önerileri nelerdir?")} />
                </>
              ) : initialMode === 'pet_shop' ? (
                <>
                  <ActionButton label="📦 Ürün Karşılaştır" onClick={() => handleSend("Tahılsız ve düşük tahıllı yetişkin kedi mamalarını içerik olarak karşılaştır.")} />
                  <ActionButton label="🏷️ Fiyatlandırma" onClick={() => handleSend("Premium köpek mamalarında Türkiye pazarı için rekabetçi raf fiyatı stratejisi öner.")} />
                  <ActionButton label="📸 Etiket Analizi" icon={ImageIcon} onClick={() => fileInputRef.current?.click()} />
                </>
              ) : initialMode === 'pet_kuafor' ? (
                <>
                  <ActionButton label="✂️ Stil Önerisi" onClick={() => handleSend("Maltese Terrier için yaz aylarına uygun bakım ve kesim stili öner.")} />
                  <ActionButton label="🧴 Tüy & Deri Bakımı" onClick={() => handleSend("Keçeleşmiş tüyleri açmak ve cildi tahriş etmemek için bakım adımları nelerdir?")} />
                  <ActionButton label="📸 Tüy Fotoğrafı" icon={ImageIcon} onClick={() => fileInputRef.current?.click()} />
                </>
              ) : (
                <>
                  <ActionButton label="🐶 Köpek için Öneri" onClick={() => handleSend("Köpeğim için mama önerisi istiyorum.")} />
                  <ActionButton label="🐱 Kedi için Öneri" onClick={() => handleSend("Kedim için sağlıklı bir mama arıyorum.")} />
                  <ActionButton label="📉 Kısırlaştırılmış" onClick={() => handleSend("Kısırlaştırılmış kedi maması önerir misin?")} />
                </>
              )}
            </motion.div>
          )}

          {isTyping && (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              className="flex justify-start mb-4"
            >
              <div className="bg-white border border-slate-200 px-4 py-3 rounded-2xl rounded-tl-none shadow-sm flex items-center gap-2">
                <Loader2 className="w-4 h-4 text-slate-400 animate-spin" />
                <span className="text-xs text-slate-400 font-bold uppercase tracking-wider">PatiSağlık Analiz Ediyor</span>
              </div>
            </motion.div>
          )}
        </div>
      </div>

      {/* Input Area */}
      <div className="p-4 bg-white border-t border-slate-100">
        <AnimatePresence>
          {selectedImage && (
            <motion.div 
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: 10 }}
              className="mb-4 relative inline-block group"
            >
              <img 
                src={selectedImage} 
                alt="Preview" 
                className="w-24 h-24 object-cover rounded-2xl ring-4 ring-slate-100 shadow-md" 
              />
              <button 
                onClick={() => setSelectedImage(null)}
                className="absolute -top-3 -right-3 bg-rose-500 text-white p-1.5 rounded-full shadow-lg hover:bg-rose-600 transition-colors"
              >
                <X className="w-3 h-3" />
              </button>
            </motion.div>
          )}
        </AnimatePresence>
        
        <div className="flex items-end gap-2 bg-slate-100/80 rounded-2xl p-2 focus-within:ring-2 focus-within:ring-slate-900/5 focus-within:bg-white transition-all shadow-inner">
          <button 
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="p-3 text-slate-400 hover:text-slate-900 hover:bg-white rounded-xl transition-all"
            title="Fotoğraf ekle"
          >
            <ImageIcon className="w-6 h-6" />
          </button>
          <input 
            type="file" 
            ref={fileInputRef} 
            onChange={handleImageSelect} 
            className="hidden" 
            accept="image/*"
          />
          <textarea
            value={inputValue}
            onChange={(e) => setInputValue(e.target.value)}
            onKeyDown={handleKeyPress}
            placeholder={
              initialMode === 'pet_sahibi'
                ? 'Belirtileri buraya yazın...'
                : initialMode === 'veteriner_klinik'
                ? 'Klinik bulguları, tahlil değerlerini veya sorunuzu yazın...'
                : initialMode === 'pet_shop'
                ? 'Ürün, içerik veya fiyatlandırma sorunuzu yazın...'
                : initialMode === 'pet_kuafor'
                ? 'Irk, tüy durumu veya bakım sorunuzu yazın...'
                : 'Petinizin profil bilgilerini yazın...'
            }
            className="flex-1 bg-transparent border-none focus:ring-0 resize-none py-3 text-sm max-h-32 custom-scrollbar outline-none font-medium placeholder:text-slate-400"
            rows={1}
          />
          <PremiumGate feature="unlimited_chat" compact>
            <button 
              type="button"
              onClick={() => handleSend()}
              disabled={(!inputValue.trim() && !selectedImage) || isTyping}
              className={`p-3 rounded-xl disabled:opacity-50 disabled:cursor-not-allowed transition-all shadow-lg active:scale-95 ${
                initialMode === 'pet_sahibi' ? 'bg-rose-500 text-white' : 'bg-indigo-600 text-white'
              }`}
            >
              <Send className="w-6 h-6" />
            </button>
          </PremiumGate>
        </div>
      </div>
    </div>
  );
};

const ActionButton: React.FC<{ label: string; icon?: any; onClick: () => void }> = ({ label, icon: Icon, onClick }) => (
  <button
    onClick={onClick}
    className="flex items-center gap-2 px-4 py-2 bg-white border border-slate-200 rounded-full text-xs font-bold text-slate-600 hover:border-slate-400 hover:bg-slate-50 transition-all shadow-sm active:scale-95"
  >
    {Icon && <Icon className="w-3.5 h-3.5" />}
    {label}
  </button>
);
