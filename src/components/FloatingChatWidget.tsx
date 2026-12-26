import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { MessageSquare, X, List, Inbox, Loader2 } from 'lucide-react';
import { db } from '../lib/firebase';
import { collection, query, where, onSnapshot } from 'firebase/firestore';
import { LiveChat } from './LiveChat';
import { useAuth } from '../context/AuthContext';

interface ChatRoom {
  id: string;
  clinicName: string;
  ownerName: string;
  lastMessage: string;
  updatedAt: any;
  petOwnerId: string;
  clinicId: string;
}

interface FloatingChatWidgetProps {
  onFindClinic?: () => void;
}

export const FloatingChatWidget: React.FC<FloatingChatWidgetProps> = ({ onFindClinic }) => {
  const { user } = useAuth();
  const [isOpen, setIsOpen] = useState(false);
  const [recentChats, setRecentChats] = useState<ChatRoom[]>([]);
  const [activeChat, setActiveChat] = useState<{id: string, name: string} | null>(null);
  const [loading, setLoading] = useState(true);
  const [view, setView] = useState<'list' | 'chat'>('list');

  useEffect(() => {
    if (!user?.uid) {
      setRecentChats([]);
      setLoading(false);
      return;
    }

    setLoading(true);
    const q = query(
      collection(db, 'direct_chats'),
      where('participants', 'array-contains', user.uid)
    );

    const unsubscribe = onSnapshot(q, (snapshot) => {
      const chats = (snapshot.docs.map(doc => ({
        id: doc.id,
        ...doc.data()
      })) as ChatRoom[])
        .sort((a, b) => (b.updatedAt?.seconds ?? 0) - (a.updatedAt?.seconds ?? 0))
        .slice(0, 5);
      setRecentChats(chats);
      setLoading(false);
    }, (error) => {
      console.error('Firestore Error (direct_chats):', error.message);
      setLoading(false);
    });

    return () => unsubscribe();
  }, [user?.uid]);

  const toggleWidget = () => {
    setIsOpen(!isOpen);
    if (!isOpen && recentChats.length === 1) {
       const chat = recentChats[0];
       const name = user?.uid === chat.clinicId ? chat.ownerName : chat.clinicName;
       setActiveChat({ id: chat.id, name: name || 'Sohbet' });
       setView('chat');
    } else if (!isOpen) {
       setView('list');
    }
  };

  if (!user) return null;

  return (
    <div className="fixed bottom-6 right-6 z-[200]">
      <AnimatePresence>
        {isOpen && (
          <motion.div
            initial={{ opacity: 0, scale: 0.9, y: 20 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.9, y: 20 }}
            className="absolute bottom-20 right-0 w-[350px] md:w-[400px] h-[500px] bg-white rounded-[40px] shadow-2xl border border-slate-200 overflow-hidden"
          >
            {view === 'list' ? (
              <div className="flex flex-col h-full">
                <div className="p-6 bg-slate-900 text-white flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <Inbox className="w-5 h-5 text-indigo-400" />
                    <h3 className="font-display font-black tracking-tight">Mesajlarım</h3>
                  </div>
                  <button onClick={() => setIsOpen(false)} className="p-2 hover:bg-white/10 rounded-xl transition-colors">
                    <X className="w-5 h-5" />
                  </button>
                </div>
                
                <div className="flex-grow overflow-y-auto p-4 space-y-2 bg-slate-50/50">
                  {loading ? (
                    <div className="flex flex-col items-center justify-center h-full gap-2">
                      <Loader2 className="w-6 h-6 text-indigo-600 animate-spin" />
                      <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">Yükleniyor...</p>
                    </div>
                  ) : recentChats.length === 0 ? (
                    <div className="flex flex-col items-center justify-center h-full text-center p-8">
                      <div className="w-16 h-16 bg-white rounded-2xl flex items-center justify-center shadow-sm mb-4">
                        <MessageSquare className="w-8 h-8 text-slate-200" />
                      </div>
                      <h4 className="font-bold text-slate-900 text-sm">Henüz Sohbet Yok</h4>
                      <p className="text-xs text-slate-500 mt-2">Kliniklerden yardım almak için bir sohbet başlatın.</p>
                      <button 
                        onClick={() => { setIsOpen(false); onFindClinic?.(); }}
                        className="mt-6 px-6 py-2 bg-indigo-600 text-white rounded-xl font-bold text-xs shadow-lg shadow-indigo-100 hover:bg-indigo-700 transition-all"
                      >
                        Klinik Bul
                      </button>
                    </div>
                  ) : (
                    recentChats.map(chat => {
                      const isClinic = user?.uid === chat.clinicId;
                      const displayName = isClinic ? chat.ownerName : chat.clinicName;
                      return (
                        <button
                          key={chat.id}
                          onClick={() => {
                            setActiveChat({ id: chat.id, name: displayName });
                            setView('chat');
                          }}
                          className="w-full p-4 bg-white hover:bg-indigo-50 border border-slate-100 rounded-2xl text-left transition-all group flex items-center gap-4"
                        >
                          <div className={`w-12 h-12 rounded-xl flex items-center justify-center text-white shrink-0 shadow-sm group-hover:scale-105 transition-transform ${isClinic ? 'bg-sky-500' : 'bg-indigo-600'}`}>
                            {isClinic ? <Inbox className="w-6 h-6" /> : <MessageSquare className="w-6 h-6" />}
                          </div>
                          <div className="flex-1 min-w-0">
                            <h4 className="font-bold text-slate-900 text-sm truncate">{displayName}</h4>
                            <p className="text-xs text-slate-500 truncate mt-0.5">{chat.lastMessage || 'Yeni sohbet'}</p>
                          </div>
                          <div className="text-[9px] font-bold text-slate-300 uppercase tracking-tighter">
                            {chat.updatedAt?.seconds ? new Date(chat.updatedAt.seconds * 1000).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : ''}
                          </div>
                        </button>
                      );
                    })
                  )}
                </div>
              </div>
            ) : (
              <div className="h-full flex flex-col relative">
                <LiveChat 
                  chatId={activeChat?.id || ''} 
                  recipientName={activeChat?.name || ''} 
                  onClose={() => setView('list')} 
                />
                <button 
                  onClick={() => setView('list')}
                  className="absolute top-4 left-4 p-2 text-white/50 hover:text-white rounded-xl transition-colors md:hidden"
                >
                  <List className="w-5 h-5" />
                </button>
              </div>
            )}
          </motion.div>
        )}
      </AnimatePresence>

      <motion.button
        whileHover={{ scale: 1.05 }}
        whileTap={{ scale: 0.95 }}
        onClick={toggleWidget}
        className={`w-16 h-16 flex items-center justify-center rounded-[24px] shadow-2xl transition-all ${
          isOpen ? 'bg-slate-900 text-white rotate-90' : 'bg-indigo-600 text-white'
        }`}
      >
        {isOpen ? <X className="w-8 h-8" /> : <MessageSquare className="w-8 h-8" />}
        {!isOpen && recentChats.length > 0 && (
          <div className="absolute -top-1 -right-1 w-5 h-5 bg-rose-500 border-2 border-white rounded-full" />
        )}
      </motion.button>
    </div>
  );
};
