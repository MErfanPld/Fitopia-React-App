import { useState, useEffect } from 'react';
import { SubscriptionPlan } from '../types/subscription';
import { fetchSubscriptionPlans } from '../services/subscriptionService';

interface UseSubscriptionPlansReturn {
  plans: SubscriptionPlan[];
  loading: boolean;
  error: string | null;
  refetch: () => void;
}

export const useSubscriptionPlans = (gymId?: number | null): UseSubscriptionPlansReturn => {
  const [plans, setPlans] = useState<SubscriptionPlan[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadPlans = async () => {
    try {
      setLoading(true);
      setError(null);
      const data = await fetchSubscriptionPlans(gymId);
      const activePlans = data
        .filter((p) => p.is_active)
        .sort((a, b) => a.order - b.order);
      setPlans(activePlans);
    } catch (err) {
      setError('دریافت اشتراک‌ها با خطا مواجه شد');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadPlans();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [gymId]);

  return { plans, loading, error, refetch: loadPlans };
};