import { useState, useEffect } from 'react';
import { doc, onSnapshot, Timestamp } from 'firebase/firestore';
import { db } from '../lib/firebase';

export interface HeroConfig {
  badge: string;
  titleLine1: string;
  titleLine2: string;
  subtitle: string;
  ctaPrimaryText: string;
  ctaSecondaryText: string;
  stats: Array<{ icon: string; text: string }>;
}

export interface AnnouncementBannerConfig {
  isVisible: boolean;
  text: string;
  bgColor: string;
  linkText: string;
  linkHref: string;
}

export interface SocialProofConfig {
  title: string;
  brands: Array<{ name: string; icon: string }>;
}

export interface TestimonialConfig {
  stars: number;
  quote: string;
  author: string;
  city: string;
  role: string;
}

export interface PricingPlanConfig {
  name: string;
  price: string;
  period: string;
  subtext?: string;
  badge?: string;
  badgeColor?: string;
  target: string;
  features: string[];
  ctaText: string;
  ctaStyle: 'primary' | 'outline';
  highlighted: boolean;
}

export interface FAQItem {
  question: string;
  answer: string;
  isActive: boolean;
}

export interface FooterConfig {
  tagline: string;
  columns: Array<{
    title: string;
    links: Array<{ label: string; href: string }>;
  }>;
  copyright: string;
}

export interface FeatureTabConfig {
  tabKey: 'pet_sahibi' | 'veteriner' | 'pet_shop' | 'kuafor' | 'eczane';
  tabLabel: string;
  tabIcon: string;
  headline: string;
  features: Array<{
    icon: string;
    title: string;
    description: string;
  }>;
}

export interface CTASectionConfig {
  title: string;
  subtitle: string;
  primaryText: string;
  secondaryText: string;
  note: string;
}

export interface LandingConfig {
  announcementBanner: AnnouncementBannerConfig;
  hero: HeroConfig;
  socialProof: SocialProofConfig;
  testimonials: TestimonialConfig[];
  pricingPlans: PricingPlanConfig[];
  faqs: FAQItem[];
  featureTabs: FeatureTabConfig[];
  ctaSection: CTASectionConfig;
  footer: FooterConfig;
  seo: {
    metaTitle: string;
    metaDescription: string;
    ogImage: string;
  };
  updatedAt?: Timestamp;
  updatedBy?: string;
}

export const DEFAULT_CONFIG: LandingConfig = {
  announcementBanner: {
    isVisible: false,
    text: "🎉 Pro plan şimdi %20 indirimli!",
    bgColor: "bg-indigo-600",
    linkText: "İncele →",
    linkHref: "#pricing"
  },
  hero: {
    badge: "🇹🇷 Türkiye'nin #1 Veteriner AI'ı",
    titleLine1: "Dostunuzun Sağlığı Artık",
    titleLine2: "Bir Mesaj Uzağınızda.",
    subtitle: "Semptom triyajından beslenme analizine, veteriner randevusundan pet kuaför stiline — PatiSağlık AI tüm ekosistemi tek platformda yönetir.",
    ctaPrimaryText: "Ücretsiz Başla",
    ctaSecondaryText: "Nasıl Çalışır?",
    stats: [
      { icon: "CheckCircle2", text: "10.000+ Aktif Kullanıcı" },
      { icon: "CheckCircle2", text: "500+ Kayıtlı Klinik" },
      { icon: "Star", text: "4.9★ Ortalama Puan" }
    ]
  },
  socialProof: {
    title: "Türkiye'nin önde gelen pet markaları tarafından tercih ediliyor",
    brands: [
      { name: "Petshop Plus", icon: "Package" },
      { name: "VetCare Klinik", icon: "Microscope" },
      { name: "PawMart", icon: "PawPrint" },
      { name: "DoğalMama Co.", icon: "Utensils" },
      { name: "KlinikNet", icon: "HeartPulse" },
      { name: "PetStyle", icon: "Scissors" }
    ]
  },
  featureTabs: [
    {
      tabKey: 'pet_sahibi',
      tabLabel: '🐾 Pet Sahibi',
      tabIcon: 'PawPrint',
      headline: 'Dostunuz için en doğru kararı verin.',
      features: [
        { icon: 'HeartPulse', title: 'Sağlık Triyajı', description: 'Fotoğraf yükle, AI aciliyet belirler' },
        { icon: 'Utensils', title: 'MamaAkıl™', description: 'Profil bazlı 3 mama önerisi + Türkiye fiyatı' },
        { icon: 'Calendar', title: 'AşıTakvim', description: 'Otomatik hatırlatıcı, dijital sağlık karnesi' },
        { icon: 'MapPin', title: 'Veteriner Bul', description: 'Konuma göre klinik + anlık mesajlaşma' }
      ]
    },
    {
      tabKey: 'veteriner',
      tabLabel: '🏥 Veteriner',
      tabIcon: 'Stethoscope',
      headline: 'Kliniğinizi dijitalleştirin, hasta takibini kolaylaştırın.',
      features: [
        { icon: 'Microscope', title: 'Tanı Desteği', description: 'Hemogram/biyokimya AI yorumu' },
        { icon: 'ClipboardList', title: 'Epikriz Asistanı', description: 'Otomatik rapor ve reçete taslağı' },
        { icon: 'MessageSquare', title: 'Hasta Mesajlaşma', description: 'Pet sahipleriyle direkt iletişim' },
        { icon: 'CalendarDays', title: 'Randevu Yönetimi', description: 'Onay/red/takvim tek ekranda' }
      ]
    },
    {
      tabKey: 'pet_shop',
      tabLabel: '🛒 Pet Shop',
      tabIcon: 'ShoppingBag',
      headline: 'Stok zekası ve pazar analizi tek platformda.',
      features: [
        { icon: 'BarChart2', title: 'Pazar Analizi', description: 'Rakip fiyat takibi ve trend raporları' },
        { icon: 'Search', title: 'İçerik Karşılaştırma', description: 'Mama analitik bileşen analizi' },
        { icon: 'Package', title: 'Stok Yönetimi', description: 'Kritik stok uyarısı ve optimizasyon' },
        { icon: 'Bot', title: 'AI Asistan', description: 'Müşteri sorularına otomatik yanıt' }
      ]
    },
    {
      tabKey: 'kuafor',
      tabLabel: '✂️ Kuaför',
      tabIcon: 'Scissors',
      headline: 'Stil rehberi ve tüy sağlığı analizi.',
      features: [
        { icon: 'Scissors', title: 'Stil Kataloğu', description: 'Irk standartlı tıraş modelleri' },
        { icon: 'Camera', title: 'Tüy Analizi', description: 'Fotoğraftan sağlık tespiti' },
        { icon: 'CalendarDays', title: 'Randevu Takvimi', description: 'Günlük program ve müşteri yönetimi' },
        { icon: 'Star', title: 'Memnuniyet Takibi', description: 'Müşteri geri bildirimi dashboard\'u' }
      ]
    },
    {
      tabKey: 'eczane',
      tabLabel: '💊 Eczane',
      tabIcon: 'Pill',
      headline: 'Veteriner ilaçları ve akıllı stok yönetimi.',
      features: [
        { icon: 'Package', title: 'Stok Takibi', description: 'İlaç son kullanma tarihi ve stok uyarıları' },
        { icon: 'ClipboardList', title: 'Reçete Kontrol', description: 'Elektronik veteriner reçetesi doğrulama' },
        { icon: 'Search', title: 'İlaç Etkileşim', description: 'AI destekli ilaç-ilaç etkileşim analizi' },
        { icon: 'CalendarDays', title: 'Sipariş Yönetimi', description: 'Eksik ilaçları toptancıdan otomatik sipariş' }
      ]
    }
  ],
  testimonials: [
    {
      stars: 5,
      quote: "Kedim Pamuk'un acil olmayan bir durumu olduğunu AI sayesinde anlayabildim. Gereksiz yere gece kliniğe koşmaktan kurtuldum.",
      author: "Ayşe K.",
      city: "İstanbul",
      role: "Pet Sahibi"
    },
    {
      stars: 5,
      quote: "Kliniğimize gelen hasta sorularını artık platform üzerinden yönetiyoruz. Randevu kaosundan tamamen kurtulduk.",
      author: "Dr. Mehmet Y.",
      city: "Ankara",
      role: "Veteriner Hekim"
    },
    {
      stars: 5,
      quote: "Mama stoğumuzu AI önerilerine göre düzenledik. Satışlarımız ilk ayda %23 arttı.",
      author: "Fatma S.",
      city: "İzmir",
      role: "Pet Shop Sahibi"
    }
  ],
  pricingPlans: [
    {
      name: "Ücretsiz",
      price: "₺0",
      period: "/ ay",
      target: "Pet sahipleri için başlangıç",
      features: ["Günde 5 AI mesaj", "2 pet profili", "Klinik bulucu", "Temel triyaj"],
      ctaText: "Hemen Başla",
      ctaStyle: "outline",
      highlighted: false
    },
    {
      name: "Pro ⭐",
      price: "₺149",
      period: "/ ay",
      subtext: "veya ₺1.490/yıl (2 ay bedava)",
      badge: "En Popüler",
      badgeColor: "amber",
      target: "Aktif pet sahipleri",
      features: ["Sınırsız AI mesaj", "Sınırsız pet", "Rapor export", "Barkod tarayıcı", "AşıTakvim hatırlatıcı", "Öncelikli destek"],
      ctaText: "Pro'ya Geç",
      ctaStyle: "primary",
      highlighted: true
    },
    {
      name: "Klinik",
      price: "₺499",
      period: "/ ay",
      target: "Veteriner, pet shop, kuaför, eczane",
      features: ["Pro + tüm özellikler", "Randevu yönetimi", "Müşteri mesajlaşma", "Analitik dashboard", "Klinik dizin listesi", "API erişimi (yakında)"],
      ctaText: "Bize Ulaşın",
      ctaStyle: "outline",
      highlighted: false
    },
    {
      name: "Kurumsal",
      price: "Özel",
      period: "",
      target: "Belediyeler, büyük ağlar",
      features: ["Klinik + tüm özellikler", "Sınırsız kullanıcı", "Dedicated server", "Beyaz etiket (White Label)", "7/24 Teknik destek"],
      ctaText: "Satışla Görüş",
      ctaStyle: "outline",
      highlighted: false
    }
  ],
  faqs: [
    {
      question: "PatiSağlık AI gerçek veteriner teşhisi koyuyor mu?",
      answer: "Hayır. PatiSağlık AI yalnızca bilgilendirme amaçlıdır ve kesin teşhis koymaz. Acil durumlarda mutlaka veteriner hekime başvurun.",
      isActive: true
    },
    {
      question: "Hangi hayvanlar için kullanabilirim?",
      answer: "Kedi, köpek, kuş, tavşan, hamster ve balık dahil 7 farklı evcil hayvan türü desteklenmektedir.",
      isActive: true
    },
    {
      question: "Verilerim güvende mi?",
      answer: "Tüm veriler Firebase altyapısında şifreli olarak saklanır. Kişisel verileriniz üçüncü taraflarla paylaşılmaz.",
      isActive: true
    },
    {
      question: "Ücretsiz planda ne kadar kullanabilirim?",
      answer: "Günde 5 AI mesajı, 2 pet profili ve tüm temel özellikler sonsuza kadar ücretsizdir.",
      isActive: true
    },
    {
      question: "Veteriner olarak nasıl kayıt olabilirim?",
      answer: "Kayıt sırasında 'Veteriner Klinik' rolünü seçin. 24 saat içinde hesabınız doğrulanır ve klinik paneliniz aktif olur.",
      isActive: true
    }
  ],
  ctaSection: {
    title: "Dostunuz için en iyi kararı verin.",
    subtitle: "Türkiye'nin en akıllı veteriner platformuna bugün katılın.",
    primaryText: "Ücretsiz Başla",
    secondaryText: "Demo İzle",
    note: "Kredi kartı gerekmez • 14 gün ücretsiz deneme • İptal kolaylığı"
  },
  footer: {
    tagline: "PatiSağlık AI — Dostunuzun Yanında",
    columns: [
      {
        title: "ÜRÜN",
        links: [
          { label: "Özellikler", href: "#features" },
          { label: "Nasıl Çalışır?", href: "#how-it-works" },
          { label: "Fiyatlandırma", href: "#pricing" },
          { label: "SSS", href: "#faq" }
        ]
      },
      {
        title: "ROLLER",
        links: [
          { label: "Pet Sahibi", href: "#features" },
          { label: "Veteriner", href: "#features" },
          { label: "Pet Shop", href: "#features" },
          { label: "Kuaför", href: "#features" },
          { label: "Eczane", href: "#features" }
        ]
      },
      {
        title: "ŞİRKET",
        links: [
          { label: "Hakkımızda", href: "#how-it-works" },
          { label: "SSS", href: "#faq" },
          { label: "İletişim", href: "mailto:destek@patisaglik.ai" }
        ]
      },
      {
        title: "YASAL",
        links: [
          { label: "Gizlilik Politikası", href: "#faq" },
          { label: "Kullanım Şartları", href: "#faq" },
          { label: "KVKK", href: "#faq" }
        ]
      }
    ],
    copyright: "© 2026 PatiSağlık AI · Tüm hakları saklıdır"
  },
  seo: {
    metaTitle: "PatiSağlık AI",
    metaDescription: "Türkiye'nin ilk multimodal veteriner AI ekosistemi.",
    ogImage: ""
  }
};

export function useLandingConfig() {
  const [config, setConfig] = useState<LandingConfig>(DEFAULT_CONFIG);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    const fallbackTimer = setTimeout(() => {
      if (active) {
        setLoading(false);
      }
    }, 4000);

    const unsub = onSnapshot(
      doc(db, 'landing_config', 'main'),
      (docSnap) => {
        clearTimeout(fallbackTimer);
        if (!active) return;

        if (docSnap.exists()) {
          const data = docSnap.data() as Partial<LandingConfig>;
          let mergedTabs = data.featureTabs?.length ? [...data.featureTabs] : DEFAULT_CONFIG.featureTabs;
          if (!mergedTabs.some((t) => t.tabKey === 'eczane')) {
            const eczaneDefault = DEFAULT_CONFIG.featureTabs.find((t) => t.tabKey === 'eczane');
            if (eczaneDefault) mergedTabs.push(eczaneDefault);
          }

          setConfig({
            announcementBanner: data.announcementBanner || DEFAULT_CONFIG.announcementBanner,
            hero: data.hero || DEFAULT_CONFIG.hero,
            socialProof: data.socialProof || DEFAULT_CONFIG.socialProof,
            testimonials: data.testimonials || DEFAULT_CONFIG.testimonials,
            pricingPlans: data.pricingPlans || DEFAULT_CONFIG.pricingPlans,
            faqs: data.faqs || DEFAULT_CONFIG.faqs,
            featureTabs: mergedTabs,
            ctaSection: data.ctaSection || DEFAULT_CONFIG.ctaSection,
            footer: data.footer || DEFAULT_CONFIG.footer,
            seo: data.seo || DEFAULT_CONFIG.seo,
            updatedAt: data.updatedAt,
            updatedBy: data.updatedBy
          });
        } else {
          setConfig(DEFAULT_CONFIG);
        }
        setLoading(false);
      },
      (error) => {
        clearTimeout(fallbackTimer);
        if (!active) return;
        console.error('Firestore Error (landing_config):', error.message);
        setConfig(DEFAULT_CONFIG);
        setLoading(false);
      }
    );

    return () => {
      active = false;
      clearTimeout(fallbackTimer);
      unsub();
    };
  }, []);

  return { config, loading };
}
