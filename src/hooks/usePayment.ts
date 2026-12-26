import { useState } from 'react';
import { track, EVENTS } from '../lib/analytics';

export type PaidPlan = 'pro' | 'clinic' | 'enterprise';

export function usePayment() {
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [selectedPlan, setSelectedPlan] = useState<PaidPlan>('pro');
  const [paymentStatus, setPaymentStatus] = useState<'idle' | 'loading' | 'success' | 'error'>('idle');
  
  const openPayment = (plan: PaidPlan) => {
    setSelectedPlan(plan);
    setIsModalOpen(true);
    track(EVENTS.UPGRADE_CLICKED, { plan });
  };
  
  return { 
    isModalOpen, 
    selectedPlan, 
    paymentStatus,
    setPaymentStatus,
    openPayment, 
    closePayment: () => setIsModalOpen(false) 
  };
}
