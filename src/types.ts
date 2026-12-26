export type UrgencyLevel = 'YEŞİL' | 'SARI' | 'TURUNCU' | 'KIRMIZI';
export type UserRole = 'pet_sahibi' | 'veteriner' | 'pet_shop' | 'kuafor' | 'admin' | 'eczane';
export type AppMode = 'home' | 'pet_sahibi' | 'veteriner_klinik' | 'pet_shop' | 'pet_kuafor' | 'nutrition_form' | 'nutrition' | 'admin' | 'pets' | 'veterinary' | 'clinic_finder' | 'business_finder' | 'shop_panel' | 'groomer_panel' | 'vaccination_calendar' | 'barcode_scanner' | 'appointment_booking' | 'health_report' | 'weight_tracker' | 'medication_reminder' | 'expense_tracker' | 'symptom_photo' | 'training_assistant' | 'lost_found' | 'patient_notes' | 'prescription_generator' | 'stock_manager' | 'grooming_history' | 'adoption_board' | 'activity_tracker' | 'diet_calculator' | 'clinical_analyzer' | 'duty_pharmacy' | 'pharmacy_panel' | 'insurance_hub' | 'telemedicine' | 'hotel_panel' | 'settings';

export interface Pet {
  id: string;
  name: string;
  type: 'Kedi' | 'Köpek' | 'Kuş' | 'Tavşan' | 'Hamster' | 'Balık' | 'Diğer';
  breed: string;
  ageYears: number;
  ageMonths: number;
  weight: number;
  isNeutered: boolean;
  activityLevel: 'Düşük' | 'Orta' | 'Yüksek';
  gender: 'Erkek' | 'Dişi';
  imageUrl?: string;
  healthHistory?: string;
  allergies?: string;
  vaccinations?: string;
  createdAt: Date;
}

export interface TriageResult {
  aciliyet_seviyesi: UrgencyLevel;
  aciliyet_metni: string;
  olası_sebepler: string[];
  evde_yapilabilecekler: string[];
  kesinlikle_yapilmamasi_gerekenler: string[];
  veteriner_gerekli_mi: boolean;
  veterinere_gitme_zamani: 'hemen' | '24_saat_icinde' | '3_gun_icinde' | 'sadece_kontrolluk';
  harita_linki: string;
}

export interface NutritionOption {
  marka_urun: string;
  tam_icerik_ozeti: string;
  neden_bu_mama: string;
  alerji_kontrol: string;
  tahil_durumu: string;
  ortalama_fiyat_tl: string;
  nereden_alinir: string;
}

export interface NutritionResult {
  pet_profili_ozet: string;
  oneri1: NutritionOption;
  oneri2: NutritionOption;
  oneri3: NutritionOption;
  uyari_notlari: string[];
}

export interface NutritionFilters {
  priceRange: string;
  grainFree: boolean;
  proteinSource: string[];
  healthConditions: string[];
}

export interface Message {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  image?: string;
  triageData?: TriageResult;
  nutritionData?: NutritionResult;
  timestamp: Date;
  feedback?: 'positive' | 'negative';
}
