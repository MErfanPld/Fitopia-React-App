import apiClient from './apiClient';
import { SubscriptionPlan } from '../types/subscription';

export const fetchSubscriptionPlans = async (gymId?: number | null): Promise<SubscriptionPlan[]> => {
  const response = await apiClient.get<SubscriptionPlan[]>('/subscriptions/plans/', { params: gymId ? { gym: gymId } : undefined });
  return response.data;
};