import { NextRequest, NextResponse } from 'next/server';
import { getDbPool } from '@/lib/db';
import { buildAllergyExclusionSql, buildQuickFilterSql } from '@/lib/dishQueryHelpers';
import type { RowDataPacket } from 'mysql2/promise';

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const {
      user_id,
      pack_type = 'random',
      dish_count,
      num,
      dietary,
      session,
      price,
    } = body;

    const pool = getDbPool();
    const whereClauses: string[] = ['1=1'];
    const params: any[] = [];

    // Filter out allergic and disliked dishes
    const allergyExclusion = buildAllergyExclusionSql(user_id);
    whereClauses.push(...allergyExclusion.clauses);
    params.push(...allergyExclusion.params);

    // Theme pack filters
    if (pack_type === 'breakfast') {
      const quickFilter = buildQuickFilterSql(15);
      whereClauses.push(`(${quickFilter.clause} OR d.title LIKE '%sáng%')`);
      params.push(...quickFilter.params);
    } else if (pack_type === 'clean_eat') {
      whereClauses.push('d.total_calo <= 400');
    } else if (pack_type === 'family') {
      whereClauses.push("(d.instructions LIKE '%cơm%' OR d.instructions LIKE '%kho%' OR d.instructions LIKE '%canh%')");
    }

    // Dietary filter
    if (dietary === 'veg') {
      whereClauses.push("(d.title LIKE '%chay%' OR d.instructions LIKE '%chay%')");
    } else if (dietary === 'meat') {
      whereClauses.push("(d.title NOT LIKE '%chay%' AND d.instructions NOT LIKE '%món chay%')");
    }

    // Session filter
    if (session === 'breakfast' || session === 'Sáng sớm') {
      const quickFilter = buildQuickFilterSql(15);
      whereClauses.push(`(${quickFilter.clause} OR d.title LIKE '%sáng%' OR d.instructions LIKE '%sáng%')`);
      params.push(...quickFilter.params);
    } else if (session === 'lunch' || session === 'Giữa trưa') {
      whereClauses.push("(d.title LIKE '%cơm%' OR d.instructions LIKE '%cơm%' OR d.title LIKE '%canh%' OR d.title LIKE '%kho%')");
    } else if (session === 'dinner' || session === 'Tối') {
      whereClauses.push("(d.title LIKE '%lẩu%' OR d.title LIKE '%nướng%' OR d.title LIKE '%hấp%' OR d.instructions LIKE '%tối%')");
    } else if (session === 'snack' || session === 'Chiều') {
      whereClauses.push("(d.title LIKE '%chè%' OR d.title LIKE '%bánh%' OR d.title LIKE '%ăn vặt%')");
    }

    // Price / Calo
    if (price === 'under_50') {
      whereClauses.push('d.total_calo <= 400');
    } else if (price === '50_80') {
      whereClauses.push('d.total_calo BETWEEN 350 AND 550');
    } else if (price === '80_120' || price === 'above_120') {
      whereClauses.push('d.total_calo >= 450');
    }

    const whereSql = whereClauses.join(' AND ');

    // Favorite weighting: Favorite dishes have higher weight
    const orderBySql = user_id
      ? `(CASE WHEN EXISTS(SELECT 1 FROM user_dish_interactions WHERE user_id = ${pool.escape(user_id)} AND dish_id = d.id AND interaction_type = 'FAVOURITE') THEN RAND() * 1.5 ELSE RAND() END) DESC`
      : 'RAND()';

    const cardCount = Math.max(1, Math.min(10, parseInt(dish_count || num || '3', 10)));

    let selectFields = `
      d.id, d.title, d.slug, d.image_url, d.instructions, d.total_calo, d.cook_time_minutes,
      d.favourite_count, d.source_url
    `;

    if (user_id) {
      selectFields += `,
        EXISTS(SELECT 1 FROM user_dish_interactions WHERE user_id = ? AND dish_id = d.id AND interaction_type = 'FAVOURITE') as is_favourited
      `;
    }

    const queryParams = user_id ? [user_id, ...params, cardCount] : [...params, cardCount];

    const [cards] = await pool.query<RowDataPacket[]>(
      `SELECT ${selectFields} FROM system_dishes d WHERE ${whereSql} ORDER BY ${orderBySql} LIMIT ?`,
      queryParams
    );

    if (cards.length > 0) {
      const cardIds = cards.map((c) => c.id);
      const [ings] = await pool.query<RowDataPacket[]>(
        `SELECT sdi.dish_id, sdi.quantity_display, sdi.weight_in_grams, ni.id as ingredient_id, ni.name
         FROM system_dish_ingredients sdi
         JOIN nutrition_ingredients ni ON sdi.ingredient_id = ni.id
         WHERE sdi.dish_id IN (?)`,
        [cardIds]
      );
      const ingsByDish = (ings as any[]).reduce((acc: Record<number, any[]>, ing: any) => {
        if (!acc[ing.dish_id]) acc[ing.dish_id] = [];
        acc[ing.dish_id].push(ing);
        return acc;
      }, {});
      cards.forEach((d: any) => {
        d.ingredients = ingsByDish[d.id] || [];
      });
    }

    cards.forEach((d: any) => {
      try {
        d.parsed_instructions = JSON.parse(d.instructions);
      } catch {
        d.parsed_instructions = { description: d.instructions };
      }
    });

    return NextResponse.json({
      status: 'success',
      pack_type: pack_type || 'random',
      card_count: cards.length,
      data: cards,
    });
  } catch (error: any) {
    return NextResponse.json({ status: 'error', message: error.message }, { status: 500 });
  }
}
