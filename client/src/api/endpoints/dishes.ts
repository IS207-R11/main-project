import { apiClient } from '../client';
import type {
  CreateSystemDishRequest,
  DishFilterParams,
  GachaResponse,
  InteractionType,
  ListSystemDishesParams,
  NutritionIngredient,
  SystemDish,
  SystemDishListResponse,
  TinderResponse,
  ToggleInteractionResponse,
} from '../types/dishes';

type Params = Record<string, string | number | undefined>;

export const systemDishesApi = {
  /** GET /system-dishes — công khai; nếu đã đăng nhập, server tự loại món dị ứng/không thích. */
  list: (params?: ListSystemDishesParams) =>
    apiClient<SystemDishListResponse>('/system-dishes', { params: params as Params }),

  /** GET /system-dishes/{slug|id} */
  get: (slugOrId: string | number) =>
    apiClient<{ status: 'success'; data: SystemDish }>(`/system-dishes/${encodeURIComponent(String(slugOrId))}`),

  /** POST /system-dishes (ADMIN) — calo được tính ở server. */
  create: (data: CreateSystemDishRequest) =>
    apiClient<{ status: 'success'; message: string; data: SystemDish }>('/system-dishes', { method: 'POST', body: data }),

  /** DELETE /system-dishes/{id} (ADMIN) */
  delete: (id: number) =>
    apiClient<{ status: 'success'; message: string }>(`/system-dishes/${id}`, { method: 'DELETE' }),

  /** POST /system-dishes/{slug|id}/interactions — bật/tắt yêu thích, không thích, dị ứng (cần đăng nhập). */
  toggleInteraction: (
    dish: string | number,
    interactionType: InteractionType,
    allergyIngredientIds?: number[],
    allergyIngredientNames?: string[]
  ) =>
    apiClient<ToggleInteractionResponse>(`/system-dishes/${encodeURIComponent(String(dish))}/interactions`, {
      method: 'POST',
      body: {
        interaction_type: interactionType,
        allergy_ingredient_ids: allergyIngredientIds,
        allergy_ingredient_names: allergyIngredientNames,
      },
    }),
};

export const miniGamesApi = {
  /** GET /mini-games/tinder */
  tinder: (params: DishFilterParams & { limit?: number }) =>
    apiClient<TinderResponse>('/mini-games/tinder', { params: params as Params }),

  /** POST /mini-games/gacha */
  gacha: (body: DishFilterParams & { dish_count?: number }) =>
    apiClient<GachaResponse>('/mini-games/gacha', { method: 'POST', body }),
};

export const nutritionIngredientsApi = {
  /** GET /nutrition-ingredients */
  list: () => apiClient<{ status: 'success'; data: NutritionIngredient[] }>('/nutrition-ingredients'),
};
