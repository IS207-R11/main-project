import type { NutritionIngredient } from './dishes';
import type { PostStatus } from './community';
import type { User } from './users';

export type MealSessionCode = 'BREAKFAST' | 'LUNCH' | 'DINNER' | 'SNACK';

export interface ProfileDish {
  id: number;
  title: string;
  slug: string;
  image_url: string | null;
  total_calo: number;
  favourite_count: number;
}

export interface ProfilePost {
  id: number;
  title: string;
  servings: number | null;
  cook_time: string | null;
  status: PostStatus;
  reject_reason: string | null;
  created_at: string | null;
  topic_title: string | null;
}

export interface MyProfile {
  user: User;
  allergies: NutritionIngredient[];
  favourites: ProfileDish[];
  dislikes: ProfileDish[];
  allergic_dishes: ProfileDish[];
  posts: ProfilePost[];
}

export interface EatenEntry {
  id: number;
  dish_id: number;
  eaten_at: string;
  meal_session: MealSessionCode;
  note: string | null;
  dish: { id: number; title: string; slug: string; image_url: string | null; total_calo: number } | null;
}

export interface ListEatenParams {
  from?: string;
  to?: string;
  page?: number;
  per_page?: number;
}

export interface EatenListResponse {
  status: 'success';
  data: EatenEntry[];
  total: number;
  total_calo: number;
}

export interface EatenRequest {
  dish_id?: number;
  meal_session?: MealSessionCode;
  eaten_at?: string;
  note?: string | null;
}
