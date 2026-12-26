import React, { useState, useEffect, useMemo } from 'react';
import { 
  Users, 
  Stethoscope, 
  ShieldCheck, 
  Activity, 
  ShieldAlert, 
  MessageSquare, 
  TrendingUp, 
  Search, 
  Filter, 
  MoreVertical, 
  UserPlus,
  Shield,
  Ban,
  ExternalLink,
  X,
  Plus,
  CheckCircle2,
  AlertTriangle,
  ChevronUp,
  ChevronDown,
  Download,
  AlertCircle,
  Clock,
  PieChart,
  HardDrive,
  RefreshCw,
  Bell,
  Trash2,
  Lock,
  Zap,
  Layout,
  Sparkles,
  User,
  Pill
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { LandingPageEditor } from './admin/LandingPageEditor';
import { 
  LineChart, 
  Line, 
  XAxis, 
  YAxis, 
  CartesianGrid, 
  Tooltip, 
  ResponsiveContainer 
} from 'recharts';
import { 
  collection, 
  getDocs, 
  query, 
  where, 
  orderBy, 
  limit, 
  Timestamp, 
  onSnapshot, 
  updateDoc, 
  doc, 
  deleteDoc, 
  addDoc,
  serverTimestamp,
  getCountFromServer,
  Timestamp as FirestoreTimestamp
} from 'firebase/firestore';
import { logFirestoreError, OperationType } from '../lib/firestore-errors';
import { db, auth } from '../lib/firebase';
import { useAuth } from '../context/AuthContext'; // Mevcut AuthContext varsayımı

// --- INTERFACES ---

interface AdminStats {
  totalUsers: number;
  todayRegistrations: number;
  activeClinics: number;
  premiumUsers: number;
  totalChats: number;
  criticalAlerts: number;
}

interface UserRecord {
  id: string;
  displayName?: string;
  email: string;
  role: 'pet_sahibi' | 'veteriner' | 'pet_shop' | 'kuafor' | 'eczane' | 'admin';
  plan: 'free' | 'pro' | 'clinic' | 'enterprise';
  createdAt: any;
  lastLoginAt?: any;
  suspended?: boolean;
  clinicName?: string;
  verified?: boolean;
  photoURL?: string;
}

interface Announcement {
  id: string;
  title: string;
  body: string;
  targetRole: 'all' | 'pet_sahibi' | 'veteriner' | 'pet_shop' | 'kuafor' | 'eczane';
  isActive: boolean;
  createdAt: any;
  createdBy: string;
}

interface ChatLog {
  id: string;
  userId: string;
  triageLevel?: string;
  urgencyLevel?: string;
  createdAt: any;
  messages: any[];
  hasError?: boolean;
}

interface AdminLog {
  id: string;
  adminId: string;
  adminName: string;
  action: string;
  targetId?: string;
  targetName?: string;
  timestamp: any;
  details?: string;
}

// --- HELPER COMPONENTS ---

const STAT_COLOR_MAP: Record<string, { iconBg: string; trendBg: string }> = {
  slate: { iconBg: 'bg-slate-50 text-slate-600', trendBg: 'bg-slate-100 text-slate-700' },
  emerald: { iconBg: 'bg-emerald-50 text-emerald-600', trendBg: 'bg-emerald-100 text-emerald-700' },
  sky: { iconBg: 'bg-sky-50 text-sky-600', trendBg: 'bg-sky-100 text-sky-700' },
  amber: { iconBg: 'bg-amber-50 text-amber-600', trendBg: 'bg-amber-100 text-amber-700' },
  indigo: { iconBg: 'bg-indigo-50 text-indigo-600', trendBg: 'bg-indigo-100 text-indigo-700' },
  rose: { iconBg: 'bg-rose-50 text-rose-600', trendBg: 'bg-rose-100 text-rose-700' },
  violet: { iconBg: 'bg-violet-50 text-violet-600', trendBg: 'bg-violet-100 text-violet-700' },
};

const PROGRESS_COLOR_MAP: Record<string, { text: string; bar: string }> = {
  slate: { text: 'text-slate-500', bar: 'bg-slate-500' },
  emerald: { text: 'text-emerald-500', bar: 'bg-emerald-500' },
  sky: { text: 'text-sky-500', bar: 'bg-sky-500' },
  amber: { text: 'text-amber-500', bar: 'bg-amber-500' },
  indigo: { text: 'text-indigo-500', bar: 'bg-indigo-500' },
  rose: { text: 'text-rose-500', bar: 'bg-rose-500' },
  violet: { text: 'text-violet-500', bar: 'bg-violet-500' },
};

const StatCard = ({ label, value, icon: Icon, color, trend }: { label: string, value: string | number, icon: any, color: string, trend?: string }) => {
  const styles = STAT_COLOR_MAP[color] || STAT_COLOR_MAP.slate;
  return (
    <div className="bg-white p-6 rounded-[32px] border border-slate-100 shadow-sm hover:shadow-xl transition-all group">
      <div className="flex items-center justify-between mb-4">
        <div className={`p-3 rounded-2xl ${styles.iconBg} group-hover:scale-110 transition-transform`}>
          <Icon className="w-6 h-6" />
        </div>
        {trend && (
          <span className={`text-[10px] font-black px-2 py-1 ${styles.trendBg} rounded-lg uppercase tracking-widest`}>
            {trend}
          </span>
        )}
      </div>
      <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-1">{label}</p>
      <h3 className="text-3xl font-display font-black text-slate-900 tracking-tight">{value}</h3>
    </div>
  );
};

const ProgressBar = ({ label, count, total, color, icon: Icon }: { label: string, count: number, total: number, color: string, icon: any }) => {
  const percentage = total > 0 ? Math.round((count / total) * 100) : 0;
  const styles = PROGRESS_COLOR_MAP[color] || PROGRESS_COLOR_MAP.slate;
  return (
    <div className="space-y-2">
      <div className="flex items-center justify-between text-[11px] font-bold">
        <div className="flex items-center gap-2 text-slate-600">
          <Icon className={`w-3.5 h-3.5 ${styles.text}`} />
          <span>{label}</span>
        </div>
        <span className="text-slate-400">{count} ({percentage}%)</span>
      </div>
      <div className="h-2 w-full bg-slate-100 rounded-full overflow-hidden">
        <motion.div 
          initial={{ width: 0 }}
          animate={{ width: `${percentage}%` }}
          className={`h-full ${styles.bar} rounded-full`} 
        />
      </div>
    </div>
  );
};

// --- TABS ---

const OverviewTab = () => {
  const [stats, setStats] = useState<AdminStats>({
    totalUsers: 0,
    todayRegistrations: 0,
    activeClinics: 0,
    premiumUsers: 0,
    totalChats: 0,
    criticalAlerts: 0
  });
  const [chartData, setChartData] = useState<any[]>([]);
  const [roleCounts, setRoleCounts] = useState<any>({});
  const [planCounts, setPlanCounts] = useState<any>({});
  const [recentLogs, setRecentLogs] = useState<AdminLog[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchOverview = async () => {
      try {
        const today = new Date();
        today.setHours(0,0,0,0);
        const sevenDaysAgo = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000);

        // Fetch counts using aggregate queries for better performance
        const usersCol = collection(db, 'users');
        const chatsCol = collection(db, 'chats');

        let usersCount, premiumCount, clinicCount, chatCount;

        try {
          [usersCount, premiumCount, clinicCount, chatCount] = await Promise.all([
            getCountFromServer(usersCol),
            getCountFromServer(query(usersCol, where('plan', 'in', ['pro', 'clinic', 'enterprise']))),
            getCountFromServer(query(usersCol, where('role', '==', 'veteriner'))),
            getCountFromServer(chatsCol)
          ]);
        } catch (err) {
          logFirestoreError(err, OperationType.GET, 'aggregates');
          return;
        }

        const allUsers = await getDocs(usersCol).catch(err => {
          logFirestoreError(err, OperationType.LIST, 'users');
          return null;
        });
        if (!allUsers) return;

        const todayUsers = allUsers.docs.filter(d => {
          const dt = (d.data().createdAt as FirestoreTimestamp)?.toDate?.();
          return dt && dt >= today;
        }).length;
        
        const chats = await getDocs(chatsCol).catch(err => {
          logFirestoreError(err, OperationType.LIST, 'chats');
          return null;
        });
        if (!chats) return;

        const redAlerts = chats.docs.filter(d => {
          const dt = (d.data().createdAt as FirestoreTimestamp)?.toDate?.();
          return d.data().urgencyLevel === 'KIRMIZI' && dt && dt >= sevenDaysAgo;
        }).length;

        setStats({
          totalUsers: usersCount.data().count,
          todayRegistrations: todayUsers,
          activeClinics: clinicCount.data().count,
          premiumUsers: premiumCount.data().count,
          totalChats: chatCount.data().count,
          criticalAlerts: redAlerts
        });

        // Distribution
        const roles: any = {};
        const plans: any = {};
        allUsers.docs.forEach(doc => {
          const data = doc.data();
          const role = data.role || 'pet_sahibi';
          const plan = data.plan || 'free';
          roles[role] = (roles[role] || 0) + 1;
          plans[plan] = (plans[plan] || 0) + 1;
        });
        setRoleCounts(roles);
        setPlanCounts(plans);

        // Chart Data (Last 7 days)
        const days = ['Paz', 'Pzt', 'Sal', 'Çar', 'Per', 'Cum', 'Cmt'];
        const growthData = [];
        for(let i=6; i>=0; i--) {
          const d = new Date(Date.now() - i * 24 * 60 * 60 * 1000);
          const dString = days[d.getDay()];
          const count = allUsers.docs.filter(u => {
            const date = (u.data().createdAt as FirestoreTimestamp)?.toDate?.();
            return date && date.toLocaleDateString() === d.toLocaleDateString();
          }).length;
          growthData.push({ name: dString, value: count });
        }
        setChartData(growthData);

      } catch (err) {
        console.error(err);
      } finally {
        setLoading(false);
      }
    };

    const logsUnsub = onSnapshot(query(collection(db, 'admin_logs'), orderBy('timestamp', 'desc'), limit(5)), (snap) => {
      setRecentLogs(snap.docs.map(doc => ({ id: doc.id, ...doc.data() } as AdminLog)));
    }, (error) => logFirestoreError(error, OperationType.LIST, 'admin_logs'));

    fetchOverview();
    return () => logsUnsub();
  }, []);

  if (loading) return <div className="h-96 bg-slate-100 rounded-[40px] animate-pulse" />;

  return (
    <div className="space-y-8">
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6 gap-6">
        <StatCard label="Toplam Üye" value={stats.totalUsers} icon={Users} color="slate" />
        <StatCard label="Bugün Kayıt" value={stats.todayRegistrations} icon={UserPlus} color="emerald" trend="YENİ" />
        <StatCard label="Aktif Klinik" value={stats.activeClinics} icon={Stethoscope} color="sky" />
        <StatCard label="Premium Üye" value={stats.premiumUsers} icon={ShieldCheck} color="amber" />
        <StatCard label="Toplam Sohbet" value={stats.totalChats} icon={MessageSquare} color="indigo" />
        <StatCard label="Kırmızı Alarm" value={stats.criticalAlerts} icon={ShieldAlert} color="rose" trend="KRİTİK" />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        <div className="lg:col-span-8 bg-white p-8 rounded-[40px] border border-slate-100 shadow-sm">
          <div className="flex items-center justify-between mb-8">
            <h3 className="text-xl font-display font-black text-slate-900 uppercase tracking-tight">Kullanıcı Büyüme Trendi</h3>
            <div className="flex items-center gap-2 text-xs font-bold text-slate-400">
               <div className="w-3 h-3 bg-indigo-500 rounded-full" /> Günlük Kayıt
            </div>
          </div>
          <div className="h-[300px]">
             <ResponsiveContainer width="100%" height="100%" minWidth={1} minHeight={1}>
                <LineChart data={chartData}>
                   <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
                   <XAxis 
                     dataKey="name" 
                     axisLine={false} 
                     tickLine={false} 
                     tick={{ fontSize: 10, fontWeight: 800, fill: '#94a3b8' }} 
                   />
                   <YAxis axisLine={false} tickLine={false} tick={{ fontSize: 10, fontWeight: 800, fill: '#94a3b8' }} />
                   <Tooltip 
                     contentStyle={{ borderRadius: '20px', border: 'none', boxShadow: '0 20px 25px -5px rgb(0 0 0 / 0.1)' }} 
                     itemStyle={{ fontWeight: 900, color: '#4f46e5' }}
                   />
                   <Line type="monotone" dataKey="value" stroke="#4f46e5" strokeWidth={4} dot={{ fill: '#4f46e5', strokeWidth: 2, r: 6 }} />
                </LineChart>
             </ResponsiveContainer>
          </div>
        </div>

        <div className="lg:col-span-4 bg-white p-8 rounded-[40px] border border-slate-100 shadow-sm">
          <h3 className="text-xl font-display font-black text-slate-900 uppercase tracking-tight mb-8">Üye Dağılımı</h3>
          <div className="space-y-6">
             <ProgressBar label="Pet Sahipleri" count={roleCounts.pet_sahibi || 0} total={stats.totalUsers} icon={Users} color="indigo" />
             <ProgressBar label="Veteriner Hekimler" count={roleCounts.veteriner || 0} total={stats.totalUsers} icon={Stethoscope} color="emerald" />
             <ProgressBar label="Mağazalar" count={roleCounts.pet_shop || 0} total={stats.totalUsers} icon={Zap} color="amber" />
             <ProgressBar label="Kuaförler" count={roleCounts.kuafor || 0} total={stats.totalUsers} icon={Scissors} color="sky" />
             <ProgressBar label="Eczaneler" count={roleCounts.eczane || 0} total={stats.totalUsers} icon={PieChart} color="rose" />
             <ProgressBar label="Yöneticiler" count={roleCounts.admin || 0} total={stats.totalUsers} icon={Shield} color="slate" />
          </div>

          <div className="mt-12 pt-8 border-t border-slate-100">
             <h3 className="text-xl font-display font-black text-slate-900 uppercase tracking-tight mb-8">Plan Dağılımı</h3>
             <div className="space-y-6">
                <ProgressBar label="Ücretsiz" count={planCounts.free || 0} total={stats.totalUsers} icon={User} color="slate" />
                <ProgressBar label="Pro" count={planCounts.pro || 0} total={stats.totalUsers} icon={ShieldCheck} color="amber" />
                <ProgressBar label="Klinik" count={planCounts.clinic || 0} total={stats.totalUsers} icon={Stethoscope} color="indigo" />
                <ProgressBar label="Kurumsal" count={planCounts.enterprise || 0} total={stats.totalUsers} icon={Sparkles} color="violet" />
             </div>
          </div>

          <div className="mt-12 pt-8 border-t border-slate-100">
             <h4 className="text-xs font-black text-slate-900 uppercase tracking-widest mb-6 flex items-center gap-2">
                <Clock className="w-4 h-4 text-indigo-500" /> Son Aktiviteler
             </h4>
             <div className="space-y-4">
                {chartData.filter(d => d.value > 0).slice(-3).reverse().map((d, i) => (
                  <div key={i} className="flex items-center gap-3">
                     <div className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
                     <p className="text-[11px] font-bold text-slate-600">
                        {d.name} günü <span className="text-indigo-600">{d.value} yeni kayıt</span> gerçekleşti.
                     </p>
                  </div>
                ))}
             </div>
          </div>
        </div>
      </div>
    </div>
  );
};

const Scissors = ({ className }: { className?: string }) => (
  <svg className={className} fill="none" stroke="currentColor" viewBox="0 0 24 24">
    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M14.121 14.121L19 19m-7-7l7-7m-7 7l-2.879 2.879M12 12L9.121 9.121m0 5.758a3 3 0 11-4.243 4.243 3 3 0 014.243-4.243zm0-11.515a3 3 0 11-4.243-4.243 3 3 0 014.243 4.243z" />
  </svg>
);

const UsersTab = ({ logAction }: { logAction: any }) => {
  const [users, setUsers] = useState<UserRecord[]>([]);
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());
  const [loading, setLoading] = useState(true);
  const [filterRole, setFilterRole] = useState('all');
  const [filterPlan, setFilterPlan] = useState('all');
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedUser, setSelectedUser] = useState<UserRecord | null>(null);
  const [sortField, setSortField] = useState<'createdAt' | 'displayName' | 'email'>('createdAt');
  const [sortOrder, setSortOrder] = useState<'asc' | 'desc'>('desc');

  useEffect(() => {
    const q = query(collection(db, 'users'), orderBy('createdAt', 'desc'));
    const unsub = onSnapshot(q, 
      (snap) => {
        setUsers(snap.docs.map(doc => ({ id: doc.id, ...doc.data() } as UserRecord)));
        setLoading(false);
      },
      (err) => {
        logFirestoreError(err, OperationType.LIST, 'users');
        setLoading(false);
      }
    );
    return () => unsub();
  }, []);

  useEffect(() => {
    if (selectedUser) {
      const updatedSelectedUser = users.find(u => u.id === selectedUser.id);
      setSelectedUser(updatedSelectedUser || null);
    }
  }, [users]);

  const filteredUsers = useMemo(() => {
    return [...users].filter(u => {
      const matchRole = filterRole === 'all' || u.role === filterRole;
      const matchPlan = filterPlan === 'all' || u.plan === filterPlan;
      const matchSearch = (u.displayName?.toLowerCase()?.includes(searchTerm.toLowerCase()) ?? false) || (u.email?.toLowerCase()?.includes(searchTerm.toLowerCase()) ?? false);
      return matchRole && matchPlan && matchSearch;
    }).sort((a, b) => {
      if (sortField === 'createdAt') {
        const msA = a.createdAt?.toMillis?.() ?? 0;
        const msB = b.createdAt?.toMillis?.() ?? 0;
        return sortOrder === 'asc' ? msA - msB : msB - msA;
      }
      const valA = (a[sortField] || '').toString().toLowerCase();
      const valB = (b[sortField] || '').toString().toLowerCase();
      if (sortOrder === 'asc') return valA.localeCompare(valB, 'tr');
      return valB.localeCompare(valA, 'tr');
    });
  }, [users, filterRole, filterPlan, searchTerm, sortField, sortOrder]);

  const handleAction = async (actionFn: () => Promise<void>) => {
    try {
      await actionFn();
    } catch (err: any) {
      console.error("İşlem başarısız: ", err.message);
    }
  };

  const approveUser = (uid: string, status: boolean) => 
    handleAction(async () => {
      await updateDoc(doc(db, 'users', uid), { verified: status });
      const u = users.find(x => x.id === uid);
      logAction(status ? 'kullanıcıyı onayladı' : 'kullanıcının onayını kaldırdı', uid, u?.displayName || u?.email);
    });

  const updateUserRole = (uid: string, role: string) => 
    handleAction(async () => {
      await updateDoc(doc(db, 'users', uid), { role });
      const u = users.find(x => x.id === uid);
      logAction(`rolünü '${role}' olarak güncelledi`, uid, u?.displayName || u?.email);
    });
  
  const updateUserPlan = (uid: string, plan: string) => 
    handleAction(async () => {
      await updateDoc(doc(db, 'users', uid), { plan });
      const u = users.find(x => x.id === uid);
      logAction(`planını '${plan}' olarak güncelledi`, uid, u?.displayName || u?.email);
    });

  const toggleSuspension = (uid: string, currentlySuspended: boolean) =>
    handleAction(async () => {
      await updateDoc(doc(db, 'users', uid), { suspended: !currentlySuspended });
      const u = users.find(x => x.id === uid);
      logAction(currentlySuspended ? 'hesabını aktifleştirdi' : 'hesabını askıya aldı', uid, u?.displayName || u?.email);
    });

  const deleteUser = (uid: string) => {
    handleAction(async () => {
      const u = users.find(x => x.id === uid);
      await deleteDoc(doc(db, 'users', uid));
      logAction('kullanıcısını kalıcı olarak sildi', uid, u?.displayName || u?.email);
      setSelectedUser(null);
    });
  }

  const batchDelete = async () => {
    if (!window.confirm(`${selectedIds.size} kullanıcı silinecek. Emin misiniz?`)) return;
    handleAction(async () => {
      const promises = Array.from(selectedIds).map(id => deleteDoc(doc(db, 'users', id)));
      await Promise.all(promises);
      logAction(`${selectedIds.size} kullanıcıyı toplu olarak sildi`);
      setSelectedIds(new Set());
    });
  };

  const toggleSelectAll = () => {
    if (selectedIds.size === filteredUsers.length) {
      setSelectedIds(new Set());
    } else {
      setSelectedIds(new Set(filteredUsers.map(u => u.id)));
    }
  };

  const toggleSelectUser = (id: string) => {
    const next = new Set(selectedIds);
    if (next.has(id)) next.delete(id);
    else next.add(id);
    setSelectedIds(next);
  };

  const updateDisplayName = async (uid: string, displayName: string) => {
    await updateDoc(doc(db, 'users', uid), { displayName });
  };

  const SortHeader = ({ field, label }: { field: typeof sortField, label: string }) => (
    <th className="px-6 py-5 cursor-pointer hover:bg-slate-100" onClick={() => {
      if (sortField === field) setSortOrder(sortOrder === 'asc' ? 'desc' : 'asc');
      else { setSortField(field); setSortOrder('desc'); }
    }}>
      <div className="flex items-center gap-1">
        {label}
        {sortField === field && (sortOrder === 'asc' ? <ChevronUp className="w-3 h-3" /> : <ChevronDown className="w-3 h-3" />)}
      </div>
    </th>
  );

  if (loading) return <div className="h-96 bg-slate-100 rounded-[40px] animate-pulse" />;

  return (
    <div className="space-y-6">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 bg-white p-6 rounded-[32px] border border-slate-100 shadow-sm">
        <div className="flex items-center gap-4 flex-wrap">
          <div className="relative">
            <Search className="w-5 h-5 absolute left-4 top-1/2 -translate-y-1/2 text-slate-400" />
            <input 
              type="text" 
              placeholder="Ara (İsim, E-posta)..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="pl-11 pr-4 py-3 bg-slate-50 border border-slate-100 rounded-2xl text-sm font-bold w-64 outline-none focus:ring-2 focus:ring-indigo-500/20"
            />
          </div>
          <select 
            value={filterRole} 
            onChange={(e) => setFilterRole(e.target.value)}
            className="px-4 py-3 bg-slate-50 border border-slate-100 rounded-2xl text-sm font-bold outline-none"
          >
            <option value="all">Tüm Roller</option>
            <option value="pet_sahibi">Pet Sahipleri</option>
            <option value="veteriner">Veterinerler</option>
            <option value="pet_shop">Pet Shoplar</option>
            <option value="kuafor">Kuaförler</option>
            <option value="eczane">Eczaneler</option>
            <option value="admin">Yöneticiler</option>
          </select>
          <select 
            value={filterPlan} 
            onChange={(e) => setFilterPlan(e.target.value)}
            className="px-4 py-3 bg-slate-50 border border-slate-100 rounded-2xl text-sm font-bold outline-none"
          >
            <option value="all">Tüm Planlar</option>
            <option value="free">Ücretsiz</option>
            <option value="pro">Pro</option>
            <option value="clinic">Klinik</option>
            <option value="enterprise">Kurumsal</option>
          </select>
        </div>
        <div className="text-[10px] font-black text-slate-400 uppercase tracking-widest">
           {filteredUsers.length} Kullanıcı Listeleniyor
        </div>
      </div>

      <div className="bg-white rounded-[40px] border border-slate-100 shadow-sm overflow-hidden">
        {selectedIds.size > 0 && (
          <motion.div 
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: 'auto', opacity: 1 }}
            className="bg-indigo-600 p-4 px-8 text-white flex items-center justify-between"
          >
            <p className="text-sm font-bold">{selectedIds.size} kullanıcı seçildi</p>
            <div className="flex gap-2">
              <button onClick={batchDelete} className="px-4 py-2 bg-rose-500 hover:bg-rose-600 rounded-xl text-xs font-black uppercase tracking-widest transition-colors">
                Toplu Sil
              </button>
              <button onClick={() => setSelectedIds(new Set())} className="px-4 py-2 bg-white/20 hover:bg-white/30 rounded-xl text-xs font-black uppercase tracking-widest transition-colors">
                İptal
              </button>
            </div>
          </motion.div>
        )}
        <div className="overflow-x-auto">
          <table className="w-full text-left">
            <thead>
               <tr className="bg-slate-50/50 text-[10px] font-black uppercase tracking-widest text-slate-400 border-b border-slate-100">
                 <th className="px-6 py-5 w-10">
                   <input 
                     type="checkbox" 
                     className="rounded border-slate-300 text-indigo-600 focus:ring-indigo-500"
                     checked={selectedIds.size === filteredUsers.length && filteredUsers.length > 0}
                     onChange={toggleSelectAll}
                   />
                 </th>
                 <SortHeader field="displayName" label="Kullanıcı" />
                 <th className="px-6 py-5">Rol</th>
                 <th className="px-6 py-5">Plan</th>
                 <SortHeader field="createdAt" label="Kayıt Tarihi" />
                 <th className="px-6 py-5 text-right">İşlemler</th>
               </tr>
            </thead>
            <tbody className="divide-y divide-slate-50">
               {filteredUsers.map(u => (
                 <motion.tr 
                   key={u.id}
                   initial={{ opacity: 0 }}
                   animate={{ opacity: 1 }}
                   className={`hover:bg-slate-50/50 transition-colors ${u.suspended ? 'opacity-50 grayscale' : ''} ${selectedIds.has(u.id) ? 'bg-indigo-50/50' : ''}`}
                 >
                   <td className="px-6 py-5 w-10">
                      <input
                        type="checkbox"
                        className="rounded border-slate-300 text-indigo-600 focus:ring-indigo-500"
                        checked={selectedIds.has(u.id)}
                        onChange={() => toggleSelectUser(u.id)}
                      />
                   </td>
                   <td className="px-8 py-5">
                      <div className="flex items-center gap-4">
                         <div className="w-10 h-10 rounded-full bg-indigo-50 border border-indigo-100 flex items-center justify-center text-indigo-600 font-bold text-sm">
                            {u.displayName?.[0] || u.email?.[0]?.toUpperCase() || 'U'}
                         </div>
                         <div>
                            <p className="font-bold text-slate-900 text-sm">{u.displayName || 'İsimsiz'}</p>
                            <p className="text-xs text-slate-400 font-medium">{u.email}</p>
                         </div>
                         {u.verified && <CheckCircle2 className="w-4 h-4 text-emerald-500" />}
                      </div>
                   </td>
                   <td className="px-6 py-5">
                      <span className={`px-3 py-1 rounded-full text-[9px] font-black uppercase tracking-widest bg-emerald-50 text-emerald-600`}>
                        {u.role}
                      </span>
                   </td>
                   <td className="px-6 py-5">
                      <span className={`px-3 py-1 rounded-full text-[9px] font-black uppercase tracking-widest ${u.plan === 'enterprise' ? 'bg-violet-100 text-violet-700' : u.plan === 'pro' ? 'bg-amber-100 text-amber-700' : u.plan === 'clinic' ? 'bg-indigo-100 text-indigo-700' : 'bg-slate-100 text-slate-500'}`}>
                        {u.plan || 'free'}
                      </span>
                   </td>
                   <td className="px-6 py-5 text-xs font-bold text-slate-400">
                      {u.createdAt?.toDate?.().toLocaleDateString('tr-TR') || '-'}
                   </td>
                   <td className="px-8 py-5 text-right">
                      <div className="flex items-center justify-end gap-2">
                        <button 
                          onClick={() => setSelectedUser(u)}
                          className="p-2 hover:bg-white rounded-xl text-slate-400 hover:text-indigo-600 transition-all"
                        >
                          <ExternalLink className="w-4 h-4" />
                        </button>
                        <div className="relative group">
                          <button className="p-2 hover:bg-white rounded-xl text-slate-400 transition-all">
                            <MoreVertical className="w-4 h-4" />
                          </button>
                          <div className="absolute right-0 bottom-full mb-2 w-48 bg-slate-900 text-white rounded-2xl p-2 hidden group-hover:block z-20 shadow-2xl">
                             <button onClick={() => updateUserRole(u.id, 'veteriner')} className="w-full text-left p-2 text-[10px] font-black uppercase hover:bg-white/10 rounded-xl">Vet Yap</button>
                             <button onClick={() => updateUserPlan(u.id, 'pro')} className="w-full text-left p-2 text-[10px] font-black uppercase hover:bg-white/10 rounded-xl">Pro Yap</button>
                             <div className="h-px bg-white/10 my-2" />
                             <button onClick={() => toggleSuspension(u.id, !!u.suspended)} className="w-full text-left p-2 text-[10px] font-black uppercase hover:bg-rose-500 rounded-xl">
                               {u.suspended ? 'Aktif Et' : 'Askıya Al'}
                             </button>
                             <button onClick={() => approveUser(u.id, true)} className="w-full text-left p-2 text-[10px] font-black uppercase text-emerald-400 hover:bg-emerald-900/50 rounded-xl">Onayla</button>
                             <button onClick={() => deleteUser(u.id)} className="w-full text-left p-2 text-[10px] font-black uppercase text-rose-400 hover:bg-rose-900/50 rounded-xl">Sil</button>
                          </div>
                        </div>
                      </div>
                   </td>
                 </motion.tr>
               ))}
            </tbody>
          </table>
        </div>
      </div>

      <AnimatePresence>
        {selectedUser && (
          <div className="fixed inset-0 z-[100] flex justify-end bg-slate-900/60 backdrop-blur-md">
            <motion.div 
              initial={{ x: '100%' }}
              animate={{ x: 0 }}
              exit={{ x: '100%' }}
              className="w-full max-w-md bg-white h-full shadow-2xl relative flex flex-col"
            >
              <div className="p-10 space-y-8 flex-1 overflow-y-auto relative">
                <button 
                  onClick={() => setSelectedUser(null)}
                  className="absolute right-4 top-4 p-3 bg-slate-50 hover:bg-slate-100 rounded-full text-slate-400 hover:text-slate-600 transition-colors z-10"
                >
                  <X className="w-5 h-5" />
                </button>
                 <div className="text-center space-y-4 pt-4">
                    <div className="w-24 h-24 rounded-[32px] bg-slate-100 mx-auto flex items-center justify-center text-slate-300 font-display font-black text-4xl">
                       {selectedUser.displayName?.[0] || 'U'}
                    </div>
                    <div>
                       <input 
                         className="text-2xl font-display font-black text-slate-900 border-none bg-transparent text-center focus:outline-none focus:ring-2 focus:ring-indigo-500 rounded-lg w-full"
                         defaultValue={selectedUser.displayName || 'İsimsiz Kullanıcı'}
                         onBlur={(e) => updateDisplayName(selectedUser.id, e.target.value)}
                       />
                       <p className="text-sm font-medium text-slate-400">{selectedUser.email}</p>
                    </div>
                 </div>

                 <div className="grid grid-cols-2 gap-4">
                    <div className="p-5 bg-slate-50 rounded-3xl border border-slate-100">
                       <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-1">Rol</p>
                       <select 
                        className="font-bold text-slate-900 capitalize bg-transparent w-full outline-none"
                        value={selectedUser.role}
                        onChange={(e) => updateUserRole(selectedUser.id, e.target.value)}
                       >
                         <option value="pet_sahibi">Pet Sahibi</option>
                         <option value="veteriner">Veteriner</option>
                         <option value="pet_shop">Pet Shop</option>
                         <option value="kuafor">Kuaför</option>
                         <option value="eczane">Eczane</option>
                         <option value="admin">Admin</option>
                       </select>
                    </div>
                    <div className="p-5 bg-slate-50 rounded-3xl border border-slate-100">
                       <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-1">Plan</p>
                       <select 
                        className="font-bold text-slate-900 capitalize bg-transparent w-full outline-none"
                        value={selectedUser.plan}
                        onChange={(e) => updateUserPlan(selectedUser.id, e.target.value)}
                       >
                         <option value="free">Ücretsiz</option>
                         <option value="pro">Pro</option>
                         <option value="clinic">Klinik</option>
                         <option value="enterprise">Kurumsal</option>
                       </select>
                    </div>
                 </div>

                 <div className="space-y-4">
                    <div className="flex items-center gap-4 p-4 hover:bg-slate-50 rounded-2xl transition-colors">
                       <Clock className="w-5 h-5 text-slate-400" />
                       <div>
                          <p className="text-[9px] font-black text-slate-400 uppercase">Kayıt Tarihi</p>
                          <p className="text-sm font-bold text-slate-700">{selectedUser.createdAt?.toDate?.().toLocaleString('tr-TR') || '-'}</p>
                       </div>
                    </div>
                    <div className="flex items-center gap-4 p-4 hover:bg-slate-50 rounded-2xl transition-colors">
                       <RefreshCw className="w-5 h-5 text-slate-400" />
                       <div>
                          <p className="text-[9px] font-black text-slate-400 uppercase">Son Giriş</p>
                          <p className="text-sm font-bold text-slate-700">
                            {selectedUser.lastLoginAt?.toDate?.()?.toLocaleString('tr-TR') || 'Veri yok'}
                          </p>
                       </div>
                    </div>
                 </div>

                 <section className="pt-8 border-t border-slate-100">
                    <h4 className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-4">Hesap Durumu</h4>
                    <div className={`p-4 rounded-[24px] border flex items-center justify-between ${selectedUser.suspended ? 'bg-rose-50 border-rose-100 text-rose-700' : 'bg-emerald-50 border-emerald-100 text-emerald-700'}`}>
                       <span className="font-bold text-sm">{selectedUser.suspended ? 'Hesap Askıda' : 'Hesap Aktif'}</span>
                       {selectedUser.suspended ? <Ban className="w-5 h-5" /> : <CheckCircle2 className="w-5 h-5" />}
                    </div>
                    
                    <div className="flex flex-col gap-3 mt-6">
                      {!selectedUser.verified && (
                         <button 
                           onClick={() => approveUser(selectedUser.id, true)} 
                           className="w-full p-4 rounded-[24px] bg-indigo-600 text-white text-sm font-bold hover:bg-indigo-700 transition-colors"
                         >
                           Hesabı Onayla
                         </button>
                      )}
                      {selectedUser.verified && (
                        <button 
                           onClick={() => approveUser(selectedUser.id, false)} 
                           className="w-full p-4 rounded-[24px] bg-slate-100 text-slate-700 text-sm font-bold hover:bg-slate-200 transition-colors"
                         >
                           Onayı Kaldır
                         </button>
                      )}
                      
                      <button 
                         onClick={() => toggleSuspension(selectedUser.id, !!selectedUser.suspended)} 
                         className={`w-full p-4 rounded-[24px] text-sm font-bold transition-colors border-2 ${selectedUser.suspended ? 'border-emerald-200 text-emerald-700 hover:bg-emerald-50' : 'border-amber-200 text-amber-700 hover:bg-amber-50'}`}
                       >
                         {selectedUser.suspended ? 'Hesabı Yeniden Aktifleştir' : 'Hesabı Askıya Al'}
                       </button>

                       <button 
                         onClick={() => deleteUser(selectedUser.id)} 
                         className="w-full p-4 rounded-[24px] text-rose-600 text-sm font-bold hover:bg-rose-50 transition-colors border-2 border-rose-100"
                       >
                         Kullanıcıyı Sil
                       </button>
                    </div>
                 </section>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
};

const AIAnalyticsTab = () => {
  const [loading, setLoading] = useState(true);
  const [chatMetrics, setChatMetrics] = useState<any>({
    totalMessages: 0,
    moduleDistribution: {},
    urgencyCounts: { GREEN: 0, YELLOW: 0, ORANGE: 0, RED: 0 },
    avgLength: 0,
    redAlerts: []
  });

  useEffect(() => {
    const fetchAI = async () => {
      try {
        const snap = await getDocs(collection(db, 'chats'));
        let totalMsgs = 0;
        const modules: any = {};
        const urgency = { GREEN: 0, YELLOW: 0, ORANGE: 0, RED: 0 };
        const alerts: any[] = [];

        snap.docs.forEach(doc => {
          const data = doc.data();
          const msgCount = data.messages?.length || 0;
          totalMsgs += msgCount;

          const mod = data.mode || 'pet_sahibi';
          modules[mod] = (modules[mod] || 0) + 1;

          if (data.urgencyLevel) {
            const level = data.urgencyLevel.replace('KIRMIZI', 'RED').replace('TURUNCU', 'ORANGE').replace('SARI', 'YELLOW').replace('YEŞİL', 'GREEN') as any;
            (urgency as any)[level] = ((urgency as any)[level] || 0) + 1;
            
            if (level === 'RED') {
              alerts.push({ id: doc.id, ...data });
            }
          }
        });

        setChatMetrics({
          totalMessages: totalMsgs,
          moduleDistribution: modules,
          urgencyCounts: urgency,
          avgLength: snap.size > 0 ? Math.round(totalMsgs / snap.size) : 0,
          redAlerts: alerts.sort((a,b) => (b.createdAt?.seconds || 0) - (a.createdAt?.seconds || 0)).slice(0, 10)
        });

      } catch (err) {
        console.error(err);
      } finally {
        setLoading(false);
      }
    };
    fetchAI();
  }, []);

  if (loading) return <div className="h-96 bg-slate-100 rounded-[40px] animate-pulse" />;

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
      <div className="lg:col-span-8 space-y-8">
        <div className="bg-white p-8 rounded-[40px] border border-slate-100 shadow-sm grid grid-cols-2 gap-8">
           <div>
              <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-1">Toplam İşlenen Mesaj</p>
              <h3 className="text-4xl font-display font-black text-indigo-600">{chatMetrics.totalMessages}</h3>
           </div>
           <div>
              <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-1">Ort. Diyalog Uzunluğu</p>
              <h3 className="text-4xl font-display font-black text-slate-900">{chatMetrics.avgLength} <span className="text-xs text-slate-400 font-bold uppercase tracking-widest ml-1">MSG</span></h3>
           </div>
        </div>

        <div className="bg-white p-8 rounded-[40px] border border-slate-100 shadow-sm">
           <h3 className="text-xl font-display font-black text-slate-900 uppercase tracking-tight mb-8">Modül Bazlı Kullanım</h3>
           {(() => {
             const totalSessions = Object.values((chatMetrics.moduleDistribution || {}) as Record<string, unknown>).reduce<number>((acc, v) => acc + (Number(v) || 0), 0);
             return (
               <div className="space-y-6">
                 <ProgressBar label="Pet Sahibi AI" count={chatMetrics.moduleDistribution.pet_sahibi || 0} total={totalSessions} icon={MessageSquare} color="indigo" />
                 <ProgressBar label="Veteriner Klinik AI" count={chatMetrics.moduleDistribution.veteriner_klinik || 0} total={totalSessions} icon={Stethoscope} color="rose" />
                 <ProgressBar label="Beslenme Analizi" count={chatMetrics.moduleDistribution.nutrition || 0} total={totalSessions} icon={PieChart} color="emerald" />
                 <ProgressBar label="Pet Shop / Mağaza" count={chatMetrics.moduleDistribution.pet_shop || 0} total={totalSessions} icon={TrendingUp} color="amber" />
                 <ProgressBar label="Kuaför & Stil AI" count={chatMetrics.moduleDistribution.pet_kuafor || 0} total={totalSessions} icon={Scissors} color="amber" />
                 <ProgressBar label="Eczane AI" count={chatMetrics.moduleDistribution.pharmacy_panel || 0} total={totalSessions} icon={Pill} color="emerald" />
               </div>
             );
           })()}
        </div>
        
        <div className="bg-rose-50 p-8 rounded-[40px] border border-rose-100 border-dashed">
           <div className="flex items-center gap-3 mb-6">
              <ShieldAlert className="w-6 h-6 text-rose-600" />
              <h3 className="text-xl font-display font-black text-rose-900 uppercase tracking-tight">Son Kırmızı Alarmlar</h3>
           </div>
           <div className="space-y-3">
              {chatMetrics.redAlerts.map((alert: any) => (
                <div key={alert.id} className="bg-white p-4 rounded-2xl flex items-center justify-between border border-rose-100">
                   <div className="flex items-center gap-4">
                      <div className="w-2 h-2 rounded-full bg-rose-500 animate-pulse" />
                      <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest">{alert.createdAt?.toDate?.()?.toLocaleString('tr-TR') || '-'}</p>
                   </div>
                   <p className="text-xs font-bold text-slate-700">AI Tarafından Acil Reaksiyon Önerildi</p>
                </div>
              ))}
           </div>
        </div>
      </div>

      <div className="lg:col-span-4 space-y-6">
         <div className="bg-emerald-50 p-6 rounded-[32px] border border-emerald-100">
            <div className="flex items-center justify-between mb-2">
               <p className="text-[10px] font-black text-emerald-600 uppercase tracking-widest">GÜVENLİ (YEŞİL)</p>
               <h4 className="text-2xl font-black text-slate-900">{chatMetrics.urgencyCounts.GREEN}</h4>
            </div>
            <div className="h-1 w-full bg-emerald-200 rounded-full" />
         </div>
         <div className="bg-amber-50 p-6 rounded-[32px] border border-amber-100">
            <div className="flex items-center justify-between mb-2">
               <p className="text-[10px] font-black text-amber-600 uppercase tracking-widest">UFAK RİSK (SARI)</p>
               <h4 className="text-2xl font-black text-slate-900">{chatMetrics.urgencyCounts.YELLOW}</h4>
            </div>
            <div className="h-1 w-full bg-amber-200 rounded-full" />
         </div>
         <div className="bg-orange-50 p-6 rounded-[32px] border border-orange-100">
            <div className="flex items-center justify-between mb-2">
               <p className="text-[10px] font-black text-orange-600 uppercase tracking-widest">ÖNEMLİ (TURUNCU)</p>
               <h4 className="text-2xl font-black text-slate-900">{chatMetrics.urgencyCounts.ORANGE}</h4>
            </div>
            <div className="h-1 w-full bg-orange-200 rounded-full" />
         </div>
         <div className="bg-rose-600 p-6 rounded-[32px] shadow-xl shadow-rose-200 text-white">
            <div className="flex items-center justify-between mb-2">
               <p className="text-[10px] font-black uppercase tracking-widest opacity-80">KRİTİK (KIRMIZI)</p>
               <h4 className="text-2xl font-black">{chatMetrics.totalMessages > 0 ? Math.round((chatMetrics.urgencyCounts.RED / chatMetrics.totalMessages) * 100) : 0}%</h4>
            </div>
            <p className="text-[40px] font-display font-black leading-none mb-1">{chatMetrics.urgencyCounts.RED}</p>
            <p className="text-[10px] font-bold uppercase tracking-widest opacity-60">Son 30 Gün Toplamı</p>
         </div>
      </div>
    </div>
  );
};

const ClinicsTab = ({ logAction }: { logAction: any }) => {
  const [clinics, setClinics] = useState<UserRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');

  useEffect(() => {
    const q = query(collection(db, 'users'), where('role', '==', 'veteriner'));
    const unsub = onSnapshot(q, 
      (snap) => {
        setClinics(snap.docs.map(doc => ({ id: doc.id, ...doc.data() } as UserRecord)));
        setLoading(false);
      },
      (err) => {
        logFirestoreError(err, OperationType.LIST, 'users/veteriner');
        setLoading(false);
      }
    );
    return () => unsub();
  }, []);

  const verifyClinic = async (uid: string, status: boolean) => {
    try {
      await updateDoc(doc(db, 'users', uid), { verified: status });
      const c = clinics.find(x => x.id === uid);
      logAction(status ? 'kliniği onayladı' : 'kliniğin onayını kaldırdı', uid, c?.clinicName || c?.displayName || c?.email);
    } catch(err) {
      console.error(err);
    }
  };

  const filteredClinics = useMemo(() => {
    return clinics.filter(c => {
      const term = searchTerm.toLowerCase();
      return (
        c.clinicName?.toLowerCase().includes(term) ||
        c.email?.toLowerCase().includes(term) ||
        c.displayName?.toLowerCase().includes(term)
      );
    });
  }, [clinics, searchTerm]);

  if (loading) return <div className="h-96 bg-slate-100 rounded-[40px] animate-pulse" />;

  return (
    <div className="space-y-8">
      {/* Search Header */}
      <div className="bg-white p-6 rounded-[32px] border border-slate-100 shadow-sm">
         <div className="relative w-full md:w-96">
            <Search className="w-5 h-5 absolute left-4 top-1/2 -translate-y-1/2 text-slate-400" />
            <input 
              type="text" 
              placeholder="Klinik veya Yetkili Ara..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="pl-11 pr-4 py-3 bg-slate-50 border border-slate-100 rounded-2xl text-sm font-bold w-full outline-none focus:ring-2 focus:ring-indigo-500/20"
            />
         </div>
      </div>

      {/* Pending Approval */}
      <section>
         <h3 className="text-sm font-black text-slate-400 uppercase tracking-[0.2em] mb-4">Onay Bekleyenler ({filteredClinics.filter(c => !c.verified).length})</h3>
         <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {filteredClinics.filter(c => !c.verified).length === 0 ? (
              <div className="col-span-full p-12 bg-white rounded-[40px] border border-dashed border-slate-200 text-center text-slate-400 font-bold">
                 Bekleyen veya aranan kriterlere uygun onay bulunmamaktadır.
              </div>
            ) : filteredClinics.filter(c => !c.verified).map(c => (
              <div key={c.id} className="bg-white p-6 rounded-[32px] border-2 border-amber-100 shadow-sm space-y-4">
                 <div className="flex items-center gap-4">
                    <div className="w-12 h-12 bg-amber-50 text-amber-600 rounded-2xl flex items-center justify-center font-black text-xl">
                      {c.clinicName?.[0] || 'V'}
                    </div>
                    <div>
                       <h4 className="font-bold text-slate-900">{c.clinicName || 'İsimsiz Klinik'}</h4>
                       <p className="text-[10px] text-slate-400 font-bold uppercase tracking-widest">{c.email}</p>
                    </div>
                 </div>
                 <div className="flex gap-2">
                    <button 
                      onClick={() => verifyClinic(c.id, true)} 
                      className="flex-1 py-3 bg-emerald-600 text-white rounded-xl font-bold text-xs hover:bg-emerald-700 transition-all active:scale-95"
                    >
                      Onayla
                    </button>
                    <button 
                      onClick={() => verifyClinic(c.id, false)}
                      className="flex-1 py-3 bg-slate-100 text-slate-400 rounded-xl font-bold text-xs hover:bg-slate-200 transition-all"
                    >
                      Reddet
                    </button>
                 </div>
              </div>
            ))}
         </div>
      </section>

      {/* Verified Clinics */}
      <section>
         <h3 className="text-sm font-black text-slate-400 uppercase tracking-[0.2em] mb-4">Onaylı Klinikler ({filteredClinics.filter(c => c.verified).length})</h3>
         <div className="bg-white rounded-[40px] border border-slate-100 shadow-sm overflow-hidden">
            <table className="w-full text-left">
              <thead className="bg-slate-50/50 text-[10px] font-black uppercase tracking-widest text-slate-400 border-b border-slate-100">
                <tr>
                   <th className="px-8 py-5">Klinik</th>
                   <th className="px-6 py-5">Kayıt Türü</th>
                   <th className="px-6 py-5">Kayıt Tarihi</th>
                   <th className="px-6 py-5 text-right">İşlemler</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-50">
                {filteredClinics.filter(c => c.verified).length === 0 ? (
                  <tr>
                    <td colSpan={4} className="px-8 py-10 text-center text-slate-400 font-bold">Kayıtlı klinik bulunamadı.</td>
                  </tr>
                ) : filteredClinics.filter(c => c.verified).map(c => (
                  <tr key={c.id} className="hover:bg-slate-50/50 transition-colors">
                    <td className="px-8 py-5">
                       <div className="flex items-center gap-4">
                          <div className="w-10 h-10 rounded-xl bg-indigo-50 text-indigo-600 flex items-center justify-center font-bold">
                             {c.clinicName?.[0] || 'V'}
                          </div>
                          <div>
                            <p className="font-bold text-slate-900 text-sm">{c.clinicName || 'Veteriner Hekim'}</p>
                            <p className="text-xs text-slate-400 font-medium">{c.email}</p>
                          </div>
                       </div>
                    </td>
                    <td className="px-6 py-5">
                       <span className="px-3 py-1 rounded-full text-[9px] font-black uppercase tracking-widest bg-emerald-100 text-emerald-700">
                          ONAYLI PROFİL
                       </span>
                    </td>
                    <td className="px-6 py-5 text-xs font-bold text-slate-400">
                       {c.createdAt?.toDate?.()?.toLocaleDateString('tr-TR') || '-'}
                    </td>
                    <td className="px-8 py-5 text-right">
                       <button 
                         onClick={() => verifyClinic(c.id, false)}
                         className="p-2 text-rose-400 hover:text-rose-600 transition-colors"
                        >
                         Onayı Kaldır
                       </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
         </div>
      </section>
    </div>
  );
};

const SystemTab = ({ logAction }: { logAction: any }) => {
  const [loading, setLoading] = useState(true);
  const [latency, setLatency] = useState<number | null>(null);
  const [announcements, setAnnouncements] = useState<Announcement[]>([]);
  const [showAnnounceModal, setShowAnnounceModal] = useState(false);
  const [newAnnounce, setNewAnnounce] = useState({ title: '', body: '', targetRole: 'all' as any });

  useEffect(() => {
    // Ping test
    const startTime = Date.now();
    getDocs(query(collection(db, 'users'), limit(1)))
      .then(() => {
        setLatency(Date.now() - startTime);
      })
      .catch(console.error);

    // Announcements
    const unsub = onSnapshot(query(collection(db, 'announcements'), orderBy('createdAt', 'desc')), 
      (snap) => {
        setAnnouncements(snap.docs.map(d => ({ id: d.id, ...d.data() } as Announcement)));
        setLoading(false);
      },
      (err) => {
        logFirestoreError(err, OperationType.LIST, 'announcements');
        setLoading(false);
      }
    );

    return () => unsub();
  }, []);

  const exportToCSV = async (type: 'users' | 'chats') => {
    const snap = await getDocs(collection(db, type));
    const data = snap.docs.map(d => ({ id: d.id, ...d.data() }));
    if(data.length === 0) return;

    const headers = Object.keys(data[0]);
    const csvContent = [
      headers.join(','),
      ...data.map(row => headers.map(header => JSON.stringify((row as any)[header] || '')).join(','))
    ].join('\n');

    const blob = new Blob(['\uFEFF' + csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `patisaglik_${type}_${new Date().toISOString().split('T')[0]}.csv`;
    link.click();
    URL.revokeObjectURL(url);
  };

  const createAnnouncement = async () => {
    if(!newAnnounce.title || !newAnnounce.body) return;
    await addDoc(collection(db, 'announcements'), {
      ...newAnnounce,
      isActive: true,
      createdAt: serverTimestamp(),
      createdBy: auth.currentUser?.uid
    });
    logAction('yeni sistem duyurusu yayınladı', '', newAnnounce.title);
    setNewAnnounce({ title: '', body: '', targetRole: 'all' });
    setShowAnnounceModal(false);
  };

  const deleteAnnouncement = async (id: string) => {
    try {
      const ann = announcements.find(x => x.id === id);
      await deleteDoc(doc(db, 'announcements', id));
      logAction('sistem duyurusunu sildi', id, ann?.title);
    } catch(err) {
      console.error(err);
    }
  };

  if (loading) return <div className="h-96 bg-slate-100 rounded-[40px] animate-pulse" />;

  return (
    <div className="space-y-8">
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
         <div className="bg-white p-8 rounded-[40px] border border-slate-100 shadow-sm">
            <div className="flex items-center justify-between mb-4">
               <HardDrive className="w-8 h-8 text-indigo-600" />
               <div className="flex items-center gap-2">
                  <div className="w-2 h-2 rounded-full bg-emerald-500 animate-ping" />
                  <span className="text-[10px] font-black text-emerald-600 uppercase tracking-widest">Canlı</span>
               </div>
            </div>
            <h4 className="text-xl font-display font-black text-slate-900 uppercase">Firestore Ping</h4>
            <p className="text-3xl font-black text-indigo-600 mt-2">{latency} <span className="text-xs text-slate-400 font-black uppercase tracking-[0.2em] -ml-2">ms</span></p>
         </div>

         <div className="bg-white p-8 rounded-[40px] border border-slate-100 shadow-sm flex flex-col justify-between">
            <h4 className="text-sm font-black text-slate-400 uppercase tracking-widest mb-4">Veri Dışa Aktar (CSV)</h4>
            <div className="flex gap-2">
               <button onClick={() => exportToCSV('users')} className="flex-1 py-3 bg-slate-900 text-white rounded-xl font-bold text-[10px] uppercase tracking-widest hover:bg-slate-800 transition-all flex items-center justify-center gap-2">
                  <Download className="w-3.5 h-3.5" /> Kullanıcılar
               </button>
               <button onClick={() => exportToCSV('chats')} className="flex-1 py-3 bg-slate-100 text-slate-600 rounded-xl font-bold text-[10px] uppercase tracking-widest hover:bg-slate-200 transition-all flex items-center justify-center gap-2">
                  <Download className="w-3.5 h-3.5" /> Sohbetler
               </button>
            </div>
         </div>

         <div className="bg-indigo-600 p-8 rounded-[40px] text-white shadow-xl shadow-indigo-100 flex items-center justify-between">
            <div className="space-y-2">
               <h4 className="text-xl font-display font-black uppercase tracking-tight">Duyuru Yönetimi</h4>
               <p className="text-indigo-100 text-xs font-medium">Sistem çapında bildirimler yayınlayın.</p>
            </div>
            <button 
              onClick={() => setShowAnnounceModal(true)}
              className="w-12 h-12 bg-white/20 rounded-2xl flex items-center justify-center hover:bg-white/30 transition-all backdrop-blur-sm shadow-xl"
            >
               <Plus className="w-6 h-6" />
            </button>
         </div>
      </div>

      <section>
         <h3 className="text-sm font-black text-slate-400 uppercase tracking-[0.2em] mb-4">Duyuru Kayıtları</h3>
         <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {announcements.map(ann => (
              <div key={ann.id} className="bg-white p-8 rounded-[32px] border border-slate-100 shadow-sm relative group overflow-hidden">
                 <div className="flex items-center justify-between mb-4">
                    <span className="px-3 py-1 bg-indigo-50 text-indigo-600 rounded-full text-[9px] font-black uppercase tracking-widest">
                       {ann.targetRole}
                    </span>
                    <button 
                      onClick={() => deleteAnnouncement(ann.id)}
                      className="p-2 text-slate-300 hover:text-rose-500 transition-colors opacity-0 group-hover:opacity-100"
                    >
                       <Trash2 className="w-4 h-4" />
                    </button>
                 </div>
                 <h4 className="text-lg font-black text-slate-900 mb-2">{ann.title}</h4>
                 <p className="text-sm text-slate-500 font-medium leading-relaxed italic line-clamp-2">{ann.body}</p>
                 <div className="mt-6 pt-4 border-t border-slate-50 flex items-center justify-between text-[10px] font-bold text-slate-400">
                    <span>{ann.createdAt?.toDate?.().toLocaleDateString('tr-TR') || '-'}</span>
                    <div className="flex items-center gap-1">
                       <CheckCircle2 className="w-3 h-3 text-emerald-500" /> Aktif
                    </div>
                 </div>
              </div>
            ))}
         </div>
      </section>

      {/* Announcement Modal */}
      <AnimatePresence>
        {showAnnounceModal && (
          <div className="fixed inset-0 z-[200] flex items-center justify-center p-6 bg-slate-900/60 backdrop-blur-md">
            <motion.div 
              initial={{ opacity: 0, scale: 0.95, y: 20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 20 }}
              className="w-full max-w-lg bg-white rounded-[40px] shadow-2xl overflow-hidden"
            >
              <div className="px-8 py-6 bg-indigo-600 text-white flex items-center justify-between">
                 <h3 className="text-xl font-display font-black uppercase tracking-tight">Yeni Duyuru</h3>
                 <button onClick={() => setShowAnnounceModal(false)}><X className="w-6 h-6" /></button>
              </div>
              <div className="p-8 space-y-6">
                 <div>
                    <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-2 block">Başlık</label>
                    <input 
                      type="text" 
                      value={newAnnounce.title}
                      onChange={(e) => setNewAnnounce({...newAnnounce, title: e.target.value})}
                      className="w-full px-5 py-4 bg-slate-50 border border-slate-100 rounded-2xl font-bold text-slate-900 outline-none focus:ring-2 focus:ring-indigo-500/20" 
                    />
                 </div>
                 <div>
                    <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-2 block">Hedef Kitle</label>
                    <select 
                      value={newAnnounce.targetRole}
                      onChange={(e) => setNewAnnounce({...newAnnounce, targetRole: e.target.value as any})}
                      className="w-full px-5 py-4 bg-slate-50 border border-slate-100 rounded-2xl font-bold text-slate-900 outline-none"
                    >
                      <option value="all">Herkes</option>
                      <option value="pet_sahibi">Pet Sahipleri</option>
                      <option value="veteriner">Veterinerler</option>
                      <option value="pet_shop">Pet Shoplar</option>
                      <option value="kuafor">Kuaförler</option>
                      <option value="eczane">Eczaneler</option>
                    </select>
                 </div>
                 <div>
                    <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-2 block">Mesaj İçeriği</label>
                    <textarea 
                      value={newAnnounce.body}
                      onChange={(e) => setNewAnnounce({...newAnnounce, body: e.target.value})}
                      className="w-full px-5 py-4 bg-slate-50 border border-slate-100 rounded-2xl font-bold text-slate-900 outline-none focus:ring-2 focus:ring-indigo-500/20 h-32 resize-none" 
                    />
                 </div>
                 <button 
                   onClick={createAnnouncement}
                   disabled={!newAnnounce.title || !newAnnounce.body}
                   className="w-full py-5 bg-indigo-600 text-white rounded-[24px] font-black uppercase tracking-widest text-sm hover:bg-indigo-700 transition-all shadow-xl shadow-indigo-100 disabled:opacity-50"
                 >
                   Duyuruyu Yayınla
                 </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
};

import { VetVerificationQueue } from './admin/VetVerificationQueue';

// --- MAIN ADMIN PANEL ---

export const AdminPanel: React.FC = () => {
  const { isAdmin } = useAuth();
  const [activeTab, setActiveTab] = useState<'overview' | 'users' | 'analytics' | 'clinics' | 'system' | 'landing' | 'verification' | 'logs'>('overview');

  const logAction = async (action: string, targetId?: string, targetName?: string, details?: string) => {
    try {
      await addDoc(collection(db, 'admin_logs'), {
        adminId: auth.currentUser?.uid,
        adminName: auth.currentUser?.displayName || auth.currentUser?.email || 'Admin',
        action,
        targetId,
        targetName,
        details,
        timestamp: serverTimestamp()
      });
    } catch (err) {
      console.error('Log error:', err);
    }
  };

  if (!isAdmin) {
    return (
      <div className="min-h-[60vh] flex flex-col items-center justify-center text-center p-8 bg-white rounded-[40px] border border-slate-100 shadow-sm">
        <Lock className="w-16 h-16 text-rose-500 mb-6" />
        <h2 className="text-3xl font-display font-black text-slate-900 uppercase tracking-tight">Yetkisiz Erişim</h2>
        <p className="text-slate-500 font-medium max-w-xs mx-auto mt-2">Bu panele yalnızca sistem yöneticileri erişebilir.</p>
        <button onClick={() => window.location.href = '/'} className="mt-8 px-8 py-4 bg-slate-900 text-white rounded-2xl font-bold transition-all hover:bg-slate-800 shadow-xl shadow-slate-200">
          Ana Sayfaya Dön
        </button>
      </div>
    );
  }

  return (
    <div className="max-w-[1600px] mx-auto p-4 md:p-8 flex flex-col md:flex-row gap-8 pb-32">
      {/* Sidebar Navigation */}
      <div className="w-full md:w-64 shrink-0 flex flex-col">
        <div className="mb-8">
           <h1 className="text-2xl font-display font-black text-slate-900 leading-tight flex items-center gap-3">
              <Shield className="w-8 h-8 text-indigo-600" />
              Sistem Merkezi
           </h1>
           <p className="text-slate-500 font-medium text-[11px] mt-2">PatiSağlık AI - Genel Yönetim</p>
        </div>

        <div className="flex bg-white p-4 rounded-[32px] border border-slate-100 shadow-sm flex-col gap-2 flex-wrap sm:flex-nowrap sm:flex-row md:flex-col sm:overflow-x-auto md:overflow-visible no-scrollbar">
           {[
             { id: 'overview', label: 'Genel Bakış', icon: Activity },
             { id: 'users', label: 'Kullanıcılar', icon: Users },
             { id: 'analytics', label: 'AI Analitik', icon: Sparkles },
             { id: 'clinics', label: 'Klinikler', icon: Stethoscope },
             { id: 'verification', label: 'Doğrulama', icon: ShieldCheck },
             { id: 'logs', label: 'İşlem Günlüğü', icon: Activity },
             { id: 'system', label: 'Sistem', icon: HardDrive },
             { id: 'landing', label: 'Sayfa Düzeni', icon: Layout }
           ].map(tab => (
             <button
               key={tab.id}
               onClick={() => setActiveTab(tab.id as any)}
               className={`flex items-center gap-3 px-6 py-4 rounded-2xl text-[11px] font-black uppercase tracking-widest transition-all whitespace-nowrap ${
                 activeTab === tab.id 
                   ? 'bg-slate-900 text-white shadow-xl shadow-slate-200 translate-y-[-2px] md:translate-y-0 md:translate-x-1' 
                   : 'text-slate-400 hover:text-slate-600 hover:bg-slate-50'
               }`}
             >
               <tab.icon className="w-4 h-4" />
               {tab.label}
             </button>
           ))}
        </div>
      </div>

      {/* Main Content */}
      <div className="flex-1 min-w-0 space-y-8">
        {/* Header / Info */}
        <div className="flex items-center justify-between bg-white p-4 px-6 rounded-[24px] border border-slate-100 shadow-sm hidden md:flex">
           <div className="flex items-center gap-3">
              <div className="w-2 h-2 rounded-full bg-emerald-500 animate-ping" />
              <div className="text-[10px] font-black text-slate-400 uppercase tracking-widest">
                 Sistem Aktif ve Çalışıyor
              </div>
           </div>
           <div className="px-4 py-2 bg-slate-50 border border-slate-200 rounded-xl text-[10px] font-black text-slate-400">
              V1.4.2
           </div>
        </div>

        <AnimatePresence mode="wait">
          <motion.div
             key={activeTab}
             initial={{ opacity: 0, y: 10 }}
             animate={{ opacity: 1, y: 0 }}
             exit={{ opacity: 0, y: -10 }}
             transition={{ duration: 0.2 }}
          >
             {activeTab === 'overview' && <OverviewTab />}
             {activeTab === 'users' && <UsersTab logAction={logAction} />}
             {activeTab === 'analytics' && <AIAnalyticsTab />}
             {activeTab === 'clinics' && <ClinicsTab logAction={logAction} />}
             {activeTab === 'verification' && <VetVerificationQueue />}
             {activeTab === 'system' && <SystemTab logAction={logAction} />}
             {activeTab === 'landing' && <LandingPageEditor />}
             {activeTab === 'logs' && <AdminLogsTab />}
          </motion.div>
        </AnimatePresence>
      </div>
    </div>
  );
};

const AdminLogsTab = () => {
  const [logs, setLogs] = useState<AdminLog[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const q = query(collection(db, 'admin_logs'), orderBy('timestamp', 'desc'), limit(50));
    const unsub = onSnapshot(q, (snap) => {
      setLogs(snap.docs.map(doc => ({ id: doc.id, ...doc.data() } as AdminLog)));
      setLoading(false);
    }, (error) => {
      logFirestoreError(error, OperationType.LIST, 'admin_logs');
      setLoading(false);
    });
    return () => unsub();
  }, []);

  if (loading) return <div className="h-96 bg-slate-100 rounded-[40px] animate-pulse" />;

  return (
    <div className="space-y-6">
      <div className="bg-white p-8 rounded-[40px] border border-slate-100 shadow-sm overflow-hidden">
        <h3 className="text-xl font-display font-black text-slate-900 uppercase tracking-tight mb-8">Sistem Denetim Günlüğü</h3>
        <div className="space-y-4">
          {logs.map(log => (
            <div key={log.id} className="flex items-start gap-4 p-4 hover:bg-slate-50 rounded-2xl transition-colors border border-transparent hover:border-slate-100">
               <div className="p-2 bg-slate-100 rounded-xl text-slate-600">
                  <Activity className="w-4 h-4" />
               </div>
               <div className="flex-1">
                  <div className="flex items-center justify-between">
                     <p className="text-sm font-bold text-slate-900">
                        <span className="text-indigo-600">{log.adminName}</span> {log.action}
                        {log.targetName && <span className="text-slate-400"> → {log.targetName}</span>}
                     </p>
                     <span className="text-[10px] font-bold text-slate-400 uppercase">
                        {log.timestamp?.toDate?.().toLocaleString('tr-TR') || '-'}
                     </span>
                  </div>
                  {log.details && <p className="text-xs text-slate-500 mt-1">{log.details}</p>}
               </div>
            </div>
          ))}
          {logs.length === 0 && <div className="text-center p-12 text-slate-400 font-bold">Henüz işlem kaydı bulunmamaktadır.</div>}
        </div>
      </div>
    </div>
  );
};
