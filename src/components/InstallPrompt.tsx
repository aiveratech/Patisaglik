import React, { useState, useEffect } from 'react';
import { Smartphone, Download, X } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>;
}

export const InstallPrompt: React.FC = () => {
  const [deferredPrompt, setDeferredPrompt] = useState<BeforeInstallPromptEvent | null>(null);
  const [isVisible, setIsVisible] = useState(false);

  useEffect(() => {
    if (localStorage.getItem('install_prompt_closed')) return;

    const handleBeforeInstall = (e: Event) => {
      e.preventDefault();
      setDeferredPrompt(e as BeforeInstallPromptEvent);
      setIsVisible(true);
    };

    window.addEventListener('beforeinstallprompt', handleBeforeInstall);
    return () => window.removeEventListener('beforeinstallprompt', handleBeforeInstall);
  }, []);

  const close = () => {
    setIsVisible(false);
    localStorage.setItem('install_prompt_closed', 'true');
  };

  const handleInstall = async () => {
    if (!deferredPrompt) return;
    await deferredPrompt.prompt();
    await deferredPrompt.userChoice;
    setDeferredPrompt(null);
    setIsVisible(false);
  };

  return (
    <AnimatePresence>
      {isVisible && deferredPrompt && (
        <motion.div 
          initial={{ y: 100, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          exit={{ y: 100, opacity: 0 }}
          className="fixed bottom-6 left-6 right-6 md:left-auto md:right-8 md:w-96 z-[100]"
        >
          <div className="bg-slate-900 rounded-[32px] p-6 shadow-2xl border border-white/10 overflow-hidden relative">
             <div className="absolute top-0 right-0 w-32 h-32 bg-amber-500/10 rounded-full -mr-16 -mt-16 blur-2xl" />
             
             <button onClick={close} className="absolute top-4 right-4 text-white/40 hover:text-white transition-colors" aria-label="Kapat">
                <X className="w-5 h-5" />
             </button>

             <div className="flex items-start gap-4 pr-6">
                <div className="w-12 h-12 bg-amber-500 rounded-2xl flex items-center justify-center text-white shrink-0 shadow-lg shadow-amber-900/40">
                   <Smartphone className="w-6 h-6" />
                </div>
                <div>
                   <h4 className="text-white font-display font-black leading-tight text-lg mb-1">Cepte PatiSağlık</h4>
                   <p className="text-slate-400 text-xs font-medium leading-relaxed">PatiSağlık'ı ana ekranınıza ekleyin, hızlıca erişin.</p>
                </div>
             </div>

             <div className="mt-6">
                <button
                  type="button"
                  onClick={handleInstall}
                  className="w-full flex items-center justify-center gap-2 px-4 py-3 bg-white text-slate-900 rounded-xl text-[10px] font-black uppercase tracking-widest hover:bg-slate-100 transition-all"
                >
                   <Download className="w-4 h-4" /> HEMEN EKLE
                </button>
             </div>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
};
