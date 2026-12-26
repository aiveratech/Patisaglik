import React, { useState } from 'react';
import { ShieldCheck, Upload, MapPin, CheckCircle2 } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { uploadVerificationDoc } from '../lib/storageService';
import { db } from '../lib/firebase';
import { doc, getDoc, setDoc, collection, addDoc, serverTimestamp } from 'firebase/firestore';
import { TURKEY_CITIES } from '../lib/geography';

const SPECIALIZATIONS = [
  "Küçük Hayvan", "Egzotik Hayvanlar", "Ortopedi", "Göz Cerrahi", "Onkoloji", "Diş hekimliği", "Genel Cerrahi", "Kardiyoloji"
];

export const VetVerificationForm: React.FC<{ onSuccess?: () => void }> = ({ onSuccess }) => {
  const { user } = useAuth();
  const [step, setStep] = useState(1);
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [file, setFile] = useState<File | null>(null);
  
  const [formData, setFormData] = useState({
    clinicName: '',
    clinicAddress: '',
    city: '',
    phone: '',
    licenseNumber: '',
    specializations: [] as string[],
    workingHours: {
      Pzt: { open: '09:00', close: '19:00', isOpen: true },
      Sal: { open: '09:00', close: '19:00', isOpen: true },
      Çar: { open: '09:00', close: '19:00', isOpen: true },
      Per: { open: '09:00', close: '19:00', isOpen: true },
      Cum: { open: '09:00', close: '19:00', isOpen: true },
      Cmt: { open: '09:00', close: '15:00', isOpen: true },
      Paz: { open: '00:00', close: '00:00', isOpen: false },
    },
    websiteUrl: '',
    instagramUrl: ''
  });

  const handleUpdate = (key: string, value: any) => {
    setFormData(prev => ({ ...prev, [key]: value }));
  };

  const toggleSpecialization = (spec: string) => {
    setFormData(prev => ({
      ...prev,
      specializations: prev.specializations.includes(spec)
        ? prev.specializations.filter(s => s !== spec)
        : [...prev.specializations, spec]
    }));
  };

  const submitVerification = async () => {
    if (!user) return;
    setLoading(true);
    try {
      let docUrl = '';
      if (file) {
        docUrl = await uploadVerificationDoc(user.uid, file);
      }

      const verificationData = {
        ...formData,
        verificationDocUrl: docUrl
      };

      setErrorMsg(null);
      const userRef = doc(db, 'users', user.uid);
      const existingSnap = await getDoc(userRef);
      const existingData = existingSnap.exists() ? existingSnap.data() : null;

      const userPayload: Record<string, unknown> = {
        uid: user.uid,
        email: user.email || '',
        displayName: user.displayName || null,
        clinicName: formData.clinicName.trim(),
        clinicAddress: formData.clinicAddress.trim(),
        clinicPhone: formData.phone.trim(),
        city: formData.city,
        specializations: formData.specializations,
        verificationData,
        verificationStatus: 'pending',
        role: existingData?.role || 'veteriner',
        updatedAt: serverTimestamp(),
      };
      if (!existingData || !('createdAt' in existingData)) userPayload.createdAt = serverTimestamp();
      if (!existingData || !('plan' in existingData)) userPayload.plan = 'free';
      if (!existingData || !('verified' in existingData)) userPayload.verified = false;
      if (!existingData || !('suspended' in existingData)) userPayload.suspended = false;

      await setDoc(userRef, userPayload, { merge: true });

      await addDoc(collection(db, 'vet_verification_queue'), {
        uid: user.uid,
        email: user.email,
        clinicName: formData.clinicName,
        city: formData.city,
        licenseNumber: formData.licenseNumber,
        docUrl,
        specializations: formData.specializations,
        phone: formData.phone,
        status: 'pending',
        createdAt: serverTimestamp()
      });

      if (onSuccess) onSuccess();
    } catch (err) {
      console.error(err);
      setErrorMsg('Başvuru gönderilirken bir hata oluştu. Lütfen tekrar deneyin.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="max-w-2xl mx-auto p-8 bg-white rounded-[40px] border border-slate-100 shadow-2xl">
      <div className="flex items-center gap-4 mb-8">
        <div className="w-16 h-16 bg-indigo-50 flex items-center justify-center rounded-2xl">
          <ShieldCheck className="w-8 h-8 text-indigo-600" />
        </div>
        <div>
          <h2 className="text-2xl font-black text-slate-900 tracking-tight">Klinik Doğrulama</h2>
          <p className="text-slate-500 font-medium text-sm">Adım {step} / 3</p>
        </div>
      </div>

      {step === 1 && (
        <div className="space-y-6 animate-in fade-in slide-in-from-right-4">
          <div>
            <label className="block text-sm font-bold text-slate-700 mb-2">Klinik / Hastane Adı</label>
            <input type="text" value={formData.clinicName} onChange={e => handleUpdate('clinicName', e.target.value)} 
              className="w-full px-4 py-3 bg-slate-50 border border-slate-200 rounded-xl font-medium focus:ring-2 focus:ring-indigo-500 outline-none" placeholder="PetCare Veteriner Kliniği" />
          </div>
          <div>
            <label className="block text-sm font-bold text-slate-700 mb-2">Şehir</label>
            <select value={formData.city} onChange={e => handleUpdate('city', e.target.value)}
              className="w-full px-4 py-3 bg-slate-50 border border-slate-200 rounded-xl font-medium focus:ring-2 focus:ring-indigo-500 outline-none">
                <option value="">Şehir Seçin</option>
                {TURKEY_CITIES.map(c => <option key={c} value={c}>{c}</option>)}
            </select>
          </div>
          <div>
            <label className="block text-sm font-bold text-slate-700 mb-2">Açık Adres</label>
            <textarea value={formData.clinicAddress} onChange={e => handleUpdate('clinicAddress', e.target.value)} rows={3}
              className="w-full px-4 py-3 bg-slate-50 border border-slate-200 rounded-xl font-medium focus:ring-2 focus:ring-indigo-500 outline-none" />
          </div>
          <div>
            <label className="block text-sm font-bold text-slate-700 mb-2">Telefon</label>
            <input type="tel" value={formData.phone} onChange={e => handleUpdate('phone', e.target.value)} 
              className="w-full px-4 py-3 bg-slate-50 border border-slate-200 rounded-xl font-medium focus:ring-2 focus:ring-indigo-500 outline-none" placeholder="+90 555 555 5555" />
          </div>
          
          <button 
            disabled={!formData.clinicName || !formData.city || !formData.phone}
            onClick={() => setStep(2)}
            className="w-full py-4 bg-slate-900 text-white font-bold rounded-2xl disabled:opacity-50 transition-all hover:bg-slate-800"
          >
            İleri →
          </button>
        </div>
      )}

      {step === 2 && (
        <div className="space-y-6 animate-in fade-in slide-in-from-right-4">
           <div>
            <label className="block text-sm font-bold text-slate-700 mb-2">Sicil Numarası (Zorunlu)</label>
            <input type="text" value={formData.licenseNumber} onChange={e => handleUpdate('licenseNumber', e.target.value)} 
              className="w-full px-4 py-3 bg-slate-50 border border-slate-200 rounded-xl font-medium focus:ring-2 focus:ring-indigo-500 outline-none" placeholder="Veteriner Hekim Sicil No" />
          </div>

          <div>
             <label className="block text-sm font-bold text-slate-700 mb-4">Uzmanlık Alanları</label>
             <div className="flex flex-wrap gap-2">
               {SPECIALIZATIONS.map(spec => (
                 <button key={spec} onClick={() => toggleSpecialization(spec)}
                  className={`px-4 py-2 rounded-xl text-sm font-bold transition-colors ${formData.specializations.includes(spec) ? 'bg-indigo-600 text-white' : 'bg-slate-100 text-slate-600 hover:bg-slate-200'}`}>
                   {spec}
                 </button>
               ))}
             </div>
          </div>

          <div className="flex gap-4">
             <button onClick={() => setStep(1)} className="flex-1 py-4 border-2 border-slate-200 text-slate-700 font-bold rounded-2xl hover:bg-slate-50">Geri</button>
             <button disabled={!formData.licenseNumber} onClick={() => setStep(3)} className="flex-[2] py-4 bg-slate-900 text-white font-bold rounded-2xl disabled:opacity-50 hover:bg-slate-800">İleri →</button>
          </div>
        </div>
      )}

      {step === 3 && (
        <div className="space-y-6 animate-in fade-in slide-in-from-right-4">
          <div>
            <label className="block text-sm font-bold text-slate-700 mb-4">Belge Yükleme (Diploma / Resmi Belge)</label>
            <label className="flex flex-col items-center justify-center w-full h-32 border-2 border-slate-200 border-dashed rounded-2xl cursor-pointer bg-slate-50 hover:bg-slate-100 transition-colors">
              <div className="flex flex-col items-center justify-center pt-5 pb-6">
                <Upload className="w-8 h-8 text-slate-400 mb-2" />
                <p className="text-sm text-slate-500 font-medium">Tıkla veya sürükle bırak</p>
                {file && <p className="text-xs text-indigo-600 font-bold mt-2">{file.name} seçildi</p>}
              </div>
              <input type="file" className="hidden" accept="image/*,.pdf" onChange={e => {
                if (e.target.files && e.target.files[0]) {
                  setFile(e.target.files[0]);
                }
              }} />
            </label>
          </div>

          <div className="bg-amber-50 p-4 rounded-xl border border-amber-100 flex gap-3">
            <ShieldCheck className="w-5 h-5 text-amber-500 shrink-0" />
            <p className="text-xs text-amber-800 font-medium">Başvurunuz 24 saat içinde incelenecek ve onaylandığında bilgilendirileceksiniz.</p>
          </div>

          {errorMsg && (
            <div className="bg-rose-50 border border-rose-200 text-rose-700 p-4 rounded-xl text-xs font-bold">
              {errorMsg}
            </div>
          )}

          <div className="flex gap-4">
             <button onClick={() => setStep(2)} className="flex-1 py-4 border-2 border-slate-200 text-slate-700 font-bold rounded-2xl hover:bg-slate-50">Geri</button>
             <button disabled={!file || loading} onClick={submitVerification} className="flex-[2] py-4 bg-emerald-500 text-white font-bold rounded-2xl disabled:opacity-50 hover:bg-emerald-600">
               {loading ? 'Gönderiliyor...' : 'Gönder ve Tamamla'}
             </button>
          </div>
        </div>
      )}
    </div>
  );
};
