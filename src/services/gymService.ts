import { Gym } from "../types/gym";
import apiService from "./api";

/** Persian message for a failed response (status-specific, never exposes backend internals) */
const handleApiError = async (response: Response): Promise<never> => {
  let errorMessage = "مشکلی در ارتباط با سرور پیش آمده است.";
  try {
    const errorData = await response.json();
    if (errorData.detail) errorMessage = errorData.detail;
    else if (errorData.message) errorMessage = errorData.message;
  } catch {
    if (response.status === 404) errorMessage = "آدرس درخواستی پیدا نشد.";
    else if (response.status >= 500) errorMessage = "خطای داخلی سرور. لطفاً بعداً تلاش کنید.";
  }
  throw new Error(errorMessage);
};

/** Shared authenticated fetch (fresh token, one refresh+retry); transport/session failures → Error(message) */
async function gymFetch(path: string): Promise<Response> {
  try {
    return await apiService.authFetch(path, { method: "GET", headers: { Accept: "application/json" } });
  } catch (e) {
    throw new Error((e as { message?: string })?.message || "ارتباط با سرور برقرار نشد.");
  }
}

export const gymService = {
  async getNearbyGyms(lat: number, lon: number, radius: number = 10): Promise<Gym[]> {
    const response = await gymFetch(
      `/gym/nearby/?lat=${encodeURIComponent(lat)}&lon=${encodeURIComponent(lon)}&radius=${encodeURIComponent(radius)}`,
    );
    if (!response.ok) await handleApiError(response);
    return response.json();
  },

  async getGymById(gymId: number): Promise<Gym> {
    const response = await gymFetch(`/gym/${gymId}/`);
    if (!response.ok) await handleApiError(response);
    return response.json();
  },
};
