/**
 * Pharmacy Service for Turkey Duty Pharmacies
 * Integrated with NosyAPI (or similar) as per performance/reliability requirements.
 */

import { auth } from '../lib/firebase';

export interface Pharmacy {
  id: string;
  name: string;
  address: string;
  phone: string;
  distance?: string;
  city: string;
  district: string;
  latitude?: number;
  longitude?: number;
}

export interface DutyPharmacyResponse {
  configured: boolean;
  pharmacies: Pharmacy[];
}

export const getDutyPharmacies = async (city: string, district: string): Promise<DutyPharmacyResponse> => {
  const token = await auth.currentUser?.getIdToken();
  if (!token) {
    return { configured: false, pharmacies: [] };
  }

  const response = await fetch(
    `/api/duty-pharmacies?city=${encodeURIComponent(city)}&district=${encodeURIComponent(district)}`,
    {
      headers: {
        'Authorization': `Bearer ${token}`,
      },
    }
  );

  if (!response.ok) {
    throw new Error('Nöbetçi eczane verileri alınamadı.');
  }

  const data = await response.json() as Partial<DutyPharmacyResponse>;
  return {
    configured: Boolean(data.configured),
    pharmacies: Array.isArray(data.pharmacies) ? data.pharmacies : [],
  };
};
