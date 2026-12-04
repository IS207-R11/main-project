import type { Pool, RowDataPacket } from 'mysql2/promise';
import type { NutritionCatalogItem } from './dishNutrition';

let catalogCache: { items: NutritionCatalogItem[]; ts: number } | null = null;
const CATALOG_TTL_MS = 5 * 60 * 1000;

export async function getNutritionCatalog(pool: Pool): Promise<NutritionCatalogItem[]> {
  if (catalogCache && Date.now() - catalogCache.ts < CATALOG_TTL_MS) {
    return catalogCache.items;
  }
  const [rows] = await pool.query<RowDataPacket[]>(
    'SELECT id, name, calo_per_100g, refuse_rate FROM nutrition_ingredients ORDER BY id ASC'
  );
  const items: NutritionCatalogItem[] = rows.map((r: any) => ({
    id: Number(r.id),
    name: String(r.name),
    calo_per_100g: Number(r.calo_per_100g),
    refuse_rate: Number(r.refuse_rate),
  }));
  catalogCache = { items, ts: Date.now() };
  return items;
}

export function buildAllergyExclusionSql(userId: string | number | null | undefined): {
  clauses: string[];
  params: any[];
} {
  if (!userId) {
    return { clauses: [], params: [] };
  }

  return {
    clauses: [
      `
        d.id NOT IN (
          SELECT DISTINCT sdi.dish_id
          FROM system_dish_ingredients sdi
          JOIN user_allergy_ingredients uai ON sdi.ingredient_id = uai.ingredient_id
          WHERE uai.user_id = ?
        )
      `,
      `
        d.id NOT IN (
          SELECT udi.dish_id
          FROM user_dish_interactions udi
          WHERE udi.user_id = ? AND udi.interaction_type IN ('DISLIKE', 'ALLERGY')
        )
      `,
    ],
    params: [userId, userId],
  };
}

export function buildQuickFilterSql(maxMinutes = 15): {
  clause: string;
  params: number[];
} {
  return {
    clause: '(d.cook_time_minutes IS NOT NULL AND d.cook_time_minutes > 0 AND d.cook_time_minutes <= ?)',
    params: [maxMinutes],
  };
}

const VIETNAMESE_DIACRITIC_REGEX =
  /[àáảãạăắằẳẵặâấầẩẫậđèéẻẽẹêếềểễệìíỉĩịòóỏõọôốồổỗộơớờởỡợùúủũụưứừửữựỳýỷỹỵ]/iu;

/**
 * Word-boundary search on dish title and linked ingredient names.
 * Uses accent-sensitive matching when the query contains Vietnamese diacritics so "gà"
 * never falsely matches "ngày", "ngậy", "ngây", or "gạo".
 */
export function buildDishSearchSql(rawSearch: string): {
  clause: string;
  params: string[];
  orderClause: string;
  orderParams: string[];
} | null {
  const trimmed = rawSearch.trim();
  if (!trimmed) return null;

  const escaped = trimmed.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const pattern = `(^|[^\\p{L}\\p{N}])${escaped}([^\\p{L}\\p{N}]|$)`;
  const hasDiacritics = VIETNAMESE_DIACRITIC_REGEX.test(trimmed);
  const collate = hasDiacritics ? 'COLLATE utf8mb4_0900_as_ci' : 'COLLATE utf8mb4_0900_ai_ci';

  const titleMatchSql = `REGEXP_LIKE(LOWER(d.title) ${collate}, ?, 'i')`;
  const ingredientMatchSql = `EXISTS (
    SELECT 1
    FROM system_dish_ingredients sdi_s
    JOIN nutrition_ingredients ni_s ON ni_s.id = sdi_s.ingredient_id
    WHERE sdi_s.dish_id = d.id
      AND REGEXP_LIKE(LOWER(ni_s.name) ${collate}, ?, 'i')
  )`;

  return {
    clause: `(${titleMatchSql} OR ${ingredientMatchSql})`,
    params: [pattern.toLowerCase(), pattern.toLowerCase()],
    orderClause: `(CASE WHEN ${titleMatchSql} THEN 1 ELSE 0 END) DESC`,
    orderParams: [pattern.toLowerCase()],
  };
}
