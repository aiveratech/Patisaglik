import React, { useEffect, useState, useMemo } from 'react';
import { motion } from 'motion/react';
import { 
  Stethoscope, 
  Users, 
  Clock, 
  AlertCircle, 
  Search, 
  Filter, 
  Calendar,
  ChevronRight,
  MessageSquare,
  FileText,
  Activity,
  MapPin,
  Phone,
  Settings,
  Plus,
  User as UserIcon,
  Circle,
  ScanLine,
  X,
  Save,
  Loader2,
  Camera,
  Sparkles,
  CheckCircle2,
  Star,
  BarChart3,
  Calculator,
  TrendingUp,
  ShieldCheck,
  CloudLightning,
  Smartphone,
  Wallet,
  Share2,
  Send,
  Building2,
  Zap,
  RefreshCcw,
} from 'lucide-react';
import { 
  BarChart, 
  Bar, 
  XAxis, 
  YAxis, 
  CartesianGrid, 
  Tooltip as RechartsTooltip, 
  ResponsiveContainer, 
  PieChart, 
  Pie, 
  Cell,
  LineChart,
  Line,
  AreaChart,
  Area
} from 'recharts';
import { db, auth } from '../lib/firebase';
import { collection, query, getDocs, limit, where, doc, getDoc, updateDoc, onSnapshot, addDoc, serverTimestamp, deleteDoc } from 'firebase/firestore';
import { AnimatePresence } from 'motion/react';
import { LiveChat } from './LiveChat';
import { AppointmentManager } from './AppointmentManager';
import { StockManager } from './StockManager';
import { PatientNotes } from './PatientNotes';
import { logFirestoreError, OperationType } from '../lib/firestore-errors';
import { useAuth } from '../context/AuthContext';
import { chatWithAI, extractJsonObject } from '../services/gemini';
import { PremiumBadge } from './PremiumBadge';

const tsSeconds = (v: any): number =>
  v?.seconds ?? (typeof v?.toMillis === 'function' ? v.toMillis() / 1000 : 0);

const MODULE_COLOR_MAP: Record<string, { glow: string; icon: string }> = {
  indigo: { glow: 'bg-indigo-500/5', icon: 'bg-indigo-50 text-indigo-600' },
  emerald: { glow: 'bg-emerald-500/5', icon: 'bg-emerald-50 text-emerald-600' },
  rose: { glow: 'bg-rose-500/5', icon: 'bg-rose-50 text-rose-600' },
  amber: { glow: 'bg-amber-500/5', icon: 'bg-amber-50 text-amber-600' },
  blue: { glow: 'bg-blue-500/5', icon: 'bg-blue-50 text-blue-600' },
  violet: { glow: 'bg-violet-500/5', icon: 'bg-violet-50 text-violet-600' },
  slate: { glow: 'bg-slate-500/5', icon: 'bg-slate-50 text-slate-600' },
};

interface ChatRoom {
  id: string;
  petOwnerId: string;
  clinicId: string;
  clinicName: string;
  ownerName: string;
  lastMessage: string;
  updatedAt: any;
}

export const VeterinaryDashboard: React.FC<{ 
  onOpenAI?: () => void, 
  onOpenPrescription?: () => void,
  activeTab?: 'patients' | 'triage' | 'messages' | 'appointments' | 'inventory' | 'profile' | 'reports' | 'tarbil' | 'accounting' | 'whatsapp' | 'team',
  onTabChange?: (tab: 'patients' | 'triage' | 'messages' | 'appointments' | 'inventory' | 'profile' | 'reports' | 'tarbil' | 'accounting' | 'whatsapp' | 'team') => void,
  openTool?: 'reçete' | 'epikriz' | 'laboratuvar' | 'literatür' | 'video' | 'asitakvimi' | null,
  onOpenTool?: (tool: 'reçete' | 'epikriz' | 'laboratuvar' | 'literatür' | 'video' | 'asitakvimi' | null) => void
}> = ({ onOpenAI, onOpenPrescription, activeTab: externalActiveTab, onTabChange, openTool: externalOpenTool, onOpenTool }) => {
  const { user } = useAuth();
  const [activeModule, setActiveModuleInternal] = useState<'patients' | 'triage' | 'messages' | 'appointments' | 'inventory' | 'profile' | 'reports' | 'tarbil' | 'accounting' | 'whatsapp' | 'team' | null>(null);
  
  const setActiveModule = (module: 'patients' | 'triage' | 'messages' | 'appointments' | 'inventory' | 'profile' | 'reports' | 'tarbil' | 'accounting' | 'whatsapp' | 'team' | null) => {
    setActiveModuleInternal(module);
    if (module && onTabChange) {
      onTabChange(module);
    }
  };

  const [internalActiveTool, setInternalActiveTool] = useState<'reçete' | 'epikriz' | 'laboratuvar' | 'literatür' | 'video' | 'asitakvimi' | 'doz' | null>(null);

  useEffect(() => {
    if (externalActiveTab && externalActiveTab !== activeModule) {
      setActiveModuleInternal(externalActiveTab);
    }
  }, [externalActiveTab]);

  useEffect(() => {
    if (externalOpenTool) {
      setInternalActiveTool(externalOpenTool);
    }
  }, [externalOpenTool]);

  const activeTab = activeModule;
  const setActiveTabInternal = setActiveModule;
  const activeTool = externalOpenTool !== undefined ? externalOpenTool : internalActiveTool;
  const setActiveTool = onOpenTool || setInternalActiveTool;

  const [notice, setNotice] = useState<string | null>(null);
  const showNotice = (msg: string) => {
    setNotice(msg);
    window.setTimeout(() => setNotice(prev => (prev === msg ? null : prev)), 3500);
  };

  const [doseData, setDoseData] = useState({ weight: '', concentration: '', dosage: '', result: 0 });
  const calculateDose = () => {
    const res = (Number(doseData.weight) * Number(doseData.dosage)) / Number(doseData.concentration);
    setDoseData({ ...doseData, result: isFinite(res) ? res : 0 });
  };

  const [inventory, setInventory] = useState<any[]>([]);
  const [appointments, setAppointments] = useState<any[]>([]);
  const [showAddStockModal, setShowAddStockModal] = useState(false);
  const [newStockItem, setNewStockItem] = useState({
    name: '',
    category: 'İlaç',
    quantity: '',
    minLevel: '10',
    unit: 'Adet',
    barcode: ''
  });
  const [showScanner, setShowScanner] = useState(false);
  const [activeChat, setActiveChat] = useState<{id: string, name: string} | null>(null);
  const [selectedPatient, setSelectedPatient] = useState<{id: string, name: string} | null>(() => {
    const saved = localStorage.getItem('lastSelectedPatient');
    if (!saved) return null;
    try {
      return JSON.parse(saved);
    } catch {
      localStorage.removeItem('lastSelectedPatient');
      return null;
    }
  });

  useEffect(() => {
    if (selectedPatient) {
      localStorage.setItem('lastSelectedPatient', JSON.stringify(selectedPatient));
    } else {
      localStorage.removeItem('lastSelectedPatient');
    }
  }, [selectedPatient]);
  const [chatRooms, setChatRooms] = useState<ChatRoom[]>([]);
  const [showProfileModal, setShowProfileModal] = useState(false);
  const [saving, setSaving] = useState(false);
  const [clinicInfo, setClinicInfo] = useState({
    clinicName: 'Vera Klinik',
    clinicAddress: 'Beşiktaş, İstanbul',
    clinicPhone: '+90 212 555 0000',
    workingHours: 'Hafta içi: 09:00 - 19:00 | Hafta sonu: 10:00 - 16:00',
    specializations: 'Cerrahi, Dahiliye, Görüntüleme'
  });

  // Lab Device Integration State
  const [labDevices, setLabDevices] = useState([
    { id: 'catalyst', name: 'IDEXX Catalyst One', status: 'connected', type: 'Biochemistry', lastSync: '10 dk önce' },
    { id: 'procyte', name: 'IDEXX ProCyte Dx', status: 'idle', type: 'Hematology', lastSync: '1 saat önce' },
    { id: 'vetscan', name: 'VetScan HM5', status: 'connected', type: 'Hematology', lastSync: 'Yeni' }
  ]);
  const [labLogs, setLabLogs] = useState<string[]>([]);
  const addLabLog = (msg: string) => setLabLogs(prev => [msg, ...prev].slice(0, 5));

  const [transactions, setTransactions] = useState<any[]>([]);
  const [staff, setStaff] = useState<any[]>([]);
  const [tarbilNotifications, setTarbilNotifications] = useState<any[]>([]);

  const [clinicTriage, setClinicTriage] = useState<any[]>([]);
  const [openTriage, setOpenTriage] = useState<any[]>([]);

  const triageRequests = useMemo(() => {
    const map = new Map<string, any>();
    [...clinicTriage, ...openTriage].forEach((item) => {
      if (!map.has(item.id)) map.set(item.id, item);
    });
    return Array.from(map.values())
      .sort((a, b) => tsSeconds(b.createdAt) - tsSeconds(a.createdAt))
      .slice(0, 20);
  }, [clinicTriage, openTriage]);

  useEffect(() => {
    const fetchClinicInfo = async () => {
      if (!user?.uid) return;
      try {
        const userDoc = await getDoc(doc(db, 'users', user.uid));
        if (userDoc.exists()) {
          const data = userDoc.data();
          setClinicInfo({
            clinicName: data.clinicName || 'Henüz İsim Tanımlanmadı',
            clinicAddress: data.clinicAddress || 'Henüz Adres Tanımlanmadı',
            clinicPhone: data.clinicPhone || 'Henüz Telefon Tanımlanmadı',
            workingHours: data.workingHours || 'Henüz Çalışma Saatleri Girilmedi',
            specializations: data.specializations || 'Henüz Uzmanlık Alanları Girilmedi'
          });
        }
      } catch (err) {
        console.error('Error fetching clinic info:', err);
      }
    };
    fetchClinicInfo();
  }, [user?.uid]);

  useEffect(() => {
    if (!user?.uid) {
      setChatRooms([]);
      return;
    }

    const q = query(
      collection(db, 'direct_chats'),
      where('participants', 'array-contains', user.uid)
    );

    const unsubscribe = onSnapshot(q, (snapshot) => {
      const rooms = snapshot.docs
        .map(d => ({ id: d.id, ...d.data() }) as ChatRoom)
        .sort((a, b) => tsSeconds(b.updatedAt) - tsSeconds(a.updatedAt));
      setChatRooms(rooms);
    }, (error) => logFirestoreError(error, OperationType.LIST, 'direct_chats'));

    return () => unsubscribe();
  }, [user?.uid]);

  // Fetch Clinic Transactions (Accounting)
  useEffect(() => {
    if (!user?.uid) {
      setTransactions([]);
      return;
    }
    const q = query(
      collection(db, 'clinic_accounting'),
      where('clinicId', '==', user.uid)
    );
    const unsub = onSnapshot(q, (snap) => {
      const rows = snap.docs
        .map(d => ({ id: d.id, ...d.data() } as any))
        .sort((a, b) => tsSeconds(b.createdAt) - tsSeconds(a.createdAt))
        .slice(0, 20);
      setTransactions(rows);
    }, err => logFirestoreError(err, OperationType.LIST, 'clinic_accounting'));
    return () => unsub();
  }, [user?.uid]);

  // Fetch Clinic Staff
  useEffect(() => {
    if (!user?.uid) {
      setStaff([]);
      return;
    }
    const q = query(
      collection(db, 'clinic_staff'),
      where('clinicId', '==', user.uid)
    );
    const unsub = onSnapshot(q, (snap) => {
      const rows = snap.docs
        .map(d => ({ id: d.id, ...d.data() } as any))
        .sort((a, b) => String(a.name || '').localeCompare(String(b.name || ''), 'tr'));
      setStaff(rows);
    }, err => logFirestoreError(err, OperationType.LIST, 'clinic_staff'));
    return () => unsub();
  }, [user?.uid]);

  // Fetch Tarbil Notifications
  useEffect(() => {
    if (!user?.uid) {
      setTarbilNotifications([]);
      return;
    }
    const q = query(
      collection(db, 'clinic_tarbil_logs'),
      where('clinicId', '==', user.uid)
    );
    const unsub = onSnapshot(q, (snap) => {
      const rows = snap.docs
        .map(d => ({ id: d.id, ...d.data() } as any))
        .sort((a, b) => tsSeconds(b.createdAt) - tsSeconds(a.createdAt))
        .slice(0, 10);
      setTarbilNotifications(rows);
    }, err => logFirestoreError(err, OperationType.LIST, 'clinic_tarbil_logs'));
    return () => unsub();
  }, [user?.uid]);

  // Fetch Clinic Triage (merged with open consultations via triageRequests useMemo)
  useEffect(() => {
    if (!user?.uid) {
      setClinicTriage([]);
      return;
    }
    const q = query(
      collection(db, 'clinic_triage'),
      where('clinicId', '==', user.uid)
    );
    const unsub = onSnapshot(q, (snap) => {
      const rows = snap.docs.map(d => {
        const data = d.data();
        return {
          id: d.id,
          ...data,
          time: data.time || data.createdAt?.toDate?.()?.toLocaleTimeString('tr-TR', { hour: '2-digit', minute: '2-digit' }) || 'Şimdi'
        };
      });
      setClinicTriage(rows);
    }, err => logFirestoreError(err, OperationType.LIST, 'clinic_triage'));
    return () => unsub();
  }, [user?.uid]);

  const [showNewRecordModal, setShowNewRecordModal] = useState(false);
  const [showAddStaffModal, setShowAddStaffModal] = useState(false);
  const [newStaff, setNewStaff] = useState({ name: '', role: 'Veteriner Hekim', status: 'Aktif', patients: 0 });
  const [showAddTransactionModal, setShowAddTransactionModal] = useState(false);
  const [newTransaction, setNewTransaction] = useState({ 
    description: '', 
    amount: '', 
    type: 'income',
    category: 'Hizmet',
    method: 'Credit Card'
  });

  const handleAddStaff = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!auth.currentUser || !newStaff.name) return;
    setSaving(true);
    try {
      await addDoc(collection(db, 'clinic_staff'), {
        ...newStaff,
        clinicId: auth.currentUser.uid,
        createdAt: serverTimestamp()
      });
      setShowAddStaffModal(false);
      setNewStaff({ name: '', role: 'Veteriner Hekim', status: 'Aktif', patients: 0 });
    } catch (error) {
      console.error("Staff Error:", error);
    } finally {
      setSaving(false);
    }
  };

  const handleAddTransaction = async (e: React.FormEvent) => {
    e.preventDefault();
    const uid = user?.uid || auth.currentUser?.uid;
    if (!uid || !newTransaction.description || !newTransaction.amount) return;
    setSaving(true);
    try {
      await addDoc(collection(db, 'clinic_accounting'), {
        description: newTransaction.description,
        amount: Number(newTransaction.amount) || 0,
        type: newTransaction.type,
        category: newTransaction.category,
        method: newTransaction.method,
        clinicId: uid,
        createdAt: serverTimestamp()
      });
      setShowAddTransactionModal(false);
      setNewTransaction({ description: '', amount: '', type: 'income', category: 'Hizmet', method: 'Credit Card' });
    } catch (error) {
      console.error("Accounting Error:", error);
    } finally {
      setSaving(false);
    }
  };

  const handleSyncTarbil = async () => {
    if (!auth.currentUser) return;
    setSaving(true);
    try {
      await addDoc(collection(db, 'clinic_tarbil_logs'), {
        clinicId: auth.currentUser.uid,
        message: 'TARBIL Bulut Senkronizasyonu Başlatıldı',
        status: 'success',
        type: 'sync',
        createdAt: serverTimestamp()
      });
      // Simulate multiple logs
      await addDoc(collection(db, 'clinic_tarbil_logs'), {
        clinicId: auth.currentUser.uid,
        message: 'Aşı Kayıtları Kontrol Ediliyor...',
        status: 'info',
        type: 'check',
        createdAt: serverTimestamp()
      });
    } catch (error) {
       console.error("Tarbil Sync Error:", error);
    } finally {
      setSaving(false);
    }
  };
  const [newRecord, setNewRecord] = useState({
    petName: '',
    ownerName: '',
    petType: 'Kedi',
    issue: '',
    urgency: 'YEŞİL'
  });

  const handleUpdateProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!auth.currentUser) return;
    setSaving(true);
    try {
      await updateDoc(doc(db, 'users', auth.currentUser.uid), clinicInfo);
      setShowProfileModal(false);
    } catch (error) {
      console.error('Error updating clinic info:', error);
    } finally {
      setSaving(false);
    }
  };

  const [patients, setPatients] = useState<any[]>([]);
  const [patientSearch, setPatientSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [recentConsultations, setRecentConsultations] = useState<any[]>([]);

  // Fetch Patients (Consultations associated with this clinic)
  useEffect(() => {
    if (!user?.uid) {
      setPatients([]);
      setRecentConsultations([]);
      return;
    }

    const q = query(
      collection(db, 'consultations'),
      where('clinicId', '==', user.uid)
    );

    const unsubscribe = onSnapshot(q, (snapshot) => {
      const uniquePatients = new Map<string, any>();
      const allConsults: any[] = snapshot.docs
        .map(d => ({ id: d.id, ...d.data() }))
        .sort((a: any, b: any) => tsSeconds(b.createdAt) - tsSeconds(a.createdAt));

      allConsults.forEach(data => {
        const patientKey = data.petId || data.id;
        if (!uniquePatients.has(patientKey)) {
          uniquePatients.set(patientKey, {
            id: patientKey,
            name: data.petName || 'İsimsiz',
            type: data.petType || 'Bilinmiyor',
            breed: data.petBreed || 'Bilinmiyor',
            owner: data.ownerName || 'Bilinmiyor',
            petOwnerId: data.petOwnerId || null,
            lastVisit: data.createdAt?.toDate?.()?.toLocaleDateString('tr-TR') || 'Bilinmiyor'
          });
        }
      });
      setPatients(Array.from(uniquePatients.values()));
      setRecentConsultations(allConsults);
    }, error => logFirestoreError(error, OperationType.LIST, 'consultations/patients'));

    return () => unsubscribe();
  }, [user?.uid]);

  const weeklyData = useMemo(() => {
    const days = ['Paz', 'Pzt', 'Sal', 'Çar', 'Per', 'Cum', 'Cmt'];
    const counts: Record<string, number> = {};
    days.forEach(d => counts[d] = 0);

    const now = new Date();
    const weekAgo = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);

    recentConsultations.forEach(c => {
      const date = c.createdAt?.toDate?.();
      if (date && date >= weekAgo) {
        const dayName = days[date.getDay()];
        counts[dayName]++;
      }
    });

    return ['Pzt', 'Sal', 'Çar', 'Per', 'Cum', 'Cmt', 'Paz'].map(name => ({
      name,
      patients: counts[name] || 0
    }));
  }, [recentConsultations]);

  // Fetch Open Consultation Triage Requests
  useEffect(() => {
    if (!user?.uid) {
      setOpenTriage([]);
      setLoading(false);
      return;
    }

    const q = query(
      collection(db, 'consultations'),
      where('status', '==', 'open')
    );

    const unsubscribe = onSnapshot(q, (snapshot) => {
      const requests = snapshot.docs.map(d => {
        const data = d.data();
        return {
          id: d.id,
          ...data,
          time: data.createdAt?.toDate?.()?.toLocaleTimeString('tr-TR', { hour: '2-digit', minute: '2-digit' }) || 'Şimdi'
        };
      });
      setOpenTriage(requests);
      setLoading(false);
    }, error => {
      logFirestoreError(error, OperationType.LIST, 'consultations/triage');
      setLoading(false);
    });

    return () => unsubscribe();
  }, [user?.uid]);

  // Fetch Inventory
  useEffect(() => {
    if (!user?.uid) {
      setInventory([]);
      return;
    }

    const q = query(
      collection(db, 'clinic_inventory'),
      where('clinicId', '==', user.uid)
    );

    const unsubscribe = onSnapshot(q, (snapshot) => {
      const items = snapshot.docs
        .map(d => ({ id: d.id, ...d.data() } as any))
        .sort((a, b) => String(a.name || '').localeCompare(String(b.name || ''), 'tr'));
      setInventory(items);
    }, error => logFirestoreError(error, OperationType.LIST, 'clinic_inventory'));

    return () => unsubscribe();
  }, [user?.uid]);

  // Fetch Appointments (single deduplicated listener)
  useEffect(() => {
    if (!user?.uid) {
      setAppointments([]);
      return;
    }

    const q = query(
      collection(db, 'appointments'),
      where('clinicId', '==', user.uid)
    );

    const unsubscribe = onSnapshot(q, (snapshot) => {
      const items = snapshot.docs
        .map(d => ({ id: d.id, ...d.data() } as any))
        .sort((a, b) => (tsSeconds(b.createdAt) || tsSeconds(b.requestedDate)) - (tsSeconds(a.createdAt) || tsSeconds(a.requestedDate)));
      setAppointments(items);
    }, error => logFirestoreError(error, OperationType.LIST, 'appointments'));

    return () => unsubscribe();
  }, [user?.uid]);

  const handleUpdateStock = async (id: string, newQuantity: number) => {
    try {
      await updateDoc(doc(db, 'clinic_inventory', id), {
        quantity: Math.max(0, newQuantity),
        updatedAt: serverTimestamp()
      });
    } catch (error) {
      console.error('Error updating stock:', error);
    }
  };

  const handleAddStockItem = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!auth.currentUser) return;
    setSaving(true);
    try {
      await addDoc(collection(db, 'clinic_inventory'), {
        ...newStockItem,
        clinicId: auth.currentUser.uid,
        quantity: Number(newStockItem.quantity) || 0,
        minLevel: Number(newStockItem.minLevel) || 0,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp()
      });
      setShowAddStockModal(false);
      setNewStockItem({
        name: '',
        category: 'İlaç',
        quantity: '',
        minLevel: '10',
        unit: 'Adet',
        barcode: ''
      });
    } catch (error) {
      console.error('Error adding stock item:', error);
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteStockItem = async (id: string) => {
    if (!confirm('Bu ürünü stoktan silmek istediğinize emin misiniz?')) return;
    try {
      await deleteDoc(doc(db, 'clinic_inventory', id));
    } catch (error) {
      console.error('Error deleting stock item:', error);
    }
  };

  const [scannedCode, setScannedCode] = useState('');
  const [scanning, setScanning] = useState(false);

  const handleBarcodeScan = async (code: string) => {
    if (!code) return;
    setScannedCode(code);
    
    const existing = inventory.find(item => item.barcode === code);
    if (existing) {
      // Found! Increment stock
      await handleUpdateStock(existing.id, existing.quantity + 1);
      setToolResult(`${existing.name} stoğu +1 artırıldı.`);
      setTimeout(() => setToolResult(''), 3000);
    } else {
      // Not found, open add modal
      setNewStockItem({
        name: '',
        category: 'İlaç',
        quantity: '1',
        minLevel: '10',
        unit: 'Adet',
        barcode: code
      });
      setShowAddStockModal(true);
    }
    setShowScanner(false);
  };

  const [toolInput, setToolInput] = useState('');
  const [toolResult, setToolResult] = useState('');
  const [prescriptionData, setPrescriptionData] = useState<{
    diagnosis?: string;
    medicines?: { name: string, dose: string, frequency: string, duration: string }[];
    notes?: string;
    rxNumber?: string;
  } | null>(null);
  const [toolGenerating, setToolGenerating] = useState(false);

  const handleToolClick = (tool: string) => {
    if (tool === 'Reçete Yaz' && onOpenPrescription) {
      onOpenPrescription();
      return;
    }
    const toolId = tool === 'Reçete Yaz' ? 'reçete' : 
                   tool === 'Epikriz Oluştur' ? 'epikriz' : 
                   tool === 'Laboratuvar' ? 'laboratuvar' : 
                   tool === 'Aşı Takvimi AI' ? 'asitakvimi' :
                   tool === 'Literatür' ? 'literatür' : 
                   tool === 'Video Konsültasyon' ? 'video' : 
                   tool === 'Doz Hesapla' ? 'doz' : null;
    
    setActiveTool(toolId as any);
    setToolInput('');
    setToolResult('');
    setPrescriptionData(null);
  };

  const handleGenerateTool = async (type: 'reçete' | 'epikriz' | 'literatür' | 'laboratuvar' | 'asitakvimi') => {
    setToolGenerating(true);
    setToolResult('');
    try {
      let prompt = '';
      if (type === 'reçete') {
        prompt = `Veteriner hekim rolündesin. Hasta için profesyonel bir dijital reçete hazırla. Giriş: ${toolInput}. Lütfen yanıtı JSON formatında ver: { "diagnosis": "tanı", "medicines": [{ "name": "ilaç adı", "dose": "dozaj", "frequency": "kullanım sıklığı", "duration": "süre" }], "notes": "hekim notu" }`;
      } else if (type === 'epikriz') {
         prompt = `Seni bir Veteriner Klinik Asistanı AI olarak hayal et. Verilen kısa klinik notlardan: 1. Detaylı tıbbi epikriz (rapor), 2. Pet sahibine özel basit dilli evde bakım talimatları, 3. Dikkat edilmesi gereken acil semptomlar listesi hazırla. Notlar: ${toolInput}`;
      } else if (type === 'literatür') {
         prompt = `Veteriner hekimliği literatüründe araştırma yap. Aranan konu: ${toolInput}. Kısa özet ve 3 akademik kaynak önerisi sun.`;
      } else if (type === 'laboratuvar') {
         prompt = `Veteriner hekim olarak şu laboratuvar/tahlil bulgularını analiz et. Olası riskleri (Düşük/Orta/Yüksek), dikkat edilmesi gereken parametreleri ve hekim için ön-analiz önerilerini maddeler halinde profesyonelce sun: ${toolInput}`;
      } else if (type === 'asitakvimi') {
         prompt = `Petin türü, yaşı ve sağlık geçmişini dikkate alarak 1 yıllık kişiselleştirilmiş aşı ve parazit koruma takvimi hazırla. Mevcut durum/notlar: ${toolInput}. Tablo formatında ve hatırlatma notlarıyla sun.`;
      }

      const response = await chatWithAI(
        prompt, 
        [], 
        undefined, 
        undefined, 
        'veteriner', 
        (activeTool ? `vet_tool_${activeTool}` : activeTab ? `vet_tab_${activeTab}` : 'veterinary') as any
      );
      const resultText = response.text || 'Oluşturulamadı.';
      
      if (type === 'reçete') {
        try {
          const parsed = extractJsonObject<{
            diagnosis?: string;
            medicines?: { name: string, dose: string, frequency: string, duration: string }[];
            notes?: string;
            rxNumber?: string;
          }>(response.rawText || response.text);
          if (!parsed) throw new Error('Invalid prescription JSON');
          setPrescriptionData({
            ...parsed,
            rxNumber: parsed.rxNumber || String(Math.floor(Math.random() * 9000) + 1000),
          });
          setToolResult('Reçete başarıyla oluşturuldu.');
        } catch (e) {
          setToolResult(resultText);
        }
      } else {
        setToolResult(resultText);
      }
    } catch (e) {
      console.error(e);
      setToolResult('Bir hata oluştu.');
    } finally {
      setToolGenerating(false);
    }
  };

  const handleNewRecord = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!auth.currentUser) return;
    setSaving(true);
    try {
      await addDoc(collection(db, 'consultations'), {
        ...newRecord,
        clinicId: auth.currentUser.uid,
        status: 'open',
        createdAt: serverTimestamp()
      });
      setShowNewRecordModal(false);
      setNewRecord({
        petName: '',
        ownerName: '',
        petType: 'Kedi',
        issue: '',
        urgency: 'YEŞİL'
      });
    } catch (error) {
       console.error('Error adding record:', error);
       showNotice('Kayıt eklenirken bir hata oluştu.');
    } finally {
      setSaving(false);
    }
  };

  if (selectedPatient) {
    return <PatientNotes petId={selectedPatient.id} petName={selectedPatient.name} onBack={() => setSelectedPatient(null)} />;
  }

  return (
    <div className="space-y-8 animate-in fade-in duration-500 pb-20">
      <AnimatePresence>
        {notice && (
          <motion.div
            initial={{ opacity: 0, y: -16 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -16 }}
            className="fixed top-6 right-6 z-[120] max-w-sm bg-slate-900 text-white px-5 py-3.5 rounded-2xl shadow-2xl border border-white/10 flex items-center gap-3 text-xs font-bold"
          >
            <span className="flex-1">{notice}</span>
            <button type="button" onClick={() => setNotice(null)} className="p-1 text-slate-400 hover:text-white rounded-lg">
              <X className="w-4 h-4" />
            </button>
          </motion.div>
        )}
      </AnimatePresence>
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-3">
             <h1 className="text-3xl font-display font-black text-slate-900 leading-tight">{clinicInfo.clinicName}</h1>
             <PremiumBadge />
          </div>
          <p className="text-slate-500 font-medium">Klinik Operasyon Merkezi & AI Destek Paneli</p>
        </div>
        <div className="flex gap-2">
          <button 
            onClick={onOpenAI}
            className="flex items-center gap-2 px-6 py-3 bg-slate-900 border border-slate-900 rounded-2xl text-sm font-bold text-white hover:bg-slate-800 transition-all shadow-xl shadow-slate-200 active:scale-95"
          >
            <Sparkles className="w-4 h-4 text-amber-400" /> AI Konsültasyon
          </button>
          <button 
            onClick={() => setActiveModule('profile')}
            className="flex items-center justify-center w-12 h-12 bg-white border border-slate-200 rounded-2xl text-slate-600 hover:bg-slate-50 transition-colors shadow-sm"
          >
            <Settings className="w-5 h-5" />
          </button>
        </div>
      </div>

      {/* Bento Hub Grid */}
      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4 md:gap-6">
        <motion.div
           initial={{ opacity: 0, scale: 0.9 }}
           animate={{ opacity: 1, scale: 1 }}
           className="col-span-2 md:col-span-1 p-6 rounded-[32px] bg-slate-900 border border-slate-800 shadow-xl flex flex-col justify-between"
        >
           <div className="flex justify-between items-start">
              <div className="w-10 h-10 bg-indigo-500/20 text-indigo-400 rounded-xl flex items-center justify-center">
                 <ShieldCheck className="w-6 h-6" />
              </div>
              <div className="flex flex-col items-end">
                <span className="text-[10px] font-black text-emerald-500 uppercase tracking-widest bg-emerald-500/10 px-2 py-1 rounded-lg">ITS Online</span>
                <span className="text-[8px] font-bold text-slate-500 uppercase tracking-widest mt-1">GİB Bağlantısı: OK</span>
                <button 
                  onClick={() => showNotice('Nöbetçi hekim durumu güncellendi.')}
                  className="text-[8px] font-black text-amber-500 uppercase tracking-widest mt-1 hover:text-amber-400"
                >
                  NÖBET: AKTİF
                </button>
              </div>
           </div>
           <div className="mt-8">
              <div className="text-[10px] font-black text-slate-500 uppercase tracking-widest mb-1">Ecosystem Sync</div>
              <div className="text-lg font-display font-black text-white leading-tight uppercase">Yasal Entegrasyon & <br/>Dijital Muhasebe</div>
           </div>
        </motion.div>

        <motion.div
           initial={{ opacity: 0, scale: 0.9 }}
           animate={{ opacity: 1, scale: 1 }}
           className="p-6 rounded-[32px] bg-white border border-slate-200 shadow-sm flex flex-col justify-between"
        >
           <div className="flex justify-between items-start">
              <div className="w-10 h-10 bg-amber-50 text-amber-600 rounded-xl flex items-center justify-center">
                 <Smartphone className="w-6 h-6" />
              </div>
              <div className="text-right">
                <div className="text-xl font-black text-slate-900">%80</div>
                <div className="text-[8px] font-bold text-slate-400 uppercase">UYGULAMA KULLANIMI</div>
              </div>
           </div>
           <div className="mt-4">
              <div className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-1">Müşteri Bağlılığı</div>
              <div className="text-xs font-bold text-slate-700 leading-tight">Pet sahiplerinin %80'i mobil uygulamayı aktif kullanıyor.</div>
           </div>
        </motion.div>
        {[
          { id: 'patients', label: 'Hastalar', desc: `${patients.length} Kayıtlı Pet`, icon: Users, color: 'indigo', size: 'col-span-2 md:col-span-1' },
          { id: 'appointments', label: 'Randevular', desc: `${appointments.length} Bekleyen`, icon: Calendar, color: 'emerald', size: 'col-span-1' },
          { id: 'triage', label: 'Acil Triyaj', desc: `${triageRequests.length} Yeni Vaka`, icon: AlertCircle, color: 'rose', size: 'col-span-1' },
          { id: 'tarbil', label: 'TARBIL Sync', desc: `${tarbilNotifications.length} Bakanlık Bildirimi`, icon: ShieldCheck, color: 'rose', size: 'col-span-1' },
          { id: 'whatsapp', label: 'WhatsApp', desc: 'Akıllı Hatırlatma', icon: Share2, color: 'emerald', size: 'col-span-1' },
          { id: 'accounting', label: 'Ön Muhasebe', desc: `₺${transactions.filter(t => t.type === 'income').reduce((acc, t) => acc + Number(t.amount), 0).toLocaleString('tr-TR')} Toplam Hizmet`, icon: Wallet, color: 'amber', size: 'col-span-2 md:col-span-1' },
          { id: 'inventory', label: 'Klinik Stok', desc: `${inventory.length} Kalem Ürün`, icon: Calculator, color: 'amber', size: 'col-span-1' },
          { id: 'reports', label: 'Raporlar', desc: 'Analiz & İstatistik', icon: BarChart3, color: 'blue', size: 'col-span-1' },
          { id: 'messages', label: 'Mesajlar', desc: `${chatRooms.length} Aktif Sohbet`, icon: MessageSquare, color: 'violet', size: 'col-span-1' },
          { id: 'team', label: 'Ekibimiz', desc: `${staff.length} Ekip Üyesi`, icon: Users, color: 'indigo', size: 'col-span-1' },
          { id: 'profile', label: 'Ayarlar', desc: 'Klinik Profili', icon: Settings, color: 'slate', size: 'col-span-1' },
        ].map((module, i) => {
          const colors = MODULE_COLOR_MAP[module.color] || MODULE_COLOR_MAP.slate;
          return (
          <motion.button
            key={module.id}
            initial={{ opacity: 0, scale: 0.9 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ delay: i * 0.05 }}
            onClick={() => setActiveModule(module.id as any)}
            className={`${module.size} group relative flex flex-col items-start p-6 rounded-[32px] bg-white border border-slate-100 shadow-sm hover:shadow-xl hover:-translate-y-1 transition-all overflow-hidden text-left`}
          >
            <div className={`absolute top-0 right-0 w-32 h-32 ${colors.glow} rounded-full -mr-16 -mt-16 group-hover:scale-150 transition-transform duration-700`} />
            <div className={`w-12 h-12 rounded-2xl ${colors.icon} flex items-center justify-center mb-6 group-hover:scale-110 transition-transform`}>
              <module.icon className="w-6 h-6" />
            </div>
            <div className="mt-auto">
              <div className="text-xs font-black text-slate-400 uppercase tracking-widest mb-1">{module.id === 'triage' && triageRequests.length > 0 && <span className="inline-block w-2 h-2 bg-rose-500 rounded-full mr-1.5 animate-pulse" />} {module.desc}</div>
              <div className="text-xl font-display font-black text-slate-900 group-hover:text-indigo-600 transition-colors uppercase tracking-tight">{module.label}</div>
            </div>
          </motion.button>
          );
        })}
      </div>

      {/* Module Modal System */}
      <AnimatePresence>
        {activeModule && (
          <motion.div 
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 flex items-center justify-center p-4 md:p-8 bg-slate-900/60 backdrop-blur-md"
          >
            <motion.div 
              initial={{ opacity: 0, y: 50, scale: 0.95 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 50, scale: 0.95 }}
              className="w-full max-w-6xl h-full max-h-[90vh] bg-white rounded-[40px] shadow-2xl overflow-hidden flex flex-col border border-white/20"
            >
              {/* Module Header */}
              <div className="px-8 py-6 border-b border-slate-100 flex items-center justify-between bg-white relative z-10">
                <div className="flex items-center gap-4">
                  <div className={`p-3 rounded-2xl bg-indigo-50 text-indigo-600`}>
                    {activeModule === 'patients' && <Users className="w-6 h-6" />}
                    {activeModule === 'triage' && <AlertCircle className="w-6 h-6" />}
                    {activeModule === 'appointments' && <Calendar className="w-6 h-6" />}
                    {activeModule === 'inventory' && <Calculator className="w-6 h-6" />}
                    {activeModule === 'reports' && <BarChart3 className="w-6 h-6" />}
                    {activeModule === 'messages' && <MessageSquare className="w-6 h-6" />}
                    {activeModule === 'profile' && <Settings className="w-6 h-6" />}
                    {activeModule === 'tarbil' && <ShieldCheck className="w-6 h-6" />}
                    {activeModule === 'accounting' && <Wallet className="w-6 h-6" />}
                    {activeModule === 'whatsapp' && <Share2 className="w-6 h-6" />}
                    {activeModule === 'team' && <Users className="w-6 h-6" />}
                  </div>
                  <div>
                    <h2 className="text-xl font-display font-black text-slate-900 uppercase tracking-tight">
                      {activeModule === 'patients' && 'Hasta Kayıtları'}
                      {activeModule === 'triage' && 'Acil Vaka Triyajı'}
                      {activeModule === 'appointments' && 'Randevu Takvimi'}
                      {activeModule === 'inventory' && 'İlaç & Stok Yönetimi'}
                      {activeModule === 'reports' && 'Performans & Analiz'}
                      {activeModule === 'messages' && 'Hasta Mesajları'}
                      {activeModule === 'profile' && 'Klinik Ayarları'}
                      {activeModule === 'tarbil' && 'TARBIL Bakanlık Entegrasyonu'}
                      {activeModule === 'accounting' && 'Ön Muhasebe & E-Fatura'}
                      {activeModule === 'whatsapp' && 'WhatsApp İletişim Merkezi'}
                      {activeModule === 'team' && 'Klinik Ekibi & Çalışma Programı'}
                    </h2>
                    <p className="text-xs font-bold text-slate-400 uppercase tracking-widest leading-none mt-0.5">Vera Modüler Panel</p>
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <button 
                    onClick={() => setActiveModule(null)}
                    className="p-3 bg-slate-100 text-slate-500 rounded-2xl hover:bg-rose-50 hover:text-rose-500 transition-all active:scale-95 flex items-center gap-2 text-xs font-black uppercase tracking-tighter"
                  >
                    <span className="hidden md:inline">Dashboard'a Dön</span>
                    <X className="w-5 h-5" />
                  </button>
                </div>
              </div>

              {/* Module Content Area */}
              <div className="flex-1 overflow-y-auto bg-slate-50/30">
                {activeModule === 'tarbil' && (
                  <div className="p-8 space-y-6">
                    <div className="bg-indigo-600 rounded-[32px] p-8 text-white relative overflow-hidden">
                       <div className="absolute top-0 right-0 w-64 h-64 bg-white/10 rounded-full -mr-32 -mt-32" />
                       <div className="relative z-10">
                          <div className="flex items-center gap-3 mb-4">
                             <div className="p-3 bg-white/20 rounded-2xl">
                                <Building2 className="w-6 h-6" />
                             </div>
                             <h3 className="text-xl font-display font-black">TARBIL Sistemi Aktif</h3>
                          </div>
                          <p className="max-w-md text-indigo-100 text-sm mb-6">Tarım ve Orman Bakanlığı hbs.tarbil.gov.tr servisi ile tam senkronizasyon. Mikrocip ve aşı kayıtlarınız otomatik olarak iletilir.</p>
                          <div className="flex gap-4">
                             <button 
                             onClick={handleSyncTarbil}
                             disabled={saving}
                             className="px-6 py-2.5 bg-white text-indigo-600 rounded-xl text-xs font-black uppercase tracking-widest hover:bg-indigo-50 transition-all flex items-center gap-2"
                           >
                              {saving ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <RefreshCcw className="w-3.5 h-3.5" />}
                              Toplu Senkronize Et
                           </button>
                             <button className="px-6 py-2.5 bg-indigo-500 text-white rounded-xl text-xs font-black uppercase tracking-widest border border-indigo-400">Ayarlar</button>
                          </div>
                       </div>
                    </div>

                    <div className="bg-white rounded-3xl border border-slate-100 shadow-sm overflow-hidden">
                       <div className="p-6 border-b border-slate-50 flex items-center justify-between">
                          <h4 className="text-xs font-black text-slate-900 uppercase tracking-widest">Bekleyen Bildirimler</h4>
                          <span className="px-3 py-1 bg-amber-50 text-amber-600 text-[10px] font-black rounded-lg uppercase">{tarbilNotifications.filter(n => n.status === 'pending').length} Kayıt Bekliyor</span>
                       </div>
                       <div className="divide-y divide-slate-50 text-left">
                          {tarbilNotifications.length > 0 ? tarbilNotifications.map((item) => (
                             <div key={item.id} className="p-6 flex items-center justify-between hover:bg-slate-50 transition-colors">
                                <div className="flex items-center gap-4">
                                   <div className={`p-2 rounded-xl ${item.status === 'success' || item.status === 'synced' ? 'bg-emerald-50 text-emerald-600' : 'bg-amber-50 text-amber-600 animate-pulse'}`}>
                                      {item.status === 'success' || item.status === 'synced' ? <CheckCircle2 className="w-5 h-5" /> : <Clock className="w-5 h-5" />}
                                   </div>
                                   <div>
                                      <p className="text-sm font-bold text-slate-900">{item.message}</p>
                                      <p className="text-[10px] font-bold text-slate-400 uppercase">{item.createdAt?.toDate?.()?.toLocaleString('tr-TR') || 'Şimdi'} • {item.type} • {item.status}</p>
                                   </div>
                                </div>
                                <button className="px-4 py-2 bg-slate-50 text-slate-600 rounded-xl text-[10px] font-black uppercase hover:bg-slate-900 hover:text-white transition-all">Bildirimi Tekrarla</button>
                             </div>
                          )) : (
                            <div className="p-12 text-center text-slate-400 text-xs font-bold uppercase tracking-widest">Henüz Bakanlık bildirimi yok</div>
                          )}
                       </div>
                    </div>
                  </div>
                )}

                {activeModule === 'whatsapp' && (
                  <div className="p-8 space-y-6">
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                       <div className="col-span-2 space-y-6">
                          <div className="bg-white rounded-3xl border border-slate-100 p-8 shadow-sm">
                             <div className="flex items-center justify-between mb-8">
                                <h4 className="text-xs font-black text-slate-900 uppercase tracking-widest">Akıllı Hatırlatma Şablonları</h4>
                                <button 
                                  onClick={() => showNotice('Yeni şablon özelliği yakında aktif olacaktır.')}
                                  className="flex items-center gap-2 text-emerald-600 text-[10px] font-black uppercase tracking-widest hover:bg-emerald-50 px-2 py-1 rounded-lg transition-colors"
                                >
                                  <Plus className="w-4 h-4" /> Yeni Şablon
                                </button>
                             </div>
                             <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-left">
                                {[
                                  { title: 'Aşı Hatırlatması', desc: 'Yaklaşan aşı randevuları için 1 gün önce otomatik mesaj.', icon: Zap },
                                  { title: 'Genel Randevu', desc: 'Sisteme düşen yeni randevular için anlık onay kodu.', icon: Calendar },
                                  { title: 'Kampanya Duyuru', desc: 'Mamalarda %15 indirim gibi toplu bildirimler.', icon: Sparkles }
                                ].map((s, i) => (
                                  <div key={i} className="p-6 bg-slate-50 rounded-2xl border border-slate-100 group cursor-pointer hover:border-emerald-200 transition-all hover:bg-white hover:shadow-md">
                                     <s.icon className="w-6 h-6 text-emerald-500 mb-4" />
                                     <h5 className="font-bold text-slate-900 text-sm mb-1">{s.title}</h5>
                                     <p className="text-[10px] text-slate-500 leading-relaxed">{s.desc}</p>
                                  </div>
                                ))}
                             </div>
                          </div>

                          <div className="bg-white rounded-3xl border border-slate-100 p-8 shadow-sm">
                             <div className="flex items-center justify-between mb-6">
                               <h4 className="text-xs font-black text-slate-900 uppercase tracking-widest">Son WhatsApp Bildirimleri</h4>
                               <button 
                                 onClick={() => showNotice('WhatsApp Business bağlantısı yapılandırıldığında buradan mesaj gönderebilirsiniz.')}
                                 className="px-3 py-1 bg-emerald-50 text-emerald-600 text-[10px] font-black rounded-lg uppercase hover:bg-emerald-100 transition-colors"
                               >
                                 Manuel Mesaj Gönder
                               </button>
                             </div>
                             <div className="space-y-3 text-left">
                                {[
                                  { to: 'Ayşe Yılmaz', type: 'Aşı Hatırlatma', status: 'sent', time: '12:45' },
                                  { to: 'Canberk Öz', type: 'Randevu Onay', status: 'read', time: '11:20' },
                                  { to: 'Merve Aras', type: 'Fatura Bilgi', status: 'sent', time: 'Dün' }
                                ].map((msg, i) => (
                                  <div key={i} className="flex items-center justify-between p-4 bg-slate-50/50 rounded-xl border border-slate-50">
                                     <div className="flex items-center gap-3">
                                        <div className="w-8 h-8 rounded-full bg-emerald-100 text-emerald-600 flex items-center justify-center text-[10px] font-black">{msg.to[0]}</div>
                                        <div>
                                           <p className="text-xs font-bold text-slate-900">{msg.to}</p>
                                           <p className="text-[9px] text-slate-400 uppercase font-bold">{msg.type}</p>
                                        </div>
                                     </div>
                                     <div className="flex items-center gap-4">
                                        <span className="text-[9px] text-slate-400 font-bold">{msg.time}</span>
                                        <div className={`px-2 py-0.5 rounded text-[8px] font-black uppercase ${msg.status === 'read' ? 'bg-indigo-50 text-indigo-600' : 'bg-slate-100 text-slate-500'}`}>{msg.status === 'read' ? 'OKUNDU' : 'GÖNDERİLDİ'}</div>
                                     </div>
                                  </div>
                                ))}
                             </div>
                          </div>
                       </div>
                       
                       <div className="bg-emerald-600 rounded-[32px] p-8 text-white flex flex-col justify-between h-fit lg:sticky lg:top-0">
                          <Share2 className="w-10 h-10 text-white/30 mb-8" />
                          <div>
                             <h4 className="text-xl font-display font-black mb-2 uppercase">Business API Bağlı</h4>
                             <p className="text-sm text-emerald-100 mb-6 font-medium">Twilio Gateway üzerinden global çıkış yapılıyor. Bakiyeniz: <span className="font-black text-white">$42.50</span></p>
                          </div>
                          <button className="w-full py-4 bg-white text-emerald-600 rounded-2xl text-[10px] font-black uppercase tracking-widest shadow-xl shadow-emerald-900/20 active:scale-95 transition-transform">TOP-UP YAP</button>
                       </div>
                    </div>
                  </div>
                )}

                {activeModule === 'accounting' && (
                  <div className="p-8 space-y-6">
                    <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
                       {[
                         { label: 'Günlük Ciro', val: `₺${transactions.filter(t => t.type === 'income' && t.createdAt?.toDate?.()?.toDateString() === new Date().toDateString()).reduce((sum, t) => sum + Number(t.amount || 0), 0).toLocaleString('tr-TR')}`, textClass: 'text-emerald-600' },
                         { label: 'Aylık Ciro', val: `₺${transactions.filter(t => t.type === 'income' && t.createdAt?.toDate?.()?.getMonth() === new Date().getMonth()).reduce((sum, t) => sum + Number(t.amount || 0), 0).toLocaleString('tr-TR')}`, textClass: 'text-indigo-600' },
                         { label: 'Bekleyen Ödeme', val: `₺${transactions.filter(t => t.status === 'pending').reduce((sum, t) => sum + Number(t.amount || 0), 0).toLocaleString('tr-TR')}`, textClass: 'text-rose-600' },
                         { label: 'Giderler', val: `₺${transactions.filter(t => t.type === 'expense').reduce((sum, t) => sum + Number(t.amount || 0), 0).toLocaleString('tr-TR')}`, textClass: 'text-slate-600' }
                       ].map((s, i) => (
                         <div key={i} className="bg-white p-6 rounded-[28px] border border-slate-100 shadow-sm text-left">
                            <p className="text-[9px] font-black text-slate-400 uppercase tracking-widest mb-1">{s.label}</p>
                            <h4 className={`text-xl font-display font-black ${s.textClass} tracking-tight`}>{s.val}</h4>
                         </div>
                       ))}
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6 text-left">
                       <div className="bg-white rounded-3xl border border-slate-100 p-8 shadow-sm">
                          <div className="flex items-center justify-between mb-8">
                             <h4 className="text-xs font-black text-slate-900 uppercase tracking-widest">Son İşlemler & E-Arşiv</h4>
                             <div className="flex gap-2">
                               <button 
                                 onClick={() => {
                                   const rows = [
                                     ['Tarih', 'Tür', 'Açıklama', 'Müşteri', 'Tutar (TRY)', 'Durum'],
                                     ...transactions.map(t => [
                                       t.createdAt?.toDate?.()?.toLocaleString('tr-TR') || '-',
                                       t.type === 'income' ? 'Gelir' : 'Gider',
                                       String(t.description || t.desc || '').replace(/"/g, '""'),
                                       String(t.client || '').replace(/"/g, '""'),
                                       String(t.amount ?? 0),
                                       t.status || 'completed'
                                     ])
                                   ];
                                   const csv = '\uFEFF' + rows.map(r => r.map(v => `"${v}"`).join(',')).join('\n');
                                   const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
                                   const url = URL.createObjectURL(blob);
                                   const a = document.createElement('a');
                                   a.href = url;
                                   a.download = `hesap-dokumu-${new Date().toISOString().slice(0, 10)}.csv`;
                                   a.click();
                                   URL.revokeObjectURL(url);
                                   showNotice('Hesap dökümü CSV olarak indirildi.');
                                 }}
                                 className="px-3 py-2 bg-slate-50 border border-slate-100 rounded-xl text-[10px] font-black uppercase tracking-widest hover:bg-slate-100"
                               >
                                 Dışa Aktar
                               </button>
                               <button className="px-4 py-2 bg-slate-900 text-white rounded-xl text-[10px] font-black uppercase tracking-widest flex items-center gap-2" onClick={() => setShowAddTransactionModal(true)}><Plus className="w-3.5 h-3.5" /> İşlem Ekle</button>
                             </div>
                          </div>
                          <div className="space-y-4">
                             {transactions.length > 0 ? transactions.map((item, i) => (
                               <div key={item.id} className="p-4 bg-slate-50/50 rounded-2xl border border-slate-50 group hover:border-amber-100 transition-all flex items-center justify-between">
                                  <div className="flex items-center gap-4">
                                     <div className={`w-10 h-10 rounded-xl flex items-center justify-center font-black ${item.type === 'income' ? 'bg-emerald-50 text-emerald-600' : 'bg-rose-50 text-rose-600'}`}>
                                        {item.type === 'income' ? <TrendingUp className="w-5 h-5" /> : <TrendingUp className="w-5 h-5 rotate-180" />}
                                     </div>
                                     <div>
                                        <p className="text-sm font-bold text-slate-900">{item.description || item.desc}</p>
                                        <p className="text-[10px] font-bold text-slate-400 uppercase">{item.client || 'Bilinmiyor'}</p>
                                     </div>
                                  </div>
                                  <div className="text-right">
                                     <p className={`text-sm font-black ${item.type === 'income' ? 'text-emerald-600' : 'text-slate-900'}`}>{item.type === 'income' ? '+' : '-'}{item.amount} ₺</p>
                                     {item.status === 'pending' ? (
                                       <button className="text-[8px] font-black text-amber-600 uppercase tracking-widest animate-pulse">Onay Bekliyor</button>
                                     ) : (
                                       <span className="text-[8px] font-black text-slate-300 uppercase tracking-widest">İŞLEM NO: {item.id.slice(0, 8)}</span>
                                     )}
                                  </div>
                               </div>
                             )) : (
                               <div className="p-12 text-center text-slate-400 text-xs font-bold uppercase tracking-widest">Henüz finansal işlem yok</div>
                             )}
                          </div>
                       </div>

                       <div className="bg-slate-900 rounded-[40px] p-10 text-white relative overflow-hidden flex flex-col justify-between">
                          <div className="absolute top-0 right-0 w-64 h-64 bg-amber-500/10 rounded-full -mr-32 -mt-32" />
                          <div>
                             <div className="flex items-center gap-3 mb-8">
                                <div className="p-3 bg-white/10 rounded-2xl">
                                   <ShieldCheck className="w-6 h-6 text-amber-400" />
                                </div>
                                <h3 className="text-2xl font-display font-black uppercase">GİB E-ARŞİV</h3>
                             </div>
                             <p className="text-slate-400 text-sm mb-8 leading-relaxed">Vera Klinik, Gelir İdaresi Başkanlığı (GİB) sistemleri ile tam entegre çalışır. Muayene bittiğinde tek tıkla e-Arşiv faturanızı oluşturup hastaya WhatsApp üzerinden iletebilirsiniz.</p>
                             
                             <div className="space-y-4">
                                <div className="flex items-center justify-between text-xs font-bold text-slate-300 border-b border-white/5 pb-4">
                                   <span>Portal Durumu</span>
                                   <span className="text-emerald-400 flex items-center gap-1.5"><Circle className="w-2 h-2 fill-emerald-400" /> ONLINE</span>
                                </div>
                                <div className="flex items-center justify-between text-xs font-bold text-slate-300 border-b border-white/5 pb-4">
                                   <span>Bu Ay Kesilen</span>
                                   <span>142 Adet</span>
                                </div>
                             </div>
                          </div>
                          <button className="mt-12 w-full py-4 bg-amber-500 text-white rounded-2xl font-black text-[10px] uppercase tracking-[0.2em] shadow-xl shadow-amber-900/40 hover:bg-amber-400 active:scale-95 transition-all">FATURA PORTALINA GİT</button>
                       </div>
                    </div>
                  </div>
                )}
                {activeModule === 'team' && (
                  <div className="p-8 space-y-6">
                    <div className="flex items-center justify-between">
                       <h3 className="text-xs font-black text-slate-900 uppercase tracking-widest">Klinik Personeli</h3>
                       <button 
                         onClick={() => setShowAddStaffModal(true)}
                         className="px-4 py-2 bg-indigo-600 text-white rounded-xl text-[10px] font-black uppercase tracking-widest flex items-center gap-2"
                       >
                         <Plus className="w-3.5 h-3.5" /> Personel Ekle
                       </button>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 text-left">
                       {staff.length > 0 ? staff.map((member) => (
                         <div key={member.id} className="bg-white rounded-3xl border border-slate-100 p-6 shadow-sm group hover:border-indigo-100 transition-all">
                            <div className="flex items-center gap-4 mb-6">
                               <div className="w-12 h-12 bg-slate-50 rounded-2xl flex items-center justify-center font-black text-slate-400 group-hover:bg-indigo-50 group-hover:text-indigo-600 transition-all">
                                  {member.name[0]}
                               </div>
                               <div>
                                  <h4 className="text-sm font-bold text-slate-900">{member.name}</h4>
                                  <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">{member.role}</p>
                               </div>
                            </div>
                            <div className="flex items-center justify-between pt-4 border-t border-slate-50">
                               <div className={`px-2 py-1 rounded text-[8px] font-black uppercase ${member.status === 'Nöbetçi' ? 'bg-rose-50 text-rose-600' : 'bg-emerald-50 text-emerald-600'}`}>
                                  {member.status || 'Aktif'}
                               </div>
                               <span className="text-[10px] font-bold text-slate-400">{member.patients || 0} Aktif Hasta</span>
                            </div>
                         </div>
                       )) : (
                         <div className="col-span-3 p-12 text-center text-slate-400 text-xs font-bold uppercase tracking-widest">Henüz ekip üyesi eklenmedi</div>
                       )}
                    </div>

                    <div className="bg-white rounded-[40px] border border-slate-100 p-8 shadow-sm">
                       <div className="flex items-center justify-between mb-8">
                          <h4 className="text-xs font-black text-slate-900 uppercase tracking-widest">Nöbet Çizelgesi & Şube Yönetimi</h4>
                          <div className="flex gap-2">
                             <button className="px-3 py-1.5 bg-slate-900 text-white rounded-lg text-[10px] font-black uppercase">Genel Merkez</button>
                          </div>
                       </div>
                       
                       <div className="space-y-4">
                          {['Pazartesi', 'Salı', 'Çarşamba', 'Perşembe', 'Cuma'].map((day, i) => {
                             const dayStaff = staff.length > 0 ? staff[i % staff.length] : null;
                             const nextStaff = staff.length > 1 ? staff[(i + 1) % staff.length] : null;

                             return (
                              <div key={i} className="flex items-center p-4 bg-slate-50/50 rounded-2xl border border-slate-50 hover:bg-slate-50 transition-colors">
                                 <div className="w-24 text-[10px] font-black text-slate-400 uppercase tracking-widest">{day}</div>
                                 <div className="flex-1 flex flex-wrap gap-2">
                                    <div className="px-3 py-1 bg-white border border-slate-100 rounded-lg text-[10px] font-bold text-slate-600">
                                      09:00 - 18:00 {dayStaff ? dayStaff.name : 'Vera AI Doctor'}
                                    </div>
                                    {nextStaff && (
                                      <div className="px-3 py-1 bg-white border border-slate-100 rounded-lg text-[10px] font-bold text-slate-600">
                                        18:00 - 09:00 {nextStaff.name} (Nöbet)
                                      </div>
                                    )}
                                 </div>
                              </div>
                             );
                          })}
                       </div>
                    </div>
                 </div>
                )}
                {activeModule === 'reports' && (
                  <div className="p-8 space-y-6">
                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
                      <div className="bg-white p-6 rounded-3xl border border-slate-100 shadow-sm flex flex-col justify-between">
                        <div>
                          <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest mb-1">Tekrar Gelen Hasta</p>
                          <h4 className="text-2xl font-display font-black text-slate-900 tracking-tight">%74</h4>
                        </div>
                        <div className="flex items-center gap-1.5 mt-4 text-emerald-600 text-[10px] font-bold bg-emerald-50 px-2 py-1 rounded-lg w-fit">
                          <TrendingUp className="w-3 h-3" /> +%5 Büyüme
                        </div>
                      </div>

                      <div className="bg-white p-6 rounded-3xl border border-slate-100 shadow-sm flex flex-col justify-between">
                        <div>
                          <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest mb-1">Aşı Uyum Oranı</p>
                          <h4 className="text-2xl font-display font-black text-rose-600 tracking-tight">%88</h4>
                        </div>
                        <div className="flex items-center gap-1.5 mt-4 text-rose-500 text-[10px] font-bold bg-rose-50 px-2 py-1 rounded-lg w-fit">
                          <AlertCircle className="w-3 h-3" /> 12 Pet Gecikmiş
                        </div>
                      </div>

                      <div className="bg-slate-900 p-6 rounded-3xl border border-slate-800 shadow-xl flex flex-col justify-between">
                        <div>
                           <p className="text-[10px] font-bold text-slate-500 uppercase tracking-widest mb-1">Stok Devir Hızı</p>
                           <h4 className="text-2xl font-display font-black text-white">4.2x</h4>
                        </div>
                        <div className="flex items-center gap-1.5 mt-4 text-amber-400 text-[10px] font-bold">
                          <CheckCircle2 className="w-3 h-3" /> Optimal Aralık
                        </div>
                      </div>

                      <div className="bg-white p-6 rounded-3xl border border-slate-100 shadow-sm flex flex-col justify-between">
                        <div>
                          <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest mb-1">GİB E-Fatura Durumu</p>
                          <h4 className="text-xl font-display font-black text-indigo-600">AKTİF & ONLINE</h4>
                        </div>
                        <div className="flex items-center gap-1.5 mt-2 text-emerald-600 text-[10px] font-bold">
                          <ShieldCheck className="w-4 h-4" /> Senkronizasyon Tam
                        </div>
                      </div>
                    </div>

                    <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                      <div className="bg-white p-6 rounded-3xl border border-slate-100 shadow-sm">
                        <h3 className="text-xs font-bold text-slate-900 mb-6 uppercase tracking-tight flex items-center gap-2">
                          <BarChart3 className="w-4 h-4 text-amber-500" /> Haftalık Konsültasyon Yoğunluğu
                        </h3>
                        <div className="h-[250px] w-full">
                          {recentConsultations.length > 0 ? (
                            <ResponsiveContainer width="100%" height="100%">
                              <AreaChart data={weeklyData}>
                                <defs>
                                  <linearGradient id="colorPatients" x1="0" y1="0" x2="0" y2="1">
                                    <stop offset="5%" stopColor="#f59e0b" stopOpacity={0.1}/>
                                    <stop offset="95%" stopColor="#f59e0b" stopOpacity={0}/>
                                  </linearGradient>
                                </defs>
                                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
                                <XAxis dataKey="name" axisLine={false} tickLine={false} tick={{fontSize: 10, fontWeight: 700, fill: '#94a3b8'}} dy={10} />
                                <YAxis axisLine={false} tickLine={false} tick={{fontSize: 10, fontWeight: 700, fill: '#94a3b8'}} />
                                <RechartsTooltip 
                                  contentStyle={{ borderRadius: '16px', border: 'none', boxShadow: '0 10px 15px -3px rgb(0 0 0 / 0.1)', padding: '12px' }}
                                  itemStyle={{ fontSize: '10px', fontWeight: 900, textTransform: 'uppercase' }}
                                />
                                <Area type="monotone" dataKey="patients" stroke="#f59e0b" strokeWidth={3} fillOpacity={1} fill="url(#colorPatients)" />
                              </AreaChart>
                            </ResponsiveContainer>
                          ) : (
                            <div className="h-full flex flex-col items-center justify-center text-slate-300">
                               <BarChart3 className="w-12 h-12 mb-2 opacity-20" />
                               <p className="text-[10px] font-bold uppercase tracking-widest">Henüz vaka verisi bulunmuyor</p>
                            </div>
                          )}
                        </div>
                      </div>

                      <div className="bg-white p-6 rounded-3xl border border-slate-100 shadow-sm">
                        <h3 className="text-xs font-bold text-slate-900 mb-6 uppercase tracking-tight flex items-center gap-2">
                           <AlertCircle className="w-4 h-4 text-rose-500" /> Vaka Aciliyet Dağılımı
                        </h3>
                        <div className="h-[250px] w-full flex items-center justify-center">
                          {recentConsultations.length > 0 ? (
                            <>
                              <PieChart width={300} height={250}>
                                <Pie
                                  data={[
                                    { name: 'Acil', value: recentConsultations.filter(r => r.urgency === 'KIRMIZI' || r.urgency === 'TURUNCU').length || 0 },
                                    { name: 'Normal', value: recentConsultations.filter(r => r.urgency === 'YEŞİL').length || 0 },
                                    { name: 'Diğer', value: recentConsultations.filter(r => !r.urgency).length || 0 },
                                  ]}
                                  innerRadius={60}
                                  outerRadius={80}
                                  paddingAngle={5}
                                  dataKey="value"
                                >
                                  <Cell fill="#ef4444" />
                                  <Cell fill="#10b981" />
                                  <Cell fill="#94a3b8" />
                                </Pie>
                                <RechartsTooltip />
                              </PieChart>
                              <div className="flex flex-col gap-2 ml-4 text-[10px] font-bold text-slate-500">
                                 <div className="flex items-center gap-2"><div className="w-2 h-2 rounded-full bg-rose-500"/> ACİL</div>
                                 <div className="flex items-center gap-2"><div className="w-2 h-2 rounded-full bg-emerald-500"/> NORMAL</div>
                                 <div className="flex items-center gap-2"><div className="w-2 h-2 rounded-full bg-slate-300"/> DİĞER</div>
                              </div>
                            </>
                          ) : (
                            <div className="h-full flex flex-col items-center justify-center text-slate-300">
                               <div className="w-24 h-24 rounded-full border-4 border-slate-50 border-t-slate-200 flex items-center justify-center">
                                  <AlertCircle className="w-8 h-8 opacity-20" />
                               </div>
                               <p className="text-[10px] font-bold uppercase tracking-widest mt-4">Veri bekliyor</p>
                            </div>
                          )}
                        </div>
                      </div>
                    </div>
                  </div>
                )}

                {activeModule === 'patients' && (() => {
                  const q = patientSearch.trim().toLowerCase();
                  const filteredPatients = q
                    ? patients.filter((p) =>
                        String(p.name || '').toLowerCase().includes(q) ||
                        String(p.owner || '').toLowerCase().includes(q) ||
                        String(p.type || '').toLowerCase().includes(q) ||
                        String(p.breed || '').toLowerCase().includes(q)
                      )
                    : patients;
                  return (
                  <div className="overflow-x-auto bg-white min-h-full">
                    <div className="p-8 border-b border-slate-50 flex items-center justify-between">
                       <h3 className="text-sm font-black text-slate-900 uppercase tracking-widest">Kayıtlı Hastalar</h3>
                       <div className="relative">
                          <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
                          <input
                            type="text"
                            value={patientSearch}
                            onChange={(e) => setPatientSearch(e.target.value)}
                            placeholder="İsimle ara..."
                            className="pl-9 pr-4 py-2 bg-slate-50 border-none rounded-xl text-xs focus:ring-2 focus:ring-indigo-500 w-48"
                          />
                       </div>
                    </div>
                    {filteredPatients.length > 0 ? (
                      <table className="w-full text-left">
                        <thead>
                          <tr className="bg-slate-50/50">
                            <th className="px-8 py-4 text-[10px] font-bold text-slate-400 uppercase tracking-widest">Hasta</th>
                            <th className="px-8 py-4 text-[10px] font-bold text-slate-400 uppercase tracking-widest">Tür/Irk</th>
                            <th className="px-8 py-4 text-[10px] font-bold text-slate-400 uppercase tracking-widest">Sahibi</th>
                            <th className="px-8 py-4 text-[10px] font-bold text-slate-400 uppercase tracking-widest text-center">Mobil Uygulama</th>
                            <th className="px-8 py-4 text-[10px] font-bold text-slate-400 uppercase tracking-widest text-right">Aksiyon</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100">
                          {filteredPatients.map((p) => (
                            <tr key={p.id} className="hover:bg-slate-50/50 transition-colors group">
                              <td className="px-8 py-4">
                                <div className="text-sm font-bold text-slate-900">{p.name}</div>
                              </td>
                              <td className="px-8 py-4">
                                <div className="text-xs font-bold text-slate-600">{p.type}</div>
                                <div className="text-[10px] text-slate-400">{p.breed}</div>
                              </td>
                              <td className="px-8 py-4 text-xs font-medium text-slate-600">{p.owner}</td>
                              <td className="px-8 py-4">
                                 <div className="flex justify-center">
                                    {Boolean(p.petOwnerId) ? (
                                       <div className="flex items-center gap-1.5 px-3 py-1 bg-emerald-50 text-emerald-600 rounded-lg text-[10px] font-black uppercase tracking-widest border border-emerald-100">
                                          <Smartphone className="w-3 h-3" /> Bağlı
                                       </div>
                                    ) : (
                                       <span className="px-3 py-1 bg-slate-50 text-slate-400 rounded-lg text-[10px] font-black uppercase tracking-widest border border-slate-100">
                                          Manuel Kayıt
                                       </span>
                                    )}
                                 </div>
                              </td>
                              <td className="px-8 py-4 text-right">
                                <button onClick={() => setSelectedPatient({id: p.id, name: p.name})} className="p-2 bg-indigo-50 text-indigo-600 rounded-xl opacity-0 group-hover:opacity-100 transition-opacity">
                                  <ChevronRight className="w-4 h-4" />
                                </button>
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    ) : (
                      <div className="py-32 text-center">
                        <Users className="w-16 h-16 text-slate-100 mx-auto mb-4" />
                        <p className="text-slate-400 font-bold uppercase tracking-widest text-xs">
                          {patients.length > 0 ? 'Aramanızla eşleşen hasta bulunamadı' : 'Henüz kayıtlı hasta bulunmuyor'}
                        </p>
                        {patients.length === 0 && (
                          <button 
                            onClick={() => setShowNewRecordModal(true)}
                            className="mt-6 px-6 py-3 bg-indigo-600 text-white rounded-2xl text-xs font-bold uppercase tracking-widest shadow-xl shadow-indigo-100 hover:bg-indigo-700 transition-all"
                          >
                            İlk Kaydı Oluştur
                          </button>
                        )}
                      </div>
                    )}
                  </div>
                  );
                })()}

                {activeModule === 'triage' && (
                  <div className="space-y-4 p-8">
                    {triageRequests.length > 0 ? triageRequests.map((t) => (
                      <div key={t.id} className="flex items-center justify-between p-8 bg-white rounded-[32px] border border-slate-100 shadow-sm">
                        <div className="flex gap-6">
                          <div className={`p-4 rounded-2xl ${
                            t.urgency === 'KIRMIZI' ? 'bg-rose-100 text-rose-600 shadow-lg shadow-rose-100' : 
                            t.urgency === 'TURUNCU' ? 'bg-orange-100 text-orange-600 shadow-lg shadow-orange-100' : 'bg-emerald-100 text-emerald-600 shadow-lg shadow-emerald-100'
                          }`}>
                            <AlertCircle className="w-6 h-6" />
                          </div>
                          <div>
                            <div className="flex items-center gap-3 mb-1">
                              <span className="text-xl font-display font-black text-slate-900 leading-none">{t.petName}</span>
                              <span className="text-[10px] bg-slate-100 px-2.5 py-1 rounded-full text-slate-500 font-black uppercase tracking-widest">{t.petType}</span>
                            </div>
                            <p className="text-sm text-slate-500 font-medium">{t.issue}</p>
                          </div>
                        </div>
                        <div className="flex flex-col items-end gap-3">
                          <span className="px-3 py-1 bg-slate-50 rounded-lg text-[10px] font-black text-slate-300 uppercase tracking-widest">{t.time}</span>
                          <button 
                            onClick={() => setSelectedPatient({id: t.petId || t.id, name: t.petName})}
                            className="px-4 py-2 bg-indigo-600 text-white rounded-xl text-xs font-black uppercase tracking-widest shadow-lg shadow-indigo-100 hover:bg-indigo-700 transition-all"
                          >
                            Detaya Git
                          </button>
                        </div>
                      </div>
                    )) : (
                       <div className="py-20 text-center">
                          <div className="w-20 h-20 bg-emerald-50 rounded-[32px] flex items-center justify-center mx-auto mb-6">
                            <CheckCircle2 className="w-10 h-10 text-emerald-500" />
                          </div>
                          <p className="text-slate-400 font-black uppercase tracking-widest text-xs">Aktif Acil Beklemede</p>
                          <p className="text-[10px] text-slate-300 font-bold mt-2 uppercase tracking-tight">Şu an müdahale bekleyen vaka bulunmuyor.</p>
                       </div>
                    )}
                  </div>
                )}

                {activeModule === 'appointments' && (
                  <div className="p-8">
                    <AppointmentManager />
                  </div>
                )}

                {activeModule === 'inventory' && (
                  <div className="p-8 h-full bg-slate-50/30 overflow-y-auto">
                    <StockManager onBack={() => setActiveModule(null)} />
                  </div>
                )}

                {activeModule === 'messages' && (
                  <div className="flex h-full min-h-[500px] bg-white">
                    <div className="w-80 border-r border-slate-100 bg-slate-50/30">
                      <div className="p-8 border-b border-slate-100">
                         <h3 className="text-xs font-black text-slate-900 uppercase tracking-widest">Sohbetler</h3>
                      </div>
                      <div className="divide-y divide-slate-100 overflow-y-auto h-[calc(90vh-170px)]">
                        {chatRooms.length > 0 ? chatRooms.map(room => (
                          <button
                            key={room.id}
                            onClick={() => setActiveChat({id: room.id, name: room.ownerName})}
                            className={`w-full p-8 text-left transition-all border-l-4 ${activeChat?.id === room.id ? 'bg-indigo-50 border-indigo-600' : 'border-transparent hover:bg-slate-50'}`}
                          >
                             <div className="text-sm font-black text-slate-900 mb-1">{room.ownerName}</div>
                             <div className="text-[10px] text-slate-400 font-bold truncate uppercase tracking-tighter">{room.lastMessage || 'Konuşma başlatıldı'}</div>
                          </button>
                        )) : (
                          <div className="p-8 text-center text-slate-300">
                             <p className="text-[10px] font-bold uppercase tracking-widest">Henüz sohbet yok</p>
                          </div>
                        )}
                      </div>
                    </div>
                    <div className="flex-1 relative bg-white">
                      {activeChat ? (
                        <div className="absolute inset-0">
                          <LiveChat 
                            chatId={activeChat.id} 
                            recipientName={activeChat.name}
                            onClose={() => setActiveChat(null)}
                          />
                        </div>
                      ) : (
                        <div className="flex-1 flex flex-col items-center justify-center p-20 text-center text-slate-300">
                           <MessageSquare className="w-16 h-16 mb-4" />
                           <p className="text-xs font-black uppercase tracking-widest">Sol panelden bir sohbet seçin</p>
                        </div>
                      )}
                    </div>
                  </div>
                )}

                {activeModule === 'profile' && (
                  <div className="p-8 max-w-2xl mx-auto space-y-8">
                    <div className="bg-white p-8 rounded-[40px] border border-slate-100 shadow-sm space-y-6">
                      <div className="flex items-center gap-4 mb-2">
                        <div className="w-14 h-14 bg-indigo-50 text-indigo-600 rounded-2xl flex items-center justify-center">
                          <Settings className="w-8 h-8" />
                        </div>
                        <div>
                          <h3 className="text-xl font-display font-black text-slate-900">Klinik Bilgileri</h3>
                          <p className="text-xs font-bold text-slate-400 uppercase tracking-widest">Genel Ayarlar</p>
                        </div>
                      </div>

                      <form onSubmit={handleUpdateProfile} className="space-y-4">
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                           <div className="space-y-2">
                             <label className="text-[10px] font-bold text-slate-400 uppercase tracking-widest ml-1">Klinik Adı</label>
                             <input 
                               type="text" 
                               className="w-full px-4 py-3 bg-slate-50 border border-slate-200 rounded-xl focus:ring-2 focus:ring-indigo-500/20 outline-none font-medium text-sm"
                               value={clinicInfo.clinicName}
                               onChange={e => setClinicInfo({...clinicInfo, clinicName: e.target.value})}
                             />
                           </div>
                           <div className="space-y-2">
                             <label className="text-[10px] font-bold text-slate-400 uppercase tracking-widest ml-1">Telefon</label>
                             <input 
                               type="text" 
                               className="w-full px-4 py-3 bg-slate-50 border border-slate-200 rounded-xl focus:ring-2 focus:ring-indigo-500/20 outline-none font-medium text-sm"
                               value={clinicInfo.clinicPhone}
                               onChange={e => setClinicInfo({...clinicInfo, clinicPhone: e.target.value})}
                             />
                           </div>
                        </div>

                        <div className="space-y-2">
                          <label className="text-[10px] font-bold text-slate-400 uppercase tracking-widest ml-1">Adres</label>
                          <input 
                            type="text" 
                            className="w-full px-4 py-3 bg-slate-50 border border-slate-200 rounded-xl focus:ring-2 focus:ring-indigo-500/20 outline-none font-medium text-sm"
                            value={clinicInfo.clinicAddress}
                            onChange={e => setClinicInfo({...clinicInfo, clinicAddress: e.target.value})}
                          />
                        </div>

                        <div className="space-y-2">
                          <label className="text-[10px] font-bold text-slate-400 uppercase tracking-widest ml-1">Çalışma Saatleri</label>
                          <input 
                            type="text" 
                            className="w-full px-4 py-3 bg-slate-50 border border-slate-200 rounded-xl focus:ring-2 focus:ring-indigo-500/20 outline-none font-medium text-sm"
                            value={clinicInfo.workingHours}
                            onChange={e => setClinicInfo({...clinicInfo, workingHours: e.target.value})}
                          />
                        </div>

                        <div className="space-y-2">
                          <label className="text-[10px] font-bold text-slate-400 uppercase tracking-widest ml-1">Uzmanlık Alanları</label>
                          <textarea 
                            rows={3}
                            className="w-full px-4 py-3 bg-slate-50 border border-slate-200 rounded-xl focus:ring-2 focus:ring-indigo-500/20 outline-none font-medium text-sm"
                            value={clinicInfo.specializations}
                            onChange={e => setClinicInfo({...clinicInfo, specializations: e.target.value})}
                          />
                        </div>

                        <button 
                          type="submit" 
                          disabled={saving}
                          className="w-full py-4 bg-slate-900 text-white rounded-2xl font-bold flex items-center justify-center gap-2 hover:bg-slate-800 transition-all shadow-xl shadow-slate-200"
                        >
                          {saving ? <Loader2 className="w-5 h-5 animate-spin" /> : <Save className="w-5 h-5" />}
                          Bilgileri Güncelle
                        </button>
                      </form>
                    </div>
                  </div>
                )}
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      <div className="mt-12 space-y-12">
        {/* Diagnostic Support Modal / Expanded View (Mocked) */}
      <div className="bg-slate-900 text-white p-10 rounded-[48px] relative overflow-hidden group shadow-2xl shadow-indigo-100">
         <Activity className="absolute right-0 bottom-0 w-80 h-80 -mb-20 -mr-20 text-white/5 opacity-20 pointer-events-none" />
         <div className="relative z-10 grid grid-cols-1 lg:grid-cols-2 gap-12 items-center">
            <div className="space-y-6">
               <div className="inline-flex items-center gap-2 px-4 py-2 bg-emerald-500/10 border border-emerald-500/20 rounded-2xl">
                  <div className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
                  <span className="text-[10px] font-bold text-emerald-400 uppercase tracking-widest">Gelişmiş Tanı Desteği</span>
               </div>
               <h2 className="text-4xl font-display font-black leading-tight text-white">
                 Vaka Analizini <span className="text-indigo-400">Yapay Zeka</span> İle Güçlendirin.
               </h2>
               <p className="text-slate-400 text-lg font-medium leading-relaxed">
                 Kan tahlili sonuçlarını, röntgen raporlarını veya semptom listelerini yükleyerek saniyeler içinde olası tanıları ve bilimsel literatürü tarayın. 
               </p>
               <div className="flex flex-wrap gap-4 pt-4">
                  <button onClick={onOpenAI} className="px-8 py-3.5 bg-indigo-500 text-white rounded-2xl font-bold text-sm hover:bg-indigo-400 transition-all shadow-lg shadow-indigo-500/20 flex items-center gap-3">
                    <Activity className="w-5 h-5" /> Analizi Başlat
                  </button>
                  <button onClick={onOpenAI} className="px-8 py-3.5 bg-white/10 text-white border border-white/10 rounded-2xl font-bold text-sm hover:bg-white/20 transition-all flex items-center gap-3">
                    <FileText className="w-5 h-5" /> Demo Vaka Yükle
                  </button>
               </div>
            </div>
            <div className="grid grid-cols-2 gap-4">
               {[
                 { label: 'Analiz Başarısı', value: '%98.2', icon: Activity, color: 'text-emerald-400' },
                 { label: 'Taranan Yayın', value: '450K+', icon: Search, color: 'text-sky-400' },
                 { label: 'Hızlı Epikriz', value: '60sn', icon: FileText, color: 'text-indigo-400' },
                 { label: 'Vaka Birliği', icon: Users, value: 'Aktif', color: 'text-amber-400' },
               ].map((item, i) => (
                 <div key={i} className="bg-white/5 border border-white/10 p-6 rounded-[32px] backdrop-blur-md">
                    <item.icon className={`w-6 h-6 ${item.color} mb-3`} />
                    <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">{item.label}</p>
                    <p className="text-2xl font-display font-black text-white mt-1">{item.value}</p>
                 </div>
               ))}
            </div>
         </div>
      </div>

      {/* Universal Modal Layer for Sub-Tasks */}
      <AnimatePresence>
        {showAddStaffModal && (
          <div className="fixed inset-0 z-[150] flex items-center justify-center p-6 bg-slate-900/60 backdrop-blur-md">
            <motion.div 
              initial={{ opacity: 0, scale: 0.9 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.9 }}
              className="w-full max-w-lg bg-white rounded-[40px] shadow-2xl overflow-hidden"
            >
              <form onSubmit={handleAddStaff}>
                <div className="px-8 py-6 bg-indigo-600 text-white flex items-center justify-between">
                  <h3 className="text-xl font-display font-black">Yeni Personel Ekle</h3>
                  <button type="button" onClick={() => setShowAddStaffModal(false)} className="p-2 hover:bg-white/10 rounded-xl transition-colors">
                    <X className="w-5 h-5" />
                  </button>
                </div>
                <div className="p-8 space-y-4">
                  <div>
                    <label className="text-[10px] font-bold text-slate-400 uppercase tracking-widest block mb-2">Personel Adı Soyadı</label>
                    <input 
                      required
                      type="text" 
                      className="w-full px-4 py-3 bg-slate-50 border border-slate-200 rounded-xl outline-none font-medium text-sm"
                      value={newStaff.name}
                      onChange={e => setNewStaff({...newStaff, name: e.target.value})}
                    />
                  </div>
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <label className="text-[10px] font-bold text-slate-400 uppercase tracking-widest block mb-2">Rol</label>
                      <select 
                        className="w-full px-4 py-3 bg-slate-50 border border-slate-200 rounded-xl outline-none font-medium text-sm"
                        value={newStaff.role}
                        onChange={e => setNewStaff({...newStaff, role: e.target.value})}
                      >
                        <option>Veteriner Hekim</option>
                        <option>Tekniker</option>
                        <option>Asistan</option>
                        <option>Resepsiyon</option>
                      </select>
                    </div>
                    <div>
                      <label className="text-[10px] font-bold text-slate-400 uppercase tracking-widest block mb-2">Durum</label>
                      <select 
                        className="w-full px-4 py-3 bg-slate-50 border border-slate-200 rounded-xl outline-none font-medium text-sm"
                        value={newStaff.status}
                        onChange={e => setNewStaff({...newStaff, status: e.target.value})}
                      >
                        <option>Aktif</option>
                        <option>Nöbetçi</option>
                        <option>İzinli</option>
                      </select>
                    </div>
                  </div>
                </div>
                <div className="p-8 pt-0">
                  <button 
                    disabled={saving}
                    type="submit"
                    className="w-full py-4 bg-indigo-600 text-white rounded-2xl font-bold flex items-center justify-center gap-2 hover:bg-indigo-700 transition-all shadow-xl shadow-indigo-100"
                  >
                    {saving ? <Loader2 className="w-5 h-5 animate-spin" /> : <Save className="w-5 h-5" />}
                    Personeli Kaydet
                  </button>
                </div>
              </form>
            </motion.div>
          </div>
        )}

        {showAddTransactionModal && (
          <div className="fixed inset-0 z-[150] flex items-center justify-center p-6 bg-slate-900/60 backdrop-blur-md">
            <motion.div 
              initial={{ opacity: 0, scale: 0.9 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.9 }}
              className="w-full max-w-lg bg-white rounded-[40px] shadow-2xl overflow-hidden"
            >
              <form onSubmit={handleAddTransaction}>
                <div className="px-8 py-6 bg-emerald-600 text-white flex items-center justify-between">
                  <h3 className="text-xl font-display font-black">Yeni Finansal İşlem</h3>
                  <button type="button" onClick={() => setShowAddTransactionModal(false)} className="p-2 hover:bg-white/10 rounded-xl transition-colors">
                    <X className="w-5 h-5" />
                  </button>
                </div>
                <div className="p-8 space-y-4">
                  <div>
                    <label className="text-[10px] font-bold text-slate-400 uppercase tracking-widest block mb-2">Açıklama</label>
                    <input 
                      required
                      type="text" 
                      className="w-full px-4 py-3 bg-slate-50 border border-slate-200 rounded-xl outline-none font-medium text-sm"
                      value={newTransaction.description}
                      onChange={e => setNewTransaction({...newTransaction, description: e.target.value})}
                      placeholder="Müşteri ismi veya hizmet türü..."
                    />
                  </div>
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <label className="text-[10px] font-bold text-slate-400 uppercase tracking-widest block mb-2">Tutar (₺)</label>
                      <input 
                        required
                        type="number" 
                        className="w-full px-4 py-3 bg-slate-50 border border-slate-200 rounded-xl outline-none font-medium text-sm"
                        value={newTransaction.amount}
                        onChange={e => setNewTransaction({...newTransaction, amount: e.target.value})}
                      />
                    </div>
                    <div>
                      <label className="text-[10px] font-bold text-slate-400 uppercase tracking-widest block mb-2">İşlem Tipi</label>
                      <select 
                        className="w-full px-4 py-3 bg-slate-50 border border-slate-200 rounded-xl outline-none font-medium text-sm"
                        value={newTransaction.type}
                        onChange={e => setNewTransaction({...newTransaction, type: e.target.value as any})}
                      >
                        <option value="income">Gelir (+)</option>
                        <option value="expense">Gider (-)</option>
                      </select>
                    </div>
                  </div>
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <label className="text-[10px] font-bold text-slate-400 uppercase tracking-widest block mb-2">Kategori</label>
                      <select 
                        className="w-full px-4 py-3 bg-slate-50 border border-slate-200 rounded-xl outline-none font-medium text-sm"
                        value={newTransaction.category}
                        onChange={e => setNewTransaction({...newTransaction, category: e.target.value})}
                      >
                        <option>Hizmet</option>
                        <option>Ürün Satışı</option>
                        <option>Kira/Fatura</option>
                        <option>Personel</option>
                        <option>İlaç Alımı</option>
                      </select>
                    </div>
                    <div>
                      <label className="text-[10px] font-bold text-slate-400 uppercase tracking-widest block mb-2">Ödeme Yöntemi</label>
                      <select 
                        className="w-full px-4 py-3 bg-slate-50 border border-slate-200 rounded-xl outline-none font-medium text-sm"
                        value={newTransaction.method}
                        onChange={e => setNewTransaction({...newTransaction, method: e.target.value})}
                      >
                        <option>Credit Card</option>
                        <option>Cash</option>
                        <option>Bank Transfer</option>
                      </select>
                    </div>
                  </div>
                </div>
                <div className="p-8 pt-0">
                  <button 
                    disabled={saving}
                    type="submit"
                    className="w-full py-4 bg-emerald-600 text-white rounded-2xl font-bold flex items-center justify-center gap-2 hover:bg-emerald-700 transition-all shadow-xl shadow-emerald-100"
                  >
                    {saving ? <Loader2 className="w-5 h-5 animate-spin" /> : <Save className="w-5 h-5" />}
                    İşlemi Onayla
                  </button>
                </div>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
      {/* New Record Modal */}
      <AnimatePresence>
        {showNewRecordModal && (
          <div className="fixed inset-0 z-[130] flex items-center justify-center p-6 bg-slate-900/60 backdrop-blur-md">
            <motion.div 
              initial={{ opacity: 0, scale: 0.9, y: 20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.9, y: 20 }}
              className="w-full max-w-lg bg-white rounded-[40px] shadow-2xl overflow-hidden"
            >
              <form onSubmit={handleNewRecord}>
                <div className="px-8 py-6 border-b border-slate-100 flex items-center justify-between bg-indigo-600 text-white">
                  <h3 className="text-xl font-display font-black">Yeni Hasta Kaydı</h3>
                  <button type="button" onClick={() => setShowNewRecordModal(false)} className="p-2 hover:bg-white/10 rounded-xl transition-colors">
                    <X className="w-5 h-5" />
                  </button>
                </div>

                <div className="p-8 space-y-5">
                   <div className="grid grid-cols-2 gap-4">
                      <div>
                        <label className="text-[10px] font-bold text-slate-400 uppercase tracking-widest block mb-2">Pet İsmi</label>
                        <input 
                          required
                          type="text" 
                          className="w-full px-4 py-3 bg-slate-50 border border-slate-200 rounded-xl focus:ring-2 focus:ring-indigo-500/20 outline-none font-medium"
                          value={newRecord.petName}
                          onChange={e => setNewRecord({...newRecord, petName: e.target.value})}
                        />
                      </div>
                      <div>
                        <label className="text-[10px] font-bold text-slate-400 uppercase tracking-widest block mb-2">Tür</label>
                        <select 
                          className="w-full px-4 py-3 bg-slate-50 border border-slate-200 rounded-xl focus:ring-2 focus:ring-indigo-500/20 outline-none font-medium text-sm"
                          value={newRecord.petType}
                          onChange={e => setNewRecord({...newRecord, petType: e.target.value})}
                        >
                          <option>Kedi</option>
                          <option>Köpek</option>
                          <option>Kuş</option>
                          <option>Tavşan</option>
                          <option>Diğer</option>
                        </select>
                      </div>
                   </div>

                   <div>
                      <label className="text-[10px] font-bold text-slate-400 uppercase tracking-widest block mb-2">Sahibinin Adı</label>
                      <input 
                        required
                        type="text" 
                        className="w-full px-4 py-3 bg-slate-50 border border-slate-200 rounded-xl focus:ring-2 focus:ring-indigo-500/20 outline-none font-medium"
                        value={newRecord.ownerName}
                        onChange={e => setNewRecord({...newRecord, ownerName: e.target.value})}
                      />
                   </div>

                   <div>
                      <label className="text-[10px] font-bold text-slate-400 uppercase tracking-widest block mb-1">Aciliyet</label>
                      <div className="flex bg-slate-100 p-1 rounded-2xl gap-1">
                        {['YEŞİL', 'SARI', 'TURUNCU', 'KIRMIZI'].map(u => (
                          <button
                            key={u}
                            type="button"
                            onClick={() => setNewRecord({...newRecord, urgency: u as any})}
                            className={`flex-1 py-2 rounded-xl text-[9px] font-black tracking-widest transition-all ${
                              newRecord.urgency === u 
                                ? (u === 'YEŞİL' ? 'bg-emerald-500 text-white shadow-md' : u === 'SARI' ? 'bg-amber-500 text-white shadow-md' : u === 'TURUNCU' ? 'bg-orange-500 text-white shadow-md' : 'bg-rose-500 text-white shadow-md')
                                : 'text-slate-400 hover:text-slate-600'
                            }`}
                          >
                            {u}
                          </button>
                        ))}
                      </div>
                   </div>

                   <div>
                      <label className="text-[10px] font-bold text-slate-400 uppercase tracking-widest block mb-2">Şikayet / Not</label>
                      <textarea 
                        rows={3}
                        className="w-full px-4 py-3 bg-slate-50 border border-slate-200 rounded-xl focus:ring-2 focus:ring-indigo-500/20 outline-none font-medium text-sm"
                        value={newRecord.issue}
                        onChange={e => setNewRecord({...newRecord, issue: e.target.value})}
                        placeholder="Vakanın geliş nedeni..."
                      />
                   </div>
                </div>

                <div className="p-8 pt-0">
                  <button 
                    disabled={saving}
                    type="submit"
                    className="w-full py-4 bg-indigo-600 text-white rounded-2xl font-bold shadow-xl shadow-indigo-100 hover:bg-indigo-700 transition-all active:scale-95 flex items-center justify-center gap-2"
                  >
                    {saving ? <Loader2 className="w-5 h-5 animate-spin" /> : <Save className="w-5 h-5" />}
                    Kaydı Oluştur
                  </button>
                </div>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Barcode Scanner Modal */}
      <AnimatePresence>
        {showScanner && (
          <div className="fixed inset-0 z-[150] flex items-center justify-center p-6 bg-slate-900/60 backdrop-blur-md">
            <motion.div 
              initial={{ opacity: 0, scale: 0.9 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.9 }}
              className="w-full max-w-md bg-white rounded-[40px] shadow-2xl overflow-hidden"
            >
              <div className="px-8 py-6 border-b border-slate-100 flex items-center justify-between bg-slate-900 text-white">
                <h3 className="text-xl font-display font-black">Barkod Tara</h3>
                <button onClick={() => setShowScanner(false)} className="p-2 hover:bg-white/10 rounded-xl transition-colors">
                  <X className="w-5 h-5" />
                </button>
              </div>
              
              <div className="p-8 space-y-6">
                <div className="aspect-square bg-slate-100 rounded-[32px] border-2 border-dashed border-slate-200 flex flex-col items-center justify-center relative group overflow-hidden">
                   {/* Simulated Camera View */}
                   <div className="absolute inset-0 bg-slate-900 flex items-center justify-center">
                      <div className="w-64 h-32 border-2 border-white/30 rounded-xl relative">
                         <div className="absolute inset-0 flex items-center justify-center">
                            <div className="w-full h-0.5 bg-rose-500/50 animate-bounce" />
                         </div>
                      </div>
                      <Camera className="absolute w-8 h-8 text-white/20" />
                   </div>
                   <div className="absolute bottom-6 left-0 right-0 px-8">
                      <p className="text-[10px] text-white/60 text-center font-bold uppercase tracking-widest bg-black/40 backdrop-blur-md py-2 rounded-full">
                        Barkodu Çerçeve İçine Alın
                      </p>
                   </div>
                </div>

                <div className="space-y-4">
                  <div className="relative">
                    <input 
                      type="text"
                      placeholder="Barkod numarasını el ile girin..."
                      className="w-full pl-4 pr-12 py-4 bg-slate-50 border border-slate-200 rounded-2xl font-bold focus:ring-2 focus:ring-indigo-500/20 outline-none transition-all"
                      onKeyDown={(e) => {
                        if (e.key === 'Enter') {
                          handleBarcodeScan((e.target as HTMLInputElement).value);
                        }
                      }}
                    />
                    <button className="absolute right-4 top-1/2 -translate-y-1/2 text-slate-400 hover:text-indigo-600 transition-colors">
                      <ChevronRight className="w-5 h-5" />
                    </button>
                  </div>
                  
                  <div className="flex gap-3">
                    <button onClick={() => setShowScanner(false)} className="flex-1 py-4 bg-slate-100 text-slate-600 rounded-2xl font-bold hover:bg-slate-200 transition-all">İptal</button>
                    <button 
                      onClick={() => handleBarcodeScan(Math.floor(Math.random() * 9000000000000).toString())}
                      className="flex-1 py-4 bg-indigo-600 text-white rounded-2xl font-bold hover:bg-indigo-700 transition-all shadow-lg shadow-indigo-100"
                    >
                      Tarayıcıyı Başlat
                    </button>
                  </div>
                </div>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
      
      {/* Add Stock Modal */}
      <AnimatePresence>
        {showAddStockModal && (
          <div className="fixed inset-0 z-[140] flex items-center justify-center p-6 bg-slate-900/60 backdrop-blur-md">
            <motion.div 
              initial={{ opacity: 0, scale: 0.9, y: 20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.9, y: 20 }}
              className="w-full max-w-md bg-white rounded-[40px] shadow-2xl overflow-hidden"
            >
              <form onSubmit={handleAddStockItem}>
                <div className="px-8 py-6 border-b border-slate-100 flex items-center justify-between bg-emerald-600 text-white">
                  <h3 className="text-xl font-display font-black">Stok Ekle</h3>
                  <button type="button" onClick={() => setShowAddStockModal(false)} className="p-2 hover:bg-white/10 rounded-xl transition-colors">
                    <X className="w-5 h-5" />
                  </button>
                </div>
                
                <div className="p-8 space-y-5">
                  <div>
                    <label className="text-[10px] font-bold text-slate-400 uppercase tracking-widest block mb-2">Barkod</label>
                    <div className="flex gap-2">
                      <input 
                        type="text" 
                        className="flex-1 px-4 py-3 bg-slate-50 border border-slate-200 rounded-xl outline-none font-medium"
                        value={newStockItem.barcode}
                        onChange={e => setNewStockItem({...newStockItem, barcode: e.target.value})}
                        placeholder="Veya barkod numarasını yazın..."
                      />
                    </div>
                  </div>
                  <div>
                    <label className="text-[10px] font-bold text-slate-400 uppercase tracking-widest block mb-2">Ürün Adı</label>
                    <input 
                      required
                      type="text" 
                      className="w-full px-4 py-3 bg-slate-50 border border-slate-200 rounded-xl outline-none font-medium"
                      value={newStockItem.name}
                      onChange={e => setNewStockItem({...newStockItem, name: e.target.value})}
                      placeholder="Örn: Kuduz Aşısı"
                    />
                  </div>

                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <label className="text-[10px] font-bold text-slate-400 uppercase tracking-widest block mb-2">Kategori</label>
                      <select 
                        className="w-full px-4 py-3 bg-slate-50 border border-slate-200 rounded-xl outline-none font-medium text-sm"
                        value={newStockItem.category}
                        onChange={e => setNewStockItem({...newStockItem, category: e.target.value})}
                      >
                        <option>İlaç</option>
                        <option>Vaccine</option>
                        <option>Sarf Malzeme</option>
                        <option>Cerrahi</option>
                        <option>Diğer</option>
                      </select>
                    </div>
                    <div>
                      <label className="text-[10px] font-bold text-slate-400 uppercase tracking-widest block mb-2">Birim</label>
                      <input 
                        required
                        type="text" 
                        className="w-full px-4 py-3 bg-slate-50 border border-slate-200 rounded-xl outline-none font-medium"
                        value={newStockItem.unit}
                        onChange={e => setNewStockItem({...newStockItem, unit: e.target.value})}
                        placeholder="Adet, Kutu vb."
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <label className="text-[10px] font-bold text-slate-400 uppercase tracking-widest block mb-2">Mevcut Adet</label>
                      <input 
                        required
                        type="number" 
                        className="w-full px-4 py-3 bg-slate-50 border border-slate-200 rounded-xl outline-none font-medium"
                        value={newStockItem.quantity}
                        onChange={e => setNewStockItem({...newStockItem, quantity: e.target.value})}
                      />
                    </div>
                    <div>
                      <label className="text-[10px] font-bold text-slate-400 uppercase tracking-widest block mb-2">Kritik Seviye</label>
                      <input 
                        required
                        type="number" 
                        className="w-full px-4 py-3 bg-slate-50 border border-slate-200 rounded-xl outline-none font-medium"
                        value={newStockItem.minLevel}
                        onChange={e => setNewStockItem({...newStockItem, minLevel: e.target.value})}
                      />
                    </div>
                  </div>
                </div>

                <div className="p-8 pt-0">
                  <button 
                    disabled={saving}
                    type="submit"
                    className="w-full py-4 bg-emerald-600 text-white rounded-2xl font-bold shadow-xl shadow-emerald-100 hover:bg-emerald-700 transition-all flex items-center justify-center gap-2"
                  >
                    {saving ? <Loader2 className="w-5 h-5 animate-spin" /> : <Save className="w-5 h-5" />}
                    Envantere Kaydet
                  </button>
                </div>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Quick Tool Modals */}
      <AnimatePresence>
        {activeTool && (
          <div className="fixed inset-0 z-[120] flex items-center justify-center p-6 bg-slate-900/60 backdrop-blur-md">
            <motion.div 
              initial={{ opacity: 0, scale: 0.9, y: 20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.9, y: 20 }}
              className="w-full max-w-2xl bg-white rounded-[40px] shadow-2xl overflow-hidden"
            >
              <div className="px-8 py-6 border-b border-slate-100 flex items-center justify-between bg-slate-900 text-white">
                <div className="flex items-center gap-3">
                  <div className="p-2 bg-white/10 rounded-xl">
                    {activeTool === 'reçete' && <FileText className="w-5 h-5 text-rose-400" />}
                    {activeTool === 'epikriz' && <Save className="w-5 h-5 text-indigo-400" />}
                    {activeTool === 'laboratuvar' && <Activity className="w-5 h-5 text-sky-400" />}
                    {activeTool === 'asitakvimi' && <Calendar className="w-5 h-5 text-rose-400" />}
                    {activeTool === 'literatür' && <Search className="w-5 h-5 text-amber-400" />}
                    {activeTool === 'video' && <Phone className="w-5 h-5 text-emerald-400" />}
                    {activeTool === 'doz' && <Calculator className="w-5 h-5 text-indigo-400" />}
                  </div>
                  <h3 className="text-xl font-display font-black uppercase tracking-tight">
                    {activeTool === 'doz' ? 'DOZ HESAPLAYICI' : (`${activeTool.toUpperCase()} ${activeTool === 'reçete' || activeTool === 'epikriz' ? 'HAZIRLA' : 'ASİSTANI'}`)}
                  </h3>
                </div>
                <button onClick={() => setActiveTool(null)} className="p-2 hover:bg-white/10 rounded-xl transition-colors">
                  <X className="w-5 h-5" />
                </button>
              </div>

              <div className="p-8">
                {activeTool === 'doz' && (
                  <div className="space-y-6">
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                      <div>
                        <label className="text-[10px] font-bold text-slate-400 uppercase tracking-widest block mb-2">Canlı Ağırlığı (kg)</label>
                        <input 
                          type="number"
                          className="w-full px-4 py-3 bg-slate-50 border border-slate-200 rounded-xl outline-none font-bold"
                          value={doseData.weight}
                          onChange={e => setDoseData({...doseData, weight: e.target.value})}
                          placeholder="Örn: 5"
                        />
                      </div>
                      <div>
                        <label className="text-[10px] font-bold text-slate-400 uppercase tracking-widest block mb-2">Dozaj (mg/kg)</label>
                        <input 
                          type="number"
                          className="w-full px-4 py-3 bg-slate-50 border border-slate-200 rounded-xl outline-none font-bold"
                          value={doseData.dosage}
                          onChange={e => setDoseData({...doseData, dosage: e.target.value})}
                          placeholder="Örn: 22"
                        />
                      </div>
                      <div>
                        <label className="text-[10px] font-bold text-slate-400 uppercase tracking-widest block mb-2">Konsantrasyon (mg/ml)</label>
                        <input 
                          type="number"
                          className="w-full px-4 py-3 bg-slate-50 border border-slate-200 rounded-xl outline-none font-bold"
                          value={doseData.concentration}
                          onChange={e => setDoseData({...doseData, concentration: e.target.value})}
                          placeholder="Örn: 50"
                        />
                      </div>
                    </div>
                    
                    <button 
                      onClick={calculateDose}
                      className="w-full py-4 bg-indigo-600 text-white rounded-2xl font-black text-sm uppercase tracking-widest shadow-xl shadow-indigo-100 hover:bg-indigo-700 transition-all active:scale-95"
                    >
                      Hesapla
                    </button>

                    {doseData.result > 0 && (
                      <motion.div 
                        initial={{ opacity: 0, y: 10 }}
                        animate={{ opacity: 1, y: 0 }}
                        className="p-6 bg-emerald-50 border border-emerald-100 rounded-3xl"
                      >
                        <div className="text-[10px] font-bold text-emerald-600 uppercase tracking-widest mb-1">Hesaplanan Miktar</div>
                        <div className="text-3xl font-display font-black text-emerald-900">
                          {doseData.result.toFixed(2)} <span className="text-lg">ml</span>
                        </div>
                        <p className="text-[10px] text-emerald-600 font-medium italic mt-2">* Lütfen uygulamadan önce prospektüsü kontrol ediniz.</p>
                      </motion.div>
                    )}
                  </div>
                )}

                {activeTool === 'reçete' && (
                  <div className="space-y-6">
                    {!prescriptionData ? (
                      <>
                        <div className="grid grid-cols-1 gap-4">
                          <div>
                            <label className="text-[10px] font-bold text-slate-400 uppercase tracking-widest block mb-2">Vaka / Semptom Bilgisi</label>
                            <textarea 
                              rows={4}
                              placeholder="Örn: 5kg kedi, kusma ve halsizlik var. Antibiyotik ve mide koruyucu içeren bir reçete hazırla." 
                              value={toolInput} 
                              onChange={e => setToolInput(e.target.value)} 
                              className="w-full px-4 py-3 bg-slate-50 border border-slate-200 rounded-xl outline-none font-medium text-sm" 
                            />
                          </div>
                        </div>
                        <button onClick={() => handleGenerateTool('reçete')} disabled={toolGenerating || !toolInput} className="w-full py-4 bg-rose-600 text-white rounded-2xl font-bold transition-all hover:bg-rose-700 disabled:opacity-50 flex items-center justify-center gap-2">
                          {toolGenerating ? <Loader2 className="animate-spin w-5 h-5" /> : <FileText className="w-5 h-5" />}
                          AI Reçete Taslağı Oluştur
                        </button>
                      </>
                    ) : (
                      <div className="space-y-6">
                        <div className="bg-white border-2 border-slate-100 rounded-[32px] p-8 shadow-inner overflow-hidden relative">
                           {/* Prescription Header */}
                           <div className="flex justify-between items-start mb-8 border-b border-slate-100 pb-6">
                              <div>
                                 <h4 className="text-xl font-display font-black text-slate-900 mb-1">{clinicInfo.clinicName}</h4>
                                 <p className="text-[10px] text-slate-400 font-bold uppercase tracking-widest">{clinicInfo.clinicAddress}</p>
                              </div>
                              <div className="text-right">
                                 <p className="text-[10px] font-black text-rose-500 uppercase tracking-tight">Dijital Reçete</p>
                                 <p className="text-xs font-bold text-slate-900">No: #RX-{prescriptionData.rxNumber || '0000'}</p>
                              </div>
                           </div>

                           {/* Patient Info */}
                           <div className="grid grid-cols-2 gap-8 mb-8">
                              <div>
                                 <p className="text-[9px] font-bold text-slate-400 uppercase tracking-wider mb-1">Tanı / Diagnosis</p>
                                 <p className="text-sm font-bold text-slate-900">{prescriptionData.diagnosis}</p>
                              </div>
                              <div className="text-right">
                                 <p className="text-[9px] font-bold text-slate-400 uppercase tracking-wider mb-1">Tarih</p>
                                 <p className="text-sm font-bold text-slate-900">{new Date().toLocaleDateString('tr-TR')}</p>
                              </div>
                           </div>

                           {/* Medicines */}
                           <div className="space-y-4 mb-8">
                              <p className="text-[9px] font-bold text-slate-400 uppercase tracking-wider">İlaçlar / Rp.</p>
                              <div className="space-y-3">
                                 {prescriptionData.medicines?.map((med, idx) => (
                                    <div key={idx} className="p-4 bg-slate-50 rounded-2xl flex items-center justify-between border border-slate-100">
                                       <div>
                                          <p className="text-sm font-black text-slate-900">{med.name}</p>
                                          <p className="text-[10px] text-slate-500 font-medium">{med.dose} • {med.frequency}</p>
                                       </div>
                                       <span className="text-[10px] font-black text-indigo-600 bg-indigo-50 px-2 py-1 rounded-lg">{med.duration}</span>
                                    </div>
                                 ))}
                              </div>
                           </div>

                           {/* Notes */}
                           {prescriptionData.notes && (
                              <div className="mb-8">
                                 <p className="text-[9px] font-bold text-slate-400 uppercase tracking-wider mb-1">Hekim Notu</p>
                                 <p className="text-xs text-slate-600 leading-relaxed italic">{prescriptionData.notes}</p>
                              </div>
                           )}

                           {/* Footer Signature */}
                           <div className="pt-6 border-t border-dashed border-slate-200 flex justify-end">
                              <div className="text-center opacity-60">
                                 <div className="w-24 h-12 border border-slate-200 rounded-lg flex items-center justify-center text-[10px] font-serif italic text-slate-400 mb-1">
                                    Dijital İmza
                                 </div>
                                 <p className="text-[8px] font-bold text-slate-400 uppercase tracking-widest leading-none">Vet. Hekim Onayı</p>
                              </div>
                           </div>
                        </div>

                        <div className="flex gap-3">
                           <button onClick={() => setPrescriptionData(null)} className="flex-1 py-4 bg-slate-100 text-slate-600 rounded-2xl font-bold hover:bg-slate-200 transition-all">Düzenle</button>
                           <button className="flex-[2] py-4 bg-slate-900 text-white rounded-2xl font-bold flex items-center justify-center gap-2 hover:bg-slate-800 transition-all shadow-xl shadow-slate-200">
                              <Save className="w-5 h-5" /> Reçeteyi Kaydet & Yazdır
                           </button>
                        </div>
                      </div>
                    )}
                  </div>
                )}

                {activeTool === 'epikriz' && (
                  <div className="space-y-6">
                    <div>
                      <label className="text-[10px] font-bold text-slate-400 uppercase tracking-widest block mb-2">Klinik Bulgular & Notlar</label>
                      <textarea 
                        rows={6}
                        value={toolInput}
                        onChange={e => setToolInput(e.target.value)}
                        placeholder="Örn: Genel muayenede abdomen hassasiyeti, 39.2 ateş, kusma hikayesi..."
                        className="w-full px-4 py-3 bg-slate-50 border border-slate-200 rounded-xl outline-none font-medium text-sm"
                      />
                    </div>
                    {toolResult && (
                      <div className="p-6 bg-white border border-slate-200 rounded-2xl whitespace-pre-wrap text-sm">
                        {toolResult}
                      </div>
                    )}
                    <button onClick={() => handleGenerateTool('epikriz')} disabled={toolGenerating} className="w-full py-4 bg-indigo-600 text-white rounded-2xl font-bold transition-all hover:bg-indigo-700 disabled:opacity-50">
                      {toolGenerating ? <Loader2 className="animate-spin mx-auto w-5 h-5" /> : 'Raporu Taslak Olarak Hazırla'}
                    </button>
                  </div>
                )}

                {activeTool === 'laboratuvar' && (
                  <div className="space-y-6">
                     <div className="flex items-center justify-between gap-4 mb-2">
                        <div className="flex items-center gap-3">
                           <div className="w-12 h-12 bg-sky-50 text-sky-600 rounded-2xl flex items-center justify-center">
                              <Activity className="w-6 h-6" />
                           </div>
                           <div>
                              <h4 className="text-lg font-black text-slate-900">Laboratuvar Entegrasyonu</h4>
                              <p className="text-[10px] text-slate-400 font-bold uppercase tracking-widest">IDEXX & VETSCAN Bulut Bağlantısı</p>
                           </div>
                        </div>
                        <div className="flex items-center gap-1.5 px-3 py-1 bg-emerald-50 text-emerald-600 rounded-lg text-[10px] font-black uppercase">
                           <ShieldCheck className="w-3 h-3" /> API AKTİF
                        </div>
                     </div>

                     {/* Device Monitor */}
                     <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                        {labDevices.map(device => (
                           <div key={device.id} className="p-4 bg-white border border-slate-100 rounded-2xl shadow-sm hover:border-sky-200 transition-colors">
                              <div className="flex justify-between items-start mb-2">
                                 <span className="text-[9px] font-black text-slate-400 uppercase tracking-tight">{device.type}</span>
                                 <div className={`w-1.5 h-1.5 rounded-full ${device.status === 'connected' ? 'bg-emerald-500 animate-pulse' : 'bg-slate-300'}`} />
                              </div>
                              <h5 className="text-xs font-black text-slate-800">{device.name}</h5>
                              <p className="text-[9px] text-slate-500 mt-1">Son Sync: {device.lastSync}</p>
                           </div>
                        ))}
                     </div>

                     <div className="grid grid-cols-2 gap-4">
                        <div className="space-y-4">
                           <div className="bg-slate-900 rounded-2xl p-4 h-[240px] flex flex-col">
                              <div className="flex items-center justify-between mb-3">
                                 <h6 className="text-[10px] font-black text-slate-500 uppercase tracking-widest">Cihaz Logları</h6>
                                 <CloudLightning className="w-3 h-3 text-sky-400" />
                              </div>
                              <div className="flex-1 font-mono text-[9px] text-sky-200/70 space-y-2 overflow-y-auto">
                                 {labLogs.length === 0 ? (
                                    <p className="opacity-30 italic">Cihazlardan veri bekleniyor...</p>
                                 ) : (
                                    labLogs.map((log, i) => (
                                       <div key={i} className="flex gap-2 animate-in slide-in-from-left duration-300">
                                          <span className="text-sky-500/50">[{new Date().toLocaleTimeString()}]</span>
                                          <span>{log}</span>
                                       </div>
                                    ))
                                 )}
                              </div>
                           </div>
                           
                           <div className="grid grid-cols-2 gap-3">
                              <button 
                                 onClick={() => {
                                    addLabLog('IDEXX Catalyst bağlantısı kuruluyor...');
                                    setTimeout(() => addLabLog('Numune ID: #PAT-992 algılandı.'), 1000);
                                    setTimeout(() => {
                                       addLabLog('Biyokimya verileri sisteme aktarıldı.');
                                       setToolInput('Biyokimya Paneli: GLU: 110, BUN: 22, CRE: 1.4, ALT: 45, ALP: 60... Tüm değerler referans aralığında.');
                                    }, 2500);
                                 }}
                                 className="p-4 bg-white border border-slate-200 rounded-2xl text-[9px] font-black text-slate-600 uppercase tracking-widest hover:bg-slate-50 transition-all flex flex-col items-center gap-2"
                              >
                                 <Activity className="w-5 h-5 text-indigo-500" />
                                 Catalyst Testi Al
                              </button>
                              <button 
                                 onClick={() => {
                                    addLabLog('HM5 Hematoloji senkronizasyonu başlatıldı...');
                                    setTimeout(() => {
                                       addLabLog('WBC/RBC/PLT verileri alındı.');
                                       setToolInput('WBC: 14.2, RBC: 6.8, HGB: 15.1, HCT: 42.5, PLT: 280... Hemogram normal.');
                                    }, 2000);
                                 }}
                                 className="p-4 bg-white border border-slate-200 rounded-2xl text-[9px] font-black text-slate-600 uppercase tracking-widest hover:bg-slate-50 transition-all flex flex-col items-center gap-2"
                              >
                                 <Activity className="w-5 h-5 text-rose-500" />
                                 ProCyte Analizi
                              </button>
                           </div>
                        </div>

                        <div className="space-y-4">
                           <textarea 
                              rows={6}
                              value={toolInput}
                              onChange={e => setToolInput(e.target.value)}
                              placeholder="Cihazdan gelen ham veriler veya manuel bulgular..."
                              className="w-full px-4 py-3 bg-slate-50 border border-slate-200 rounded-2xl outline-none font-medium text-xs h-[180px]"
                           />
                           
                           <button 
                              onClick={() => handleGenerateTool('laboratuvar')} 
                              disabled={toolGenerating || !toolInput} 
                              className="w-full py-5 bg-sky-500 text-white rounded-2xl font-black text-sm transition-all hover:bg-sky-600 disabled:opacity-50 flex items-center justify-center gap-3 shadow-xl shadow-sky-100 uppercase tracking-widest"
                           >
                              {toolGenerating ? <Loader2 className="animate-spin w-5 h-5" /> : <Sparkles className="w-5 h-5" />}
                              {toolGenerating ? 'Bulgular Analiz Ediliyor...' : 'Yapay Zeka Tanı Desteği'}
                           </button>

                           {toolResult && (
                              <div className="p-6 bg-indigo-900 text-white border border-indigo-700 rounded-3xl shadow-xl whitespace-pre-wrap text-[11px] leading-relaxed max-h-[120px] overflow-y-auto text-left relative font-medium">
                                 <div className="sticky top-0 right-0 flex justify-end mb-2">
                                    <div className="flex items-center gap-1.5 px-2 py-0.5 bg-indigo-500/30 rounded-md text-[8px] font-black uppercase tracking-widest">
                                       <Sparkles className="w-3 h-3" /> AI DIAGNOSTIC REPORT
                                    </div>
                                 </div>
                                 {toolResult}
                              </div>
                           )}
                        </div>
                     </div>
                  </div>
                )}

                {activeTool === 'video' && (
                  <div className="space-y-6 text-center py-8">
                     <div className="w-20 h-20 bg-emerald-50 text-emerald-600 rounded-[32px] flex items-center justify-center mx-auto mb-6">
                        <Phone className="w-10 h-10" />
                     </div>
                     <h4 className="text-xl font-bold text-slate-900 mb-2">Video Konsültasyon Paneli</h4>
                     <p className="text-slate-500 text-sm max-w-sm mx-auto mb-8">
                        Acil durum ön görüşmeleri ve rutin kontroller için pet sahipleriyle görüntülü görüşme başlatın.
                     </p>
                     
                     <div className="grid grid-cols-1 gap-4 text-left">
                        {appointments.filter(a => a.status === 'confirmed').length > 0 ? (
                          appointments.filter(a => a.status === 'confirmed').slice(0, 3).map(appt => (
                            <div key={appt.id} className="p-6 bg-slate-50 rounded-3xl border border-slate-100 flex items-center justify-between">
                               <div>
                                  <p className="text-xs font-bold text-slate-400 uppercase tracking-widest mb-1">Onaylı Randevu</p>
                                  <h5 className="font-bold text-slate-900">{appt.petName} ({appt.petType}) - {appt.requestedTimeSlot}</h5>
                               </div>
                               <button className="px-6 py-2 bg-emerald-600 text-white rounded-xl font-bold text-xs hover:bg-emerald-700 transition-all">
                                  Bağlan
                               </button>
                            </div>
                          ))
                        ) : (
                          <div className="p-12 text-center bg-slate-50 rounded-3xl border border-dashed border-slate-200">
                             <p className="text-slate-400 text-sm font-medium">Şu an için aktif video randevusu bulunmuyor.</p>
                          </div>
                        )}
                     </div>
                  </div>
                )}

                {activeTool === 'asitakvimi' && (
                  <div className="space-y-6 text-center py-8">
                     <div className="w-20 h-20 bg-rose-50 text-rose-600 rounded-[32px] flex items-center justify-center mx-auto mb-6">
                        <Calendar className="w-10 h-10" />
                     </div>
                     <h4 className="text-xl font-bold text-slate-900 mb-2">Akıllı Aşı Takvimi</h4>
                     <p className="text-slate-500 text-sm max-w-sm mx-auto mb-6">
                        Petin verilerine göre AI koruma planı çıkaracaktır.
                     </p>
                     <div className="text-left mb-4">
                       <textarea 
                        rows={4}
                        value={toolInput}
                        onChange={e => setToolInput(e.target.value)}
                        placeholder="Petin yaşı, son aşıları ve sağlık geçmişini yazın..."
                        className="w-full px-4 py-3 bg-slate-50 border border-slate-200 rounded-xl outline-none font-medium text-sm"
                       />
                     </div>
                     {toolResult && (
                        <div className="p-6 bg-slate-50 border border-slate-100 rounded-2xl text-left text-sm whitespace-pre-wrap mb-6">
                           {toolResult}
                        </div>
                     )}
                     <button 
                        onClick={() => handleGenerateTool('asitakvimi')} 
                        disabled={toolGenerating || !toolInput}
                        className="w-full py-4 bg-rose-600 text-white rounded-2xl font-bold hover:bg-rose-700 transition-all disabled:opacity-50"
                     >
                        {toolGenerating ? <Loader2 className="animate-spin mx-auto w-5 h-5" /> : 'Kişiselleştirilmiş Takvim Oluştur'}
                     </button>
                  </div>
                )}

                {activeTool === 'literatür' && (
                  <div className="space-y-6">
                    <div className="relative">
                      <Search className="w-5 h-5 absolute left-4 top-1/2 -translate-y-1/2 text-slate-400" />
                      <input 
                        type="text" 
                        value={toolInput}
                        onChange={e => setToolInput(e.target.value)}
                        placeholder="Vaka veya hastalık araştırın (Örn: Köpeklerde Parvoviral Enterit Güncel Protokol)"
                        className="w-full pl-12 pr-4 py-4 bg-slate-50 border border-slate-200 rounded-2xl outline-none font-medium text-sm"
                      />
                    </div>
                    <button onClick={() => handleGenerateTool('literatür')} disabled={toolGenerating} className="w-full py-4 bg-amber-500 text-white rounded-2xl font-bold transition-all hover:bg-amber-600 disabled:opacity-50">
                      {toolGenerating ? <Loader2 className="animate-spin mx-auto w-5 h-5" /> : 'Literatür Tara'}
                    </button>
                    {toolResult && (
                      <div className="p-6 bg-white border border-slate-200 rounded-2xl whitespace-pre-wrap text-sm max-h-64 overflow-y-auto">
                        {toolResult}
                      </div>
                    )}
                  </div>
                )}
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Profile Edit Modal */}
      <AnimatePresence>
        {showProfileModal && (
          <div className="fixed inset-0 z-[100] flex items-center justify-center p-6 bg-slate-900/40 backdrop-blur-sm">
            <motion.div 
              initial={{ opacity: 0, scale: 0.9, y: 20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.9, y: 20 }}
              className="w-full max-w-lg bg-white rounded-[40px] shadow-2xl overflow-hidden"
            >
              <form onSubmit={handleUpdateProfile}>
                <div className="px-8 py-6 border-b border-slate-100 flex items-center justify-between bg-indigo-600 text-white">
                  <h3 className="text-xl font-display font-black">Klinik Profilini Düzenle</h3>
                  <button type="button" onClick={() => setShowProfileModal(false)} className="p-2 hover:bg-white/10 rounded-xl transition-colors">
                    <X className="w-5 h-5" />
                  </button>
                </div>

                <div className="p-8 space-y-6">
                  <div>
                    <label className="text-[10px] font-bold text-slate-400 uppercase tracking-widest block mb-2">Klinik Adı</label>
                    <input 
                      required
                      type="text" 
                      className="w-full px-4 py-3 bg-slate-50 border border-slate-200 rounded-xl focus:ring-2 focus:ring-indigo-500/20 outline-none font-medium"
                      value={clinicInfo.clinicName}
                      onChange={e => setClinicInfo({...clinicInfo, clinicName: e.target.value})}
                    />
                  </div>
                  <div>
                    <label className="text-[10px] font-bold text-slate-400 uppercase tracking-widest block mb-2">Adres</label>
                    <textarea 
                      required
                      rows={3}
                      className="w-full px-4 py-3 bg-slate-50 border border-slate-200 rounded-xl focus:ring-2 focus:ring-indigo-500/20 outline-none font-medium"
                      value={clinicInfo.clinicAddress}
                      onChange={e => setClinicInfo({...clinicInfo, clinicAddress: e.target.value})}
                    />
                  </div>
                  <div>
                    <label className="text-[10px] font-bold text-slate-400 uppercase tracking-widest block mb-2">Telefon</label>
                    <input 
                      required
                      type="tel" 
                      className="w-full px-4 py-3 bg-slate-50 border border-slate-200 rounded-xl focus:ring-2 focus:ring-indigo-500/20 outline-none font-medium"
                      value={clinicInfo.clinicPhone}
                      onChange={e => setClinicInfo({...clinicInfo, clinicPhone: e.target.value})}
                    />
                  </div>
                  <div>
                    <label className="text-[10px] font-bold text-slate-400 uppercase tracking-widest block mb-2">Çalışma Saatleri</label>
                    <input 
                      required
                      type="text" 
                      placeholder="Örn: Hafta içi 09:00-18:00"
                      className="w-full px-4 py-3 bg-slate-50 border border-slate-200 rounded-xl focus:ring-2 focus:ring-indigo-500/20 outline-none font-medium"
                      value={clinicInfo.workingHours}
                      onChange={e => setClinicInfo({...clinicInfo, workingHours: e.target.value})}
                    />
                  </div>
                  <div>
                    <label className="text-[10px] font-bold text-slate-400 uppercase tracking-widest block mb-2">Uzmanlık Alanları</label>
                    <input 
                      required
                      type="text" 
                      placeholder="Örn: Cerrahi, Egzotik Hayvanlar, Görüntüleme"
                      className="w-full px-4 py-3 bg-slate-50 border border-slate-200 rounded-xl focus:ring-2 focus:ring-indigo-500/20 outline-none font-medium"
                      value={clinicInfo.specializations}
                      onChange={e => setClinicInfo({...clinicInfo, specializations: e.target.value})}
                    />
                  </div>
                </div>

                <div className="p-8 pt-0 flex gap-4">
                  <button 
                    type="button"
                    onClick={() => setShowProfileModal(false)}
                    className="flex-1 py-4 bg-slate-100 text-slate-600 rounded-2xl font-bold hover:bg-slate-200 transition-all active:scale-95"
                  >
                    Vazgeç
                  </button>
                  <button 
                    disabled={saving}
                    type="submit"
                    className="flex-[2] py-4 bg-indigo-600 text-white rounded-2xl font-bold shadow-xl shadow-indigo-100 hover:bg-indigo-700 transition-all active:scale-95 flex items-center justify-center gap-2"
                  >
                    {saving ? <Loader2 className="w-5 h-5 animate-spin" /> : <Save className="w-5 h-5" />}
                    Değişiklikleri Kaydet
                  </button>
                </div>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      </div>
    </div>
  );
};
