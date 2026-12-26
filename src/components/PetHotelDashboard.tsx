import React, { useState } from 'react';
import { 
  Home, 
  Calendar, 
  Camera, 
  Users, 
  Clock, 
  Plus, 
  ChevronRight, 
  Activity, 
  Utensils,
  Pill,
  CheckCircle2,
  AlertCircle
} from 'lucide-react';
import { motion } from 'motion/react';

interface BoardingRecord {
  id: string;
  petName: string;
  petType: string;
  room: string;
  checkIn: string;
  checkOut: string;
  status: 'active' | 'upcoming' | 'completed';
  lastStatus: string;
}

export const PetHotelDashboard: React.FC = () => {
  const [activeTab, setActiveTab] = useState<'rooms' | 'bookings' | 'daily' | 'settings'>('rooms');

  const records: BoardingRecord[] = [
    { id: '1', petName: 'Zeytin', petType: 'Köpek', room: 'A-01 (VIP)', checkIn: '2024-05-18', checkOut: '2024-05-22', status: 'active', lastStatus: 'Yemeğini yedi, keyfi yerinde.' },
    { id: '2', petName: 'Duman', petType: 'Kedi', room: 'C-04 (Standart)', checkIn: '2024-05-19', checkOut: '2024-05-21', status: 'active', lastStatus: 'Biraz stresli ama sağlıklı.' },
    { id: '3', petName: 'Pamuk', petType: 'Kedi', room: 'C-02 (Garden)', checkIn: '2024-05-25', checkOut: '2024-05-28', status: 'upcoming', lastStatus: 'Rezervasyon Onaylandı' },
  ];

  return (
    <div className="flex h-[calc(100vh-140px)] bg-white overflow-hidden rounded-[40px] border border-slate-200 shadow-2xl relative">
      {/* Sidebar */}
      <aside className="w-72 border-r border-slate-100 flex flex-col bg-slate-50/50">
        <div className="p-8 pb-4">
          <div className="flex items-center gap-3 mb-2">
            <div className="w-10 h-10 bg-indigo-600 rounded-2xl flex items-center justify-center text-white shadow-lg shadow-indigo-200">
               <Home className="w-6 h-6" />
            </div>
            <div>
               <h2 className="text-xl font-display font-black text-slate-900 leading-none">Pati Otel</h2>
               <span className="text-[10px] font-black text-indigo-600 uppercase tracking-widest leading-none">Cloud Suite</span>
            </div>
          </div>
          <p className="text-[10px] font-black text-slate-400 uppercase tracking-[0.2em] mt-8 mb-4">OTEL YÖNETİMİ</p>
        </div>

        <nav className="flex-1 px-4 space-y-1">
          {[
            { id: 'rooms', label: 'Oda Durumu', icon: Home },
            { id: 'bookings', label: 'Rezervasyonlar', icon: Calendar },
            { id: 'daily', label: 'Günlük Takip', icon: Camera },
            { id: 'settings', label: 'Ayarlar', icon: Users },
          ].map((item) => (
            <button
              key={item.id}
              onClick={() => setActiveTab(item.id as any)}
              className={`w-full flex items-center gap-4 px-6 py-4 rounded-2xl transition-all group ${
                activeTab === item.id 
                  ? 'bg-white text-indigo-600 shadow-sm border border-slate-100' 
                  : 'text-slate-500 hover:bg-white/50'
              }`}
            >
              <item.icon className={`w-5 h-5 ${activeTab === item.id ? 'text-indigo-500' : 'text-slate-400 group-hover:text-slate-600'}`} />
              <span className="text-xs font-black uppercase tracking-tight">{item.label}</span>
              {activeTab === item.id && <div className="ml-auto w-1.5 h-1.5 bg-indigo-500 rounded-full" />}
            </button>
          ))}
        </nav>
      </aside>

      {/* Main Content */}
      <main className="flex-1 flex flex-col bg-white overflow-hidden">
        <header className="px-10 py-8 border-b border-slate-50 flex items-center justify-between">
           <div>
              <h1 className="text-3xl font-display font-black text-slate-900 italic">
                 {activeTab === 'rooms' && 'Odalar & Müsaitlik'}
                 {activeTab === 'bookings' && 'Rezervasyon Akışı'}
                 {activeTab === 'daily' && 'Video & Foto Günlüğü'}
                 {activeTab === 'settings' && 'Otel Yapılandırması'}
              </h1>
              <div className="flex items-center gap-2 mt-1">
                 <span className="w-2 h-2 bg-emerald-500 rounded-full animate-pulse" />
                 <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest leading-none">Anlık Doluluk: %85</p>
              </div>
           </div>
           
           <button className="flex items-center gap-2 px-8 py-4 bg-slate-900 text-white rounded-2xl font-black text-[10px] uppercase tracking-widest hover:bg-slate-800 transition-all shadow-xl shadow-slate-100">
              <Plus className="w-4 h-4" /> YENİ KONAKLAMA
           </button>
        </header>

        <div className="flex-1 overflow-y-auto p-10 space-y-8 bg-slate-50/20">
           {activeTab === 'rooms' && (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 text-left">
                 {records.filter(r => r.status === 'active').map((r) => (
                    <div key={r.id} className="bg-white rounded-[40px] border border-slate-100 p-8 shadow-sm group hover:border-indigo-200 transition-all hover:shadow-xl">
                       <div className="flex items-center justify-between mb-8">
                          <div className="px-4 py-1.5 bg-indigo-50 text-indigo-600 rounded-xl text-[10px] font-black uppercase tracking-widest">
                             {r.room}
                          </div>
                          <button className="p-2 hover:bg-slate-50 rounded-lg transition-colors">
                             <Camera className="w-4 h-4 text-slate-300 group-hover:text-amber-500" />
                          </button>
                       </div>
                       
                       <div className="flex items-center gap-4 mb-8">
                          <div className="w-16 h-16 bg-slate-100 rounded-2xl flex items-center justify-center font-display font-black text-slate-400">
                             {r.petName[0]}
                          </div>
                          <div>
                             <h4 className="text-xl font-display font-black text-slate-900">{r.petName}</h4>
                             <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">{r.petType} • {r.checkOut} ÇIKIŞ</p>
                          </div>
                       </div>

                       <div className="space-y-3 pt-6 border-t border-slate-50">
                          <div className="flex items-center gap-3 text-xs font-black text-slate-900 uppercase">
                             <Activity className="w-4 h-4 text-emerald-500" /> Aktif & Keyifli
                          </div>
                          <p className="text-[11px] text-slate-500 leading-relaxed font-medium">"{r.lastStatus}"</p>
                       </div>

                       <div className="mt-8 grid grid-cols-2 gap-3 text-center">
                          <div className="p-3 bg-slate-50 rounded-2xl">
                             <Utensils className="w-4 h-4 text-amber-500 mx-auto mb-1" />
                             <p className="text-[8px] font-black text-slate-400 uppercase">BESLENME</p>
                             <p className="text-[10px] font-black text-slate-900 uppercase">TAMAM</p>
                          </div>
                          <div className="p-3 bg-slate-50 rounded-2xl">
                             <Pill className="w-4 h-4 text-rose-500 mx-auto mb-1" />
                             <p className="text-[8px] font-black text-slate-400 uppercase">İLAÇ</p>
                             <p className="text-[10px] font-black text-slate-900 uppercase">YOK</p>
                          </div>
                       </div>
                    </div>
                 ))}
              </div>
           )}

           {activeTab === 'bookings' && (
              <div className="bg-white rounded-[40px] border border-slate-100 shadow-sm overflow-hidden text-left">
                 <div className="p-8 border-b border-slate-50 flex items-center justify-between">
                    <h3 className="text-sm font-black text-slate-900 uppercase tracking-widest">Gelecek Rezervasyonlar</h3>
                    <div className="flex gap-2">
                       <input type="text" placeholder="Ara..." className="px-4 py-2 bg-slate-50 border border-slate-100 rounded-xl text-xs outline-none focus:ring-1 focus:ring-indigo-500" />
                    </div>
                 </div>
                 <div className="divide-y divide-slate-50">
                    {records.map((r, i) => (
                       <div key={i} className="p-8 flex items-center justify-between hover:bg-slate-50/50 transition-colors">
                          <div className="flex items-center gap-6">
                             <div className="w-12 h-12 bg-slate-100 rounded-2xl flex items-center justify-center font-black text-slate-400">
                                {r.petName[0]}
                             </div>
                             <div>
                                <h4 className="text-sm font-black text-slate-900">{r.petName} <span className="text-[10px] text-slate-400 uppercase font-medium ml-2">({r.petType})</span></h4>
                                <div className="flex items-center gap-4 mt-1">
                                   <div className="flex items-center gap-1.5 text-[10px] text-slate-400 font-bold uppercase">
                                      <Clock className="w-3.5 h-3.5" /> {r.checkIn} - {r.checkOut}
                                   </div>
                                   <div className="flex items-center gap-1.5 text-[10px] text-indigo-600 font-bold uppercase">
                                      <Home className="w-3.5 h-3.5" /> {r.room}
                                   </div>
                                </div>
                             </div>
                          </div>
                          
                          <div className="flex items-center gap-4">
                             <div className={`px-4 py-1.5 rounded-full text-[10px] font-black uppercase tracking-widest bg-emerald-50 text-emerald-600`}>Onaylı</div>
                             <button className="p-3 text-slate-300 hover:text-slate-900 transition-colors">
                                <ChevronRight className="w-5 h-5" />
                             </button>
                          </div>
                       </div>
                    ))}
                 </div>
              </div>
           )}

           {activeTab === 'daily' && (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-8 text-left">
                 <div className="bg-slate-900 rounded-[40px] p-8 text-white relative overflow-hidden h-[400px] flex flex-col justify-end">
                    <img 
                      src="https://images.unsplash.com/photo-1516734212186-a967f81ad0d7?w=800&fit=crop" 
                      className="absolute inset-0 w-full h-full object-cover opacity-60" 
                      alt="Otel Kamera"
                    />
                    <div className="absolute top-8 right-8 bg-black/40 backdrop-blur-md px-4 py-1.5 rounded-xl text-[10px] font-black uppercase flex items-center gap-2">
                       <div className="w-2 h-2 bg-rose-500 rounded-full animate-ping" /> ODA C-04 CANLI
                    </div>
                    <div className="relative z-10">
                       <h3 className="text-2xl font-display font-black mb-1">Duman'ı İzliyorsunuz</h3>
                       <p className="text-xs text-white/70 font-bold uppercase tracking-widest mb-6">STANDART KEDİ ODASI</p>
                       <div className="flex gap-3">
                          <button className="flex-1 py-4 bg-white text-slate-900 rounded-2xl text-[10px] font-black uppercase tracking-widest active:scale-95 transition-transform">FOTOĞRAF ÇEK</button>
                          <button className="px-6 py-4 bg-white/20 backdrop-blur-md text-white rounded-2xl hover:bg-white/30"><Camera className="w-5 h-5" /></button>
                       </div>
                    </div>
                 </div>

                 <div className="bg-white rounded-[40px] border border-slate-100 p-8 shadow-sm flex flex-col">
                    <h3 className="text-sm font-black text-slate-900 uppercase tracking-widest mb-8">Gönderilen Günlük Durumlar</h3>
                    <div className="flex-1 space-y-6 overflow-y-auto">
                       {[
                         { pet: 'Zeytin', type: 'Fotoğraf', date: 'Bugün 14:20', msg: 'Harika bir öğle uykusu!' },
                         { pet: 'Duman', type: 'Video', date: 'Bugün 11:05', msg: 'Tırmalamayı çok sevdi.' },
                         { pet: 'Zeytin', type: 'Durum', date: 'Dün 19:40', msg: 'Akşam yemeğini bitirdi.' }
                       ].map((item, i) => (
                         <div key={i} className="flex gap-4 p-4 bg-slate-50 rounded-[32px]">
                            <div className="w-16 h-16 bg-slate-200 rounded-2xl overflow-hidden shrink-0">
                               <img src="https://images.unsplash.com/photo-1544568100-847a948585b9?w=200" className="w-full h-full object-cover" alt="History" />
                            </div>
                            <div>
                               <div className="flex items-center gap-2 mb-1">
                                  <span className="text-xs font-black text-slate-900">{item.pet}</span>
                                  <span className="text-[9px] font-bold text-indigo-600 uppercase tracking-widest">• {item.type}</span>
                               </div>
                               <p className="text-[11px] text-slate-500 font-medium mb-1">{item.msg}</p>
                               <p className="text-[9px] text-slate-300 font-bold uppercase">{item.date}</p>
                            </div>
                         </div>
                       ))}
                    </div>
                    <button className="w-full mt-8 py-5 bg-indigo-600 text-white rounded-[24px] font-black text-[10px] uppercase tracking-[0.2em] shadow-xl shadow-indigo-100">
                       HİSSEDARLARA DURUM GÖNDER
                    </button>
                 </div>
              </div>
           )}
        </div>
      </main>
    </div>
  );
};
