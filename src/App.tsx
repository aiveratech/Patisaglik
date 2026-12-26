/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { lazy, Suspense, useState, useEffect } from "react";
import { useAuth } from "./context/AuthContext";
import { 
  PawPrint, 
  ShieldCheck, 
  HeartPulse, 
  Utensils, 
  Stethoscope, 
  ChevronLeft,
  ArrowRight,
  Info,
  AlertTriangle,
  User,
  Menu,
  ShoppingBag,
  Scissors,
  LogOut,
  Loader2,
  Shield,
  LayoutDashboard,
  Heart,
  ChevronRight,
  MapPin,
  Syringe,
  ScanLine,
  FileText,
  Crown,
  Weight,
  Pill,
  CreditCard,
  Camera,
  Video,
  Home,
  Package,
  BookOpen,
  Activity,
  AlertCircle,
  Users,
  Calendar,
  MessageSquare,
  Save,
  Phone,
  Clock,
  Search,
  Settings,
  BarChart3
} from "lucide-react";
import { motion, AnimatePresence } from "motion/react";
import { UserRole, AppMode } from "./types";
import { usePremium } from "./hooks/usePremium";

// Lazy Loaded Components
const ChatContainer = lazy(() => import("./components/ChatContainer").then(m => ({ default: m.ChatContainer })));
const PetProfileForm = lazy(() => import("./components/PetProfileForm").then(m => ({ default: m.PetProfileForm })));
const VeterinaryDashboard = lazy(() => import("./components/VeterinaryDashboard").then(m => ({ default: m.VeterinaryDashboard })));
const PetShopDashboard = lazy(() => import("./components/PetShopDashboard").then(m => ({ default: m.PetShopDashboard })));
const GroomerDashboard = lazy(() => import("./components/GroomerDashboard").then(m => ({ default: m.GroomerDashboard })));
const PharmacyDashboard = lazy(() => import("./components/PharmacyDashboard").then(m => ({ default: m.PharmacyDashboard })));
const PetManager = lazy(() => import("./components/PetManager").then(m => ({ default: m.PetManager })));
const BusinessFinder = lazy(() => import("./components/BusinessFinder").then(m => ({ default: m.BusinessFinder })));
const VaccinationCalendar = lazy(() => import("./components/VaccinationCalendar").then(m => ({ default: m.VaccinationCalendar })));
const AppointmentBooking = lazy(() => import("./components/AppointmentBooking").then(m => ({ default: m.AppointmentBooking })));
const HealthReportExport = lazy(() => import("./components/HealthReportExport").then(m => ({ default: m.HealthReportExport })));
const InsuranceHub = lazy(() => import("./components/InsuranceHub").then(m => ({ default: m.InsuranceHub })));
const TelemedicineHub = lazy(() => import("./components/TelemedicineHub").then(m => ({ default: m.TelemedicineHub })));
const PetHotelDashboard = lazy(() => import("./components/PetHotelDashboard").then(m => ({ default: m.PetHotelDashboard })));
const AdminPanel = lazy(() => import("./components/AdminPanel").then(m => ({ default: m.AdminPanel })));

// Static Imports
import { RoleSelection } from "./components/RoleSelection";
import { Login } from "./components/Login";
import { LandingPage } from "./components/LandingPage";
import { BarcodeScanner } from "./components/BarcodeScanner";
import { WeightTracker } from "./components/WeightTracker";
import { MedicationReminder } from "./components/MedicationReminder";
import { SymptomPhotoAnalyzer } from "./components/SymptomPhotoAnalyzer";
import { TrainingAssistant } from "./components/TrainingAssistant";
import { LostFoundBoard } from "./components/LostFoundBoard";
import { PatientNotes } from "./components/PatientNotes";
import { PrescriptionGenerator } from "./components/PrescriptionGenerator";
import { DutyPharmacy } from "./components/DutyPharmacy";
import { StockManager } from "./components/StockManager";
import { GroomingHistory } from "./components/GroomingHistory";
import { AdoptionBoard } from "./components/AdoptionBoard";
import { ActivityTracker } from "./components/ActivityTracker";
import { DietCalculator } from "./components/DietCalculator";
import { ExpenseTracker } from "./components/ExpenseTracker";
import { PremiumGate } from "./components/PremiumGate";
import { ClinicalCaseAnalyzer } from "./components/ClinicalCaseAnalyzer";
import { FloatingChatWidget } from "./components/FloatingChatWidget";
import { PremiumBadge } from "./components/PremiumBadge";
import { NotificationSettings } from "./components/NotificationSettings";
import { InstallPrompt } from "./components/InstallPrompt";
import { X } from "lucide-react";
import { UsageMeter } from "./components/UsageMeter";
import { VetVerificationForm } from "./components/VetVerificationForm";
import { BrandLogo } from "./components/BrandLogo";

const ROLE_ICONS = {
  pet_sahibi: User,
  veteriner: Stethoscope,
  pet_shop: ShoppingBag,
  kuafor: Scissors,
  admin: Shield,
  eczane: Pill
};

const ROLE_LABELS = {
  pet_sahibi: 'Pet Sahibi',
  veteriner: 'Veteriner Klinik',
  pet_shop: 'Pet Shop',
  kuafor: 'Pet Kuaför',
  admin: 'Yönetici',
  eczane: 'Eczane'
};

const ROLE_SUBTITLES: Record<UserRole, string> = {
  pet_sahibi: 'AI Pet Asistan',
  veteriner: 'AI Veteriner',
  pet_shop: 'AI Pet Shop',
  kuafor: 'AI Kuaför',
  eczane: 'AI Eczane',
  admin: 'AI Yönetim'
};

const PLAN_LABELS: Record<string, string> = {
  free: 'Ücretsiz Plan',
  pro: 'Pro Plan',
  clinic: 'Klinik Plan',
  enterprise: 'Kurumsal Plan'
};

const NavItem = ({ icon: Icon, label, mode, active, setMode, onClick }: any) => {
  const isActive = active === mode || (mode === 'home' && active === 'home');
  return (
    <button
      onClick={() => { setMode(mode); if(onClick) onClick(); }}
      className={`w-full flex items-center gap-3 px-4 py-3 rounded-xl transition-all font-bold text-sm ${isActive ? 'bg-indigo-50 text-indigo-700' : 'text-slate-600 hover:bg-slate-50'}`}
    >
      <Icon className={`w-5 h-5 ${isActive ? 'text-indigo-600' : 'text-slate-400'}`} />
      {label}
    </button>
  );
};

const PremiumNavItem = ({ icon: Icon, label, feature, mode, active, setMode, onClick }: any) => {
  return (
    <div className="relative">
      <PremiumGate feature={feature} compact>
        <NavItem onClick={onClick} icon={Icon} label={label} mode={mode} active={active} setMode={setMode} />
      </PremiumGate>
    </div>
  );
};

export default function App() {
  const { user, userRole, isAdmin, isSuspended, loading, logout, updateRole } = useAuth();
  const { plan } = usePremium();
  const [activeMode, setActiveMode] = useState<AppMode>('home');
  const [selectedRoleForVerification, setSelectedRoleForVerification] = useState<UserRole | null>(null);
  const [petProfile, setPetProfile] = useState<any>(null);
  const [selectedPetId, setSelectedPetId] = useState<string | undefined>(undefined);
  const [selectedBusinessId, setSelectedBusinessId] = useState<{ id: string, name: string } | null>(null);
  const [finderType, setFinderType] = useState<'veteriner' | 'pet_shop' | 'kuafor' | 'eczane'>('veteriner');
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const [activeVetTab, setActiveVetTab] = useState<'patients' | 'triage' | 'messages' | 'appointments' | 'inventory' | 'profile' | 'reports' | 'tarbil' | 'accounting' | 'whatsapp' | 'team'>('patients');
  const [activeVetTool, setActiveVetTool] = useState<'reçete' | 'epikriz' | 'laboratuvar' | 'literatür' | 'video' | 'asitakvimi' | null>(null);

  const startNutritionChat = (profile: any) => {
    setPetProfile(profile);
    setActiveMode('nutrition');
  };

  const [showLogin, setShowLogin] = useState(false);

  const handleLogout = async () => {
    await logout();
    setActiveMode('home');
    setShowLogin(false);
    setSelectedRoleForVerification(null);
    setIsMobileMenuOpen(false);
  };

  // Auto-apply pending role after login (and clear stale value once role exists)
  useEffect(() => {
    if (user && userRole) {
      localStorage.removeItem('pendingRole');
      return;
    }
    if (user && !userRole) {
      const pendingRole = localStorage.getItem('pendingRole');
      if (pendingRole) {
        const allowedSelfRoles: UserRole[] = ['pet_sahibi', 'veteriner', 'pet_shop', 'kuafor', 'eczane'];
        if (allowedSelfRoles.includes(pendingRole as UserRole)) {
          if (pendingRole === 'veteriner') {
            setSelectedRoleForVerification('veteriner');
          } else {
            updateRole(pendingRole as UserRole).catch(console.error);
            setActiveMode('home');
          }
        }
        localStorage.removeItem('pendingRole');
      }
    }
  }, [user, userRole, updateRole]);

  if (loading) {
    return (
      <div className="min-h-screen bg-slate-50 flex items-center justify-center">
        <Loader2 className="w-8 h-8 text-indigo-600 animate-spin" />
      </div>
    );
  }

  if (!user) {
    return (
      <AnimatePresence mode="wait">
        {!showLogin ? (
          <motion.div
            key="landing"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
          >
            <LandingPage onLoginClick={() => setShowLogin(true)} />
          </motion.div>
        ) : (
          <motion.div
            key="login"
            initial={{ opacity: 0, x: 20 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: -20 }}
            className="min-h-screen bg-slate-50 flex flex-col items-center justify-center p-6 relative"
          >
            <button 
              onClick={() => setShowLogin(false)}
              className="absolute top-8 left-8 flex items-center gap-2 text-sm font-black text-slate-500 hover:text-slate-900 transition-colors uppercase tracking-[0.2em]"
            >
              <ChevronLeft className="w-4 h-4" /> Geri Dön
            </button>
            <Login />
          </motion.div>
        )}
      </AnimatePresence>
    );
  }

  if (isSuspended) {
    return (
      <div className="min-h-screen bg-slate-50 flex items-center justify-center p-6">
        <div className="bg-white max-w-md w-full rounded-[36px] border border-slate-200 shadow-xl p-10 text-center space-y-5">
          <div className="w-16 h-16 bg-rose-50 text-rose-500 rounded-3xl flex items-center justify-center mx-auto">
            <Shield className="w-8 h-8" />
          </div>
          <h2 className="text-2xl font-display font-black text-slate-900">Hesabınız Askıya Alındı</h2>
          <p className="text-sm text-slate-500 leading-relaxed">
            Bu hesap yönetici tarafından geçici olarak askıya alınmıştır. Detaylı bilgi için destek ekibiyle iletişime geçebilirsiniz.
          </p>
          <button
            type="button"
            onClick={handleLogout}
            className="w-full py-4 bg-slate-900 text-white rounded-2xl text-xs font-black uppercase tracking-widest hover:bg-slate-800 transition-colors"
          >
            Çıkış Yap
          </button>
        </div>
      </div>
    );
  }

  if (!userRole) {
    if (selectedRoleForVerification === 'veteriner') {
      return (
         <div className="min-h-screen bg-slate-50 p-6 flex flex-col items-center justify-center relative">
           <button onClick={() => setSelectedRoleForVerification(null)} className="absolute top-8 left-8 text-sm font-bold text-slate-500 hover:text-slate-900 border border-slate-200 px-4 py-2 rounded-xl bg-white shadow-sm">
             &larr; Geri Dön
           </button>
           <VetVerificationForm onSuccess={() => { updateRole('veteriner').catch(console.error); }} />
         </div>
      );
    }
    return (
       <div className="min-h-screen bg-slate-50 p-6 flex flex-col items-center justify-center">
         <RoleSelection onSelect={(role) => {
            if (role === 'veteriner') {
               setSelectedRoleForVerification('veteriner');
            } else {
               updateRole(role).catch(console.error);
               setActiveMode('home');
            }
         }} />
       </div>
    );
  }

  return (
    <div className="h-screen bg-slate-50 flex font-sans transition-all selection:bg-slate-900 selection:text-white overflow-hidden">
      {/* Background paw decorations */}
      <div className="fixed top-20 left-10 opacity-[0.03] pointer-events-none rotate-12 z-0">
        <PawPrint className="w-32 h-32" />
      </div>

      {/* Sidebar Navigation */}
      {/* Mobile Menu Overlay */}
      {isMobileMenuOpen && (
        <div 
          className="fixed inset-0 bg-slate-900/50 backdrop-blur-sm z-[60] md:hidden"
          onClick={() => setIsMobileMenuOpen(false)}
        />
      )}
      
      {/* Sidebar Navigation */}
      <aside className={`fixed md:static inset-y-0 left-0 w-72 bg-white border-r border-slate-200 z-[70] shadow-xl shrink-0 flex flex-col transition-transform duration-300 ${isMobileMenuOpen ? 'translate-x-0' : '-translate-x-full md:translate-x-0'}`}>
          <div className="p-6 border-b border-slate-100 flex items-center justify-between bg-slate-900">
            <button 
              onClick={() => { setActiveMode('home'); setPetProfile(null); setIsMobileMenuOpen(false); }}
              className="flex items-center gap-3 group w-full text-white"
            >
              <BrandLogo
                size="md"
                showText
                variant="light"
                subtitle={ROLE_SUBTITLES[userRole] || 'AI Pet Asistan'}
                className="text-left"
              />
            </button>
          </div>

          <div className="p-4 border-b border-slate-100 bg-slate-50/50 space-y-3">
             <div className="flex items-center justify-between mb-2">
               <PremiumBadge />
               {userRole && (
                 <div className="flex items-center gap-1.5 px-2 py-1 bg-slate-200/50 rounded-md text-[10px] font-bold text-slate-600 uppercase tracking-wider border border-slate-200">
                   {/* @ts-ignore */}
                   {ROLE_ICONS[userRole] && (() => { const Icon = ROLE_ICONS[userRole]; return <Icon className="w-3.5 h-3.5 text-indigo-600" />; })()}
                   {ROLE_LABELS[userRole]}
                 </div>
               )}
             </div>
             
             <UsageMeter compact />

             {isAdmin && (
               <button 
                 onClick={() => { setActiveMode('admin'); setIsMobileMenuOpen(false); }}
                 className="w-full flex items-center justify-center gap-2 px-3 py-2 mt-3 bg-indigo-50 hover:bg-indigo-100 rounded-xl text-xs font-bold text-indigo-600 transition-colors uppercase tracking-wider border border-indigo-100"
               >
                 <LayoutDashboard className="w-4 h-4" />
                 Admin Paneli
               </button>
             )}
          </div>

          <div className="flex-1 overflow-y-auto py-6 px-4 space-y-1">
             {/* Navigation Menus based on Role */}
             {userRole === 'pet_sahibi' && (
                <>
                  <NavItem onClick={() => setIsMobileMenuOpen(false)} icon={LayoutDashboard} label="Ana Sayfa" mode="home" active={activeMode} setMode={setActiveMode} />
                  
                  <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest px-3 mb-2 mt-6">Asistan Eğitmenler</p>
                  <NavItem onClick={() => setIsMobileMenuOpen(false)} icon={HeartPulse} label="Sağlık Asistanı" mode="pet_sahibi" active={activeMode} setMode={setActiveMode} />
                  <NavItem onClick={() => setIsMobileMenuOpen(false)} icon={Utensils} label="MamaAkıl" mode="nutrition_form" active={activeMode} setMode={setActiveMode} />
                  <NavItem onClick={() => setIsMobileMenuOpen(false)} icon={ShoppingBag} label="Shop Asistanı" mode="pet_shop" active={activeMode} setMode={setActiveMode} />
                  <NavItem onClick={() => setIsMobileMenuOpen(false)} icon={Scissors} label="Stil Asistanı" mode="pet_kuafor" active={activeMode} setMode={setActiveMode} />
                  
                  <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest px-3 mb-2 mt-6">Premium Araçlar</p>
                  <NavItem onClick={() => setIsMobileMenuOpen(false)} icon={Syringe} label="Aşı Takvimi" mode="vaccination_calendar" active={activeMode} setMode={setActiveMode} />
                  <NavItem onClick={() => setIsMobileMenuOpen(false)} icon={ScanLine} label="Barkod Tarayıcı" mode="barcode_scanner" active={activeMode} setMode={setActiveMode} />
                  <NavItem onClick={() => setIsMobileMenuOpen(false)} icon={FileText} label="Sağlık Raporu" mode="health_report" active={activeMode} setMode={setActiveMode} />
                  
                  <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest px-3 mb-2 mt-6">Pet Yönetimi</p>
                  <NavItem onClick={() => setIsMobileMenuOpen(false)} icon={User} label="Dijital Karne & Petler" mode="pets" active={activeMode} setMode={setActiveMode} />
                  <NavItem onClick={() => setIsMobileMenuOpen(false)} icon={Weight} label="Kilo & Büyüme Takibi" mode="weight_tracker" active={activeMode} setMode={setActiveMode} />
                  <NavItem onClick={() => setIsMobileMenuOpen(false)} icon={Pill} label="İlaç & Doz Hatırlatıcı" mode="medication_reminder" active={activeMode} setMode={setActiveMode} />
                  <NavItem onClick={() => setIsMobileMenuOpen(false)} icon={Camera} label="Semptom Fotoğraf Analizi" mode="symptom_photo" active={activeMode} setMode={setActiveMode} />
                  <NavItem onClick={() => setIsMobileMenuOpen(false)} icon={BookOpen} label="Eğitim İpuçları Asistanı" mode="training_assistant" active={activeMode} setMode={setActiveMode} />
                  <NavItem onClick={() => setIsMobileMenuOpen(false)} icon={AlertCircle} label="Kayıp İlan Panosu" mode="lost_found" active={activeMode} setMode={setActiveMode} />
                  <NavItem onClick={() => setIsMobileMenuOpen(false)} icon={Heart} label="Sahiplendirme İlanları" mode="adoption_board" active={activeMode} setMode={setActiveMode} />
                  <NavItem onClick={() => setIsMobileMenuOpen(false)} icon={Activity} label="Aktivite & Egzersiz" mode="activity_tracker" active={activeMode} setMode={setActiveMode} />
                  <NavItem onClick={() => setIsMobileMenuOpen(false)} icon={Utensils} label="Diyet & Kalori" mode="diet_calculator" active={activeMode} setMode={setActiveMode} />
                  <NavItem onClick={() => setIsMobileMenuOpen(false)} icon={CreditCard} label="Harcama Takibi" mode="expense_tracker" active={activeMode} setMode={setActiveMode} />
                  <NavItem onClick={() => setIsMobileMenuOpen(false)} icon={ShieldCheck} label="Pati Sigortası" mode="insurance_hub" active={activeMode} setMode={setActiveMode} />
                  <NavItem onClick={() => setIsMobileMenuOpen(false)} icon={Video} label="Online Muayene" mode="telemedicine" active={activeMode} setMode={setActiveMode} />
                  <NavItem onClick={() => setIsMobileMenuOpen(false)} icon={Home} label="Pati Otel" mode="hotel_panel" active={activeMode} setMode={setActiveMode} />
                  <NavItem onClick={() => setIsMobileMenuOpen(false)} icon={Pill} label="Nöbetçi Eczaneler" mode="duty_pharmacy" active={activeMode} setMode={setActiveMode} />
                  <NavItem onClick={() => { setFinderType('veteriner'); setActiveMode('business_finder'); setIsMobileMenuOpen(false); }} icon={MapPin} label="Veteriner Bul" mode="business_finder" active={activeMode === 'business_finder' && finderType === 'veteriner' ? 'business_finder' : ''} setMode={setActiveMode} />
                  <NavItem onClick={() => { setFinderType('pet_shop'); setActiveMode('business_finder'); setIsMobileMenuOpen(false); }} icon={ShoppingBag} label="Pet Shop Bul" mode="business_finder" active={activeMode === 'business_finder' && finderType === 'pet_shop' ? 'business_finder' : ''} setMode={setActiveMode} />
                  <NavItem onClick={() => { setFinderType('kuafor'); setActiveMode('business_finder'); setIsMobileMenuOpen(false); }} icon={Scissors} label="Kuaför Bul" mode="business_finder" active={activeMode === 'business_finder' && finderType === 'kuafor' ? 'business_finder' : ''} setMode={setActiveMode} />
                  <NavItem onClick={() => { setFinderType('eczane'); setActiveMode('business_finder'); setIsMobileMenuOpen(false); }} icon={Pill} label="Eczane Bul" mode="business_finder" active={activeMode === 'business_finder' && finderType === 'eczane' ? 'business_finder' : ''} setMode={setActiveMode} />
                </>
             )}
             
             {userRole === 'pet_shop' && (
                <>
                  <NavItem onClick={() => setIsMobileMenuOpen(false)} icon={LayoutDashboard} label="Pet Shop Dashboard" mode="home" active={activeMode} setMode={setActiveMode} />
                  <NavItem onClick={() => setIsMobileMenuOpen(false)} icon={Package} label="Stok Yönetimi" mode="stock_manager" active={activeMode} setMode={setActiveMode} />
                </>
             )}

             {userRole === 'kuafor' && (
                <>
                  <NavItem onClick={() => setIsMobileMenuOpen(false)} icon={LayoutDashboard} label="Kuaför Dashboard" mode="home" active={activeMode} setMode={setActiveMode} />
                  <NavItem onClick={() => setIsMobileMenuOpen(false)} icon={Scissors} label="Sefer & Bakım Geçmişi" mode="grooming_history" active={activeMode} setMode={setActiveMode} />
                </>
             )}

             {userRole === 'admin' && (
                <>
                  <NavItem onClick={() => setIsMobileMenuOpen(false)} icon={LayoutDashboard} label="Yönetim Paneli" mode="admin" active={activeMode} setMode={setActiveMode} />
                </>
             )}

             {userRole === 'eczane' && (
                <>
                  <NavItem onClick={() => setIsMobileMenuOpen(false)} icon={LayoutDashboard} label="Eczane Dashboard" mode="home" active={activeMode} setMode={setActiveMode} />
                  <NavItem onClick={() => setIsMobileMenuOpen(false)} icon={Package} label="Stok Yönetimi" mode="stock_manager" active={activeMode} setMode={setActiveMode} />
                  <NavItem onClick={() => setIsMobileMenuOpen(false)} icon={Clock} label="Nöbet Takvimi" mode="duty_pharmacy" active={activeMode} setMode={setActiveMode} />
                </>
             )}
            
             {userRole === 'veteriner' && (
                <>
                  <NavItem 
                    onClick={() => { setIsMobileMenuOpen(false); setActiveVetTool(null); setActiveVetTab('patients'); }} 
                    icon={Users} 
                    label="Hastalar" 
                    mode="home" 
                    active={activeMode === 'home' && !activeVetTool && activeVetTab === 'patients' ? 'home' : ''} 
                    setMode={setActiveMode} 
                  />
                  <NavItem 
                    onClick={() => { setIsMobileMenuOpen(false); setActiveVetTool(null); setActiveVetTab('triage'); }} 
                    icon={AlertCircle} 
                    label="Acil Talepler" 
                    mode="home" 
                    active={activeMode === 'home' && !activeVetTool && activeVetTab === 'triage' ? 'home' : ''} 
                    setMode={setActiveMode} 
                  />
                  <NavItem 
                    onClick={() => { setIsMobileMenuOpen(false); setActiveVetTool(null); setActiveVetTab('appointments'); }} 
                    icon={Calendar} 
                    label="Randevular" 
                    mode="home" 
                    active={activeMode === 'home' && !activeVetTool && activeVetTab === 'appointments' ? 'home' : ''} 
                    setMode={setActiveMode} 
                  />
                  <NavItem 
                    onClick={() => { setIsMobileMenuOpen(false); setActiveVetTool(null); setActiveVetTab('reports'); }} 
                    icon={BarChart3} 
                    label="Raporlar & Analiz" 
                    mode="home" 
                    active={activeMode === 'home' && !activeVetTool && activeVetTab === 'reports' ? 'home' : ''} 
                    setMode={setActiveMode} 
                  />
                  <NavItem 
                    onClick={() => { setIsMobileMenuOpen(false); setActiveVetTool(null); setActiveVetTab('inventory'); }} 
                    icon={Package} 
                    label="Stok" 
                    mode="home" 
                    active={activeMode === 'home' && !activeVetTool && activeVetTab === 'inventory' ? 'home' : ''} 
                    setMode={setActiveMode} 
                  />
                  <NavItem 
                    onClick={() => { setIsMobileMenuOpen(false); setActiveVetTool(null); setActiveVetTab('messages'); }} 
                    icon={MessageSquare} 
                    label="Mesajlar" 
                    mode="home" 
                    active={activeMode === 'home' && !activeVetTool && activeVetTab === 'messages' ? 'home' : ''} 
                    setMode={setActiveMode} 
                  />
                  <NavItem 
                    onClick={() => { setIsMobileMenuOpen(false); setActiveVetTool(null); setActiveVetTab('tarbil'); }} 
                    icon={ShieldCheck} 
                    label="TARBIL Sync" 
                    mode="home" 
                    active={activeMode === 'home' && !activeVetTool && activeVetTab === 'tarbil' ? 'home' : ''} 
                    setMode={setActiveMode} 
                  />
                  <NavItem 
                    onClick={() => { setIsMobileMenuOpen(false); setActiveVetTool(null); setActiveVetTab('profile'); }} 
                    icon={Settings} 
                    label="Profil Ayarları" 
                    mode="home" 
                    active={activeMode === 'home' && !activeVetTool && activeVetTab === 'profile' ? 'home' : ''} 
                    setMode={setActiveMode} 
                  />
                  
                  <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest px-3 mb-2 mt-6">Hızlı Araçlar</p>
                  <NavItem 
                    onClick={() => { setIsMobileMenuOpen(false); setActiveVetTool('reçete'); }} 
                    icon={FileText} 
                    label="Reçete Yaz" 
                    mode="home" 
                    active={activeMode === 'home' && activeVetTool === 'reçete' ? 'home' : ''} 
                    setMode={setActiveMode} 
                  />
                  <NavItem 
                    onClick={() => { setIsMobileMenuOpen(false); setActiveVetTool('epikriz'); }} 
                    icon={Save} 
                    label="Epikriz Oluştur" 
                    mode="home" 
                    active={activeMode === 'home' && activeVetTool === 'epikriz' ? 'home' : ''} 
                    setMode={setActiveMode} 
                  />
                  <NavItem 
                    onClick={() => { setIsMobileMenuOpen(false); setActiveVetTool('laboratuvar'); }} 
                    icon={Activity} 
                    label="Laboratuvar" 
                    mode="home" 
                    active={activeMode === 'home' && activeVetTool === 'laboratuvar' ? 'home' : ''} 
                    setMode={setActiveMode} 
                  />
                  <NavItem 
                    onClick={() => { setIsMobileMenuOpen(false); setActiveVetTool('asitakvimi'); }} 
                    icon={Calendar} 
                    label="Aşı Takvimi AI" 
                    mode="home" 
                    active={activeMode === 'home' && activeVetTool === 'asitakvimi' ? 'home' : ''} 
                    setMode={setActiveMode} 
                  />
                  <NavItem 
                    onClick={() => { setIsMobileMenuOpen(false); setActiveVetTool('literatür'); }} 
                    icon={Search} 
                    label="Literatür Ara" 
                    mode="home" 
                    active={activeMode === 'home' && activeVetTool === 'literatür' ? 'home' : ''} 
                    setMode={setActiveMode} 
                  />
                  <NavItem 
                    onClick={() => { setIsMobileMenuOpen(false); setActiveVetTool('video'); }} 
                    icon={Phone} 
                    label="Konsültasyon" 
                    mode="home" 
                    active={activeMode === 'home' && activeVetTool === 'video' ? 'home' : ''} 
                    setMode={setActiveMode} 
                  />
                  <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest px-3 mb-2 mt-6">Klinik Araçlar</p>
                  <NavItem onClick={() => setIsMobileMenuOpen(false)} icon={Activity} label="Vaka Analizi" mode="clinical_analyzer" active={activeMode} setMode={setActiveMode} />
                  <NavItem onClick={() => setIsMobileMenuOpen(false)} icon={FileText} label="Reçete Oluşturucu" mode="prescription_generator" active={activeMode} setMode={setActiveMode} />
                  <NavItem onClick={() => setIsMobileMenuOpen(false)} icon={Syringe} label="Aşı Takvimi" mode="vaccination_calendar" active={activeMode} setMode={setActiveMode} />
                  <NavItem onClick={() => setIsMobileMenuOpen(false)} icon={FileText} label="Sağlık Raporu" mode="health_report" active={activeMode} setMode={setActiveMode} />
                </>
             )}
          </div>

          <div className="p-4 border-t border-slate-100 bg-slate-50/50 space-y-1">
             <button 
               onClick={() => { setActiveMode('settings'); setIsMobileMenuOpen(false); }}
               className={`flex items-center gap-3 w-full p-3 rounded-xl transition-colors font-bold text-sm ${activeMode === 'settings' ? 'bg-indigo-50 text-indigo-600' : 'text-slate-500 hover:bg-slate-100'}`}
             >
               <Settings className="w-5 h-5" /> Ayarlar
             </button>
             <button 
               onClick={handleLogout}
               className="flex items-center gap-3 w-full p-3 hover:bg-rose-50 rounded-xl text-slate-500 hover:text-rose-600 transition-colors font-bold text-sm"
             >
               <LogOut className="w-5 h-5" /> Çıkış Yap
             </button>
          </div>
      </aside>

      {/* Main Content Area */}
      <div className="flex-1 flex flex-col relative overflow-hidden bg-slate-50">
        
        {/* Mobile Header */}
        <header className="md:hidden px-4 py-3 border-b border-slate-200 bg-white flex items-center justify-between sticky top-0 z-50">
          <div className="flex items-center gap-3">
            <button 
              onClick={() => setIsMobileMenuOpen(true)}
              className="p-2 -ml-2 text-slate-600 hover:bg-slate-100 rounded-xl transition-colors"
            >
              <Menu className="w-6 h-6" />
            </button>
            <BrandLogo size="sm" showText />
          </div>
          <button onClick={handleLogout} className="p-2 text-slate-400 hover:text-rose-500">
            <LogOut className="w-5 h-5" />
          </button>
        </header>
      {/* Background paw decorations */}
      <div className="fixed bottom-20 right-10 opacity-[0.03] pointer-events-none -rotate-12">
        <PawPrint className="w-48 h-48" />
      </div>

      

      <main className="flex-1 overflow-y-auto p-4 md:p-8 relative w-full"><div className="w-full max-w-[1400px] h-full flex flex-col mx-auto">
        <Suspense fallback={
          <div className="flex-1 flex items-center justify-center bg-white/50 backdrop-blur-sm rounded-[48px] border border-slate-100 shadow-sm">
            <div className="text-center space-y-4">
              <Loader2 className="w-10 h-10 text-indigo-600 animate-spin mx-auto" />
              <p className="text-[10px] font-black text-slate-400 uppercase tracking-[0.3em]">Modül Yükleniyor...</p>
            </div>
          </div>
        }>
          <AnimatePresence mode="wait">
          {activeMode === 'home' ? (
            <motion.div 
              key="home"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -20 }}
              className="space-y-8 py-4"
            >
              {userRole === 'pet_sahibi' ? (
                <>
                  <div className="text-center space-y-4 max-w-2xl mx-auto mb-12">
                    <h2 className="text-4xl md:text-5xl font-display font-black text-slate-900 tracking-tight leading-tight">
                      Dostunuz İçin <span className="text-slate-400">En Doğru</span> Kararı Verin.
                    </h2>
                    <p className="text-slate-500 font-medium leading-relaxed">
                      PatiSağlık AI, Türkiye'nin ilk multimodal veteriner asistanıdır. Sağlık kontrolleri ve beslenme düzeni için aşağıdaki modüllerden birini seçebilirsiniz.
                    </p>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 max-w-5xl mx-auto">
                    {/* Assistant Choice Cards for Owners */}
                    <button 
                      onClick={() => setActiveMode('pet_sahibi')}
                      className="group relative bg-white p-6 rounded-3xl border border-slate-200 shadow-sm hover:shadow-xl hover:-translate-y-1 transition-all text-left overflow-hidden h-full flex flex-col"
                    >
                      <div className="w-12 h-12 bg-rose-50 text-rose-500 rounded-2xl flex items-center justify-center mb-4 transition-transform group-hover:scale-110">
                        <Heart className="w-6 h-6" />
                      </div>
                      <h3 className="text-lg font-display font-black text-slate-900 mb-2">Sağlık Asistanı</h3>
                      <p className="text-slate-500 text-xs font-medium flex-1">Triyaj, semptom analizi ve dijital karne.</p>
                      <div className="mt-4 flex items-center gap-1 text-[10px] font-bold text-rose-600 uppercase tracking-tighter">
                        Analizi Başlat <ChevronRight className="w-3 h-3" />
                      </div>
                    </button>

                    <button 
                      onClick={() => setActiveMode('nutrition_form')}
                      className="group relative bg-white p-6 rounded-3xl border border-slate-200 shadow-sm hover:shadow-xl hover:-translate-y-1 transition-all text-left overflow-hidden h-full flex flex-col"
                    >
                      <div className="w-12 h-12 bg-indigo-50 text-indigo-500 rounded-2xl flex items-center justify-center mb-4 transition-transform group-hover:scale-110">
                        <Utensils className="w-6 h-6" />
                      </div>
                      <h3 className="text-lg font-display font-black text-slate-900 mb-2">MamaAkıl</h3>
                      <p className="text-slate-500 text-xs font-medium flex-1">Profiline özel mama önerisi ve analiz.</p>
                      <div className="mt-4 flex items-center gap-1 text-[10px] font-bold text-indigo-600 uppercase tracking-tighter">
                        Mama Önerisi Al <ChevronRight className="w-3 h-3" />
                      </div>
                    </button>

                    <button 
                      onClick={() => setActiveMode('pet_shop')}
                      className="group relative bg-white p-6 rounded-3xl border border-slate-200 shadow-sm hover:shadow-xl hover:-translate-y-1 transition-all text-left overflow-hidden h-full flex flex-col"
                    >
                      <div className="w-12 h-12 bg-sky-50 text-sky-500 rounded-2xl flex items-center justify-center mb-4 transition-transform group-hover:scale-110">
                        <ShoppingBag className="w-6 h-6" />
                      </div>
                      <h3 className="text-lg font-display font-black text-slate-900 mb-2">Shop Asistanı</h3>
                      <p className="text-slate-500 text-xs font-medium flex-1">Ürün analizi ve fiyat karşılaştırması.</p>
                      <div className="mt-4 flex items-center gap-1 text-[10px] font-bold text-sky-600 uppercase tracking-tighter">
                        Pazarı Tara <ChevronRight className="w-3 h-3" />
                      </div>
                    </button>

                    <button 
                      onClick={() => setActiveMode('pet_kuafor')}
                      className="group relative bg-white p-6 rounded-3xl border border-slate-200 shadow-sm hover:shadow-xl hover:-translate-y-1 transition-all text-left overflow-hidden h-full flex flex-col"
                    >
                      <div className="w-12 h-12 bg-amber-50 text-amber-500 rounded-2xl flex items-center justify-center mb-4 transition-transform group-hover:scale-110">
                        <Scissors className="w-6 h-6" />
                      </div>
                      <h3 className="text-lg font-display font-black text-slate-900 mb-2">Stil Asistanı</h3>
                      <p className="text-slate-500 text-xs font-medium flex-1">Bakım rehberi ve tıraş modelleri.</p>
                      <div className="mt-4 flex items-center gap-1 text-[10px] font-bold text-amber-600 uppercase tracking-tighter">
                        Model Seç <ChevronRight className="w-3 h-3" />
                      </div>
                    </button>

                    <button 
                      onClick={() => setActiveMode('vaccination_calendar')}
                      className="group relative bg-white p-6 rounded-3xl border border-slate-200 shadow-sm hover:shadow-xl hover:-translate-y-1 transition-all text-left overflow-hidden h-full flex flex-col"
                    >
                      <div className="w-12 h-12 bg-emerald-50 text-emerald-500 rounded-2xl flex items-center justify-center mb-4 transition-transform group-hover:scale-110">
                        <Syringe className="w-6 h-6" />
                      </div>
                      <h3 className="text-lg font-display font-black text-slate-900 mb-2">Aşı Takvimi</h3>
                      <p className="text-slate-500 text-xs font-medium flex-1">Dijital aşı kartı ve hatırlatıcılar.</p>
                      <div className="mt-4 flex items-center gap-1 text-[10px] font-bold text-emerald-600 uppercase tracking-tighter">
                        Takvimi Aç <ChevronRight className="w-3 h-3" />
                      </div>
                    </button>

                    <PremiumGate feature="barcode_scanner">
                      <button 
                        onClick={() => setActiveMode('barcode_scanner')}
                        className="group relative bg-white p-6 rounded-3xl border border-slate-200 shadow-sm hover:shadow-xl hover:-translate-y-1 transition-all text-left overflow-hidden h-full flex flex-col"
                      >
                        <div className="w-12 h-12 bg-indigo-50 text-indigo-500 rounded-2xl flex items-center justify-center mb-4 transition-transform group-hover:scale-110">
                          <ScanLine className="w-6 h-6" />
                        </div>
                        <h3 className="text-lg font-display font-black text-slate-900 mb-2">Barkod Tarayıcı</h3>
                        <p className="text-slate-500 text-xs font-medium flex-1">Mama içeriklerini anında analiz edin.</p>
                        <div className="mt-4 flex items-center gap-1 text-[10px] font-bold text-indigo-600 uppercase tracking-tighter">
                          Tara ve Analiz Et <ChevronRight className="w-3 h-3" />
                        </div>
                      </button>
                    </PremiumGate>

                    <PremiumGate feature="export">
                      <button 
                        onClick={() => setActiveMode('health_report')}
                        className="group relative bg-white p-6 rounded-3xl border border-slate-200 shadow-sm hover:shadow-xl hover:-translate-y-1 transition-all text-left overflow-hidden h-full flex flex-col"
                      >
                        <div className="w-12 h-12 bg-rose-50 text-rose-500 rounded-2xl flex items-center justify-center mb-4 transition-transform group-hover:scale-110">
                          <FileText className="w-6 h-6" />
                        </div>
                        <h3 className="text-lg font-display font-black text-slate-900 mb-2">Sağlık Raporu</h3>
                        <p className="text-slate-500 text-xs font-medium flex-1">Petiniz için print-ready PDF raporu oluşturun.</p>
                        <div className="mt-4 flex items-center gap-1 text-[10px] font-bold text-rose-600 uppercase tracking-tighter">
                          Rapor Oluştur <ChevronRight className="w-3 h-3" />
                        </div>
                      </button>
                    </PremiumGate>
                    
                    <button 
                      onClick={() => setActiveMode('symptom_photo')}
                      className="group relative bg-white p-6 rounded-3xl border border-slate-200 shadow-sm hover:shadow-xl hover:-translate-y-1 transition-all text-left overflow-hidden h-full flex flex-col"
                    >
                      <div className="w-12 h-12 bg-teal-50 text-teal-600 rounded-2xl flex items-center justify-center mb-4 transition-transform group-hover:scale-110">
                        <Camera className="w-6 h-6" />
                      </div>
                      <h3 className="text-lg font-display font-black text-slate-900 mb-2">Semptom Analizi</h3>
                      <p className="text-slate-500 text-xs font-medium flex-1">Fotoğraf yükleyerek hızlı ön değerlendirme alın.</p>
                      <div className="mt-4 flex items-center gap-1 text-[10px] font-bold text-teal-600 uppercase tracking-tighter">
                        Analizi Başlat <ChevronRight className="w-3 h-3" />
                      </div>
                    </button>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4 max-w-5xl mx-auto pt-8">
                    <button 
                      onClick={() => setActiveMode('pets')}
                      className="group bg-white p-6 rounded-[32px] border border-slate-200 shadow-sm hover:shadow-xl transition-all text-left flex items-center gap-6"
                    >
                      <div className="w-16 h-16 bg-rose-50 text-rose-500 rounded-2xl flex items-center justify-center transition-transform group-hover:scale-110">
                        <Heart className="w-8 h-8" />
                      </div>
                      <div className="flex-1">
                        <h3 className="text-xl font-display font-black text-slate-900">Dijital Karne & Dostlarım</h3>
                        <p className="text-slate-500 text-xs font-medium italic">Kayıtlı patili dostlarınızın geçmişini yönetin.</p>
                      </div>
                      <ArrowRight className="w-6 h-6 text-slate-300 group-hover:text-rose-500 group-hover:translate-x-2 transition-all" />
                    </button>
                    <button 
                      onClick={() => { setFinderType('veteriner'); setActiveMode('business_finder'); }}
                      className="group bg-white p-6 rounded-[32px] border border-slate-200 shadow-sm hover:shadow-xl transition-all text-left flex items-center gap-6"
                    >
                      <div className="w-16 h-16 bg-sky-50 text-sky-600 rounded-2xl flex items-center justify-center transition-transform group-hover:scale-110">
                        <MapPin className="w-8 h-8" />
                      </div>
                      <div className="flex-1">
                        <h3 className="text-xl font-display font-black text-slate-900">Veteriner Bul</h3>
                        <p className="text-slate-500 text-xs font-medium italic">Size en yakın profesyonel kliniklere ulaşın.</p>
                      </div>
                      <ArrowRight className="w-6 h-6 text-slate-300 group-hover:text-sky-600 group-hover:translate-x-2 transition-all" />
                    </button>
                    <button 
                      onClick={() => { setFinderType('pet_shop'); setActiveMode('business_finder'); }}
                      className="group bg-white p-6 rounded-[32px] border border-slate-200 shadow-sm hover:shadow-xl transition-all text-left flex items-center gap-6"
                    >
                      <div className="w-16 h-16 bg-emerald-50 text-emerald-600 rounded-2xl flex items-center justify-center transition-transform group-hover:scale-110">
                        <ShoppingBag className="w-8 h-8" />
                      </div>
                      <div className="flex-1">
                        <h3 className="text-xl font-display font-black text-slate-900">Pet Shop Bul</h3>
                        <p className="text-slate-500 text-xs font-medium italic">En kaliteli ürünleri satan dükkanları keşfedin.</p>
                      </div>
                      <ArrowRight className="w-6 h-6 text-slate-300 group-hover:text-emerald-600 group-hover:translate-x-2 transition-all" />
                    </button>
                    <button 
                      onClick={() => { setFinderType('kuafor'); setActiveMode('business_finder'); }}
                      className="group bg-white p-6 rounded-[32px] border border-slate-200 shadow-sm hover:shadow-xl transition-all text-left flex items-center gap-6"
                    >
                      <div className="w-16 h-16 bg-amber-50 text-amber-500 rounded-2xl flex items-center justify-center transition-transform group-hover:scale-110">
                        <Scissors className="w-8 h-8" />
                      </div>
                      <div className="flex-1">
                        <h3 className="text-xl font-display font-black text-slate-900">Pet Kuaför Bul</h3>
                        <p className="text-slate-500 text-xs font-medium italic">Dostunuz için en iyi stilistleri bulun.</p>
                      </div>
                      <ArrowRight className="w-6 h-6 text-slate-300 group-hover:text-amber-600 group-hover:translate-x-2 transition-all" />
                    </button>
                    <button 
                      onClick={() => setActiveMode('duty_pharmacy')}
                      className="group bg-white p-6 rounded-[32px] border border-slate-200 shadow-sm hover:shadow-xl transition-all text-left flex items-center gap-6"
                    >
                      <div className="w-16 h-16 bg-rose-50 text-rose-500 rounded-2xl flex items-center justify-center transition-transform group-hover:scale-110">
                        <Pill className="w-8 h-8" />
                      </div>
                      <div className="flex-1">
                        <h3 className="text-xl font-display font-black text-slate-900">Nöbetçi Eczaneler</h3>
                        <p className="text-slate-500 text-xs font-medium italic">En yakın açık eczaneleri listeleyin.</p>
                      </div>
                      <ArrowRight className="w-6 h-6 text-slate-300 group-hover:text-rose-600 group-hover:translate-x-2 transition-all" />
                    </button>
                  </div>
                </>
              ) : userRole === 'admin' ? (
                <AdminPanel />
              ) : userRole === 'veteriner' ? (
                <VeterinaryDashboard 
                  activeTab={activeVetTab}
                  onTabChange={setActiveVetTab}
                  openTool={activeVetTool}
                  onOpenTool={setActiveVetTool}
                  onOpenAI={() => setActiveMode('clinical_analyzer')} 
                  onOpenPrescription={() => setActiveMode('prescription_generator')}
                />
              ) : userRole === 'pet_shop' ? (
                <PetShopDashboard onOpenAI={() => setActiveMode('pet_shop')} />
              ) : userRole === 'kuafor' ? (
                <GroomerDashboard onOpenAI={() => setActiveMode('pet_kuafor')} />
              ) : userRole === 'eczane' ? (
                <PharmacyDashboard />
              ) : (
                <div className="text-center py-20">
                   <Loader2 className="w-12 h-12 text-slate-200 animate-spin mx-auto mb-4" />
                   <p className="text-slate-400 font-bold uppercase tracking-widest text-xs">Yükleniyor...</p>
                </div>
              )}

              {/* Security Warning only for some views or kept at bottom */}
              <div className="bg-amber-50 border border-amber-100 p-6 rounded-[32px] max-w-4xl mx-auto flex gap-4 items-center">
                <div className="bg-amber-500 text-white p-2.5 rounded-2xl shadow-lg shadow-amber-200 shrink-0">
                  <AlertTriangle className="w-6 h-6" />
                </div>
                <div>
                  <h4 className="font-bold text-amber-900 text-sm">PatiSağlık AI - Bilgilendirme</h4>
                  <p className="text-amber-700 text-[10px] mt-1 leading-relaxed font-bold uppercase tracking-tighter">
                    BU SİSTEM BİR ASİSTANDIR, KESİN TEŞHİS KOYMAZ. ACİL DURUMLARDA LÜTFEN DERHAL BİR VETERİNER KLİNİĞİNE GİDİNİZ.
                  </p>
                </div>
              </div>
            </motion.div>
          ) : activeMode === 'clinical_analyzer' ? (
            <motion.div
              key="clinical_analyzer"
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
            >
              {userRole === 'veteriner' || isAdmin ? (
                <ClinicalCaseAnalyzer onBack={() => setActiveMode('home')} />
              ) : (
                <div className="min-h-[60vh] flex flex-col items-center justify-center text-center p-8 bg-white rounded-[40px] border border-slate-100 shadow-sm max-w-lg mx-auto my-12">
                  <Shield className="w-12 h-12 text-rose-500 mb-4" />
                  <h2 className="text-2xl font-display font-black text-slate-900">Yetkisiz Erişim</h2>
                  <p className="text-sm text-slate-500 mt-2">Bu araç yalnızca veteriner hesaplarına açıktır.</p>
                  <button onClick={() => setActiveMode('home')} className="mt-6 px-6 py-3 bg-slate-900 text-white rounded-2xl text-xs font-black uppercase tracking-widest hover:bg-slate-800 transition-colors">Ana Sayfaya Dön</button>
                </div>
              )}
            </motion.div>
          ) : activeMode === 'nutrition_form' ? (
            <motion.div
              key="nutrition_form"
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
            >
              <PetProfileForm 
                onBack={() => setActiveMode('home')} 
                onSubmit={startNutritionChat} 
              />
            </motion.div>
          ) : activeMode === 'pets' ? (
            <motion.div
              key="pets"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -20 }}
            >
              <PetManager 
                onNavigateToVaccines={(id) => {
                  setSelectedPetId(id);
                  setActiveMode('vaccination_calendar');
                }} 
                onStartTriage={(id) => {
                  setSelectedPetId(id);
                  setActiveMode('symptom_photo');
                }}
              />
            </motion.div>
          ) : activeMode === 'clinic_finder' || activeMode === 'business_finder' ? (
            <motion.div
              key="business_finder"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -20 }}
            >
              <BusinessFinder 
                initialType={finderType}
                onBack={() => setActiveMode('home')} 
                onBookAppointment={(business) => {
                  setSelectedBusinessId(business);
                  setActiveMode('appointment_booking');
                }}
              />
            </motion.div>
          ) : activeMode === 'appointment_booking' ? (
            <motion.div
              key="appointment_booking"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -20 }}
            >
              <AppointmentBooking 
                clinicId={selectedBusinessId?.id}
                clinicName={selectedBusinessId?.name}
                onBack={() => setActiveMode('business_finder')}
                onSuccess={() => setActiveMode('home')}
              />
            </motion.div>
          ) : activeMode === 'admin' ? (
            <motion.div
              key="admin"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -20 }}
            >
              {isAdmin ? (
                <AdminPanel />
              ) : (
                <div className="min-h-[60vh] flex flex-col items-center justify-center text-center p-8 bg-white rounded-[40px] border border-slate-100 shadow-sm max-w-lg mx-auto my-12">
                  <Shield className="w-12 h-12 text-rose-500 mb-4" />
                  <h2 className="text-2xl font-display font-black text-slate-900">Yetkisiz Erişim</h2>
                  <p className="text-sm text-slate-500 mt-2">Bu alana yalnızca yetkili yöneticiler erişebilir.</p>
                  <button
                    onClick={() => setActiveMode('home')}
                    className="mt-6 px-6 py-3 bg-slate-900 text-white rounded-2xl text-xs font-black uppercase tracking-widest hover:bg-slate-800 transition-colors"
                  >
                    Ana Sayfaya Dön
                  </button>
                </div>
              )}
            </motion.div>
          ) : activeMode === 'veterinary' ? (
            <motion.div
              key="veterinary"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -20 }}
            >
              {userRole === 'veteriner' || isAdmin ? (
                <VeterinaryDashboard />
              ) : (
                <div className="min-h-[60vh] flex flex-col items-center justify-center text-center p-8 bg-white rounded-[40px] border border-slate-100 shadow-sm max-w-lg mx-auto my-12">
                  <Shield className="w-12 h-12 text-rose-500 mb-4" />
                  <h2 className="text-2xl font-display font-black text-slate-900">Yetkisiz Erişim</h2>
                  <p className="text-sm text-slate-500 mt-2">Bu panel yalnızca veteriner hesaplarına açıktır.</p>
                  <button onClick={() => setActiveMode('home')} className="mt-6 px-6 py-3 bg-slate-900 text-white rounded-2xl text-xs font-black uppercase tracking-widest hover:bg-slate-800 transition-colors">Ana Sayfaya Dön</button>
                </div>
              )}
            </motion.div>
          ) : activeMode === 'shop_panel' ? (
            <motion.div
              key="shop_panel"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -20 }}
            >
              {userRole === 'pet_shop' || isAdmin ? (
                <PetShopDashboard />
              ) : (
                <div className="min-h-[60vh] flex flex-col items-center justify-center text-center p-8 bg-white rounded-[40px] border border-slate-100 shadow-sm max-w-lg mx-auto my-12">
                  <Shield className="w-12 h-12 text-rose-500 mb-4" />
                  <h2 className="text-2xl font-display font-black text-slate-900">Yetkisiz Erişim</h2>
                  <p className="text-sm text-slate-500 mt-2">Bu panel yalnızca pet shop hesaplarına açıktır.</p>
                  <button onClick={() => setActiveMode('home')} className="mt-6 px-6 py-3 bg-slate-900 text-white rounded-2xl text-xs font-black uppercase tracking-widest hover:bg-slate-800 transition-colors">Ana Sayfaya Dön</button>
                </div>
              )}
            </motion.div>
          ) : activeMode === 'groomer_panel' ? (
            <motion.div
              key="groomer_panel"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -20 }}
            >
              {userRole === 'kuafor' || isAdmin ? (
                <GroomerDashboard />
              ) : (
                <div className="min-h-[60vh] flex flex-col items-center justify-center text-center p-8 bg-white rounded-[40px] border border-slate-100 shadow-sm max-w-lg mx-auto my-12">
                  <Shield className="w-12 h-12 text-rose-500 mb-4" />
                  <h2 className="text-2xl font-display font-black text-slate-900">Yetkisiz Erişim</h2>
                  <p className="text-sm text-slate-500 mt-2">Bu panel yalnızca pet kuaför hesaplarına açıktır.</p>
                  <button onClick={() => setActiveMode('home')} className="mt-6 px-6 py-3 bg-slate-900 text-white rounded-2xl text-xs font-black uppercase tracking-widest hover:bg-slate-800 transition-colors">Ana Sayfaya Dön</button>
                </div>
              )}
            </motion.div>
          ) : activeMode === 'pharmacy_panel' ? (
            <motion.div
              key="pharmacy_panel"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -20 }}
            >
              {userRole === 'eczane' || isAdmin ? (
                <PharmacyDashboard />
              ) : (
                <div className="min-h-[60vh] flex flex-col items-center justify-center text-center p-8 bg-white rounded-[40px] border border-slate-100 shadow-sm max-w-lg mx-auto my-12">
                  <Shield className="w-12 h-12 text-rose-500 mb-4" />
                  <h2 className="text-2xl font-display font-black text-slate-900">Yetkisiz Erişim</h2>
                  <p className="text-sm text-slate-500 mt-2">Bu panel yalnızca eczane hesaplarına açıktır.</p>
                  <button onClick={() => setActiveMode('home')} className="mt-6 px-6 py-3 bg-slate-900 text-white rounded-2xl text-xs font-black uppercase tracking-widest hover:bg-slate-800 transition-colors">Ana Sayfaya Dön</button>
                </div>
              )}
            </motion.div>
          ) : activeMode === 'vaccination_calendar' ? (
            <motion.div
              key="vaccination_calendar"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -20 }}
            >
              <VaccinationCalendar 
                petId={selectedPetId} 
                onBack={() => setActiveMode('home')} 
              />
            </motion.div>
          ) : activeMode === 'barcode_scanner' ? (
            <motion.div
              key="barcode_scanner"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -20 }}
            >
              <BarcodeScanner 
                preSelectedPetId={selectedPetId} 
                onBack={() => setActiveMode('home')} 
              />
            </motion.div>
          ) : activeMode === 'health_report' ? (
            <motion.div
              key="health_report"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -20 }}
            >
              <HealthReportExport 
                preSelectedPetId={selectedPetId} 
                onBack={() => setActiveMode('home')} 
              />
            </motion.div>
          ) : activeMode === 'weight_tracker' ? (
            <motion.div
              key="weight_tracker"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -20 }}
            >
              <WeightTracker 
                initialPetId={selectedPetId} 
                onBack={() => setActiveMode('home')} 
              />
            </motion.div>
          ) : activeMode === 'medication_reminder' ? (
            <motion.div
              key="medication_reminder"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -20 }}
            >
              <MedicationReminder 
                initialPetId={selectedPetId} 
                onBack={() => setActiveMode('home')} 
              />
            </motion.div>
          ) : activeMode === 'symptom_photo' ? (
            <motion.div
              key="symptom_photo"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -20 }}
            >
              <SymptomPhotoAnalyzer 
                petId={selectedPetId}
                onBack={() => setActiveMode('home')} 
              />
            </motion.div>
          ) : activeMode === 'training_assistant' ? (
            <motion.div
              key="training_assistant"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -20 }}
            >
              <TrainingAssistant 
                onBack={() => setActiveMode('home')} 
              />
            </motion.div>
          ) : activeMode === 'lost_found' ? (
            <motion.div
              key="lost_found"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -20 }}
            >
              <LostFoundBoard 
                onBack={() => setActiveMode('home')} 
              />
            </motion.div>
          ) : activeMode === 'patient_notes' ? (
            <motion.div
              key="patient_notes"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -20 }}
            >
              {userRole === 'veteriner' || isAdmin ? (
                <PatientNotes 
                  petId={selectedPetId || ''}
                  petName="Görüntülenen Hasta"
                  onBack={() => setActiveMode('home')} 
                />
              ) : (
                <div className="min-h-[60vh] flex flex-col items-center justify-center text-center p-8 bg-white rounded-[40px] border border-slate-100 shadow-sm max-w-lg mx-auto my-12">
                  <Shield className="w-12 h-12 text-rose-500 mb-4" />
                  <h2 className="text-2xl font-display font-black text-slate-900">Yetkisiz Erişim</h2>
                  <p className="text-sm text-slate-500 mt-2">Bu araç yalnızca veteriner hesaplarına açıktır.</p>
                  <button onClick={() => setActiveMode('home')} className="mt-6 px-6 py-3 bg-slate-900 text-white rounded-2xl text-xs font-black uppercase tracking-widest hover:bg-slate-800 transition-colors">Ana Sayfaya Dön</button>
                </div>
              )}
            </motion.div>
          ) : activeMode === 'prescription_generator' ? (
            <motion.div
              key="prescription_generator"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -20 }}
            >
              {userRole === 'veteriner' || isAdmin ? (
                <PrescriptionGenerator 
                  onBack={() => setActiveMode('home')} 
                />
              ) : (
                <div className="min-h-[60vh] flex flex-col items-center justify-center text-center p-8 bg-white rounded-[40px] border border-slate-100 shadow-sm max-w-lg mx-auto my-12">
                  <Shield className="w-12 h-12 text-rose-500 mb-4" />
                  <h2 className="text-2xl font-display font-black text-slate-900">Yetkisiz Erişim</h2>
                  <p className="text-sm text-slate-500 mt-2">Bu araç yalnızca veteriner hesaplarına açıktır.</p>
                  <button onClick={() => setActiveMode('home')} className="mt-6 px-6 py-3 bg-slate-900 text-white rounded-2xl text-xs font-black uppercase tracking-widest hover:bg-slate-800 transition-colors">Ana Sayfaya Dön</button>
                </div>
              )}
            </motion.div>
          ) : activeMode === 'stock_manager' ? (
            <motion.div
              key="stock_manager"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -20 }}
            >
              {userRole === 'veteriner' || userRole === 'pet_shop' || userRole === 'eczane' || isAdmin ? (
                <StockManager 
                  onBack={() => setActiveMode('home')} 
                />
              ) : (
                <div className="min-h-[60vh] flex flex-col items-center justify-center text-center p-8 bg-white rounded-[40px] border border-slate-100 shadow-sm max-w-lg mx-auto my-12">
                  <Shield className="w-12 h-12 text-rose-500 mb-4" />
                  <h2 className="text-2xl font-display font-black text-slate-900">Yetkisiz Erişim</h2>
                  <p className="text-sm text-slate-500 mt-2">Bu alan yalnızca işletme hesaplarına açıktır.</p>
                  <button onClick={() => setActiveMode('home')} className="mt-6 px-6 py-3 bg-slate-900 text-white rounded-2xl text-xs font-black uppercase tracking-widest hover:bg-slate-800 transition-colors">Ana Sayfaya Dön</button>
                </div>
              )}
            </motion.div>
          ) : activeMode === 'grooming_history' ? (
            <motion.div
              key="grooming_history"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -20 }}
            >
              <GroomingHistory 
                onBack={() => setActiveMode('home')} 
              />
            </motion.div>
          ) : activeMode === 'adoption_board' ? (
            <motion.div
              key="adoption_board"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -20 }}
            >
              <AdoptionBoard 
                onBack={() => setActiveMode('home')} 
              />
            </motion.div>
          ) : activeMode === 'activity_tracker' ? (
            <motion.div
              key="activity_tracker"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -20 }}
            >
              <ActivityTracker 
                onBack={() => setActiveMode('home')} 
              />
            </motion.div>
          ) : activeMode === 'diet_calculator' ? (
            <motion.div
              key="diet_calculator"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -20 }}
            >
              <DietCalculator 
                onBack={() => setActiveMode('home')} 
              />
            </motion.div>
          ) : activeMode === 'expense_tracker' ? (
            <motion.div
              key="expense_tracker"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -20 }}
            >
              <ExpenseTracker 
                initialPetId={selectedPetId} 
                onBack={() => setActiveMode('home')} 
              />
            </motion.div>
          ) : activeMode === 'duty_pharmacy' ? (
            <motion.div
              key="duty_pharmacy"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -20 }}
            >
              <DutyPharmacy 
                onBack={() => setActiveMode('home')} 
              />
            </motion.div>
          ) : activeMode === 'insurance_hub' ? (
            <motion.div
              key="insurance_hub"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -20 }}
              className="py-4"
            >
              <button 
                onClick={() => setActiveMode('home')}
                className="mb-6 flex items-center gap-2 text-xs font-black text-slate-400 hover:text-slate-900 transition-colors uppercase tracking-widest"
              >
                <ChevronLeft className="w-4 h-4" /> Geri Dön
              </button>
              <InsuranceHub />
            </motion.div>
          ) : activeMode === 'telemedicine' ? (
            <motion.div
              key="telemedicine"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -20 }}
              className="py-4 h-full"
            >
              <button 
                onClick={() => setActiveMode('home')}
                className="mb-4 flex items-center gap-2 text-xs font-black text-slate-400 hover:text-slate-900 transition-colors uppercase tracking-widest"
              >
                <ChevronLeft className="w-4 h-4" /> Görüşmeden Ayrıl
              </button>
              <TelemedicineHub />
            </motion.div>
          ) : activeMode === 'settings' ? (
            <motion.div
              key="settings"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -20 }}
              className="py-6 max-w-2xl mx-auto space-y-6"
            >
              <div className="flex items-center gap-4 mb-8">
                <button 
                  onClick={() => setActiveMode('home')}
                  className="p-3 bg-white border border-slate-200 rounded-2xl text-slate-400 hover:text-slate-900 transition-all shadow-sm"
                >
                  <ChevronLeft className="w-5 h-5" />
                </button>
                <div>
                  <h2 className="text-3xl font-display font-black text-slate-900 italic">Hesap Ayarları</h2>
                  <p className="text-xs font-bold text-slate-400 uppercase tracking-widest mt-1">Bildirimler ve Kişiselleştirme</p>
                </div>
              </div>

              <NotificationSettings />

              <div className="bg-white rounded-3xl border border-slate-100 p-8 shadow-sm">
                <h3 className="text-sm font-black text-slate-900 uppercase tracking-widest mb-6">Kullanıcı Bilgileri</h3>
                <div className="space-y-4">
                  <div className="flex flex-col gap-1">
                    <label className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">E-posta Adresi</label>
                    <div className="px-4 py-3 bg-slate-50 border border-slate-100 rounded-xl text-sm font-medium text-slate-600 italic">
                      {user?.email}
                    </div>
                  </div>
                  <div className="flex flex-col gap-1 pt-4">
                     <label className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">Üyelik Tipi</label>
                     <div className="flex items-center gap-2">
                        <PremiumBadge />
                        <span className="text-xs font-bold text-slate-500 uppercase tracking-tight">{PLAN_LABELS[plan] || 'Ücretsiz Plan'}</span>
                     </div>
                  </div>
                </div>
              </div>
              
              <button 
                onClick={handleLogout}
                className="w-full py-4 bg-rose-50 text-rose-600 rounded-2xl text-[10px] font-black uppercase tracking-[0.2em] hover:bg-rose-100 transition-colors"
              >
                OTURUMU KAPAT
              </button>
            </motion.div>
          ) : activeMode === 'hotel_panel' ? (
            <motion.div
              key="hotel_panel"
              initial={{ opacity: 0, scale: 0.98 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.98 }}
              className="py-4"
            >
              <button 
                onClick={() => setActiveMode('home')}
                className="mb-4 flex items-center gap-2 text-xs font-black text-slate-400 hover:text-slate-900 transition-colors uppercase tracking-widest"
              >
                <ChevronLeft className="w-4 h-4" /> Ana Menü
              </button>
              <PetHotelDashboard />
            </motion.div>
          ) : (
            <motion.div 
              key="chat"
              initial={{ opacity: 0, scale: 0.98 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.98 }}
              className="h-full"
            >
              <ChatContainer 
                key={activeMode}
                initialMode={
                  activeMode === 'pet_sahibi' ? 'pet_sahibi' : 
                  activeMode === 'veteriner_klinik' ? 'veteriner_klinik' :
                  activeMode === 'pet_shop' ? 'pet_shop' :
                  activeMode === 'pet_kuafor' ? 'pet_kuafor' :
                  activeMode === 'nutrition' ? 'nutrition' : 'pet_sahibi'
                } 
                preDefinedProfile={activeMode === 'nutrition' ? petProfile : null}
                userRole={userRole}
              />
            </motion.div>
          )}
        </AnimatePresence>
        </Suspense>
      </div></main>
      </div>
      <FloatingChatWidget onFindClinic={() => { setFinderType('veteriner'); setActiveMode('business_finder'); }} />
      <InstallPrompt />
    </div>
  );
}