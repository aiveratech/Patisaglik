import React, { useEffect, useState, useMemo } from 'react';
import { collection, query, where, onSnapshot, doc, updateDoc } from 'firebase/firestore';
import { db } from '../../lib/firebase';
import { logFirestoreError, OperationType } from '../../lib/firestore-errors';
import { ShieldCheck, MapPin, XCircle, FileText, Phone, CheckCircle, ExternalLink, Search, ChevronDown, ChevronUp } from 'lucide-react';

interface VerificationRequest {
  id: string;
  uid: string;
  clinicName: string;
  city: string;
  licenseNumber: string;
  docUrl: string;
  specializations: string[];
  phone: string;
  status: 'pending' | 'approved' | 'rejected';
  createdAt: any;
  email: string;
}

export const VetVerificationQueue: React.FC = () => {
  const [requests, setRequests] = useState<VerificationRequest[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [sortField, setSortField] = useState<'createdAt' | 'clinicName'>('createdAt');
  const [sortOrder, setSortOrder] = useState<'asc' | 'desc'>('desc');

  useEffect(() => {
    const q = query(
      collection(db, 'vet_verification_queue'),
      where('status', '==', 'pending')
    );

    const unsubscribe = onSnapshot(q, (snapshot) => {
      const docs = snapshot.docs.map(d => ({ id: d.id, ...d.data() } as VerificationRequest));
      setRequests(docs);
      setLoading(false);
    }, (error) => {
      logFirestoreError(error, OperationType.LIST, 'vet_verification_queue');
      setLoading(false);
    });

    return () => unsubscribe();
  }, []);

  const filteredAndSortedRequests = useMemo(() => {
    return requests
      .filter(req => {
        const term = searchTerm.toLowerCase();
        return (
          req.clinicName?.toLowerCase().includes(term) ||
          req.email?.toLowerCase().includes(term) ||
          req.city?.toLowerCase().includes(term) ||
          req.licenseNumber?.toLowerCase().includes(term)
        );
      })
      .sort((a, b) => {
        let valA = a[sortField];
        let valB = b[sortField];
        
        if (sortField === 'createdAt') {
          valA = a.createdAt?.seconds || 0;
          valB = b.createdAt?.seconds || 0;
        } else {
          valA = (valA || '').toString().toLowerCase();
          valB = (valB || '').toString().toLowerCase();
        }

        if (valA < valB) return sortOrder === 'asc' ? -1 : 1;
        if (valA > valB) return sortOrder === 'asc' ? 1 : -1;
        return 0;
      });
  }, [requests, searchTerm, sortField, sortOrder]);

  const handleSort = (field: 'createdAt' | 'clinicName') => {
    if (sortField === field) {
      setSortOrder(sortOrder === 'asc' ? 'desc' : 'asc');
    } else {
      setSortField(field);
      setSortOrder(field === 'clinicName' ? 'asc' : 'desc');
    }
  };

  const handleApprove = async (req: VerificationRequest) => {
    try {
      await updateDoc(doc(db, 'users', req.uid), {
        verificationStatus: 'verified',
        verified: true
      });
      await updateDoc(doc(db, 'vet_verification_queue', req.id), {
        status: 'approved'
      });
    } catch (e) {
      console.error(e);
    }
  };

  const handleReject = async (req: VerificationRequest) => {
    try {
      await updateDoc(doc(db, 'users', req.uid), {
        verificationStatus: 'rejected',
        rejectionReason: 'Belirtilmedi'
      });
      await updateDoc(doc(db, 'vet_verification_queue', req.id), {
        status: 'rejected'
      });
    } catch (e) {
      console.error(e);
    }
  };

  if (loading) return <div className="h-96 bg-slate-100 rounded-[40px] animate-pulse" />;

  return (
    <div className="space-y-6">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 bg-white p-6 rounded-[32px] border border-slate-100 shadow-sm">
        <div className="flex items-center gap-3">
          <ShieldCheck className="w-6 h-6 text-indigo-600" />
          <h2 className="text-xl font-black text-slate-900 tracking-tight">Klinik Doğrulama Kuyruğu</h2>
        </div>
        
        <div className="flex items-center gap-4 flex-wrap">
          <div className="relative">
            <Search className="w-5 h-5 absolute left-4 top-1/2 -translate-y-1/2 text-slate-400" />
            <input 
              type="text" 
              placeholder="Ara (Klinik, E-posta, Şehir)..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="pl-11 pr-4 py-3 bg-slate-50 border border-slate-100 rounded-2xl text-sm font-bold w-full md:w-64 outline-none focus:ring-2 focus:ring-indigo-500/20"
            />
          </div>
          <div className="flex items-center gap-2">
            <button 
              onClick={() => handleSort('createdAt')}
              className={`px-4 py-3 rounded-2xl text-[10px] font-black uppercase tracking-widest flex items-center gap-1 transition-all ${sortField === 'createdAt' ? 'bg-indigo-50 text-indigo-700' : 'bg-slate-50 text-slate-500 hover:bg-slate-100'}`}
            >
              Tarihe Göre {sortField === 'createdAt' && (sortOrder === 'asc' ? <ChevronUp className="w-3 h-3" /> : <ChevronDown className="w-3 h-3" />)}
            </button>
            <button 
              onClick={() => handleSort('clinicName')}
              className={`px-4 py-3 rounded-2xl text-[10px] font-black uppercase tracking-widest flex items-center gap-1 transition-all ${sortField === 'clinicName' ? 'bg-indigo-50 text-indigo-700' : 'bg-slate-50 text-slate-500 hover:bg-slate-100'}`}
            >
              İsme Göre {sortField === 'clinicName' && (sortOrder === 'asc' ? <ChevronUp className="w-3 h-3" /> : <ChevronDown className="w-3 h-3" />)}
            </button>
          </div>
        </div>
      </div>

      {filteredAndSortedRequests.length === 0 ? (
        <div className="bg-slate-50 border border-slate-200 rounded-3xl p-12 text-center text-slate-500 font-medium tracking-tight">
           {searchTerm ? 'Arama kriterlerinize uygun başvuru bulunamadı.' : 'Şu an onay bekleyen herhangi bir veteriner kliniği bulunmuyor.'}
        </div>
      ) : (
        <div className="grid gap-6">
          <div className="text-[10px] font-black text-slate-400 uppercase tracking-widest px-2">
             {filteredAndSortedRequests.length} Başvuru Listeleniyor
          </div>
          {filteredAndSortedRequests.map(req => (
            <div key={req.id} className="bg-white border border-slate-200 rounded-[24px] p-6 shadow-sm flex flex-col md:flex-row gap-6">
               <div className="flex-1 space-y-4">
                  <div>
                    <h3 className="text-lg font-black text-slate-900">{req.clinicName}</h3>
                    <div className="flex flex-wrap items-center gap-4 text-sm font-medium text-slate-500 mt-1">
                      <span className="flex items-center gap-1"><MapPin className="w-4 h-4"/> {req.city}</span>
                      <a href={`tel:${req.phone}`} className="flex items-center gap-1 hover:text-indigo-600 transition-colors">
                        <Phone className="w-4 h-4"/> {req.phone}
                      </a>
                      <span className="text-[10px] bg-slate-100 text-slate-500 px-2 py-1 rounded font-bold">{req.createdAt?.seconds ? new Date(req.createdAt.seconds * 1000).toLocaleString('tr-TR') : 'Tarih Yok'}</span>
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-4">
                     <div className="bg-slate-50 p-3 rounded-xl border border-slate-100">
                        <p className="text-[10px] uppercase font-bold text-slate-400 tracking-widest mb-1">Sicil Numarası</p>
                        <p className="font-bold text-slate-900">{req.licenseNumber}</p>
                     </div>
                     <div className="bg-slate-50 p-3 rounded-xl border border-slate-100">
                        <p className="text-[10px] uppercase font-bold text-slate-400 tracking-widest mb-1">E-posta</p>
                        <p className="font-bold text-slate-900 text-sm truncate" title={req.email}>{req.email}</p>
                     </div>
                  </div>

                  <div>
                    <p className="text-[10px] uppercase font-bold text-slate-400 tracking-widest mb-2">Uzmanlık Alanları</p>
                    <div className="flex flex-wrap gap-2">
                       {(req.specializations || []).map(s => (
                         <span key={s} className="px-2 py-1 bg-indigo-50 text-indigo-700 rounded-md text-xs font-bold">{s}</span>
                       ))}
                    </div>
                  </div>
               </div>

               <div className="w-full md:w-64 flex flex-col gap-3 shrink-0">
                  {typeof req.docUrl === 'string' && req.docUrl.startsWith('https://') ? (
                    <a href={req.docUrl} target="_blank" rel="noopener noreferrer" 
                       className="flex items-center justify-center gap-2 p-4 bg-slate-50 border border-slate-200 rounded-xl font-bold text-slate-600 hover:bg-slate-100 transition-colors">
                       <FileText className="w-5 h-5" />
                       Belgeyi Görüntüle
                       <ExternalLink className="w-4 h-4 text-slate-400" />
                    </a>
                  ) : (
                    <div className="flex items-center justify-center gap-2 p-4 bg-slate-50 border border-dashed border-slate-200 rounded-xl font-bold text-slate-400 text-xs">
                      <FileText className="w-4 h-4" />
                      Geçerli belge bağlantısı yok
                    </div>
                  )}
                  
                  <div className="flex gap-2 mt-auto">
                    <button onClick={() => handleReject(req)} className="flex-1 py-3 border-2 border-rose-200 text-rose-600 rounded-xl font-bold hover:bg-rose-50 transition-colors flex items-center justify-center gap-2">
                       <XCircle className="w-4 h-4" /> Reddet
                    </button>
                    <button onClick={() => handleApprove(req)} className="flex-1 py-3 bg-emerald-500 text-white rounded-xl font-bold hover:bg-emerald-600 transition-colors flex items-center justify-center gap-2">
                       <CheckCircle className="w-4 h-4" /> Onayla
                    </button>
                  </div>
               </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};
