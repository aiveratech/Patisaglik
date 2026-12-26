import React, { useEffect, useState, useRef } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { 
  Send, 
  X, 
  User, 
  Stethoscope, 
  MessageSquare,
  Clock,
  Loader2,
  ChevronLeft,
  Circle,
  Plus
} from 'lucide-react';
import { db } from '../lib/firebase';
import { 
  collection, 
  query, 
  orderBy, 
  onSnapshot, 
  addDoc, 
  serverTimestamp, 
  doc, 
  updateDoc
} from 'firebase/firestore';
import { logFirestoreError, OperationType } from '../lib/firestore-errors';
import { useAuth } from '../context/AuthContext';

interface Message {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  type?: 'text' | 'image';
  imageUrl?: string;
  timestamp: any;
  senderId: string;
}

interface ChatRoom {
  id: string;
  participants: string[];
  lastMessage: string;
  updatedAt: any;
  petOwnerId: string;
  clinicId: string;
  clinicName: string;
  ownerName?: string;
}

interface LiveChatProps {
  chatId: string;
  recipientName: string;
  onClose: () => void;
}

export const LiveChat: React.FC<LiveChatProps> = ({ chatId, recipientName, onClose }) => {
  const { user } = useAuth();
  const [messages, setMessages] = useState<Message[]>([]);
  const [newMessage, setNewMessage] = useState('');
  const [loading, setLoading] = useState(true);
  const [isSendingMedia, setIsSendingMedia] = useState(false);
  const [mediaError, setMediaError] = useState<string | null>(null);
  const scrollRef = useRef<HTMLDivElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!chatId) {
      setLoading(false);
      return;
    }

    const q = query(
      collection(db, 'direct_chats', chatId, 'messages'),
      orderBy('timestamp', 'asc')
    );

    const unsubscribe = onSnapshot(q, (snapshot) => {
      const msgs = snapshot.docs.map(d => ({
        id: d.id,
        ...d.data()
      })) as Message[];
      setMessages(msgs);
      setLoading(false);
      setTimeout(() => {
        scrollRef.current?.scrollIntoView({ behavior: 'smooth' });
      }, 100);
    }, (error) => {
      setLoading(false);
      logFirestoreError(error, OperationType.LIST, 'direct_chats/' + chatId + '/messages');
    });

    return () => unsubscribe();
  }, [chatId]);

  const handleSendMessage = async (e: React.FormEvent, mediaUrl?: string) => {
    e.preventDefault();
    if ((!newMessage.trim() && !mediaUrl) || !user?.uid) return;

    const msgContent = newMessage;
    setNewMessage('');

    try {
      await addDoc(collection(db, 'direct_chats', chatId, 'messages'), {
        senderId: user.uid,
        content: msgContent,
        type: mediaUrl ? 'image' : 'text',
        imageUrl: mediaUrl || null,
        timestamp: serverTimestamp(),
        role: 'user'
      });

      await updateDoc(doc(db, 'direct_chats', chatId), {
        lastMessage: mediaUrl ? '📷 Görsel gönderildi' : msgContent,
        updatedAt: serverTimestamp()
      });
    } catch (error) {
      console.error("Error sending message:", error);
      setMediaError('Mesaj gönderilemedi. Lütfen tekrar deneyin.');
    }
  };

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setMediaError(null);

    if (file.size > 500 * 1024) {
      setMediaError("Görsel boyutu 500 KB'dan küçük olmalıdır.");
      e.target.value = '';
      return;
    }

    setIsSendingMedia(true);
    const reader = new FileReader();
    reader.onload = (event) => {
      const base64 = event.target?.result as string;
      handleSendMessage({ preventDefault: () => {} } as any, base64);
      setIsSendingMedia(false);
    };
    reader.onerror = () => {
      setMediaError('Görsel okunamadı.');
      setIsSendingMedia(false);
    };
    reader.readAsDataURL(file);
    e.target.value = '';
  };

  return (
    <div className="flex flex-col h-full bg-white rounded-[32px] overflow-hidden shadow-2xl border border-slate-100">
      {/* Header */}
      <div className="px-6 py-4 bg-indigo-600 text-white flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 bg-white/20 rounded-xl flex items-center justify-center">
            {recipientName.includes('Klinik') ? <Stethoscope className="w-5 h-5" /> : <User className="w-5 h-5" />}
          </div>
          <div>
            <h3 className="font-bold text-sm leading-tight line-clamp-1">{recipientName}</h3>
            <div className="flex items-center gap-1">
              <Circle className="w-2 h-2 fill-emerald-400 text-emerald-400" />
              <span className="text-[10px] text-indigo-100 font-medium uppercase tracking-wider">Canlı</span>
            </div>
          </div>
        </div>
        <button onClick={onClose} className="p-2 hover:bg-white/10 rounded-xl transition-colors">
          <X className="w-5 h-5" />
        </button>
      </div>

      {/* Messages */}
      <div className="flex-grow overflow-y-auto p-6 space-y-4 bg-slate-50/50">
        {loading ? (
          <div className="flex items-center justify-center h-full">
            <Loader2 className="w-6 h-6 text-indigo-600 animate-spin" />
          </div>
        ) : messages.length === 0 ? (
          <div className="text-center py-10">
            <MessageSquare className="w-10 h-10 text-slate-200 mx-auto mb-3" />
            <p className="text-xs text-slate-400 font-bold uppercase tracking-widest">Sohbet Başlatın</p>
          </div>
        ) : (
          messages.map((msg) => {
            const isOwn = msg.senderId === user?.uid;
            return (
              <motion.div
                key={msg.id}
                initial={{ opacity: 0, scale: 0.95, y: 10 }}
                animate={{ opacity: 1, scale: 1, y: 0 }}
                className={`flex ${isOwn ? 'justify-end' : 'justify-start'}`}
              >
                <div className={`max-w-[85%] space-y-1`}>
                  <div className={`px-4 py-3 rounded-2xl text-sm font-medium ${
                    isOwn 
                      ? 'bg-indigo-600 text-white rounded-tr-none shadow-indigo-100' 
                      : 'bg-white text-slate-700 shadow-sm border border-slate-100 rounded-tl-none'
                  }`}>
                    {msg.type === 'image' && msg.imageUrl && (
                      <div className="mb-2 rounded-lg overflow-hidden border border-white/10">
                        <img src={msg.imageUrl} alt="Attachment" className="max-w-full h-auto object-cover max-h-60" />
                      </div>
                    )}
                    {msg.content}
                  </div>
                  {msg.timestamp?.seconds && (
                    <div className={`text-[9px] font-bold text-slate-300 uppercase tracking-tighter ${isOwn ? 'text-right' : 'text-left'}`}>
                      {new Date(msg.timestamp.seconds * 1000).toLocaleTimeString('tr-TR', { hour: '2-digit', minute: '2-digit' })}
                    </div>
                  )}
                </div>
              </motion.div>
            )
          })
        )}
        {isSendingMedia && (
          <div className="flex justify-end">
            <div className="bg-slate-100 px-4 py-2 rounded-2xl flex items-center gap-2">
              <Loader2 className="w-4 h-4 text-slate-400 animate-spin" />
              <span className="text-[10px] font-bold text-slate-400 uppercase">Görsel Gönderiliyor...</span>
            </div>
          </div>
        )}
        <div ref={scrollRef} />
      </div>

      {mediaError && (
        <div className="px-4 py-2 bg-rose-50 text-rose-600 text-xs font-bold border-t border-rose-100 flex items-center justify-between">
          <span>{mediaError}</span>
          <button type="button" onClick={() => setMediaError(null)}><X className="w-3.5 h-3.5" /></button>
        </div>
      )}

      {/* Input */}
      <form onSubmit={(e) => handleSendMessage(e)} className="p-4 bg-white border-t border-slate-100 flex gap-2">
        <input 
          type="file" 
          accept="image/*" 
          hidden 
          ref={fileInputRef} 
          onChange={handleFileUpload}
        />
        <button 
          type="button"
          onClick={() => fileInputRef.current?.click()}
          className="p-3 bg-slate-50 text-slate-400 hover:bg-slate-100 hover:text-indigo-600 rounded-2xl transition-all"
        >
          <Plus className="w-5 h-5" />
        </button>
        <input 
          type="text" 
          value={newMessage}
          onChange={(e) => setNewMessage(e.target.value)}
          placeholder="Mesajınızı yazın..." 
          className="flex-grow px-4 py-3 bg-slate-50 border border-slate-200 rounded-2xl outline-none focus:ring-2 focus:ring-indigo-500/10 font-medium text-sm transition-all"
        />
        <button 
          disabled={!newMessage.trim() && !isSendingMedia}
          type="submit"
          className="p-3 bg-indigo-600 text-white rounded-2xl shadow-lg shadow-indigo-100 hover:bg-indigo-700 transition-all disabled:opacity-50 disabled:shadow-none"
        >
          <Send className="w-5 h-5" />
        </button>
      </form>
    </div>
  );
};
