import React, { useState, useEffect } from 'react';
import { 
  Video, 
  VideoOff, 
  Mic, 
  MicOff, 
  PhoneOff, 
  MessageSquare, 
  Maximize2, 
  User, 
  Activity, 
  Stethoscope,
  Send,
  Zap,
  Clock,
  ExternalLink
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';

export const TelemedicineHub: React.FC = () => {
  const [isCalling, setIsCalling] = useState(false);
  const [isMuted, setIsMuted] = useState(false);
  const [isVideoOn, setIsVideoOn] = useState(true);
  const [messages, setMessages] = useState<{sender: string, text: string}[]>([
    { sender: 'Vet', text: 'Merhaba, Zeytin\'in kulağındaki akıntıyı kameradan gösterebilir misiniz?' }
  ]);
  const [inputText, setInputText] = useState('');

  const handleSendMessage = () => {
    if (!inputText.trim()) return;
    setMessages([...messages, { sender: 'User', text: inputText }]);
    setInputText('');
  };

  return (
    <div className="max-w-7xl mx-auto p-4 md:p-8 h-[calc(100vh-120px)] flex flex-col">
      {!isCalling ? (
        <div className="flex-1 flex flex-col items-center justify-center text-center max-w-2xl mx-auto space-y-8">
           <div className="w-24 h-24 bg-rose-100 text-rose-600 rounded-[32px] flex items-center justify-center animate-pulse">
              <Video className="w-12 h-12" />
           </div>
           <div>
              <h1 className="text-4xl font-display font-black text-slate-900 mb-4">Görüntülü Online Muayene</h1>
              <p className="text-slate-500 font-medium leading-relaxed">
                 Veteriner hekiminiz randevu saati başladığında görüşmeyi başlatacaktır. Lütfen tarayıcınızın kamera ve mikrofon erişimine izin verdiğinizden emin olun.
              </p>
           </div>
           
           <div className="w-full bg-white border border-slate-100 rounded-[40px] p-8 shadow-sm text-left">
              <div className="flex items-center gap-4 mb-8">
                 <div className="w-16 h-16 bg-slate-50 rounded-2xl flex items-center justify-center">
                    <User className="w-8 h-8 text-slate-400" />
                 </div>
                 <div>
                    <h4 className="text-xl font-black text-slate-900">Dr. Selin Yılmaz</h4>
                    <p className="text-xs font-bold text-rose-600 uppercase tracking-widest">Dermatoloji Uzmanı</p>
                 </div>
                 <div className="ml-auto px-4 py-2 bg-emerald-50 text-emerald-600 rounded-xl text-[10px] font-black uppercase tracking-widest flex items-center gap-2">
                    <div className="w-2 h-2 bg-emerald-500 rounded-full animate-ping" /> HAZIR
                 </div>
              </div>

              <div className="space-y-4 mb-8">
                 <div className="flex items-center justify-between text-sm py-3 border-b border-slate-50">
                    <span className="text-slate-400 font-bold uppercase tracking-widest text-[10px]">Hasta</span>
                    <span className="font-black text-slate-900">Zeytin (Terrier)</span>
                 </div>
                 <div className="flex items-center justify-between text-sm py-3 border-b border-slate-50">
                    <span className="text-slate-400 font-bold uppercase tracking-widest text-[10px]">Şikayet</span>
                    <span className="font-black text-slate-900">Kulak Kaşıntısı & Akıntı</span>
                 </div>
                 <div className="flex items-center justify-between text-sm py-3 border-b border-slate-50">
                    <span className="text-slate-400 font-bold uppercase tracking-widest text-[10px]">Randevu No</span>
                    <span className="font-black text-slate-900">#TEL-4829</span>
                 </div>
              </div>

              <button 
                onClick={() => setIsCalling(true)}
                className="w-full py-5 bg-rose-600 text-white rounded-[24px] font-black text-sm uppercase tracking-[0.2em] shadow-xl shadow-rose-200 hover:bg-rose-700 transition-all active:scale-95"
              >
                 GÖRÜŞMEYE KATIL
              </button>
           </div>
        </div>
      ) : (
        <div className="flex-1 flex gap-6 overflow-hidden">
           {/* Video Feed Area */}
           <div className="flex-1 relative bg-slate-900 rounded-[40px] overflow-hidden group shadow-2xl">
              {/* Main Remote View */}
              <div className="absolute inset-0 flex items-center justify-center">
                 <img src="https://images.unsplash.com/photo-1559839734-2b71f1536783?w=1200&fit=crop" className="w-full h-full object-cover" alt="Remote Vet" />
                 <div className="absolute top-8 left-8 flex items-center gap-3">
                    <div className="px-4 py-2 bg-black/40 backdrop-blur-md rounded-xl text-white text-[10px] font-black uppercase tracking-widest flex items-center gap-2">
                       <div className="w-1.5 h-1.5 bg-rose-500 rounded-full animate-pulse" /> CANLI • DR. SELİN
                    </div>
                    <div className="px-4 py-2 bg-black/40 backdrop-blur-md rounded-xl text-white text-[10px] font-black uppercase tracking-widest">
                       <Zap className="w-3.5 h-3.5 text-amber-400 inline mr-1" /> HD GÖRÜNTÜ
                    </div>
                 </div>
              </div>

              {/* Picture in Picture (Self View) */}
              <div className="absolute bottom-28 right-8 w-48 lg:w-64 aspect-video bg-slate-800 rounded-2xl border-2 border-white/20 overflow-hidden shadow-2xl z-20">
                 {isVideoOn ? (
                    <img src="https://images.unsplash.com/photo-1544568100-847a948585b9?w=400&fit=crop" className="w-full h-full object-cover" alt="Self Pet" />
                 ) : (
                    <div className="w-full h-full flex flex-col items-center justify-center text-white/40">
                       <VideoOff className="w-8 h-8 mb-2" />
                       <span className="text-[10px] font-bold uppercase tracking-widest">Kamera Kapalı</span>
                    </div>
                 )}
                 <div className="absolute bottom-2 left-2 px-2 py-1 bg-black/40 backdrop-blur-sm rounded-lg text-white text-[8px] font-black uppercase tracking-widest">
                    SİZ (ZEYTİN)
                 </div>
              </div>

              {/* Call Controls Overlay */}
              <div className="absolute bottom-8 left-1/2 -translate-x-1/2 flex items-center gap-4 px-8 py-4 bg-slate-900/80 backdrop-blur-2xl rounded-full border border-white/10 shadow-2xl transition-opacity group-hover:opacity-100 lg:opacity-0">
                 <button onClick={() => setIsMuted(!isMuted)} className={`p-4 rounded-full transition-all ${isMuted ? 'bg-rose-500 text-white' : 'bg-white/10 text-white hover:bg-white/20'}`}>
                    {isMuted ? <MicOff className="w-6 h-6" /> : <Mic className="w-6 h-6" />}
                 </button>
                 <button onClick={() => setIsVideoOn(!isVideoOn)} className={`p-4 rounded-full transition-all ${!isVideoOn ? 'bg-rose-500 text-white' : 'bg-white/10 text-white hover:bg-white/20'}`}>
                    {!isVideoOn ? <VideoOff className="w-6 h-6" /> : <Video className="w-6 h-6" />}
                 </button>
                 <button className="p-4 bg-white/10 text-white hover:bg-white/20 rounded-full transition-all">
                    <Maximize2 className="w-6 h-6" />
                 </button>
                 <div className="w-px h-10 bg-white/10 mx-2" />
                 <button onClick={() => setIsCalling(false)} className="p-4 bg-rose-600 text-white rounded-full hover:bg-rose-700 transition-all hover:scale-110 active:scale-95">
                    <PhoneOff className="w-6 h-6" />
                 </button>
              </div>
           </div>

           {/* Side Chat / Stats */}
           <div className="w-[400px] hidden lg:flex flex-col gap-6">
              {/* Patient Vitals Card */}
              <div className="bg-white rounded-[40px] border border-slate-100 p-8 shadow-sm">
                 <h4 className="text-xs font-black text-slate-900 uppercase tracking-widest mb-6 flex items-center gap-2">
                    <Activity className="w-4 h-4 text-rose-500" /> Tahmini Hayati Veriler
                 </h4>
                 <div className="grid grid-cols-2 gap-4">
                    <div className="p-4 bg-slate-50 rounded-2xl">
                       <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-1">Nabız (Tahmin)</p>
                       <p className="text-xl font-display font-black text-slate-900">92 <span className="text-xs text-slate-400">bpm</span></p>
                    </div>
                    <div className="p-4 bg-slate-50 rounded-2xl">
                       <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-1">Stres Seviyesi</p>
                       <p className="text-xl font-display font-black text-amber-500">Normal</p>
                    </div>
                 </div>
              </div>

              {/* Chat Panel */}
              <div className="flex-1 bg-white rounded-[40px] border border-slate-100 shadow-sm flex flex-col overflow-hidden">
                 <div className="p-6 border-b border-slate-50 flex items-center justify-between">
                    <h4 className="text-xs font-black text-slate-900 uppercase tracking-widest flex items-center gap-2">
                       <MessageSquare className="w-4 h-4 text-indigo-500" /> Görüşme Notları
                    </h4>
                    <span className="text-[9px] font-black text-slate-400 uppercase">UÇTAN UCA ŞİFRELİ</span>
                 </div>
                 
                 <div className="flex-1 overflow-y-auto p-6 space-y-4">
                    {messages.map((m, i) => (
                       <div key={i} className={`flex flex-col ${m.sender === 'User' ? 'items-end' : 'items-start'}`}>
                          <div className={`max-w-[80%] px-4 py-3 rounded-2xl text-xs font-medium leading-relaxed ${m.sender === 'User' ? 'bg-indigo-600 text-white rounded-tr-none' : 'bg-slate-100 text-slate-700 rounded-tl-none'}`}>
                             {m.text}
                          </div>
                          <span className="text-[8px] font-black text-slate-300 uppercase tracking-widest mt-1">{m.sender === 'User' ? 'SİZ' : 'DR. SELİN'}</span>
                       </div>
                    ))}
                 </div>

                 <div className="p-6 border-t border-slate-50 bg-slate-50/50">
                    <div className="flex gap-2">
                       <input 
                         type="text" 
                         value={inputText}
                         onChange={(e) => setInputText(e.target.value)}
                         onKeyPress={(e) => e.key === 'Enter' && handleSendMessage()}
                         placeholder="Mesaj gönder..." 
                         className="flex-1 bg-white border border-slate-200 rounded-xl px-4 py-2 text-xs font-medium focus:ring-2 focus:ring-indigo-500 outline-none"
                       />
                       <button onClick={handleSendMessage} className="p-2 bg-indigo-600 text-white rounded-xl hover:bg-indigo-700 transition-colors">
                          <Send className="w-4 h-4" />
                       </button>
                    </div>
                 </div>
              </div>

              {/* Recommendations */}
              <div className="bg-emerald-900 rounded-[32px] p-6 text-white overflow-hidden relative group">
                 <div className="absolute top-0 right-0 w-24 h-24 bg-white/10 rounded-full -mr-12 -mt-12" />
                 <Stethoscope className="w-8 h-8 opacity-40 mb-4" />
                 <h5 className="font-bold text-sm mb-2 uppercase tracking-wide">Dijital Epikriz</h5>
                 <p className="text-[10px] text-emerald-100 mb-4 leading-relaxed font-medium">Görüşme tamamlandığında hekiminizin önerileri ve dijital reçeteniz burada görünecek.</p>
                 <div className="flex items-center gap-2 text-[9px] font-black text-emerald-400">
                    <Clock className="w-3.5 h-3.5" /> BEKLENİYOR
                 </div>
              </div>
           </div>
        </div>
      )}
    </div>
  );
};
