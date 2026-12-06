import { apiClient } from '../client';
import type { InteractionType, NutritionIngredient } from '../types/dishes';
import type { EatenEntry, EatenListResponse, EatenRequest, ListEatenParams, MyProfile } from '../types/me';

type Params = Record<string, string | number | undefined>;

/** Dữ liệu cá nhân của người đang đăng nhập — danh tính lấy từ token, không truyền user_id. */
export const meApi = {
  /** GET /me/profile */
  profile: () => apiClient<{ status: 'success'; data: MyProfile }>('/me/profile'),

  /** POST /me/allergies — thêm nguyên liệu dị ứng theo tên (tự tạo nếu chưa có) */
  addAllergyByName: (name: string) =>
    apiClient<{ status: 'success'; action: 'ADDED'; data: NutritionIngredient }>('/me/allergies', {
      method: 'POST',
      body: { name },
    }),

  /** POST /me/allergies/{ingredientId} */
  addAllergy: (ingredientId: number) =>
    apiClient<{ status: 'success'; action: 'ADDED' }>(`/me/allergies/${ingredientId}`, { method: 'POST' }),

  /** DELETE /me/allergies/{ingredientId} */
  removeAllergy: (ingredientId: number) =>
    apiClient<{ status: 'success'; action: 'REMOVED' }>(`/me/allergies/${ingredientId}`, { method: 'DELETE' }),

  /** DELETE /me/interactions/{dish}/{type} */
  removeInteraction: (dish: string | number, type: InteractionType) =>
    apiClient<{ status: 'success'; message: string }>(`/me/interactions/${encodeURIComponent(String(dish))}/${type}`, {
      method: 'DELETE',
    }),

  /** GET /me/eaten */
  listEaten: (params?: ListEatenParams) => apiClient<EatenListResponse>('/me/eaten', { params: params as Params }),

  /** POST /me/eaten */
  addEaten: (data: EatenRequest) =>
    apiClient<{ status: 'success'; message: string; data: EatenEntry }>('/me/eaten', { method: 'POST', body: data }),

  /** PUT /me/eaten/{id} */
  updateEaten: (id: number, data: EatenRequest) =>
    apiClient<{ status: 'success'; message: string; data: EatenEntry }>(`/me/eaten/${id}`, { method: 'PUT', body: data }),

  /** DELETE /me/eaten/{id} */
  deleteEaten: (id: number) =>
    apiClient<{ status: 'success'; message: string }>(`/me/eaten/${id}`, { method: 'DELETE' }),
};
