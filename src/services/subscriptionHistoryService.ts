/**
 * Subscription History Service
 * Handles all subscription history and current subscription API requests
 */

import apiClient from './apiClient';
import { SubscriptionPlan, normalizeMySubscription, type MySubscription } from '../types/subscription';

export interface SubscriptionHistoryItem {
  id: number;
  plan: number;
  plan_name: string;
  status: 'active' | 'expired' | 'cancelled';
  start_date: string;
  end_date: string;
  tokens_total: number;
  tokens_used: number;
  tokens_remaining: number;
  is_active: boolean;
  days_remaining: string;
  paid_amount: number;
  discount_applied: number;
  created_at: string;
}

class SubscriptionHistoryService {
  async getHistory(): Promise<SubscriptionHistoryItem[]> {
    try {
      const response = await apiClient.get<SubscriptionHistoryItem[]>(
        '/subscriptions/history/'
      );
      return response.data;
    } catch (error) {
      console.error('Error fetching subscription history:', error);
      throw error;
    }
  }

  async getMySubscription(): Promise<MySubscription | null> {
    try {
      const response = await apiClient.get(
        '/subscriptions/my/'
      );
      return normalizeMySubscription(response.data) as MySubscription | null;
    } catch (error: unknown) {
      const ax = error as { response?: { status?: number; data?: { message?: string } }; message?: string };
      const status = ax.response?.status;
      const msg = String(ax.response?.data?.message || ax.message || '');
      if (status === 404 || /اشتراک فعالی ندارید/i.test(msg)) {
        return null;
      }
      console.error('Error fetching current subscription:', error);
      throw error;
    }
  }

  async getMyDiscount(): Promise<{ discount_amount: number }> {
    try {
      const response = await apiClient.get<{ discount_amount: number }>(
        '/subscriptions/my-discount/'
      );
      return response.data;
    } catch (error) {
      console.error('Error fetching discount:', error);
      throw error;
    }
  }

  async purchasePlan(planId: number, useDiscount: boolean = false): Promise<any> {
    try {
      const response = await apiClient.post('/subscriptions/purchase/', {
        plan: planId,
        use_discount: useDiscount,
      });
      return response.data;
    } catch (error) {
      console.error('Error purchasing plan:', error);
      throw error;
    }
  }

  async expireSubscription(subscriptionId: number): Promise<any> {
    try {
      const response = await apiClient.post(
        `/subscriptions/expire/${subscriptionId}/`,
        {}
      );
      return response.data;
    } catch (error) {
      console.error('Error expiring subscription:', error);
      throw error;
    }
  }
}

export default new SubscriptionHistoryService();
