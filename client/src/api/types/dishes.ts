export type InteractionType = 'FAVOURITE' | 'DISLIKE' | 'ALLERGY';

export type DishCategory = 'giam_mo' | 'eat_clean' | 'co_xuong' | 'bo_mau' | 'tri_nao' | 'quick' | 'gan' | 'than';

/** Bộ lọc dùng chung cho mini-game; `price` thực chất là dải calo (xem DishQueryService ở server). */
export interface DishFilterParams {
  dietary?: 'all' | 'veg' | 'meat';
  session?: string;
  price?: 'all' | 'under_30k' | '30k_50k' | '50k_100k' | 'over_100k';
  pack_type?: string;
}

export interface DishIngredient {
  ingredient_id?: number | null;
  name: string;
  quantity_display?: string;
  weight_in_grams?: number | null;
  calo_per_100g?: number;
  refuse_rate?: number;
  is_missing_weight?: boolean;
}

export interface ParsedInstructions {
  prep_time?: string;
  cook_time?: string;
  servings?: number | string;
  difficulty?: string;
  description?: string;
  ingredients_text?: string;
  steps?: string[];
  [key: string]: unknown;
}

export interface SystemDish {
  id: number;
  title: string;
  slug: string;
  image_url: string | null;
  instructions: string;
  parsed_instructions?: ParsedInstructions;
  total_calo: number;
  cook_time_minutes?: number | null;
  favourite_count: number;
  source_url?: string | null;
  created_at?: string | null;
  updated_at?: string | null;
  ingredients?: DishIngredient[];
  allergy_ingredients?: DishIngredient[];
  side_notes?: { label: string; content: string }[];
  time_breakdown?: {
    prep_time_minutes?: number | null;
    wait_time_minutes?: number | null;
    cook_time_minutes?: number | null;
    total_time_minutes?: number | null;
    cook_time_display?: string | null;
  } | null;
  is_favourited?: boolean;
  is_disliked?: boolean;
  is_allergic?: boolean;
}

export interface ListSystemDishesParams {
  search?: string;
  category?: DishCategory | string;
  dietary?: 'all' | 'veg' | 'meat';
  session?: 'all' | 'breakfast' | 'lunch' | 'snack' | 'dinner';
  max_cook_time?: number;
  calo_band?: 'under_400' | '400_600' | 'over_600';
  sort?: 'popular' | 'newest' | 'calo_asc' | 'quickest';
  limit?: number;
  offset?: number;
}

export interface SystemDishListResponse {
  status: 'success';
  total: number;
  data: SystemDish[];
}

export interface CreateSystemDishRequest {
  title: string;
  image_url?: string | null;
  instructions: string;
  source_url?: string | null;
  ingredients: { ingredient_id: number; weight_in_grams: number; quantity_display?: string }[];
}

export interface ToggleInteractionResponse {
  status: 'success';
  interaction_type: InteractionType;
  active: boolean;
}

export interface NutritionIngredient {
  id: number;
  name: string;
  calo_per_100g: number;
  refuse_rate: number;
}

export interface TinderResponse {
  status: 'success';
  total: number;
  count: number;
  data: SystemDish[];
}

export interface GachaResponse {
  status: 'success';
  pack_type: string;
  card_count: number;
  data: SystemDish[];
}
