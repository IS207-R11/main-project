import { describe, it, expect } from 'vitest';
import {
  parseDishIngredients,
  matchStandardIngredients,
  computeEffectiveCookTime,
  parseServingsCount,
  type NutritionCatalogItem,
} from './dishNutrition';

const SAMPLE_CATALOG: NutritionCatalogItem[] = [
  { id: 1, name: 'Thịt nạc heo', calo_per_100g: 145, refuse_rate: 5 },
  { id: 4, name: 'Thịt gà ta', calo_per_100g: 199, refuse_rate: 25 },
  { id: 8, name: 'Trứng gà', calo_per_100g: 166, refuse_rate: 10 },
  { id: 11, name: 'Nấm rơm tươi', calo_per_100g: 31, refuse_rate: 5 },
  { id: 19, name: 'Dứa (thơm)', calo_per_100g: 49, refuse_rate: 30 },
  { id: 22, name: 'Sữa bò tươi', calo_per_100g: 67, refuse_rate: 0 },
  { id: 25, name: 'Hành tây', calo_per_100g: 40, refuse_rate: 10 },
  { id: 26, name: 'Tỏi khô', calo_per_100g: 149, refuse_rate: 15 },
];

describe('dishNutrition', () => {
  it('parses fractions and culinary units accurately without treating ĂN KÈM as an ingredient', () => {
    const lauVit = {
      cook_time: '35 Phút',
      ingredients_gram: [
        'Vịt xiêm: 1/2 con',
        'Nước dừa tươi: 2 trái',
        'Măng chua: 300g',
        'Nấm rơm: 100g',
        'ĂN KÈM:\tbún tươi, cơm, các loại rau: rau muống',
        'Gia vị: \tđường, nước mắm, dầu ăn',
      ],
    };

    const res = parseDishIngredients(lauVit, SAMPLE_CATALOG, 'Lẩu vịt hầm sả');
    const vit = res.ingredients.find((i) => i.name === 'Vịt xiêm');
    const dua = res.ingredients.find((i) => i.name === 'Nước dừa tươi');

    expect(vit?.weight_in_grams).toBe(800);
    expect(vit?.quantity_display).toBe('1/2 con');
    expect(dua?.weight_in_grams).toBe(600);
    expect(dua?.calo_per_100g).toBe(19);
    expect(dua?.refuse_rate).toBe(0);

    expect(res.ingredients.some((i) => /ăn kèm|gia vị/i.test(i.name))).toBe(false);
    expect(res.side_notes.map((n) => n.label)).toEqual(['Ăn kèm', 'Gia vị']);
  });

  it('links Gà quay xốt kem nấm to Thịt gà ta (4) and avoids seasoning/mushroom/egg false positives', () => {
    const gaQuay = {
      ingredients_gram: [
        'Gà ta 1/2 con',
        'Nấm kim châm 150gr',
        'Lòng đỏ trứng gà 2 quả',
        'Hạt nêm Aji-ngon® Heo',
      ],
    };

    const parsed = parseDishIngredients(gaQuay, SAMPLE_CATALOG, 'Gà quay xốt kem nấm');
    const ga = parsed.ingredients.find((i) => i.name === 'Gà ta');
    expect(ga?.weight_in_grams).toBe(600);

    // B03 & B04: Missing weight must be null (never guessed) & full brand names preserved
    const aji = parsed.ingredients.find((i) => i.name === 'Hạt nêm Aji-ngon® Heo');
    expect(aji).toBeDefined();
    expect(aji?.weight_in_grams).toBeNull();
    expect(aji?.item_calo).toBeNull();
    expect(aji?.is_missing_weight).toBe(true);

    const links = matchStandardIngredients(gaQuay, 'Gà quay xốt kem nấm', SAMPLE_CATALOG);
    const ids = links.map((l) => l.ingredient_id);
    expect(ids).toContain(4); // Thịt gà ta
    expect(ids).toContain(8); // Trứng gà
    expect(ids).not.toContain(1); // Hạt nêm Aji-ngon Heo must not link Thịt nạc heo

    const falsePositiveDish = {
      ingredients_gram: [
        'Nấm đùi gà 200g',
        'Hạt nêm Aji-ngon® Gà 1M',
        'Lòng đỏ trứng gà 1 quả',
        'Lá dứa 3 lá',
      ],
    };
    const fpIds = matchStandardIngredients(falsePositiveDish, 'Nấm đùi gà xào lá dứa', SAMPLE_CATALOG).map(
      (l) => l.ingredient_id
    );
    expect(fpIds).not.toContain(4); // No Thịt gà ta
    expect(fpIds).not.toContain(19); // Lá dứa must not link Dứa (thơm)
    expect(fpIds).toContain(8); // Trứng gà
    expect(fpIds).toContain(11); // Nấm đùi gà -> Nấm rơm tươi
  });

  it('computes effective cook time breakdown (prep/wait/cook/total) and returns null for 0-minute dishes', () => {
    const gaQuay = {
      prep_time: '25 Phút',
      cook_time: '25 Phút',
      preparation: 'Để gà thấm khoảng 3h.',
      steps: [
        'Đem gà nướng khoảng 35 phút đến 45 phút, ở nhiệt độ 180 độ C đến 200 độ C cho gà chín vàng đều.',
      ],
    };
    const gaTime = computeEffectiveCookTime(gaQuay);
    expect(gaTime.cook_time_minutes).toBe(45);
    expect(gaTime.wait_time_minutes).toBe(180);
    expect(gaTime.cook_time_display).toBe('45 phút');
    expect(gaTime.total_time_minutes).toBeGreaterThanOrEqual(225);

    const lauVit = {
      prep_time: '35 Phút',
      cook_time: '35 Phút',
      preparation: 'Để thấm 15 phút.',
      steps: ['Xào săn vịt rồi nấu đến khi thịt vừa mềm.'],
    };
    expect(computeEffectiveCookTime(lauVit).cook_time_minutes).toBe(35);
    expect(computeEffectiveCookTime(lauVit).wait_time_minutes).toBe(15);

    expect(computeEffectiveCookTime({ cook_time: '15 Phút', steps: [] }).cook_time_minutes).toBe(15);
    expect(computeEffectiveCookTime({ prep_time: '0 Phút', cook_time: '0 Phút', steps: [] }).cook_time_minutes).toBeNull();
    expect(parseServingsCount('0 người')).toBeNull();
    expect(parseServingsCount('4 người')).toBe(4);
  });
});
