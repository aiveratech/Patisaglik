import React, { useState, useEffect, useRef } from 'react';
import { doc, setDoc, deleteDoc, serverTimestamp } from 'firebase/firestore';
import { db } from '../../lib/firebase';
import { useAuth } from '../../context/AuthContext';
import { useLandingConfig, LandingConfig, DEFAULT_CONFIG } from '../../hooks/useLandingConfig';
import { AnimatePresence, motion } from 'motion/react';
import * as LucideIcons from 'lucide-react';

const ICONS = [
  'PawPrint', 'Heart', 'Stethoscope', 'Utensils', 'Scissors', 'ShoppingBag',
  'Shield', 'Star', 'MapPin', 'Phone', 'Calendar', 'Clock', 'Users', 'User',
  'Activity', 'AlertTriangle', 'CheckCircle2', 'Sparkles', 'Layers',
  'MessageSquare', 'FileText', 'BarChart3', 'TrendingUp', 'Package',
  'Camera', 'Upload', 'Bell', 'Lock', 'Globe', 'Mail', 'Pill'
];

interface IconPickerProps {
  value: string;
  onChange: (name: string) => void;
}

const IconPicker: React.FC<IconPickerProps> = ({ value, onChange }) => {
  const [isOpen, setIsOpen] = useState(false);
  const [search, setSearch] = useState('');
  const CurrentIcon = (LucideIcons as any)[value] || LucideIcons.PawPrint;
  
  const filtered = ICONS.filter(i => i.toLowerCase().includes(search.toLowerCase()));

  return (
    <div className="relative">
      <button 
        onClick={() => setIsOpen(!isOpen)}
        className="w-12 h-12 rounded-xl border-2 border-slate-200 flex items-center justify-center hover:bg-slate-50 transition-colors"
      >
        <CurrentIcon className="w-6 h-6 text-slate-700" />
      </button>

      {isOpen && (
        <>
          <div className="fixed inset-0 z-40" onClick={() => setIsOpen(false)} />
          <div className="absolute top-14 left-0 w-72 bg-white rounded-2xl shadow-2xl border border-slate-200 p-4 z-50">
            <input 
              type="text" 
              placeholder="İkon ara..." 
              value={search}
              onChange={e => setSearch(e.target.value)}
              className="w-full px-4 py-2 bg-slate-50 border border-slate-200 rounded-xl text-sm mb-4 outline-none focus:border-indigo-500"
            />
            <div className="grid grid-cols-6 gap-2 max-h-48 overflow-y-auto p-1">
              {filtered.map(iconName => {
                const IconCmp = (LucideIcons as any)[iconName];
                if (!IconCmp) return null;
                const isSelected = value === iconName;
                return (
                  <button
                    key={iconName}
                    title={iconName}
                    onClick={() => { onChange(iconName); setIsOpen(false); }}
                    className={`w-8 h-8 flex items-center justify-center rounded-lg transition-colors ${isSelected ? 'bg-indigo-50 text-indigo-600 border border-indigo-200' : 'text-slate-500 hover:bg-slate-100'}`}
                  >
                    <IconCmp className="w-5 h-5" />
                  </button>
                );
              })}
            </div>
          </div>
        </>
      )}
    </div>
  );
};

const EditorInput = ({ label, value, onChange, maxLength, placeholder, type = 'text', prefix }: any) => (
  <div className="mb-4">
    <div className="flex justify-between items-end mb-2">
      <label className="text-sm font-bold text-slate-700">{label}</label>
      {maxLength && <span className="text-xs text-slate-400">{value?.length || 0}/{maxLength}</span>}
    </div>
    <div className="relative">
      {prefix && <div className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400 font-bold">{prefix}</div>}
      <input 
        type={type}
        value={value}
        onChange={e => onChange(e.target.value)}
        maxLength={maxLength}
        placeholder={placeholder}
        className={`w-full ${prefix ? 'pl-8' : 'px-4'} py-3 bg-slate-50 border border-slate-200 rounded-xl text-slate-700 outline-none focus:border-indigo-500 transition-all font-medium`}
      />
    </div>
  </div>
);

const EditorTextarea = ({ label, value, onChange, maxLength, placeholder, rows = 3 }: any) => (
  <div className="mb-4">
    <div className="flex justify-between items-end mb-2">
      <label className="text-sm font-bold text-slate-700">{label}</label>
      {maxLength && <span className="text-xs text-slate-400">{value?.length || 0}/{maxLength}</span>}
    </div>
    <textarea 
      value={value}
      onChange={e => onChange(e.target.value)}
      maxLength={maxLength}
      placeholder={placeholder}
      rows={rows}
      className="w-full px-4 py-3 bg-slate-50 border border-slate-200 rounded-xl text-slate-700 outline-none focus:border-indigo-500 transition-all font-medium resize-y"
    />
  </div>
);

const EditorToggle = ({ label, checked, onChange }: any) => (
  <label className="flex items-center justify-between cursor-pointer py-2">
    <span className="text-sm font-bold text-slate-700">{label}</span>
    <div className={`w-12 h-6 rounded-full transition-colors relative ${checked ? 'bg-emerald-500' : 'bg-slate-300'}`} onClick={() => onChange(!checked)}>
      <div className={`absolute top-1 w-4 h-4 rounded-full bg-white transition-all ${checked ? 'left-7' : 'left-1'}`} />
    </div>
  </label>
);

const EditorSection = ({ title, description, children }: any) => (
  <div className="bg-white rounded-[32px] border border-slate-200 p-8 mb-8 shadow-sm">
    <div className="mb-6">
      <h3 className="text-2xl font-black text-slate-900 tracking-tight">{title}</h3>
      {description && <p className="text-slate-500 font-medium mt-1">{description}</p>}
    </div>
    {children}
  </div>
);

const ColorPicker = ({ value, onChange }: any) => {
  const presets = [
    { key: 'bg-indigo-600', cls: 'bg-indigo-600' },
    { key: 'bg-rose-600', cls: 'bg-rose-600' },
    { key: 'bg-amber-500', cls: 'bg-amber-500' },
    { key: 'bg-emerald-600', cls: 'bg-emerald-600' },
    { key: 'bg-slate-900', cls: 'bg-slate-900' },
    { key: 'bg-violet-600', cls: 'bg-violet-600' },
  ];
  return (
    <div className="flex gap-2">
      {presets.map(c => (
        <button
          key={c.key}
          type="button"
          onClick={() => onChange(c.key)}
          className={`w-8 h-8 rounded-full border-2 transition-all ${value === c.key ? 'border-slate-900 scale-110' : 'border-transparent hover:scale-105'} ${c.cls}`}
        />
      ))}
    </div>
  );
};

const DragHandle = () => (
  <div className="cursor-move text-slate-400 p-2 hover:text-slate-700 transition-colors">
    <LucideIcons.GripVertical className="w-5 h-5" />
  </div>
);

export const LandingPageEditor: React.FC = () => {
  const { user, isAdmin } = useAuth();
  const { config: remoteConfig, loading } = useLandingConfig();
  const [draft, setDraft] = useState<LandingConfig>(DEFAULT_CONFIG);
  const [activeTab, setActiveTab] = useState<number>(0);
  const [isDirty, setIsDirty] = useState(false);
  const [toast, setToast] = useState<{message: string, type: 'success'|'error'} | null>(null);

  useEffect(() => {
    if (!loading) {
      setDraft(remoteConfig);
    }
  }, [remoteConfig, loading]);

  useEffect(() => {
    setIsDirty(JSON.stringify(draft) !== JSON.stringify(remoteConfig));
  }, [draft, remoteConfig]);

  if (!isAdmin) {
    return <div className="p-8 text-center text-rose-500 font-bold">Yetkisiz Erişim</div>;
  }

  const showToast = (message: string, type: 'success'|'error') => {
    setToast({ message, type });
    setTimeout(() => setToast(null), 3000);
  };

  const handleSave = async () => {
    if (!draft.hero.titleLine1.trim() || !draft.hero.titleLine2.trim()) {
      showToast('Hero başlıkları boş olamaz.', 'error');
      return;
    }
    if (!draft.faqs.some(f => f.isActive)) {
      showToast('En az 1 aktif SSS olmalı.', 'error');
      return;
    }
    if (draft.pricingPlans.some(p => !p.price.startsWith('₺') && p.price !== 'Ücretsiz' && p.price !== '0' && p.price !== 'Özel' && p.price !== 'Özel Teklif')) {
      showToast('Fiyat alanları ₺ ile başlamalı.', 'error');
      return;
    }

    try {
      await setDoc(doc(db, 'landing_config', 'main'), {
        ...draft,
        updatedAt: serverTimestamp(),
        updatedBy: user?.uid,
      }, { merge: true });
      showToast('Değişiklikler başarıyla kaydedildi.', 'success');
    } catch (error) {
      console.error(error);
      showToast('Kaydetme başarısız oldu.', 'error');
    }
  };

  const handleReset = async () => {
    try {
      await deleteDoc(doc(db, 'landing_config', 'main'));
      setDraft(DEFAULT_CONFIG);
      showToast('Varsayılan ayarlara dönüldü.', 'success');
    } catch (error) {
      console.error(error);
      showToast('Sıfırlama başarısız oldu.', 'error');
    }
  };

  const TABS = [
    { icon: LucideIcons.Megaphone, label: 'Duyuru Bandı' },
    { icon: LucideIcons.Layout, label: 'Hero Section' },
    { icon: LucideIcons.ThumbsUp, label: 'Sosyal Kanıt' },
    { icon: LucideIcons.Sparkles, label: 'Özellik Sekmeleri' },
    { icon: LucideIcons.MessageSquareQuote, label: 'Yorumlar' },
    { icon: LucideIcons.CreditCard, label: 'Fiyatlandırma' },
    { icon: LucideIcons.HelpCircle, label: 'SSS (FAQ)' },
    { icon: LucideIcons.MousePointerClick, label: 'Son CTA' },
    { icon: LucideIcons.PanelBottom, label: 'Footer' },
    { icon: LucideIcons.Globe, label: 'SEO Config' }
  ];

  if (loading) return <div className="p-8 text-center"><LucideIcons.Loader2 className="w-8 h-8 animate-spin mx-auto text-indigo-600" /></div>;

  return (
    <div className="flex flex-col md:flex-row gap-8 items-start h-full pb-32">
      {/* Sidebar */}
      <div className="w-full md:w-64 shrink-0 bg-white rounded-[32px] border border-slate-200 p-4 sticky top-8">
        <h2 className="text-xl font-black text-slate-900 px-4 mb-4">Sayfa Düzeni</h2>
        <div className="space-y-1">
          {TABS.map((tab, idx) => (
            <button
              key={idx}
              onClick={() => setActiveTab(idx)}
              className={`w-full flex items-center gap-3 px-4 py-3 rounded-2xl transition-all font-bold text-left ${activeTab === idx ? 'bg-indigo-50 text-indigo-700' : 'text-slate-600 hover:bg-slate-50'}`}
            >
              <tab.icon className={`w-5 h-5 ${activeTab === idx ? 'text-indigo-600' : 'text-slate-400'}`} />
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      {/* Main Content Area */}
      <div className="flex-1 w-full max-w-3xl">
        <AnimatePresence mode="wait">
          <motion.div
            key={activeTab}
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            transition={{ duration: 0.2 }}
          >
            {activeTab === 0 && (
              <EditorSection title="Duyuru Bandı" description="Sayfanın en üstünde gösterilen ince renkli bar.">
                <EditorToggle label="Bandı Göster" checked={draft.announcementBanner.isVisible} onChange={(val: boolean) => setDraft({...draft, announcementBanner: {...draft.announcementBanner, isVisible: val}})} />
                {draft.announcementBanner.isVisible && (
                  <>
                    <EditorInput label="Duyuru Metni" value={draft.announcementBanner.text} onChange={(v: string) => setDraft({...draft, announcementBanner: {...draft.announcementBanner, text: v}})} maxLength={120} />
                    <div className="mb-4">
                      <label className="text-sm font-bold text-slate-700 block mb-2">Arka Plan Rengi</label>
                      <ColorPicker value={draft.announcementBanner.bgColor} onChange={(v: string) => setDraft({...draft, announcementBanner: {...draft.announcementBanner, bgColor: v}})} />
                    </div>
                    <div className="flex gap-4">
                      <div className="flex-1">
                        <EditorInput label="Link Metni" value={draft.announcementBanner.linkText} onChange={(v: string) => setDraft({...draft, announcementBanner: {...draft.announcementBanner, linkText: v}})} />
                      </div>
                      <div className="flex-1">
                        <EditorInput label="Link URL" value={draft.announcementBanner.linkHref} onChange={(v: string) => setDraft({...draft, announcementBanner: {...draft.announcementBanner, linkHref: v}})} />
                      </div>
                    </div>
                  </>
                )}
              </EditorSection>
            )}

            {activeTab === 1 && (
              <EditorSection title="Hero Section" description="Açılış ekranındaki ana başlık ve butonlar.">
                <EditorInput label="Küçük Badge" value={draft.hero.badge} onChange={(v: string) => setDraft({...draft, hero: {...draft.hero, badge: v}})} />
                <EditorInput label="Başlık Satır 1" value={draft.hero.titleLine1} onChange={(v: string) => setDraft({...draft, hero: {...draft.hero, titleLine1: v}})} />
                <EditorInput label="Başlık Satır 2 (Vurgulu)" value={draft.hero.titleLine2} onChange={(v: string) => setDraft({...draft, hero: {...draft.hero, titleLine2: v}})} />
                <EditorTextarea label="Alt Başlık" value={draft.hero.subtitle} onChange={(v: string) => setDraft({...draft, hero: {...draft.hero, subtitle: v}})} maxLength={200} />
                <div className="flex gap-4">
                  <div className="flex-1">
                    <EditorInput label="Primer Buton" value={draft.hero.ctaPrimaryText} onChange={(v: string) => setDraft({...draft, hero: {...draft.hero, ctaPrimaryText: v}})} />
                  </div>
                  <div className="flex-1">
                    <EditorInput label="Sekonder Buton" value={draft.hero.ctaSecondaryText} onChange={(v: string) => setDraft({...draft, hero: {...draft.hero, ctaSecondaryText: v}})} />
                  </div>
                </div>

                <div className="mt-8">
                  <label className="text-sm font-bold text-slate-700 block mb-4">İstatistikler (Max 4)</label>
                  <div className="space-y-3">
                    {draft.hero.stats.map((stat, idx) => (
                      <div 
                        key={idx} 
                        draggable
                        onDragStart={(e) => e.dataTransfer.setData('text/plain', idx.toString())}
                        onDragOver={(e) => e.preventDefault()}
                        onDrop={(e) => {
                          e.preventDefault();
                          const fromIdx = parseInt(e.dataTransfer.getData('text/plain'));
                          if (fromIdx === idx || isNaN(fromIdx)) return;
                          const newStats = [...draft.hero.stats];
                          const [moved] = newStats.splice(fromIdx, 1);
                          newStats.splice(idx, 0, moved);
                          setDraft({...draft, hero: {...draft.hero, stats: newStats}});
                        }}
                        className="flex gap-4 items-center bg-slate-50 p-3 rounded-xl border border-slate-200"
                      >
                        <DragHandle />
                        <IconPicker value={stat.icon} onChange={v => {
                          const newStats = [...draft.hero.stats];
                          newStats[idx].icon = v;
                          setDraft({...draft, hero: {...draft.hero, stats: newStats}});
                        }} />
                        <div className="flex-1">
                          <EditorInput label="" value={stat.text} onChange={(v: string) => {
                            const newStats = [...draft.hero.stats];
                            newStats[idx].text = v;
                            setDraft({...draft, hero: {...draft.hero, stats: newStats}});
                          }} />
                        </div>
                        <button 
                          onClick={() => {
                            const newStats = draft.hero.stats.filter((_, i) => i !== idx);
                            setDraft({...draft, hero: {...draft.hero, stats: newStats}});
                          }}
                          className="p-3 text-rose-500 hover:bg-rose-100 rounded-xl transition-colors"
                        >
                          <LucideIcons.Trash2 className="w-5 h-5"/>
                        </button>
                      </div>
                    ))}
                    {draft.hero.stats.length < 4 && (
                      <button 
                        onClick={() => {
                          const newStats = [...draft.hero.stats, { icon: 'CheckCircle2', text: 'Yeni İstatistik' }];
                          setDraft({...draft, hero: {...draft.hero, stats: newStats}});
                        }}
                        className="w-full py-3 border-2 border-dashed border-slate-200 rounded-xl font-bold text-slate-500 hover:border-slate-400"
                      >
                        + İstatistik Ekle
                      </button>
                    )}
                  </div>
                </div>
              </EditorSection>
            )}

            {activeTab === 2 && (
              <EditorSection title="Sosyal Kanıt" description="Alt markalar veya partnerlerin logoları">
                <EditorInput label="Başlık" value={draft.socialProof.title} onChange={(v: string) => setDraft({...draft, socialProof: {...draft.socialProof, title: v}})} />
                <div className="space-y-4">
                  {draft.socialProof.brands.map((brand, i) => (
                    <div key={i} className="flex gap-4 items-center bg-slate-50 p-4 rounded-xl">
                      <IconPicker value={brand.icon} onChange={(v) => {
                        const newBrands = [...draft.socialProof.brands];
                        newBrands[i].icon = v;
                        setDraft({...draft, socialProof: {...draft.socialProof, brands: newBrands}});
                      }} />
                      <div className="flex-1">
                        <EditorInput label="İsim" value={brand.name} onChange={(v: string) => {
                          const newBrands = [...draft.socialProof.brands];
                          newBrands[i].name = v;
                          setDraft({...draft, socialProof: {...draft.socialProof, brands: newBrands}});
                        }} />
                      </div>
                      <button 
                        onClick={() => {
                          const newBrands = draft.socialProof.brands.filter((_, idx) => idx !== i);
                          setDraft({...draft, socialProof: {...draft.socialProof, brands: newBrands}});
                        }}
                        className="p-2 text-rose-500 hover:bg-rose-50 rounded-lg"
                      >
                        <LucideIcons.Trash2 className="w-5 h-5"/>
                      </button>
                    </div>
                  ))}
                  {draft.socialProof.brands.length < 8 && (
                    <button 
                      onClick={() => setDraft({...draft, socialProof: {...draft.socialProof, brands: [...draft.socialProof.brands, { name: 'Yeni Marka', icon: 'Star' }]}})}
                      className="w-full py-3 border-2 border-dashed border-slate-200 rounded-xl font-bold text-slate-500 hover:border-slate-400"
                    >
                      + Marka Ekle
                    </button>
                  )}
                </div>
              </EditorSection>
            )}

            {activeTab === 6 && (
              <EditorSection title="Sık Sorulan Sorular" description="Kullanıcıların en çok merak ettiği sorular.">
                <div className="space-y-4">
                  {draft.faqs.map((faq, i) => (
                    <div key={i} className="bg-slate-50 p-6 rounded-2xl border border-slate-200">
                      <EditorToggle label="Yayınla" checked={faq.isActive} onChange={(v: boolean) => {
                        const newFaqs = [...draft.faqs];
                        newFaqs[i].isActive = v;
                        setDraft({...draft, faqs: newFaqs});
                      }} />
                      <EditorInput label="Soru" value={faq.question} onChange={(v: string) => {
                        const newFaqs = [...draft.faqs];
                        newFaqs[i].question = v;
                        setDraft({...draft, faqs: newFaqs});
                      }} />
                      <EditorTextarea label="Cevap" value={faq.answer} maxLength={500} onChange={(v: string) => {
                        const newFaqs = [...draft.faqs];
                        newFaqs[i].answer = v;
                        setDraft({...draft, faqs: newFaqs});
                      }} />
                      <button 
                        onClick={() => {
                          setDraft({...draft, faqs: draft.faqs.filter((_, idx) => idx !== i)});
                        }}
                        className="text-sm font-bold text-rose-500 mt-2"
                      >
                        Soruyu Sil
                      </button>
                    </div>
                  ))}
                  <button 
                    onClick={() => setDraft({...draft, faqs: [...draft.faqs, { question: 'Yeni Soru', answer: '', isActive: true }]})}
                    className="w-full py-3 border-2 border-dashed border-slate-200 rounded-xl font-bold text-slate-500 hover:border-slate-400"
                  >
                    + Yeni SSS Ekle
                  </button>
                </div>
              </EditorSection>
            )}

            {activeTab === 7 && (
              <EditorSection title="Son CTA" description="Sayfa sonundaki eylem çağrısı.">
                <EditorTextarea label="Başlık" value={draft.ctaSection.title} onChange={(v: string) => setDraft({...draft, ctaSection: {...draft.ctaSection, title: v}})} />
                <EditorTextarea label="Alt Başlık" value={draft.ctaSection.subtitle} onChange={(v: string) => setDraft({...draft, ctaSection: {...draft.ctaSection, subtitle: v}})} />
                <EditorInput label="Primer Buton" value={draft.ctaSection.primaryText} onChange={(v: string) => setDraft({...draft, ctaSection: {...draft.ctaSection, primaryText: v}})} />
                <EditorInput label="Sekonder Buton" value={draft.ctaSection.secondaryText} onChange={(v: string) => setDraft({...draft, ctaSection: {...draft.ctaSection, secondaryText: v}})} />
                <EditorInput label="Alt Not" value={draft.ctaSection.note} onChange={(v: string) => setDraft({...draft, ctaSection: {...draft.ctaSection, note: v}})} />
              </EditorSection>
            )}

            {activeTab === 9 && (
              <EditorSection title="SEO Yapılandırması" description="Test the meta structure.">
                <EditorInput label="Meta Title" maxLength={60} value={draft.seo.metaTitle} onChange={(v: string) => setDraft({...draft, seo: {...draft.seo, metaTitle: v}})} />
                <EditorTextarea label="Meta Description" maxLength={160} value={draft.seo.metaDescription} onChange={(v: string) => setDraft({...draft, seo: {...draft.seo, metaDescription: v}})} />
                <div className="mt-8 p-4 bg-slate-50 border border-slate-200 rounded-xl">
                  <p className="text-xs text-slate-500 mb-1">Google Önizleme</p>
                  <p className="text-sm font-medium text-emerald-700">patisaglik.ai</p>
                  <p className="text-xl font-medium text-indigo-700 cursor-pointer hover:underline mb-1 truncate">{draft.seo.metaTitle || 'Başlık Yok'}</p>
                  <p className="text-sm text-slate-600 line-clamp-2">{draft.seo.metaDescription || 'Açıklama Yok...'}</p>
                </div>
              </EditorSection>
            )}

            {activeTab === 3 && (
              <EditorSection title="Özellik Sekmeleri" description="Farklı kullanıcı rolleri için özellik detayları.">
                <div className="space-y-6">
                  {draft.featureTabs.map((tab, tIdx) => (
                    <div key={tIdx} className="bg-slate-50 p-6 rounded-2xl border border-slate-200">
                      <div className="flex items-center gap-4 mb-4">
                        <IconPicker value={tab.tabIcon} onChange={v => {
                          const newer = [...draft.featureTabs];
                          newer[tIdx].tabIcon = v;
                          setDraft({...draft, featureTabs: newer});
                        }} />
                        <div className="flex-1">
                          <EditorInput label="Sekme Etiketi" value={tab.tabLabel} onChange={(v: string) => {
                            const newer = [...draft.featureTabs];
                            newer[tIdx].tabLabel = v;
                            setDraft({...draft, featureTabs: newer});
                          }} />
                        </div>
                      </div>
                      <EditorInput label="Ana Başlık (Headline)" value={tab.headline} onChange={(v: string) => {
                        const newer = [...draft.featureTabs];
                        newer[tIdx].headline = v;
                        setDraft({...draft, featureTabs: newer});
                      }} />
                      
                      <div className="mt-6">
                        <label className="text-sm font-bold text-slate-700 block mb-4">Özellik Kartları (4 Adet)</label>
                        <div className="space-y-4">
                          {tab.features.map((feat, fIdx) => (
                            <div key={fIdx} className="bg-white p-4 rounded-xl border border-slate-200 flex gap-4">
                              <IconPicker value={feat.icon} onChange={v => {
                                const newer = [...draft.featureTabs];
                                newer[tIdx].features[fIdx].icon = v;
                                setDraft({...draft, featureTabs: newer});
                              }} />
                              <div className="flex-1 space-y-2">
                                <EditorInput label="Kart Başlığı" value={feat.title} onChange={(v: string) => {
                                  const newer = [...draft.featureTabs];
                                  newer[tIdx].features[fIdx].title = v;
                                  setDraft({...draft, featureTabs: newer});
                                }} />
                                <EditorTextarea label="Açıklama" value={feat.description} onChange={(v: string) => {
                                  const newer = [...draft.featureTabs];
                                  newer[tIdx].features[fIdx].description = v;
                                  setDraft({...draft, featureTabs: newer});
                                }} rows={2} />
                              </div>
                            </div>
                          ))}
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </EditorSection>
            )}

            {activeTab === 4 && (
              <EditorSection title="Yorumlar" description="Kullanıcı geri dönüşleri. (Sabit 3 kart)">
                <div className="space-y-6">
                  {draft.testimonials.map((testi, idx) => (
                    <div key={idx} className="bg-slate-50 p-6 rounded-2xl border border-slate-200">
                      <div className="flex gap-2 mb-4">
                        {[1, 2, 3, 4, 5].map(star => (
                           <button key={star} onClick={() => {
                             const newer = [...draft.testimonials];
                             newer[idx].stars = star;
                             setDraft({...draft, testimonials: newer});
                           }}>
                             <LucideIcons.Star className={`w-6 h-6 ${star <= testi.stars ? 'fill-amber-400 text-amber-400' : 'text-slate-300'}`} />
                           </button>
                        ))}
                      </div>
                      <EditorTextarea label="Yorum" value={testi.quote} maxLength={300} onChange={(v: string) => {
                        const newer = [...draft.testimonials];
                        newer[idx].quote = v;
                        setDraft({...draft, testimonials: newer});
                      }} />
                      <div className="grid grid-cols-2 gap-4">
                        <EditorInput label="İsim" value={testi.author} onChange={(v: string) => {
                          const newer = [...draft.testimonials];
                          newer[idx].author = v;
                          setDraft({...draft, testimonials: newer});
                        }} />
                        <EditorInput label="Şehir" value={testi.city} onChange={(v: string) => {
                          const newer = [...draft.testimonials];
                          newer[idx].city = v;
                          setDraft({...draft, testimonials: newer});
                        }} />
                      </div>
                      <EditorInput label="Rol (Örn: Pet Sahibi)" value={testi.role} onChange={(v: string) => {
                        const newer = [...draft.testimonials];
                        newer[idx].role = v;
                        setDraft({...draft, testimonials: newer});
                      }} />
                    </div>
                  ))}
                </div>
              </EditorSection>
            )}

            {activeTab === 5 && (
              <EditorSection title="Fiyatlandırma" description="Abonelik planları. (Sabit 3 plan)">
                <div className="space-y-8">
                  {draft.pricingPlans.map((plan, idx) => (
                    <div key={idx} className={`bg-slate-50 p-6 rounded-2xl border-2 ${plan.highlighted ? 'border-amber-400' : 'border-slate-200'}`}>
                      <div className="flex justify-between items-center mb-4">
                        <h4 className="font-bold text-lg">{plan.name}</h4>
                        <EditorToggle label="Öne Çıkar" checked={plan.highlighted} onChange={(v: boolean) => {
                          const newer = [...draft.pricingPlans];
                          newer[idx].highlighted = v;
                          setDraft({...draft, pricingPlans: newer});
                        }} />
                      </div>
                      <div className="grid grid-cols-2 gap-4">
                        <EditorInput label="Plan İsmi" value={plan.name} onChange={(v: string) => {
                          const newer = [...draft.pricingPlans];
                          newer[idx].name = v;
                          setDraft({...draft, pricingPlans: newer});
                        }} />
                        <EditorInput label="Fiyat (Örn: ₺149)" value={plan.price} onChange={(v: string) => {
                          const newer = [...draft.pricingPlans];
                          newer[idx].price = v;
                          setDraft({...draft, pricingPlans: newer});
                        }} />
                      </div>
                      <div className="grid grid-cols-2 gap-4">
                        <EditorInput label="Periyot (Örn: / ay)" value={plan.period} onChange={(v: string) => {
                          const newer = [...draft.pricingPlans];
                          newer[idx].period = v;
                          setDraft({...draft, pricingPlans: newer});
                        }} />
                        <EditorInput label="Alt Metin (Opsiyonel)" value={plan.subtext || ''} onChange={(v: string) => {
                          const newer = [...draft.pricingPlans];
                          newer[idx].subtext = v;
                          setDraft({...draft, pricingPlans: newer});
                        }} />
                      </div>
                      <EditorInput label="Hedef Kitle Metni" value={plan.target} onChange={(v: string) => {
                        const newer = [...draft.pricingPlans];
                        newer[idx].target = v;
                        setDraft({...draft, pricingPlans: newer});
                      }} />
                      
                      <div className="grid grid-cols-2 gap-4">
                        <EditorInput label="CTA Metni" value={plan.ctaText} onChange={(v: string) => {
                          const newer = [...draft.pricingPlans];
                          newer[idx].ctaText = v;
                          setDraft({...draft, pricingPlans: newer});
                        }} />
                        <div className="mb-4">
                          <label className="text-sm font-bold text-slate-700 block mb-2">CTA Stili</label>
                          <select 
                            value={plan.ctaStyle}
                            onChange={(e) => {
                              const newer = [...draft.pricingPlans];
                              newer[idx].ctaStyle = e.target.value as 'primary'|'outline';
                              setDraft({...draft, pricingPlans: newer});
                            }}
                            className="w-full px-4 py-3 bg-white border border-slate-200 rounded-xl outline-none"
                          >
                            <option value="primary">Primary (Dolu)</option>
                            <option value="outline">Outline (Çizgili)</option>
                          </select>
                        </div>
                      </div>

                      <div className="mt-4 border-t border-slate-200 pt-4">
                        <label className="text-sm font-bold text-slate-700 block mb-4">Öne Çıkan Özellikler</label>
                        <div className="space-y-2">
                          {plan.features.map((feat, fIdx) => (
                            <div key={fIdx} className="flex gap-2">
                              <div className="flex-1">
                                <EditorInput label="" value={feat} onChange={(v: string) => {
                                  const newer = [...draft.pricingPlans];
                                  newer[idx].features[fIdx] = v;
                                  setDraft({...draft, pricingPlans: newer});
                                }} />
                              </div>
                              <button 
                                onClick={() => {
                                  const newer = [...draft.pricingPlans];
                                  newer[idx].features = newer[idx].features.filter((_, i) => i !== fIdx);
                                  setDraft({...draft, pricingPlans: newer});
                                }}
                                className="px-4 py-3 h-[48px] text-rose-500 bg-rose-50 rounded-xl"
                              >
                                <LucideIcons.X className="w-5 h-5"/>
                              </button>
                            </div>
                          ))}
                        </div>
                        <button 
                          onClick={() => {
                            const newer = [...draft.pricingPlans];
                            newer[idx].features.push('Yeni Özellik');
                            setDraft({...draft, pricingPlans: newer});
                          }}
                          className="mt-2 text-sm font-bold text-indigo-600"
                        >
                          + Özellik Ekle
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              </EditorSection>
            )}

            {activeTab === 8 && (
              <EditorSection title="Footer" description="Alt bilgi alanı ve link kolonları.">
                <EditorInput label="Tagline (Kısa Açıklama)" value={draft.footer.tagline} onChange={(v: string) => setDraft({...draft, footer: {...draft.footer, tagline: v}})} />
                <EditorInput label="Copyright Metni" value={draft.footer.copyright} onChange={(v: string) => setDraft({...draft, footer: {...draft.footer, copyright: v}})} />
                
                <div className="mt-8 space-y-6">
                  <h4 className="font-bold text-slate-700">Link Kolonları (4 Adet)</h4>
                  {draft.footer.columns.map((col, idx) => (
                    <div key={idx} className="bg-slate-50 p-6 rounded-2xl border border-slate-200">
                      <EditorInput label="Kolon Başlığı" value={col.title} onChange={(v: string) => {
                        const newer = [...draft.footer.columns];
                        newer[idx].title = v;
                        setDraft({...draft, footer: {...draft.footer, columns: newer}});
                      }} />
                      <div className="space-y-3 mt-4">
                        {col.links.map((link, lIdx) => (
                          <div key={lIdx} className="flex gap-2">
                             <div className="flex-1"><EditorInput label="Link Metni" value={link.label} onChange={(v: string) => {
                                const newer = [...draft.footer.columns];
                                newer[idx].links[lIdx].label = v;
                                setDraft({...draft, footer: {...draft.footer, columns: newer}});
                             }} /></div>
                             <div className="flex-1"><EditorInput label="URL" value={link.href} onChange={(v: string) => {
                                const newer = [...draft.footer.columns];
                                newer[idx].links[lIdx].href = v;
                                setDraft({...draft, footer: {...draft.footer, columns: newer}});
                             }} /></div>
                             <button onClick={() => {
                                const newer = [...draft.footer.columns];
                                newer[idx].links = newer[idx].links.filter((_, i) => i !== lIdx);
                                setDraft({...draft, footer: {...draft.footer, columns: newer}});
                             }} className="p-3 h-[48px] self-end mb-4 text-rose-500 bg-rose-50 rounded-xl"><LucideIcons.Trash2 className="w-5 h-5"/></button>
                          </div>
                        ))}
                      </div>
                      <button onClick={() => {
                         const newer = [...draft.footer.columns];
                         newer[idx].links.push({label: 'Yeni Link', href: '#'});
                         setDraft({...draft, footer: {...draft.footer, columns: newer}});
                      }} className="mt-2 text-sm font-bold text-indigo-600">+ Link Ekle</button>
                    </div>
                  ))}
                </div>
              </EditorSection>
            )}
          </motion.div>
        </AnimatePresence>
      </div>

      {/* Floating Action Bar */}
      <AnimatePresence>
        {isDirty && (
          <motion.div 
            initial={{ opacity: 0, y: 50 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 50 }}
            className="fixed bottom-8 left-1/2 -translate-x-1/2 bg-slate-900 px-6 py-4 rounded-2xl shadow-2xl flex items-center gap-6 z-50 border border-slate-700"
          >
            <div className="flex items-center gap-2 text-amber-400 font-bold text-sm">
              <LucideIcons.AlertTriangle className="w-5 h-5" />
              Değişiklikler kaydedilmedi
            </div>
            <div className="flex gap-3">
              <button onClick={handleReset} className="px-4 py-2 font-bold text-slate-300 hover:text-white transition-colors">Sıfırla</button>
              <button onClick={handleSave} className="px-6 py-2 bg-indigo-600 hover:bg-indigo-500 text-white rounded-xl font-bold transition-all shadow-lg shadow-indigo-600/30">Kaydet</button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Toast */}
      <AnimatePresence>
        {toast && (
          <motion.div
            initial={{ opacity: 0, scale: 0.9, x: 20 }}
            animate={{ opacity: 1, scale: 1, x: 0 }}
            exit={{ opacity: 0, scale: 0.9, x: 20 }}
            className={`fixed bottom-8 right-8 px-6 py-4 rounded-2xl shadow-2xl font-bold flex items-center gap-3 z-50 ${toast.type === 'success' ? 'bg-emerald-500 text-white' : 'bg-rose-500 text-white'}`}
          >
            {toast.type === 'success' ? <LucideIcons.CheckCircle2 className="w-5 h-5"/> : <LucideIcons.AlertCircle className="w-5 h-5" />}
            {toast.message}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
