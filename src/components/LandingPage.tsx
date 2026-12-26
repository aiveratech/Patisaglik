import React, { useState, useEffect, useRef } from 'react';
import * as LucideIcons from 'lucide-react';
import {
  Sparkles,
  Check,
  ChevronDown,
  ArrowRight,
  UserPlus,
  Layers,
  HeartPulse,
  Utensils,
  Calendar,
  MapPin,
  Microscope,
  ClipboardList,
  MessageSquare,
  CalendarDays,
  BarChart2,
  Search,
  Package,
  Bot,
  Scissors,
  Camera,
  Star,
  Twitter,
  Instagram,
  Linkedin,
  X,
  CheckCircle2,
  PawPrint,
  Pill
} from 'lucide-react';

import { useLandingConfig } from '../hooks/useLandingConfig';
import { BrandLogo } from './BrandLogo';

const BANNER_BG_MAP: Record<string, string> = {
  'bg-indigo-600': 'bg-indigo-600',
  'bg-rose-600': 'bg-rose-600',
  'bg-amber-500': 'bg-amber-500',
  'bg-emerald-600': 'bg-emerald-600',
  'bg-slate-900': 'bg-slate-900',
  'bg-violet-600': 'bg-violet-600',
};

function safeHref(url?: string): string {
  if (!url) return '#';
  const trimmed = url.trim();
  if (trimmed.startsWith('#') || trimmed.startsWith('/') || trimmed.startsWith('mailto:') || trimmed.startsWith('https://') || trimmed.startsWith('http://')) {
    return trimmed;
  }
  return '#';
}

// --- Scroll Animation Hook ---
const useScrollAnimation = () => {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add('opacity-100', 'translate-y-0');
            entry.target.classList.remove('opacity-0', 'translate-y-8');
          }
        });
      },
      { threshold: 0.1 }
    );
    if (ref.current) {
      observer.observe(ref.current);
    }
    return () => {
      if (ref.current) {
        observer.unobserve(ref.current);
      }
    };
  }, []);
  return ref;
};

// --- Animated Section Component ---
const AnimatedSection = ({ children, className = '', id = '' }: { children: React.ReactNode, className?: string, id?: string }) => {
  const ref = useScrollAnimation();
  return (
    <section id={id} ref={ref} className={`transition-all duration-700 ease-out opacity-0 translate-y-8 ${className}`}>
      {children}
    </section>
  );
};

export const LandingPage: React.FC<{ onLoginClick?: () => void }> = ({ onLoginClick }) => {
  const { config, loading } = useLandingConfig();
  const [activeFeatureTab, setActiveFeatureTab] = useState<number>(0);
  const [openFaqIndex, setOpenFaqIndex] = useState<number | null>(null);

  useEffect(() => {
    if (!config) return;
    
    document.title = config.seo?.metaTitle ?? "PatiSağlık AI";
    
    const setMeta = (name: string, content: string) => {
      let tag = document.querySelector(`meta[name="${name}"]`) as HTMLMetaElement;
      if (!tag) { tag = document.createElement('meta'); tag.name = name; document.head.appendChild(tag); }
      tag.content = content;
    };
    
    const setOgMeta = (property: string, content: string) => {
      let tag = document.querySelector(`meta[property="${property}"]`) as HTMLMetaElement;
      if (!tag) { tag = document.createElement('meta'); tag.setAttribute('property', property); document.head.appendChild(tag); }
      tag.content = content;
    };
    
    setMeta('description', config.seo?.metaDescription ?? "");
    setOgMeta('og:title', config.seo?.metaTitle ?? "");
    setOgMeta('og:description', config.seo?.metaDescription ?? "");
    if (config.seo?.ogImage) setOgMeta('og:image', config.seo.ogImage);
  }, [config]);

  const toggleFaq = (index: number) => {
    setOpenFaqIndex(openFaqIndex === index ? null : index);
  };

  const scrollToHowItWorks = () => {
    document.getElementById('how-it-works')?.scrollIntoView({ behavior: 'smooth' });
  };

  if (loading || !config) {
    return (
      <div className="min-h-screen bg-white flex items-center justify-center">
        <div className="flex flex-col items-center gap-4">
          <div className="animate-pulse">
            <BrandLogo size="xl" />
          </div>
          <p className="text-slate-400 font-bold text-sm uppercase tracking-widest">Yükleniyor...</p>
        </div>
      </div>
    );
  }

  const activeTabConfig = config.featureTabs?.[activeFeatureTab] ?? config.featureTabs?.[0];
  const bannerBgClass = BANNER_BG_MAP[config.announcementBanner?.bgColor || ''] || 'bg-indigo-600';
  const pricingColsClass = (config.pricingPlans?.length ?? 0) >= 4 ? 'md:grid-cols-2 lg:grid-cols-4 max-w-7xl' : 'lg:grid-cols-3 max-w-6xl';

  return (
    <div className="font-sans text-slate-600 bg-white min-h-screen overflow-x-hidden selection:bg-indigo-100 selection:text-indigo-900">
      {/* --- DUYURU BANDI --- */}
      {config.announcementBanner?.isVisible && (
        <div className={`${bannerBgClass} text-white text-center py-2.5 px-4 text-xs sm:text-sm font-bold flex items-center justify-center gap-3`}>
          <span>{config.announcementBanner.text}</span>
          <a href={safeHref(config.announcementBanner.linkHref)} className="underline underline-offset-2 opacity-90 hover:opacity-100">
            {config.announcementBanner.linkText}
          </a>
        </div>
      )}

      {/* --- ÜST MENÜ --- */}
      <header className="sticky top-0 z-40 bg-white/85 backdrop-blur-md border-b border-slate-100">
        <div className="max-w-7xl mx-auto px-6 lg:px-8 h-18 flex items-center justify-between gap-4">
          <a href="#" className="focus:outline-none">
            <BrandLogo size="sm" showText />
          </a>
          <nav className="hidden md:flex items-center gap-8 text-sm font-bold text-slate-600">
            <a href="#features" className="hover:text-slate-900 transition-colors">Özellikler</a>
            <a href="#how-it-works" className="hover:text-slate-900 transition-colors">Nasıl Çalışır?</a>
            <a href="#pricing" className="hover:text-slate-900 transition-colors">Fiyatlandırma</a>
            <a href="#faq" className="hover:text-slate-900 transition-colors">SSS</a>
          </nav>
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={onLoginClick}
              className="px-4 py-2 text-sm font-bold text-slate-700 hover:text-slate-900 transition-colors"
            >
              Giriş Yap
            </button>
            <button
              type="button"
              onClick={onLoginClick}
              className="px-5 py-2.5 bg-slate-900 text-white rounded-xl text-sm font-bold hover:bg-slate-800 transition-all shadow-sm active:scale-95"
            >
              Ücretsiz Başla
            </button>
          </div>
        </div>
      </header>

      {/* --- SECTION 1: HERO --- */}
      <section className="relative min-h-[90vh] flex items-center justify-center pt-20 pb-24 md:py-32 px-6 lg:px-8 max-w-7xl mx-auto">
        <div className="grid lg:grid-cols-2 gap-16 lg:gap-8 items-center w-full">
          {/* Hero Content */}
          <div className="space-y-8 z-10">
            <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-slate-900 text-white text-xs font-bold uppercase tracking-widest">
              <span>{config.hero?.badge ?? ''}</span>
            </div>
            
            <h1 className="text-5xl sm:text-6xl md:text-8xl font-display font-black tracking-tight leading-[1.05]">
              <span className="text-slate-400 font-medium tracking-tight block mb-2">{config.hero?.titleLine1 ?? ''}</span>
              <span className="text-slate-900 block">{config.hero?.titleLine2 ?? ''}</span>
            </h1>
            
            <p className="text-lg md:text-xl text-slate-600 font-medium leading-relaxed max-w-xl">
              {config.hero?.subtitle ?? ''}
            </p>
            
            <div className="flex flex-col sm:flex-row gap-4 pt-4">
              <button 
                onClick={onLoginClick}
                className="px-8 py-4 bg-slate-900 text-white rounded-2xl font-bold hover:scale-105 transition-all shadow-xl shadow-slate-900/20 active:scale-95"
              >
                {config.hero?.ctaPrimaryText ?? ''}
              </button>
              <button 
                onClick={scrollToHowItWorks}
                className="px-8 py-4 border-2 border-slate-900 text-slate-900 rounded-2xl font-bold hover:bg-slate-50 transition-all active:scale-95"
              >
                {config.hero?.ctaSecondaryText ?? ''}
              </button>
            </div>
            
            <div className="flex flex-wrap items-center gap-6 pt-6">
              {config.hero?.stats?.map((stat: any, i: number) => {
                const IconCmp = (LucideIcons as any)[stat.icon] || CheckCircle2;
                return (
                  <div key={i} className="flex items-center gap-2 text-sm font-bold text-slate-900">
                    <IconCmp className="w-5 h-5 text-emerald-500" />
                    <span>{stat.text}</span>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Hero Visuals */}
          <div className="relative h-[500px] w-full hidden md:block">
            {/* Card 1 - Triage mock */}
            <div className="absolute top-10 left-0 w-80 bg-white p-6 rounded-[32px] shadow-2xl border border-slate-100 z-20 animate-float-0">
              <div className="flex items-start gap-4 mb-4">
                <div className="w-12 h-12 rounded-2xl bg-amber-50 flex items-center justify-center flex-shrink-0">
                  <Sparkles className="w-6 h-6 text-amber-500" />
                </div>
                <div>
                  <span className="inline-block px-2 py-1 bg-amber-100 text-amber-800 text-[10px] font-black uppercase tracking-widest rounded-lg mb-1">
                    🟡 SARI — Orta Aciliyet
                  </span>
                  <h3 className="font-bold text-slate-900 text-sm leading-tight">Belirtiler veteriner kontrolü gerektiriyor.</h3>
                </div>
              </div>
              <div className="bg-slate-50 rounded-2xl p-4 flex items-center gap-3">
                <div className="w-10 h-10 rounded-full bg-indigo-100 flex items-center justify-center font-bold text-indigo-700">P</div>
                <div>
                  <p className="text-xs font-bold text-slate-900">Pamuk</p>
                  <p className="text-[10px] text-slate-500 font-medium">Kedi • 3 yaş • British Shorthair</p>
                </div>
              </div>
            </div>

            {/* Card 2 - Nutrition mock */}
            <div className="absolute bottom-10 right-0 w-72 bg-white p-6 rounded-[32px] shadow-2xl border border-slate-100 z-30 animate-float-1">
              <div className="flex items-center gap-2 mb-4">
                <Utensils className="w-6 h-6 text-indigo-500" />
                <h3 className="font-black text-slate-900 text-lg">MamaAkıl™</h3>
              </div>
              <ul className="space-y-3 mb-4">
                <li className="flex items-center justify-between text-xs font-semibold text-slate-700">
                  <span className="flex items-center gap-2"><div className="w-2 h-2 rounded-full bg-indigo-500"/> N&D Prime</span>
                  <span className="text-slate-400">₺1.200</span>
                </li>
                <li className="flex items-center justify-between text-xs font-semibold text-slate-700">
                  <span className="flex items-center gap-2"><div className="w-2 h-2 rounded-full bg-slate-300"/> Acana Grasslands</span>
                  <span className="text-slate-400">₺1.450</span>
                </li>
                <li className="flex items-center justify-between text-xs font-semibold text-slate-700">
                  <span className="flex items-center gap-2"><div className="w-2 h-2 rounded-full bg-slate-300"/> Orijen Six Fish</span>
                  <span className="text-slate-400">₺1.800</span>
                </li>
              </ul>
            </div>

            {/* Card 3 - Appointment mock */}
            <div className="absolute top-1/2 -translate-y-1/2 -left-12 w-64 bg-slate-900 text-white p-6 rounded-[32px] shadow-2xl z-20 animate-float-2">
              <div className="flex items-center gap-3 mb-2">
                <div className="w-8 h-8 rounded-full bg-emerald-500/20 flex items-center justify-center">
                  <Check className="w-4 h-4 text-emerald-400" />
                </div>
                <h3 className="font-bold text-sm">Randevunuz Onaylandı</h3>
              </div>
              <p className="text-xs text-slate-400 ml-11">VetCare Klinik • Bugün, 14:30</p>
            </div>
            
            {/* Decorative background blur */}
            <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[400px] h-[400px] bg-indigo-500/10 blur-[100px] rounded-full z-0"></div>
          </div>
        </div>
      </section>

      {/* --- SECTION 2: SOSYAL KANIT --- */}
      <section className="py-12 bg-slate-50 overflow-hidden border-y border-slate-100">
        <div className="max-w-7xl mx-auto px-6 mb-6">
          <p className="text-center text-xs font-bold text-slate-400 uppercase tracking-widest">
            {config.socialProof?.title ?? ''}
          </p>
        </div>
        <div className="flex overflow-hidden">
          <div className="animate-marquee flex items-center gap-6 px-8 py-2">
            {[...(config.socialProof?.brands || []), ...(config.socialProof?.brands || [])].map((brand: any, i: number) => {
              const IconCmp = (LucideIcons as any)[brand.icon] || PawPrint;
              return (
                <div key={i} className="flex items-center gap-3 px-8 py-4 bg-white rounded-2xl border border-slate-100 shadow-sm whitespace-nowrap">
                  <IconCmp className="w-5 h-5 text-slate-400" />
                  <span className="font-bold text-slate-600 text-sm">{brand.name}</span>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* --- SECTION 3: PROBLEM / ÇÖZÜM --- */}
      <AnimatedSection id="how-it-works" className="py-24 md:py-32 shrink-0">
        <div className="max-w-7xl mx-auto px-6 lg:px-8">
          <div className="text-center max-w-3xl mx-auto mb-20">
            <h2 className="text-4xl md:text-5xl font-display font-black text-slate-900 tracking-tight mb-6">Evcil hayvan sahipliği karmaşık. <br className="hidden sm:block"/>Biz basitleştirdik.</h2>
            <div className="w-20 h-1.5 bg-indigo-500 mx-auto rounded-full"></div>
          </div>

          <div className="grid md:grid-cols-2 gap-8 md:gap-12">
            {/* Problem */}
            <div className="bg-slate-50 p-8 md:p-12 rounded-[40px] border border-slate-100">
              <h3 className="text-xl font-bold text-slate-900 mb-8 flex items-center gap-3">
                <span className="w-10 h-10 rounded-full bg-rose-100 flex items-center justify-center text-rose-500">😞</span> Eskiden
              </h3>
              <ul className="space-y-6">
                {[
                  "Semptomların ne kadar ciddi olduğunu bilememek",
                  "Hangi mamayı alacağını şaşırmak",
                  "Veteriner bulmak için saatlerce araştırma",
                  "Aşı takibini unutmak ve kaçırmak",
                  "Pet işletmelerinde manuel randevu kaosu"
                ].map((text, i) => (
                  <li key={i} className="flex items-start gap-4">
                    <div className="w-6 h-6 rounded-full bg-rose-100 text-rose-600 flex items-center justify-center flex-shrink-0 mt-0.5">
                      <X className="w-4 h-4" />
                    </div>
                    <span className="text-slate-600 font-medium leading-relaxed">{text}</span>
                  </li>
                ))}
              </ul>
            </div>

            {/* Solution */}
            <div className="bg-slate-900 p-8 md:p-12 rounded-[40px] shadow-2xl relative overflow-hidden">
              <div className="absolute top-0 right-0 w-64 h-64 bg-emerald-500/20 blur-[80px] rounded-full pointer-events-none" />
              <h3 className="text-xl font-bold text-white mb-8 flex items-center gap-3 relative z-10">
                <span className="w-10 h-10 rounded-full bg-emerald-500/20 flex items-center justify-center text-emerald-400">✨</span> PatiSağlık AI ile
              </h3>
              <ul className="space-y-6 relative z-10">
                {[
                  "Anında AI triyajı — YEŞİL'den KIRMIZI'ya aciliyet puanı",
                  "Kişiye özel mama analizi ve güncel Türkiye fiyatları",
                  "Konuma göre klinik listesi + direkt mesajlaşma",
                  "Otomatik aşı takvimi ve akıllı hatırlatıcılar",
                  "Klinik, eczane, shop & kuaför için akıllı ve entegre dashboard"
                ].map((text, i) => (
                  <li key={i} className="flex items-start gap-4">
                    <div className="w-6 h-6 rounded-full bg-emerald-500 text-white flex items-center justify-center flex-shrink-0 mt-0.5 shadow-lg shadow-emerald-500/30">
                      <Check className="w-4 h-4 text-emerald-50" strokeWidth={3} />
                    </div>
                    <span className="text-slate-300 font-medium leading-relaxed">{text}</span>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </div>
      </AnimatedSection>

      {/* --- SECTION 4: ÖZELLİKLER (TABS) --- */}
      <AnimatedSection id="features" className="py-24 md:py-32 bg-slate-50 border-y border-slate-100 scroll-mt-16">
        <div className="max-w-7xl mx-auto px-6 lg:px-8">
          <div className="text-center mb-16">
            <h2 className="text-4xl md:text-5xl font-display font-black text-slate-900 tracking-tight mb-4">Herkes için tasarlandı</h2>
            <p className="text-slate-500 font-medium max-w-2xl mx-auto text-lg">Tüm ekosistem paydaşları için özel olarak geliştirilmiş profesyonel araçlar.</p>
          </div>

          <div className="flex flex-wrap justify-center gap-2 mb-16">
            {config.featureTabs?.map((tab: any, i: number) => (
              <button 
                key={i} 
                onClick={() => setActiveFeatureTab(i)}
                className={`px-5 py-2.5 rounded-xl font-bold text-sm transition-all ${activeFeatureTab === i ? 'bg-slate-900 text-white shadow-lg' : 'text-slate-500 hover:bg-slate-100'}`}
              >
                {tab.tabLabel}
              </button>
            ))}
          </div>

          <div className="mt-8 transition-opacity duration-500">
            {activeTabConfig && (
              <div className="grid lg:grid-cols-5 gap-12 items-center animate-in fade-in slide-in-from-bottom-4 duration-500">
                <div className="lg:col-span-2">
                  <h3 className="text-3xl md:text-4xl font-display font-black text-slate-900 leading-tight mb-6">{activeTabConfig.headline}</h3>
                  <p className="text-slate-600 font-medium mb-10 text-lg leading-relaxed">PatiSağlık AI ekosistemi, yapay zeka destekli modülleri ile rutin işlemlerinizi profesyonel bir standarda taşır.</p>
                  <button onClick={onLoginClick} className="px-8 py-4 bg-slate-900 text-white rounded-2xl font-bold hover:scale-105 transition-all shadow-xl shadow-slate-900/20 active:scale-95">
                    Hemen Keşfedin
                  </button>
                </div>
                <div className="lg:col-span-3 grid sm:grid-cols-2 gap-6">
                  {activeTabConfig.features?.map((feat: any, i: number) => {
                    const IconCmp = (LucideIcons as any)[feat.icon] || Sparkles;
                    return (
                      <div key={i} className="bg-white p-6 rounded-3xl border border-slate-100 shadow-sm">
                        <div className="w-12 h-12 bg-slate-50 rounded-2xl flex items-center justify-center mb-4">
                          <IconCmp className="w-6 h-6 text-slate-700" />
                        </div>
                        <h4 className="font-black text-slate-900 mb-2">{feat.title}</h4>
                        <p className="text-slate-500 text-sm font-medium">{feat.description}</p>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}
          </div>
        </div>
      </AnimatedSection>

      {/* --- SECTION 5: NASIL ÇALIŞIR (3 ADIM) --- */}
      <AnimatedSection className="py-24 md:py-32 bg-slate-900 text-white">
        <div className="max-w-7xl mx-auto px-6 lg:px-8">
          <div className="text-center mb-20">
            <h2 className="text-4xl md:text-5xl font-display font-black tracking-tight mb-4 text-white">3 Adımda Başlayın</h2>
            <p className="text-slate-400 font-medium text-lg">Karmaşık entegrasyonlar yok, anında profesyonel dönüşüm.</p>
          </div>

          <div className="grid md:grid-cols-3 gap-8 relative">
            {/* Connecting lines for desktop */}
            <div className="hidden md:block absolute top-[60px] left-[20%] right-[20%] h-[2px] bg-slate-800 z-0" />

            {[
              { num: 1, title: 'Kayıt Ol', desc: 'Google ile 30 saniyede güvenli hesap oluştur.', icon: UserPlus },
              { num: 2, title: 'Rol Seç', desc: 'Pet sahibi, klinik veya işletme olarak profilini ayarla.', icon: Layers },
              { num: 3, title: "AI'ı Kullan", desc: 'Anında soru sor, fotoğraf yükle, analiz ve randevu al.', icon: Sparkles }
            ].map((step, i) => (
              <div key={i} className="relative z-10 flex flex-col items-center text-center">
                <div className="w-16 h-16 rounded-full bg-indigo-600 flex items-center justify-center border-4 border-slate-900 mb-6 shadow-xl shadow-indigo-600/30">
                  <step.icon className="w-6 h-6 text-white" />
                </div>
                <h3 className="text-xl font-bold text-white mb-2 flex items-center gap-2">
                  <span className="text-indigo-400 font-black">{step.num}</span> {step.title}
                </h3>
                <p className="text-slate-400 font-medium px-4">{step.desc}</p>
              </div>
            ))}
          </div>

          <div className="text-center mt-16 pt-8 border-t border-slate-800">
            <p className="text-xs font-bold text-slate-500 uppercase tracking-widest">
              Kredi kartı gerekmez. Temel özellikler sonsuza dek ücretsiz.
            </p>
          </div>
        </div>
      </AnimatedSection>

      {/* --- SECTION 6: FİYATLANDIRMA --- */}
      <AnimatedSection id="pricing" className="py-24 md:py-32 scroll-mt-16">
        <div className="max-w-7xl mx-auto px-6 lg:px-8">
          <div className="text-center mb-24">
            <h2 className="text-4xl md:text-5xl font-display font-black text-slate-900 tracking-tight mb-4">Şeffaf Fiyatlandırma</h2>
            <p className="text-slate-500 font-medium text-lg">İhtiyacınıza göre ölçeklenebilir planlar. Gizli maliyet yok.</p>
          </div>

          <div className={`grid ${pricingColsClass} gap-6 lg:gap-8 items-stretch mx-auto`}>
            {config.pricingPlans?.map((plan: any, i: number) => {
              const hasCurrency = typeof plan.price === 'string' && plan.price.includes('₺');
              const displayPrice = typeof plan.price === 'string' ? plan.price.replace('₺', '').trim() : '';
              return (
              <div key={i} className={`relative p-8 rounded-[36px] border transition-all flex flex-col ${plan.highlighted ? 'bg-slate-900 border-slate-900 text-white lg:scale-105 shadow-2xl shadow-slate-900/20 z-10' : 'bg-white border-slate-100 hover:shadow-xl hover:border-slate-200'}`}>
                {plan.badge && (
                  <div className={`absolute -top-4 left-1/2 -translate-x-1/2 px-4 py-1.5 rounded-full text-xs font-black uppercase tracking-widest bg-amber-400 text-slate-900 shadow-lg shadow-amber-500/20 whitespace-nowrap`}>
                    {plan.badge}
                  </div>
                )}
                
                <h3 className={`text-xl font-bold mb-2 flex items-center gap-2 ${plan.highlighted ? 'text-white' : 'text-slate-900'}`}>
                  {plan.name} {plan.highlighted && <Star className="w-4 h-4 text-amber-500 fill-amber-500" />}
                </h3>
                
                <p className={`text-sm font-medium mb-6 min-h-[40px] ${plan.highlighted ? 'text-slate-400' : 'text-slate-500'}`}>
                  {plan.target}
                </p>
                
                <p className={`text-4xl xl:text-5xl font-black mb-6 ${plan.highlighted ? 'text-white' : 'text-slate-900'}`}>
                  {hasCurrency && <span className="text-2xl align-top font-bold opacity-50 mr-1">₺</span>}
                  {displayPrice}
                  {plan.period && <span className="text-base font-bold text-slate-400 ml-1">{plan.period}</span>}
                </p>
                
                {plan.subtext && (
                  <p className={`text-xs font-bold mb-8 min-h-[20px] ${plan.highlighted ? 'text-indigo-400' : 'text-slate-400 opacity-0'}`}>
                    {plan.subtext}
                  </p>
                )}
                
                {!plan.subtext && <div className="mb-8 min-h-[20px]"></div>}
                
                <ul className="space-y-4 mb-10 flex-1">
                  {plan.features?.map((f: string, fi: number) => (
                    <li key={fi} className="flex items-start gap-3">
                      <Check className={`w-5 h-5 flex-shrink-0 ${plan.highlighted ? 'text-indigo-400' : 'text-emerald-500'}`} />
                      <span className={`text-sm font-medium ${plan.highlighted ? 'text-slate-300' : 'text-slate-600'}`}>{f}</span>
                    </li>
                  ))}
                </ul>
                
                <button onClick={onLoginClick} className={`w-full py-4 rounded-2xl font-bold text-sm transition-all shadow-md active:scale-95 ${plan.ctaStyle === 'primary' || plan.highlighted ? (plan.highlighted ? 'bg-white text-slate-900 hover:bg-slate-100 shadow-white/10' : 'bg-slate-900 text-white hover:bg-slate-800') : (plan.highlighted ? 'border-2 border-slate-600 text-slate-300 hover:border-slate-400' : 'border-2 border-slate-900 text-slate-900 hover:bg-slate-50')}`}>
                  {plan.ctaText}
                </button>
              </div>
              );
            })}
          </div>

          <div className="text-center mt-12 text-sm font-medium text-slate-500">
            Tüm planlar 14 gün ücretsiz deneme içerir. İstediğiniz zaman iptal edebilirsiniz.
          </div>
        </div>
      </AnimatedSection>

      {/* --- SECTION 7: TESTIMONIALS --- */}
      <AnimatedSection className="py-24 md:py-32 bg-slate-50 border-y border-slate-100">
        <div className="max-w-7xl mx-auto px-6 lg:px-8">
          <div className="text-center mb-20">
            <h2 className="text-4xl md:text-5xl font-display font-black text-slate-900 tracking-tight mb-4">Referanslarımız</h2>
            <p className="text-slate-500 font-medium text-lg">10.000+ kullanıcı ve yüzlerce işletme PatiSağlık kalitesine güveniyor.</p>
          </div>

          <div className="grid md:grid-cols-3 gap-8">
            {config.testimonials?.map((t: any, i: number) => (
              <div key={i} className="bg-white p-8 rounded-[32px] border border-slate-100 shadow-sm flex flex-col justify-between">
                <div>
                  <div className="flex gap-1 mb-6">
                    {Array.from({ length: t.stars || 5 }).map((_, s) => (
                      <Star key={s} className="w-5 h-5 fill-amber-400 text-amber-400" />
                    ))}
                  </div>
                  <p className="text-slate-700 font-medium leading-relaxed mb-8">"{t.quote}"</p>
                </div>
                <div className="border-t border-slate-100 pt-6 flex items-center gap-4">
                  <div className="w-12 h-12 bg-slate-900 rounded-full flex items-center justify-center text-white font-black text-lg">
                    {t.author?.[0]}
                  </div>
                  <div>
                    <p className="font-bold text-slate-900">{t.author}</p>
                    <p className="text-xs text-slate-500">{t.city} • {t.role}</p>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </AnimatedSection>

      {/* --- SECTION 8: FAQ --- */}
      <AnimatedSection id="faq" className="py-24 md:py-32 scroll-mt-16">
        <div className="max-w-3xl mx-auto px-6 lg:px-8">
          <div className="text-center mb-20">
            <h2 className="text-4xl md:text-5xl font-display font-black text-slate-900 tracking-tight">Sık Sorulan Sorular</h2>
            <div className="w-16 h-1 bg-indigo-500 mx-auto mt-6 rounded-full"></div>
          </div>

          <div className="space-y-4">
            {config.faqs?.filter((faq: any) => faq.isActive).map((faq: any, i: number) => (
              <div key={i} className="bg-white border border-slate-200 rounded-3xl overflow-hidden shadow-sm hover:shadow-md transition-shadow">
                <button 
                  onClick={() => toggleFaq(i)}
                  className="w-full px-8 py-6 text-left flex items-center justify-between focus:outline-none"
                >
                  <span className="font-bold text-slate-900 pr-8">{faq.question}</span>
                  <ChevronDown className={`w-5 h-5 text-slate-400 transition-transform duration-300 flex-shrink-0 ${openFaqIndex === i ? 'rotate-180' : ''}`} />
                </button>
                <div 
                  className={`transition-all duration-300 ease-in-out ${openFaqIndex === i ? 'max-h-[500px] opacity-100' : 'max-h-0 opacity-0'}`}
                >
                  <div className="px-8 pb-6 text-slate-600 font-medium leading-relaxed border-t border-slate-100 mt-2 pt-4">
                    {faq.answer}
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </AnimatedSection>

      {/* --- SECTION 9: FINAL CTA --- */}
      <AnimatedSection className="py-24 md:py-32 relative overflow-hidden bg-slate-900 border-t border-slate-800">
        {/* Floating background paws */}
        <div className="absolute inset-0 z-0 pointer-events-none overflow-hidden">
           <PawPrint className="absolute w-[400px] h-[400px] text-white opacity-[0.03] -top-20 -left-20 -rotate-12" />
           <PawPrint className="absolute w-[300px] h-[300px] text-white opacity-[0.05] top-40 -right-20 rotate-45" />
           <PawPrint className="absolute w-[200px] h-[200px] text-white opacity-[0.04] bottom-10 left-1/4 -rotate-45" />
        </div>

        <div className="relative z-10 max-w-4xl mx-auto px-6 text-center">
          <h2 className="text-5xl md:text-7xl font-display font-black text-white tracking-tighter mb-8 leading-[1.1]">
            {config.ctaSection?.title ?? ''}
          </h2>
          <p className="text-xl text-slate-300 font-medium mb-10 max-w-2xl mx-auto">
            {config.ctaSection?.subtitle ?? ''}
          </p>
          <div className="flex flex-col sm:flex-row items-center justify-center gap-4 mb-8">
            <button 
              onClick={onLoginClick}
              className="w-full sm:w-auto px-10 py-5 bg-white text-slate-900 rounded-[24px] font-black hover:scale-105 transition-all shadow-2xl active:scale-95 text-lg"
            >
              {config.ctaSection?.primaryText ?? ''}
            </button>
            <button
              type="button"
              onClick={scrollToHowItWorks}
              className="w-full sm:w-auto px-10 py-5 border-2 border-slate-700 text-white rounded-[24px] font-black hover:bg-slate-800 transition-all text-lg"
            >
              {config.ctaSection?.secondaryText ?? ''}
            </button>
          </div>
          <p className="text-sm font-bold text-slate-500">
            {config.ctaSection?.note ?? ''}
          </p>
        </div>
      </AnimatedSection>

      {/* --- FOOTER --- */}
      <footer className="bg-white border-t border-slate-100 pt-24 pb-12 relative overflow-hidden">
        {/* Subtle decorative background element */}
        <div className="absolute bottom-0 right-0 w-[500px] h-[500px] bg-slate-50 rounded-full blur-[120px] -mr-64 -mb-64 pointer-events-none opacity-50"></div>
        
        <div className="max-w-7xl mx-auto px-6 lg:px-8 relative z-10">
          <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-6 gap-x-8 gap-y-12 mb-20">
            {/* Brand Column */}
            <div className="col-span-2">
              <div className="mb-6">
                <BrandLogo size="lg" showText subtitle="AI Ekosistemi" />
              </div>
              <p className="text-sm text-slate-500 font-medium leading-relaxed max-w-xs mb-8">
                {config.footer?.tagline ?? 'Dostunuz için en doğru kararı vermenize yardımcı olan yapay zeka ekosistemi.'}
              </p>
              <div className="flex items-center gap-4">
                <a href="#" className="w-10 h-10 rounded-xl bg-slate-50 flex items-center justify-center text-slate-400 hover:text-slate-900 hover:bg-slate-100 transition-all border border-slate-100">
                  <Twitter className="w-4 h-4" />
                </a>
                <a href="#" className="w-10 h-10 rounded-xl bg-slate-50 flex items-center justify-center text-slate-400 hover:text-slate-900 hover:bg-slate-100 transition-all border border-slate-100">
                  <Instagram className="w-4 h-4" />
                </a>
                <a href="#" className="w-10 h-10 rounded-xl bg-slate-50 flex items-center justify-center text-slate-400 hover:text-slate-900 hover:bg-slate-100 transition-all border border-slate-100">
                  <Linkedin className="w-4 h-4" />
                </a>
              </div>
            </div>
            
            {/* Dynamic Columns */}
            {config.footer?.columns?.map((col: any, i: number) => (
              <div key={i} className="col-span-1">
                <h4 className="font-display font-black text-sm text-slate-900 mb-6 uppercase tracking-[0.15em] border-b border-slate-100 pb-2 inline-block">
                  {col.title}
                </h4>
                <ul className="space-y-4">
                  {col.links?.map((link: any, li: number) => (
                    <li key={li}>
                      <a 
                        href={safeHref(link.href)} 
                        className="text-sm text-slate-500 font-bold hover:text-slate-900 transition-all flex items-center group"
                      >
                        <span className="w-0 group-hover:w-2 h-[2px] bg-indigo-500 mr-0 group-hover:mr-2 transition-all duration-300"></span>
                        {link.label}
                      </a>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
          
          <div className="pt-12 border-t border-slate-100 flex flex-col md:flex-row items-center justify-between gap-6">
            <div className="flex flex-col md:flex-row items-center gap-4 md:gap-8">
              <p className="text-xs font-bold text-slate-400">
                {config.footer?.copyright ?? '© 2026 PatiSağlık AI · Tüm hakları saklıdır'}
              </p>
              <div className="flex gap-4">
                <a href="#faq" className="text-[10px] font-black text-slate-400 uppercase tracking-widest hover:text-slate-900 transition-colors">KVKK Aydınlatma</a>
                <a href="#faq" className="text-[10px] font-black text-slate-400 uppercase tracking-widest hover:text-slate-900 transition-colors">Çerez Politikası</a>
              </div>
            </div>
          </div>
        </div>
      </footer>
    </div>
  );
};
