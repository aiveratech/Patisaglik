import React, { useState } from 'react';
import { ChevronLeft, Loader2, Utensils, Sparkles } from 'lucide-react';
import { chatWithAI } from '../services/gemini';
import { PremiumGate } from './PremiumGate';

interface Props {
  onBack?: () => void;
}

export const DietCalculator: React.FC<Props> = ({ onBack }) => {
  const [weight, setWeight] = useState('');
  const [activity, setActivity] = useState('düşük');
  const [result, setResult] = useState('');
  const [loading, setLoading] = useState(false);

  const calculateDiet = async () => {
    setLoading(true);
    try {
        const response = await chatWithAI(`${weight} kg ağırlığında ve ${activity} aktivite seviyesinde bir evcil hayvan için günlük kalori ihtiyacını hesapla ve diyet önerisi ver.`, [], undefined, undefined, 'pet_sahibi', 'diet_calculator');
        setResult(response.text || 'Hesaplama yapılamadı.');
    } finally { setLoading(false); }
  };

  return (
    <PremiumGate feature="diet">
        <div className="max-w-5xl mx-auto space-y-8 pb-10">
            <div className="flex items-center gap-4">
                <button onClick={onBack} className="p-3 bg-white border rounded-2xl"><ChevronLeft className="w-5 h-5"/></button>
                <h1 className="text-3xl font-display font-black">Diyet & Kalori</h1>
            </div>
            <div className="bg-white p-6 rounded-[32px] border grid gap-4">
                <input className="p-4 rounded-xl border" type="number" placeholder="Pet Ağırlığı (kg)" value={weight} onChange={e => setWeight(e.target.value)} />
                <select className="p-4 rounded-xl border" value={activity} onChange={e => setActivity(e.target.value)}>
                    <option value="düşük">Düşük Aktivite</option>
                    <option value="orta">Orta Aktivite</option>
                    <option value="yüksek">Yüksek Aktivite</option>
                </select>
                <button onClick={calculateDiet} className="bg-indigo-600 text-white p-4 rounded-xl font-bold flex gap-2 justify-center">
                    {loading ? <Loader2 className="animate-spin"/> : <Sparkles/>} Hesapla
                </button>
            </div>
            {result && <div className="bg-white p-6 rounded-[32px] border prose max-w-none">{result}</div>}
        </div>
    </PremiumGate>
  );
};
