import { Gym } from "../types/gym";
import { apiUrl } from "../config";
import { getFreshAccessToken } from "../utils/jwt";

const getAuthToken = async (): Promise<string> => (await getFreshAccessToken()) ?? "";

const handleApiError = async (response: Response): Promise<never> => {
  let errorMessage = "مشکلی در ارتباط با سرور پیش آمده است.";
  try {
    const errorData = await response.json();
    if (errorData.detail) errorMessage = errorData.detail;
    else if (errorData.message) errorMessage = errorData.message;
  } catch {
    if (response.status === 401) errorMessage = "لطفاً دوباره وارد حساب کاربری خود شوید.";
    else if (response.status === 404) errorMessage = "آدرس درخواستی پیدا نشد.";
    else if (response.status === 500) errorMessage = "خطای داخلی سرور. لطفاً بعداً تلاش کنید.";
  }
  throw new Error(errorMessage);
};

export const gymService = {
  async getNearbyGyms(lat: number, lon: number, radius: number = 10): Promise<Gym[]> {
    const token = await getAuthToken();
    const response = await fetch(
      apiUrl(`/gym/nearby/?lat=${lat}&lon=${lon}&radius=${radius}`),
      {
        method: "GET",
        headers: {
          Authorization: `Bearer ${token}`,
          "Content-Type": "application/json",
          Accept: "application/json",
        },
      },
    );
    if (!response.ok) await handleApiError(response);
    return response.json();
  },

  async getGymById(gymId: number): Promise<Gym> {
    const token = await getAuthToken();
    const response = await fetch(apiUrl(`/gym/${gymId}/`), {
      method: "GET",
      headers: {
        Authorization: `Bearer ${token}`,
        "Content-Type": "application/json",
        Accept: "application/json",
      },
    });
    if (!response.ok) await handleApiError(response);
    return response.json();
  },

  async searchGyms(query: string): Promise<Gym[]> {
    const token = await getAuthToken();
    const response = await fetch(apiUrl(`/gym/search/?q=${encodeURIComponent(query)}`), {
      method: "GET",
      headers: {
        Authorization: `Bearer ${token}`,
        "Content-Type": "application/json",
        Accept: "application/json",
      },
    });
    if (!response.ok) await handleApiError(response);
    return response.json();
  },
};
