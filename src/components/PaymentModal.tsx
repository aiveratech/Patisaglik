import React, { useState, useEffect } from 'react';
import { functions } from '../lib/firebase';
import { httpsCallable } from 'firebase/functions';
import { X, Check, Lock, Loader2, PartyPopper } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { track, EVENTS } from '../lib/analytics';

interface Props {
  isOpen: boolean;
  onClose: () => void;
  planType: 'pro' | 'clinic' | 'enterprise';
}

export const PaymentModal: React.FC<Props> = ({ isOpen, onClose, planType }) => {
  const { user, userRole } = useAuth();
  const [step, setStep] = useState<1 | 2 | 3 | 4>(1);
  const [formContent, setFormContent] = useState<string>('');
  const [errorInfo, setErrorInfo] = useState('');

  useEffect(() => {
    if (isOpen) {
      setStep(1);
      setFormContent('');
      setErrorInfo('');
      
      const urlParams = new URLSearchParams(window.location.search);
      const paymentRes = urlParams.get('payment');
      if (paymentRes === 'success') {
        setStep(4);
      } else if (paymentRes === 'error') {
        setErrorInfo(urlParams.get('reason') || 'Bilinmeyen hata');
        // Stay on step 1 but show error, or create step 5. We'll show an alert.
      }
    }
  }, [isOpen]);

  useEffect(() => {
    const appended: HTMLScriptElement[] = [];
    if (step === 3 && formContent) {
      const container = document.getElementById('iyzico-form-container');
      const allowedHosts = ['iyzipay.com', 'iyzico.com'];
      if (container) {
        const scripts = container.getElementsByTagName('script');
        for (let i = 0; i < scripts.length; i++) {
          const script = document.createElement('script');
          if (scripts[i].src) {
            try {
              const parsed = new URL(scripts[i].src);
              const isAllowed =
                parsed.protocol === 'https:' &&
                allowedHosts.some((h) => parsed.hostname === h || parsed.hostname.endsWith(`.${h}`));
              if (!isAllowed) continue;
              script.src = parsed.toString();
            } catch {
              continue;
            }
          } else {
            script.text = scripts[i].innerText;
          }
          document.body.appendChild(script);
          appended.push(script);
        }
      }
    }
    return () => {
      appended.forEach((s) => s.remove());
    };
  }, [step, formContent]);

  const handleCreatePayment = async () => {
    if (!user || planType === 'enterprise') return;
    setStep(2);
    try {
      const createPaymentForm = httpsCallable(functions, 'createPaymentForm');
      const res = await createPaymentForm({
        planType,
        userEmail: user.email,
        userName: user.displayName || 'Pet Sahibi'
      });
      const data = res.data as { formContent: string; token: string };
      setFormContent(data.formContent);
      setStep(3);
    } catch (err: any) {
      console.error(err);
      setErrorInfo('Ödeme altyapısı şu an aktif değil. Lütfen daha sonra tekrar deneyin.');
      setStep(1);
    }
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-[350] flex items-center justify-center bg-slate-900/50 backdrop-blur-sm p-4">
      <div className="bg-white max-w-md w-full rounded-[32px] shadow-2xl overflow-hidden animate-in zoom-in-95 duration-300">
        
        {step === 1 && (
          <div className="p-8">
            <div className="flex justify-between items-center mb-6">
              <h2 className="text-2xl font-black text-slate-900 leading-tight">Planı Yükselt</h2>
              <button onClick={onClose} className="p-2 bg-slate-100 rounded-full text-slate-500 hover:text-slate-900">
                <X className="w-5 h-5" />
              </button>
            </div>

            {errorInfo && (
              <div className="bg-rose-50 text-rose-600 p-4 rounded-xl mb-4 text-sm font-bold border border-rose-100">
                Hata: {errorInfo}
              </div>
            )}

            <div className="bg-indigo-50 border border-indigo-100 p-6 rounded-2xl mb-6">
               <div className="flex items-center gap-2 mb-2">
                 <span className={`px-3 py-1 text-white text-[10px] font-black uppercase tracking-widest rounded-full ${planType === 'enterprise' ? 'bg-violet-600' : 'bg-indigo-600'}`}>
                   {planType === 'pro' ? 'PRO' : (planType === 'clinic' ? 'KLİNİK' : 'KURUMSAL')}
                 </span>
               </div>
               <div className="text-4xl font-black text-indigo-900 mb-1">
                 {planType === 'pro' ? '₺149' : (planType === 'clinic' ? '₺499' : 'Özel Teklif')} <span className="text-sm font-bold text-indigo-400">{planType === 'enterprise' ? '' : '/ay'}</span>
               </div>
               <p className="text-sm font-medium text-indigo-600 mb-4">{planType === 'enterprise' ? 'Bize Ulaşın' : 'Türk Lirası • Güvenli Ödeme'}</p>
               
               <ul className="space-y-2 mb-6">
                 {(planType === 'enterprise' 
                    ? ['Sınırsız kullanıcı', 'Özel AI asistan', '7/24 Teknik destek', 'White Label desteği'] 
                    : ['Sınırsız triyaj ve analiz', 'Detaylı pdf raporları', '7/24 AI erişimi', 'Öncelikli destek']
                 ).map((f, i) => (
                   <li key={i} className="flex items-center gap-2 text-indigo-900 text-sm font-medium">
                     <Check className="w-4 h-4 text-indigo-500" /> {f}
                   </li>
                 ))}
               </ul>
            </div>

            {planType === 'enterprise' ? (
              <a
                href="mailto:destek@patisaglik.ai?subject=Kurumsal%20Plan%20Ba%C5%9Fvurusu"
                className="w-full py-4 bg-slate-900 text-white rounded-2xl font-bold flex items-center justify-center gap-2 hover:bg-slate-800 transition-colors shadow-xl shadow-slate-900/20"
              >
                Bize Ulaşın (destek@patisaglik.ai)
              </a>
            ) : (
              <button
                onClick={handleCreatePayment}
                className="w-full py-4 bg-slate-900 text-white rounded-2xl font-bold flex items-center justify-center gap-2 hover:bg-slate-800 transition-colors shadow-xl shadow-slate-900/20"
              >
                Ödemeye Geç
              </button>
            )}
            <div className="mt-4 flex items-center justify-center gap-2 text-slate-400 text-xs font-bold uppercase tracking-widest">
              <Lock className="w-3 h-3" /> İyzico Güvencesiyle
            </div>
          </div>
        )}

        {step === 2 && (
          <div className="p-12 flex flex-col items-center justify-center text-center">
            <Loader2 className="w-10 h-10 text-indigo-500 animate-spin mb-4" />
            <p className="text-lg font-bold text-slate-900">Güvenli ödeme sayfası hazırlanıyor...</p>
            <p className="text-sm text-slate-500 mt-2">Lütfen bekleyin</p>
          </div>
        )}

        {step === 3 && (
          <div className="bg-slate-50 relative min-h-[500px]">
            <div className="flex justify-between items-center p-4 border-b border-slate-200 bg-white">
              <div className="flex items-center gap-2 text-slate-400 text-xs font-bold uppercase tracking-widest">
                <Lock className="w-3 h-3" /> Güvenli Ödeme
              </div>
              <button onClick={onClose} className="p-2 bg-slate-100 rounded-full text-slate-500 hover:text-slate-900">
                <X className="w-5 h-5" />
              </button>
            </div>
            <div id="iyzico-form-container" className="p-4" dangerouslySetInnerHTML={{ __html: formContent }} />
            {/* The generated script inside formContent will create the iyzipay iframe/modal */}
          </div>
        )}

        {step === 4 && (
          <div className="p-10 text-center flex flex-col items-center">
            <div className="w-20 h-20 bg-emerald-100 text-emerald-500 rounded-full flex items-center justify-center mb-6 shadow-xl shadow-emerald-100/50 relative overflow-hidden">
               <div className="absolute inset-0 bg-emerald-500 blur-[20px] opacity-20 animate-pulse" />
               <PartyPopper className="w-10 h-10 relative z-10" />
            </div>
            <h2 className="text-3xl font-black text-slate-900 tracking-tight mb-2">Hoş Geldiniz!</h2>
            <p className="text-slate-500 font-medium mb-8 leading-relaxed">
              Planınız başarıyla aktif edildi. Artık PatiSağlık'ın tüm premium özelliklerini sınırsızca kullanabilirsiniz.
            </p>
            
            <button 
              onClick={() => {
                window.history.replaceState({}, '', window.location.pathname);
                onClose();
              }}
              className="w-full py-4 bg-emerald-500 text-white rounded-2xl font-bold flex items-center justify-center gap-2 hover:bg-emerald-600 transition-colors shadow-xl shadow-emerald-500/20"
            >
              Başlayalım
            </button>
          </div>
        )}
      </div>
    </div>
  );
};
