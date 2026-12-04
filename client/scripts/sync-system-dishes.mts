import fs from 'node:fs';
import path from 'node:path';
import mysql from 'mysql2/promise';
import {
  parseDishIngredients,
  matchStandardIngredients,
  computeEffectiveCookTime,
  parseServingsCount,
} from '../src/lib/dishNutrition.ts';
import type { NutritionCatalogItem } from '../src/lib/dishNutrition.ts';

function loadEnv() {
  const envPath = path.resolve(process.cwd(), '.env.local');
  if (!fs.existsSync(envPath)) return;
  const content = fs.readFileSync(envPath, 'utf8');
  for (const line of content.split(/\r?\n/)) {
    const m = line.match(/^\s*([A-Z0-9_]+)\s*=\s*(.*)\s*$/);
    if (m) {
      process.env[m[1]] = m[2].replace(/^['"]|['"]$/g, '');
    }
  }
}

async function main() {
  loadEnv();

  const conn = await mysql.createConnection({
    host: process.env.DB_HOST || 'localhost',
    port: Number(process.env.DB_PORT) || 3306,
    user: process.env.DB_USERNAME || 'root',
    password: process.env.DB_PASSWORD || '',
    database: process.env.DB_DATABASE || 'defaultdb',
    ssl:
      process.env.DB_HOST && !process.env.DB_HOST.includes('localhost')
        ? { rejectUnauthorized: false }
        : undefined,
  });

  try {
    // 1. Ensure cook_time_minutes column and index exist on system_dishes
    const [colCheck] = await conn.query<any[]>(
      `SELECT COUNT(*) AS cnt
       FROM INFORMATION_SCHEMA.COLUMNS
       WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'system_dishes' AND COLUMN_NAME = 'cook_time_minutes'`
    );
    if (Number(colCheck[0]?.cnt || 0) === 0) {
      console.log('Adding cook_time_minutes column to system_dishes...');
      await conn.query(
        'ALTER TABLE system_dishes ADD COLUMN cook_time_minutes SMALLINT UNSIGNED NULL AFTER total_calo'
      );
      await conn.query('CREATE INDEX idx_system_dishes_cook_time ON system_dishes (cook_time_minutes)');
    } else {
      console.log('Column cook_time_minutes already exists.');
    }

    // 2. Load nutrition catalog
    const [catRows] = await conn.query<any[]>(
      'SELECT id, name, calo_per_100g, refuse_rate FROM nutrition_ingredients ORDER BY id ASC'
    );
    const catalog: NutritionCatalogItem[] = catRows.map((r) => ({
      id: Number(r.id),
      name: String(r.name),
      calo_per_100g: Number(r.calo_per_100g),
      refuse_rate: Number(r.refuse_rate),
    }));
    console.log(`Loaded ${catalog.length} standard nutrition ingredients.`);

    // 3. Load all system dishes
    const [dishes] = await conn.query<any[]>(
      'SELECT id, title, slug, total_calo, cook_time_minutes, instructions FROM system_dishes ORDER BY id ASC'
    );
    console.log(`Loaded ${dishes.length} system dishes.`);

    const scrapedDishUpdates: {
      id: number;
      total_calo: number;
      cook_time_minutes: number | null;
      instructions: string | null;
    }[] = [];
    const customDishTimeUpdates: { id: number; cook_time_minutes: number | null }[] = [];
    const scrapedDishIdsToReplace: number[] = [];
    const newIngredientLinks: [number, number, string, number][] = [];

    for (const d of dishes) {
      let parsed: any = null;
      let validJson = false;
      try {
        parsed = JSON.parse(d.instructions);
        validJson = parsed && typeof parsed === 'object';
      } catch {
        parsed = { description: d.instructions };
      }

      const rawPrepStrBefore = String(parsed?.prep_time || '').trim();
      const rawPrepMatchBefore = rawPrepStrBefore.match(/(\d+)/);
      if (validJson && rawPrepStrBefore && rawPrepMatchBefore && parseInt(rawPrepMatchBefore[1], 10) === 0 && parsed.cook_time === '20 phút') {
        // Restore previously defaulted "20 phút" back to null so B07 displays "Chưa cập nhật"
        parsed.cook_time = null;
      }

      const { cook_time_minutes, cook_time_display } = computeEffectiveCookTime(parsed);

      // Update parsed JSON if cook_time was 0/missing/shorter than active steps OR servings was "0 người" (B06, B07)
      let updatedInstructions: string | null = null;
      if (validJson) {
        let jsonDirty = false;
        const rawCookStr = String(parsed.cook_time || '').trim();
        const rawCookMatch = rawCookStr.match(/(\d+)/);
        const rawCookNum = rawCookMatch ? parseInt(rawCookMatch[1], 10) : 0;

        if (cook_time_minutes === null && (rawCookNum === 0 && rawCookStr !== '')) {
          parsed.cook_time = null;
          jsonDirty = true;
        } else if (cook_time_minutes !== null && (!rawCookStr || rawCookNum === 0 || rawCookNum < cook_time_minutes)) {
          parsed.cook_time = cook_time_display;
          jsonDirty = true;
        }

        const rawPrepStr = String(parsed.prep_time || '').trim();
        const rawPrepMatch = rawPrepStr.match(/(\d+)/);
        if (rawPrepStr && rawPrepMatch && parseInt(rawPrepMatch[1], 10) === 0) {
          parsed.prep_time = null;
          jsonDirty = true;
        }

        if (parsed.servings !== undefined && parsed.servings !== null && parseServingsCount(parsed.servings) === null) {
          parsed.servings = null;
          jsonDirty = true;
        }

        if (jsonDirty) {
          updatedInstructions = JSON.stringify(parsed);
        }
      }

      const rawList =
        (Array.isArray(parsed?.ingredients_gram) && parsed.ingredients_gram.length > 0
          ? parsed.ingredients_gram
          : Array.isArray(parsed?.ingredients)
          ? parsed.ingredients
          : []) || [];

      if (rawList.length > 0) {
        const parsedNutrition = parseDishIngredients(parsed, catalog, d.title);
        const matchedLinks = matchStandardIngredients(parsed, d.title, catalog);

        scrapedDishIdsToReplace.push(d.id);
        for (const link of matchedLinks) {
          newIngredientLinks.push([
            d.id,
            link.ingredient_id,
            link.quantity_display.slice(0, 100),
            Math.min(999999.99, Math.round(link.weight_in_grams * 100) / 100),
          ]);
        }

        const newTotalCalo =
          parsedNutrition.total_calo > 0 ? parsedNutrition.total_calo : Number(d.total_calo) || 0;

        scrapedDishUpdates.push({
          id: d.id,
          total_calo: newTotalCalo,
          cook_time_minutes,
          instructions: updatedInstructions,
        });
      } else {
        customDishTimeUpdates.push({
          id: d.id,
          cook_time_minutes,
        });
      }
    }

    console.log(
      `Prepared updates: ${scrapedDishUpdates.length} scraped dishes, ${customDishTimeUpdates.length} custom dishes, ${newIngredientLinks.length} dish-ingredient links.`
    );

    // 4. Execute updates inside a transaction in chunks
    await conn.beginTransaction();

    // Delete old links for scraped dishes in batches of 500
    for (let i = 0; i < scrapedDishIdsToReplace.length; i += 500) {
      const batch = scrapedDishIdsToReplace.slice(i, i + 500);
      await conn.query('DELETE FROM system_dish_ingredients WHERE dish_id IN (?)', [batch]);
    }

    // Insert new links in batches of 500
    for (let i = 0; i < newIngredientLinks.length; i += 500) {
      const batch = newIngredientLinks.slice(i, i + 500);
      await conn.query(
        'INSERT INTO system_dish_ingredients (dish_id, ingredient_id, quantity_display, weight_in_grams) VALUES ?',
        [batch]
      );
    }

    // Update scraped dishes using batch CASE WHEN / temp update in chunks of 150
    for (let i = 0; i < scrapedDishUpdates.length; i += 150) {
      const batch = scrapedDishUpdates.slice(i, i + 150);
      const ids = batch.map((u) => u.id);

      const caloCases = batch.map(() => 'WHEN ? THEN ?').join(' ');
      const timeCases = batch.map(() => 'WHEN ? THEN ?').join(' ');
      const caloParams = batch.flatMap((u) => [u.id, u.total_calo]);
      const timeParams = batch.flatMap((u) => [u.id, u.cook_time_minutes]);

      await conn.query(
        `UPDATE system_dishes
         SET total_calo = CASE id ${caloCases} END,
             cook_time_minutes = CASE id ${timeCases} END
         WHERE id IN (?)`,
        [...caloParams, ...timeParams, ids]
      );

      // Update instructions JSON individually only for the subset (~60-120 dishes) whose cook_time changed
      for (const u of batch) {
        if (u.instructions !== null) {
          await conn.query('UPDATE system_dishes SET instructions = ? WHERE id = ?', [
            u.instructions,
            u.id,
          ]);
        }
      }
    }

    for (const u of customDishTimeUpdates) {
      await conn.query('UPDATE system_dishes SET cook_time_minutes = ? WHERE id = ?', [
        u.cook_time_minutes,
        u.id,
      ]);
    }

    // Fix B08 & B09: sync mismatched community_posts #16 and #31 with authentic recipes
    await conn.query(
      `UPDATE community_posts
       SET story = ?, servings = ?, cook_time = ?, ingredients_json = ?, steps_json = ?
       WHERE id = 16 AND title LIKE '%Lòng Nghệ%'`,
      [
        'Món bún gạo xào kết hợp hoàn hảo với lòng non giòn sần sật và nghệ tươi thơm nồng, cay nhẹ. Sợi bún tơi mềm thấm vị, ăn sáng hay đổi bữa tối cho cả nhà đều vô cùng hấp dẫn và bổ dưỡng.',
        4,
        '20 phút',
        JSON.stringify([
          '120g bún gạo khô',
          '200g lòng non heo làm sạch',
          '40g hẹ lá cắt khúc 5cm',
          '50g hành tây cắt múi cau',
          '5 tai nấm hương luộc chín, khứa chữ thập',
          '1 củ nghệ nhỏ thái sợi',
          'Hành tỏi băm, ngò rí, dầu ăn, tiêu, muối, đường',
          'Nước tương, giấm gạo lên men, hạt nêm',
        ]),
        JSON.stringify([
          {
            step: 1,
            text: 'Lòng non rửa sạch, chần sơ trong nước có chút giấm gạo và muối, vớt ra ngâm nước đá lạnh cho trắng giòn rồi cắt miếng vừa ăn. Bún gạo ngâm nước ấm, cắt sơ và trộn chút dầu ăn cho tơi.',
            image: 'https://monngonmoingay.com/wp-content/uploads/2021/10/bun-gao-xao-long-nghe-800.jpg',
          },
          {
            step: 2,
            text: 'Phi thơm hành tỏi băm và nghệ thái sợi với 2 muỗng canh dầu ăn, cho lòng non vào xào nhanh tay, nêm hạt nêm và chút đường cho đậm vị rồi trút ra để riêng.',
            image: '',
          },
          {
            step: 3,
            text: 'Tiếp tục xào nấm hương, hành tây và hẹ lá chín tới, sau đó cho bún gạo vào đảo đều tay cùng nước xào đến khi sợi bún săn ráo.',
            image: '',
          },
          {
            step: 4,
            text: 'Trút lòng non trở lại chảo đảo đều 1 phút rồi tắt bếp. Bày ra đĩa, rắc thêm ngò rí, tiêu xay và dùng nóng kèm nước tương ớt cắt lát.',
            image: 'https://monngonmoingay.com/wp-content/uploads/2021/10/bun-gao-xao-long-nghe-800.jpg',
          },
        ]),
      ]
    );

    await conn.query(
      `UPDATE community_posts
       SET story = ?, servings = ?, cook_time = ?, ingredients_json = ?, steps_json = ?
       WHERE id = 31 AND title LIKE '%Chuối Chiên%'`,
      [
        'Món chuối chiên truyền thống được biến tấu đầy cuốn hút với lớp bột chiên giòn rụm hòa cùng xôi vò thơm dẻo. Khi ăn chấm cùng xốt dâu tây chua ngọt sánh mịn, hạt chia lụp bụp và viên kem lạnh mát rượi.',
        4,
        '20 phút',
        JSON.stringify([
          '2 quả chuối sứ chín kỹ (cắt dọc ép mỏng)',
          '100g dâu tây chín đỏ',
          '1/2 chén bột gạo, 1 gói bột chiên giòn',
          '1/2 chén xôi vò',
          '4 muỗng canh nước cam vàng, 1 muỗng canh mứt dâu',
          '1 muỗng cà phê hạt chia, 1/2 muỗng cà phê gừng non thái chỉ, 1/4 muỗng cà phê bột quế',
          'Ăn kèm: kem lạnh, đậu phộng rang, lá húng lủi, cam vàng cắt lát',
        ]),
        JSON.stringify([
          {
            step: 1,
            text: 'Pha bột chiên giòn theo hướng dẫn rồi trộn thêm xôi vò khuấy đều. Chuối sứ cắt dọc làm đôi, ép mỏng khoảng 8mm rồi lăn qua một lớp bột gạo mỏng để bột chiên bám chắc.',
            image: 'https://monngonmoingay.com/wp-content/uploads/2019/02/chuoi-chien-xot-dau-tay-500.jpg',
          },
          {
            step: 2,
            text: 'Làm xốt dâu tây: cho dâu tây cắt tư vào chảo cùng nước cam vàng, mứt dâu, bột quế, gừng non, 1 muỗng canh đường và chút muối, nấu 5 phút cho dâu chín mềm, để nguội xay nhuyễn rồi trộn hạt chia.',
            image: '',
          },
          {
            step: 3,
            text: 'Đun nóng dầu ăn ở lửa vừa, nhúng từng lát chuối qua hỗn hợp bột chiên xôi vò rồi thả vào chảo chiên ngập dầu đến khi vàng giòn rụm, vớt ra giấy thấm dầu.',
            image: '',
          },
          {
            step: 4,
            text: 'Chan xốt dâu tây lên đĩa, xếp chuối chiên giòn nóng hổi bên cạnh, thêm viên kem lạnh, rắc đậu phộng rang và trang trí lá húng lủi, lát cam vàng.',
            image: 'https://monngonmoingay.com/wp-content/uploads/2019/02/chuoi-chien-xot-dau-tay-500.jpg',
          },
        ]),
      ]
    );

    await conn.commit();
    console.log('Database sync committed successfully.');

    // 5. Verification summary
    const [summary] = await conn.query<any[]>(
      `SELECT
        (SELECT COUNT(DISTINCT dish_id) FROM system_dish_ingredients) as linked_dishes,
        (SELECT COUNT(*) FROM system_dish_ingredients WHERE ingredient_id = 4) as chicken_links,
        (SELECT COUNT(*) FROM system_dishes WHERE cook_time_minutes > 0 AND cook_time_minutes <= 15) as quick_dishes`
    );
    console.log('Summary:', summary[0]);

    const [checkTargets] = await conn.query<any[]>(
      `SELECT id, title, slug, total_calo, cook_time_minutes,
        (SELECT GROUP_CONCAT(CONCAT(ni.id, ':', ni.name) SEPARATOR ', ')
         FROM system_dish_ingredients sdi
         JOIN nutrition_ingredients ni ON ni.id = sdi.ingredient_id
         WHERE sdi.dish_id = system_dishes.id) as linked_ings
       FROM system_dishes
       WHERE id IN (1022, 1541)`
    );
    console.log('Target dishes after sync:', checkTargets);
  } catch (err) {
    await conn.rollback().catch(() => {});
    throw err;
  } finally {
    await conn.end();
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
