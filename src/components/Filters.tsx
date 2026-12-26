import React from 'react';
import { motion } from 'motion/react';
import { Settings2, X, Check } from 'lucide-react';
import { NutritionFilters } from '../types';

interface FiltersProps {
  filters: NutritionFilters;
  setFilters: React.Dispatch<React.SetStateAction<NutritionFilters>>;
}

export const NutritionFilterBar: React.FC<FiltersProps> = ({ filters, setFilters }) => {
  const toggleProtein = (source: string) => {
    setFilters(prev => ({
      ...prev,
      proteinSource: prev.proteinSource.includes(source)
        ? prev.proteinSource.filter(s => s !== source)
        : [...prev.proteinSource, source]
    }));
  };

  const toggleCondition = (condition: string) => {
    setFilters(prev => ({
      ...prev,
      healthConditions: prev.healthConditions.includes(condition)
        ? prev.healthConditions.filter(c => c !== condition)
        : [...prev.healthConditions, condition]
    }));
  };

  return (
    <div className="bg-white border-b border-slate-100 p-5 space-y-6 shadow-sm">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <div className="w-8 h-8 bg-indigo-50 rounded-lg flex items-center justify-center">
            <Settings2 className="w-4 h-4 text-indigo-600" />
          </div>
          <h3 className="text-xs font-black text-slate-900 uppercase tracking-widest">Beslenme Filtreleri</h3>
        </div>
        <div className="text-[10px] font-bold text-slate-400 bg-slate-50 px-2 py-1 rounded">Gelişmiş Seçenekler</div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        {/* Price Range */}
        <div className="space-y-3">
          <label className="text-[10px] font-bold text-slate-400 uppercase tracking-[0.15em] flex items-center gap-1.5">
            <div className="w-1 h-1 rounded-full bg-indigo-400" /> Bütçe Aralığı
          </label>
          <div className="grid grid-cols-2 gap-2">
            {['Ekonomik', 'Orta', 'Premium', 'Fark Etmez'].map((range) => (
              <button
                key={range}
                onClick={() => setFilters(prev => ({ ...prev, priceRange: range }))}
                className={`px-2 py-2 rounded-xl text-[11px] font-bold border transition-all ${
                  filters.priceRange === range
                    ? 'bg-indigo-600 border-indigo-600 text-white shadow-md shadow-indigo-100'
                    : 'bg-white border-slate-200 text-slate-600 hover:border-indigo-200'
                }`}
              >
                {range}
              </button>
            ))}
          </div>
        </div>

        {/* Protein Sources */}
        <div className="space-y-3 lg:col-span-2">
          <label className="text-[10px] font-bold text-slate-400 uppercase tracking-[0.15em] flex items-center gap-1.5">
            <div className="w-1 h-1 rounded-full bg-indigo-400" /> Protein Kaynakları
          </label>
          <div className="flex flex-wrap gap-2">
            {['Tavuk', 'Balık', 'Kuzu', 'Sığır', 'Ördek', 'Hindi'].map((source) => (
              <button
                key={source}
                onClick={() => toggleProtein(source)}
                className={`flex items-center gap-1.5 px-3 py-1.5 rounded-full text-[11px] font-bold border transition-all ${
                  filters.proteinSource.includes(source)
                    ? 'bg-indigo-50 border-indigo-200 text-indigo-700'
                    : 'bg-white border-slate-200 text-slate-500 hover:border-slate-300'
                }`}
              >
                {filters.proteinSource.includes(source) && <Check className="w-3 h-3" />}
                {source}
              </button>
            ))}
          </div>
        </div>

        {/* Binary & Conditions */}
        <div className="space-y-3">
          <label className="text-[10px] font-bold text-slate-400 uppercase tracking-[0.15em] flex items-center gap-1.5">
            <div className="w-1 h-1 rounded-full bg-indigo-400" /> Özel Gereksinimler
          </label>
          <div className="flex flex-wrap gap-2">
             <button
              onClick={() => setFilters(prev => ({ ...prev, grainFree: !prev.grainFree }))}
              className={`flex items-center gap-2 px-3 py-1.5 rounded-full text-[11px] font-bold border transition-all ${
                filters.grainFree
                  ? 'bg-emerald-50 border-emerald-200 text-emerald-700'
                  : 'bg-white border-slate-200 text-slate-500'
              }`}
            >
              {filters.grainFree ? <Check className="w-3 h-3" /> : <div className="w-3 h-3 rounded-full border border-slate-300" />}
              Tahılsız
            </button>
            {['Böbrek', 'Alerji', 'Kısır', 'Hassas Sindirim'].map((condition) => (
              <button
                key={condition}
                onClick={() => toggleCondition(condition)}
                className={`flex items-center gap-1.5 px-3 py-1.5 rounded-full text-[11px] font-bold border transition-all ${
                  filters.healthConditions.includes(condition)
                    ? 'bg-amber-50 border-amber-200 text-amber-700'
                    : 'bg-white border-slate-200 text-slate-500'
                }`}
              >
                {filters.healthConditions.includes(condition) && <Check className="w-3 h-3" />}
                {condition}
              </button>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};
