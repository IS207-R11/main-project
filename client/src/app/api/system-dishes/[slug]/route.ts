import { NextRequest, NextResponse } from 'next/server';
import { getDbPool } from '@/lib/db';
import { parseDishIngredients, computeEffectiveCookTime } from '@/lib/dishNutrition';
import { getNutritionCatalog } from '@/lib/dishQueryHelpers';
import type { RowDataPacket } from 'mysql2/promise';

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ slug: string }> }
) {
  try {
    const { slug } = await params;
    const searchParams = request.nextUrl.searchParams;
    const userId = searchParams.get('user_id');
    const pool = getDbPool();

    let selectSql = `
      d.id, d.title, d.slug, d.image_url, d.instructions, d.total_calo, d.cook_time_minutes,
      d.favourite_count, d.source_url, d.created_at, d.updated_at
    `;

    if (userId) {
      selectSql += `,
        EXISTS(SELECT 1 FROM user_dish_interactions WHERE user_id = ? AND dish_id = d.id AND interaction_type = 'FAVOURITE') as is_favourited,
        EXISTS(SELECT 1 FROM user_dish_interactions WHERE user_id = ? AND dish_id = d.id AND interaction_type = 'DISLIKE') as is_disliked,
        EXISTS(SELECT 1 FROM user_dish_interactions WHERE user_id = ? AND dish_id = d.id AND interaction_type = 'ALLERGY') as is_allergic
      `;
    }

    const queryParams = userId ? [userId, userId, userId, slug, isNaN(Number(slug)) ? 0 : Number(slug)] : [slug, isNaN(Number(slug)) ? 0 : Number(slug)];

    const [dishes] = await pool.query<RowDataPacket[]>(
      `SELECT ${selectSql} FROM system_dishes d WHERE d.slug = ? OR d.id = ? LIMIT 1`,
      queryParams
    );

    if (dishes.length === 0) {
      return NextResponse.json({ status: 'error', message: 'Không tìm thấy món ăn.' }, { status: 404 });
    }

    const dish = dishes[0];

    // Fetch linked standard ingredients (used for allergy blocking)
    const [linkedIngredients] = await pool.query<RowDataPacket[]>(
      `SELECT sdi.quantity_display, sdi.weight_in_grams, ni.id as ingredient_id, ni.name, ni.calo_per_100g, ni.refuse_rate
       FROM system_dish_ingredients sdi
       JOIN nutrition_ingredients ni ON sdi.ingredient_id = ni.id
       WHERE sdi.dish_id = ?`,
      [dish.id]
    );

    dish.allergy_ingredients = linkedIngredients;
    try {
      dish.parsed_instructions = JSON.parse(dish.instructions);
    } catch {
      dish.parsed_instructions = { description: dish.instructions };
    }

    const rawList =
      (Array.isArray(dish.parsed_instructions?.ingredients_gram) && dish.parsed_instructions.ingredients_gram.length > 0
        ? dish.parsed_instructions.ingredients_gram
        : Array.isArray(dish.parsed_instructions?.ingredients)
        ? dish.parsed_instructions.ingredients
        : []) || [];

    if (rawList.length > 0) {
      const catalog = await getNutritionCatalog(pool);
      const parsedResult = parseDishIngredients(dish.parsed_instructions, catalog, dish.title);
      dish.ingredients = parsedResult.ingredients;
      dish.side_notes = parsedResult.side_notes;
      if (parsedResult.total_calo > 0) {
        dish.total_calo = parsedResult.total_calo;
      }
    } else {
      dish.ingredients = linkedIngredients;
      dish.side_notes = [];
    }

    dish.time_breakdown = computeEffectiveCookTime(dish.parsed_instructions);

    return NextResponse.json({
      status: 'success',
      data: dish,
    });
  } catch (error: any) {
    return NextResponse.json({ status: 'error', message: error.message }, { status: 500 });
  }
}

export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ slug: string }> }
) {
  try {
    const { slug } = await params;
    const pool = getDbPool();
    const dishId = isNaN(Number(slug)) ? null : Number(slug);

    // Find dish
    const [rows] = await pool.query<RowDataPacket[]>(
      'SELECT id FROM system_dishes WHERE slug = ? OR id = ?',
      [slug, dishId || 0]
    );

    if (rows.length === 0) {
      return NextResponse.json({ status: 'error', message: 'Không tìm thấy món ăn để xóa.' }, { status: 404 });
    }

    const id = rows[0].id;
    const conn = await pool.getConnection();
    try {
      await conn.beginTransaction();
      await conn.query('DELETE FROM user_dish_interactions WHERE dish_id = ?', [id]);
      await conn.query('DELETE FROM system_dish_ingredients WHERE dish_id = ?', [id]);
      await conn.query('DELETE FROM system_dishes WHERE id = ?', [id]);
      await conn.commit();
      return NextResponse.json({ status: 'success', message: 'Đã xóa món ăn hệ thống thành công.' });
    } catch (err) {
      await conn.rollback();
      throw err;
    } finally {
      conn.release();
    }
  } catch (error: any) {
    return NextResponse.json({ status: 'error', message: error.message }, { status: 500 });
  }
}
