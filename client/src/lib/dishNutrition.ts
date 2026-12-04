export interface NutritionCatalogItem {
  id: number;
  name: string;
  calo_per_100g: number;
  refuse_rate: number;
}

export interface ParsedDishIngredient {
  ingredient_id: number;
  matched_ingredient_id: number | null;
  name: string;
  quantity_display: string;
  weight_in_grams: number | null;
  calo_per_100g: number;
  refuse_rate: number;
  item_calo: number | null;
  is_missing_weight?: boolean;
}

export interface SideNoteItem {
  label: string;
  content: string;
}

export interface ParsedDishIngredientsResult {
  ingredients: ParsedDishIngredient[];
  side_notes: SideNoteItem[];
  total_calo: number;
}

export interface MatchedStandardIngredient {
  ingredient_id: number;
  quantity_display: string;
  weight_in_grams: number;
}

export interface EffectiveCookTimeResult {
  prep_time_minutes: number | null;
  wait_time_minutes: number | null;
  cook_time_minutes: number | null;
  total_time_minutes: number | null;
  cook_time_display: string | null;
}

const SEASONING_PRODUCT_PATTERN =
  /(?<![\p{L}\p{N}])(hạt nêm|bột nêm|bột canh|aji-ngon|aji-quick|aji-no-moto|aji-mayo|aji-xốt|knorr|maggi|nước mắm|nước tương|xì dầu|tương ớt|tương cà|dầu hào)(?![\p{L}\p{N}])/iu;

function hasWord(text: string, phrase: string): boolean {
  const escaped = phrase.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const re = new RegExp(`(?<![\\p{L}\\p{N}])${escaped}(?![\\p{L}\\p{N}])`, 'iu');
  return re.test(text);
}

function hasAnyWord(text: string, phrases: string[]): boolean {
  return phrases.some((p) => hasWord(text, p));
}

function parseNumericToken(raw: string): number | null {
  const s = raw.trim().replace(',', '.');
  if (!s) return null;
  if (s.includes('/')) {
    const parts = s.split('/');
    if (parts.length === 2) {
      const num = parseFloat(parts[0]);
      const den = parseFloat(parts[1]);
      if (Number.isFinite(num) && Number.isFinite(den) && den > 0) {
        return num / den;
      }
    }
    return null;
  }
  const n = parseFloat(s);
  return Number.isFinite(n) ? n : null;
}

function formatQtyNumber(n: number): string {
  if (Math.abs(n - 0.5) < 0.01) return '1/2';
  if (Math.abs(n - 0.25) < 0.01) return '1/4';
  if (Math.abs(n - 0.75) < 0.01) return '3/4';
  if (Math.abs(n - 1 / 3) < 0.02) return '1/3';
  if (Math.abs(n - 2 / 3) < 0.02) return '2/3';
  return Number.isInteger(n) ? String(n) : String(Math.round(n * 10) / 10);
}

/**
 * Identify non-ingredient section headers or side-dish notes such as:
 * "ĂN KÈM: bún tươi, cơm, rau...", "Gia vị: đường, nước mắm...", "TRANG TRÍ: ..."
 */
export function isSideNoteOrHeaderLine(rawLine: string): SideNoteItem | null {
  if (!rawLine || typeof rawLine !== 'string') return null;
  const cleaned = rawLine.replace(/[\t\r\n]+/g, ' ').replace(/\s+/g, ' ').trim();
  if (!cleaned) return null;

  // Match explicit header prefixes followed by ":" or tab
  const colonMatch = cleaned.match(/^([^:]+):\s*(.*)$/u);
  if (colonMatch) {
    const rawLabel = colonMatch[1].trim();
    const lowerLabel = rawLabel.toLowerCase();
    const content = colonMatch[2].trim();

    if (
      lowerLabel === 'ăn kèm' ||
      lowerLabel === 'rau ăn kèm' ||
      lowerLabel === 'món ăn kèm' ||
      lowerLabel === 'dùng kèm' ||
      lowerLabel === 'trang trí' ||
      lowerLabel === 'nguyên liệu' ||
      lowerLabel === 'gia vị' ||
      lowerLabel === 'gia vị thông thường' ||
      lowerLabel === 'gia vị nêm' ||
      lowerLabel === 'gia vị ướp'
    ) {
      return {
        label: rawLabel.charAt(0).toUpperCase() + rawLabel.slice(1).toLowerCase(),
        content: content || rawLabel,
      };
    }
  }

  // Stand-alone header without colon
  const lower = cleaned.toLowerCase();
  if (
    lower === 'ăn kèm' ||
    lower === 'rau ăn kèm' ||
    lower === 'trang trí' ||
    lower === 'gia vị' ||
    lower === 'gia vị thông thường'
  ) {
    return {
      label: cleaned,
      content: cleaned,
    };
  }

  return null;
}

function splitIngredientNameAndRest(cleaned: string): { name: string; rest: string } {
  // Check explicit delimiter first (tab, colon, en-dash, em-dash, hyphen surrounded by spaces)
  const delimMatch = cleaned.match(/^(.+?)(?:\t+|:\s*|\s+[–—-]\s+)(.+)$/u);
  if (delimMatch) {
    return {
      name: delimMatch[1].trim(),
      rest: delimMatch[2].trim(),
    };
  }

  // Inline quantity at the end or middle (e.g. "Gà ta 1/2 con", "Nấm kim châm 150gr", "Lòng đỏ trứng gà 2 quả")
  const inlineQtyMatch = cleaned.match(
    /^(.+?)\s+(\d+(?:[.,]\d+|\/\d+)?(?:\s*[-–~]\s*\d+(?:[.,]\d+|\/\d+)?)?\s*(?:kg|gr|gram|g|lạng|lít|ml|l|con|quả|trái|củ|chén|bát|tô|muỗng(?:\s*(?:canh|cà\s*phê|cafe))?|M|m|cây|nhánh|cọng|tép|lát|miếng|bó|mớ|gói|hộp|lon|bịch|vắt|ổ|bìa|khoanh|khúc|tai|lá|ngọn|viên|ít|chút)(?![\p{L}\p{N}]).*)$/iu
  );
  if (inlineQtyMatch) {
    return {
      name: inlineQtyMatch[1].trim(),
      rest: inlineQtyMatch[2].trim(),
    };
  }

  return { name: cleaned, rest: '' };
}

function estimatePieceWeight(nameLower: string, unitLower: string): number {
  if (unitLower === 'con') {
    if (nameLower.includes('vịt') || nameLower.includes('ngan') || nameLower.includes('ngỗng')) return 1600;
    if (nameLower.includes('gà')) {
      if (nameLower.includes('ác')) return 450;
      return 1200;
    }
    if (nameLower.includes('cá')) {
      if (nameLower.includes('cơm') || nameLower.includes('bống') || nameLower.includes('nục') || nameLower.includes('kèo')) return 100;
      if (nameLower.includes('lóc') || nameLower.includes('diêu hồng') || nameLower.includes('chép') || nameLower.includes('basa') || nameLower.includes('thu') || nameLower.includes('hồi')) return 600;
      return 450;
    }
    if (nameLower.includes('tôm') || nameLower.includes('tép')) return 25;
    if (nameLower.includes('mực')) return 200;
    if (nameLower.includes('cua') || nameLower.includes('ghẹ')) return 350;
    if (nameLower.includes('ếch')) return 150;
    if (nameLower.includes('chim') || nameLower.includes('cút') || nameLower.includes('bồ câu')) return 250;
    if (nameLower.includes('lươn')) return 250;
    return 300;
  }

  if (unitLower === 'trái' || unitLower === 'quả') {
    if (nameLower.includes('nước dừa') || nameLower.includes('dừa tươi') || nameLower.includes('dừa xiêm') || nameLower.includes('dừa')) return 300;
    if (nameLower.includes('trứng cút')) return 10;
    if (nameLower.includes('lòng đỏ') || nameLower.includes('lòng trắng')) return 20;
    if (nameLower.includes('trứng')) return 55;
    if (nameLower.includes('ớt')) return 5;
    if (nameLower.includes('chanh')) return 35;
    if (nameLower.includes('tắc') || nameLower.includes('quất')) return 15;
    if (nameLower.includes('dứa') || nameLower.includes('thơm') || nameLower.includes('đu đủ') || nameLower.includes('bưởi') || nameLower.includes('dưa hấu')) return 500;
    if (nameLower.includes('bắp') || nameLower.includes('ngô')) return 200;
    if (nameLower.includes('khổ qua') || nameLower.includes('mướp') || nameLower.includes('dưa leo') || nameLower.includes('bí') || nameLower.includes('cà tím') || nameLower.includes('bơ')) return 150;
    if (nameLower.includes('đậu bắp') || nameLower.includes('me')) return 15;
    if (nameLower.includes('cà chua') || nameLower.includes('khế') || nameLower.includes('cam') || nameLower.includes('táo') || nameLower.includes('xoài') || nameLower.includes('chuối')) return 100;
    return 80;
  }

  if (unitLower === 'củ') {
    if (nameLower.includes('tỏi')) return 25;
    if (nameLower.includes('hành tím') || nameLower.includes('hành khô') || nameLower.includes('hành hương')) return 15;
    if (nameLower.includes('gừng') || nameLower.includes('nghệ') || nameLower.includes('riềng')) return 30;
    if (nameLower.includes('hành tây') || nameLower.includes('khoai') || nameLower.includes('cà rốt') || nameLower.includes('củ cải') || nameLower.includes('củ sắn') || nameLower.includes('su hào')) return 120;
    return 80;
  }

  if (unitLower === 'chén' || unitLower === 'bát') {
    if (nameLower.includes('nước') || nameLower.includes('sữa') || nameLower.includes('kem') || nameLower.includes('cơm') || nameLower.includes('dầu') || nameLower.includes('giấm')) return 180;
    return 120;
  }
  if (unitLower === 'tô') return 350;

  if (unitLower === 'm_big' || unitLower === 'muỗng canh') return 15;
  if (unitLower === 'm_small' || unitLower === 'muỗng cà phê' || unitLower === 'muỗng cafe') return 5;
  if (unitLower === 'muỗng') return 12;

  if (unitLower === 'cây') {
    if (nameLower.includes('sả')) return 20;
    if (nameLower.includes('xúc xích') || nameLower.includes('lạp xưởng')) return 50;
    if (nameLower.includes('hành') || nameLower.includes('ngò')) return 10;
    return 25;
  }
  if (unitLower === 'tép') return 5;
  if (unitLower === 'nhánh' || unitLower === 'cọng' || unitLower === 'lá' || unitLower === 'ngọn') return 5;
  if (unitLower === 'tai') return 15;
  if (unitLower === 'bó' || unitLower === 'mớ') {
    if (nameLower.includes('hành') || nameLower.includes('ngò') || nameLower.includes('rau thơm')) return 30;
    return 200;
  }
  if (unitLower === 'lát' || unitLower === 'miếng' || unitLower === 'bìa' || unitLower === 'khúc' || unitLower === 'khoanh') {
    if (nameLower.includes('đậu hũ') || nameLower.includes('tàu hũ') || nameLower.includes('đậu phụ')) return 100;
    if (nameLower.includes('bánh mì')) return 30;
    if (nameLower.includes('gừng') || nameLower.includes('ớt') || nameLower.includes('chanh') || nameLower.includes('tỏi')) return 5;
    if (nameLower.includes('thơm') || nameLower.includes('dứa')) return 30;
    return 40;
  }
  if (unitLower === 'gói' || unitLower === 'hộp' || unitLower === 'lon' || unitLower === 'bịch') {
    if (nameLower.includes('mì') || nameLower.includes('miến') || nameLower.includes('bún')) return 75;
    if (nameLower.includes('sữa') || nameLower.includes('nước cốt dừa') || nameLower.includes('kem')) return 180;
    if (nameLower.includes('gia vị') || nameLower.includes('bột') || nameLower.includes('aji-quick')) return 35;
    return 100;
  }
  if (unitLower === 'vắt') return 100;
  if (unitLower === 'ổ') return 100;
  if (unitLower === 'viên') return 15;

  return 30;
}

export function extractWeightAndDisplay(
  name: string,
  restOrFull: string
): { quantity_display: string; weight_in_grams: number | null; is_missing_weight: boolean } {
  const nameLower = name.toLowerCase();
  const text = restOrFull.trim();

  // 1. Explicit metric mass/volume: kg, lạng, gr, gram, g, lít, ml, l
  const metricMatch = text.match(
    /(\d+(?:[.,]\d+|\/\d+)?)(?:\s*[-–~]\s*(\d+(?:[.,]\d+|\/\d+)?))?\s*(kg|lạng|gr|gram|g|lít|ml|l)(?![\p{L}\p{N}])/iu
  );
  if (metricMatch) {
    const v1 = parseNumericToken(metricMatch[1]) ?? 0;
    const v2 = metricMatch[2] ? parseNumericToken(metricMatch[2]) : null;
    const avg = v2 !== null ? (v1 + v2) / 2 : v1;
    const unitRaw = metricMatch[3].toLowerCase();

    let grams = avg;
    let displayUnit = unitRaw;
    if (unitRaw === 'kg' || unitRaw === 'lít' || unitRaw === 'l') {
      grams = avg * 1000;
    } else if (unitRaw === 'lạng') {
      grams = avg * 100;
    } else if (unitRaw === 'gr' || unitRaw === 'gram') {
      displayUnit = 'g';
    }

    return {
      quantity_display: `${metricMatch[1]}${metricMatch[2] ? '-' + metricMatch[2] : ''}${displayUnit === 'lạng' || displayUnit === 'lít' ? ' ' + displayUnit : displayUnit}`,
      weight_in_grams: Math.max(1, Math.round(grams)),
      is_missing_weight: false,
    };
  }

  // 2. Spoon shorthand: M (big spoon) and m (small spoon) - case sensitive!
  const spoonMatch = text.match(
    /(\d+(?:[.,]\d+|\/\d+)?)(?:\s*[-–~]\s*(\d+(?:[.,]\d+|\/\d+)?))?\s*(muỗng\s*canh|muỗng\s*cà\s*phê|muỗng\s*cafe|muỗng|M|m)(?![\p{L}\p{N}])/u
  );
  if (spoonMatch) {
    const v1 = parseNumericToken(spoonMatch[1]) ?? 1;
    const v2 = spoonMatch[2] ? parseNumericToken(spoonMatch[2]) : null;
    const avg = v2 !== null ? (v1 + v2) / 2 : v1;
    const rawUnit = spoonMatch[3];
    let weightPerSpoon = 12;
    if (rawUnit === 'M' || /muỗng\s*canh/iu.test(rawUnit)) {
      weightPerSpoon = 15;
    } else if (rawUnit === 'm' || /muỗng\s*(?:cà\s*phê|cafe)/iu.test(rawUnit)) {
      weightPerSpoon = 5;
    }
    const qtyLabel = spoonMatch[2] ? `${spoonMatch[1]}-${spoonMatch[2]}` : spoonMatch[1];
    const unitLabel = rawUnit === 'M' || rawUnit === 'm' ? rawUnit : ` ${rawUnit}`;
    return {
      quantity_display: `${qtyLabel}${unitLabel}`,
      weight_in_grams: Math.max(1, Math.round(avg * weightPerSpoon)),
      is_missing_weight: false,
    };
  }

  // 3. Culinary piece/container units
  const unitMatch = text.match(
    /(\d+(?:[.,]\d+|\/\d+)?)(?:\s*[-–~]\s*(\d+(?:[.,]\d+|\/\d+)?))?\s*(con|quả|trái|củ|chén|bát|tô|cây|nhánh|cọng|tép|lát|miếng|bó|mớ|gói|hộp|lon|bịch|vắt|ổ|bìa|khúc|khoanh|tai|lá|ngọn|viên)(?![\p{L}\p{N}])/iu
  );
  if (unitMatch) {
    const v1 = parseNumericToken(unitMatch[1]) ?? 1;
    const v2 = unitMatch[2] ? parseNumericToken(unitMatch[2]) : null;
    const avg = v2 !== null ? (v1 + v2) / 2 : v1;
    const unitLower = unitMatch[3].toLowerCase();
    const unitWeight = estimatePieceWeight(nameLower, unitLower);
    const qtyLabel = unitMatch[2] ? `${unitMatch[1]}-${unitMatch[2]}` : formatQtyNumber(avg);
    return {
      quantity_display: `${qtyLabel} ${unitMatch[3].toLowerCase()}`,
      weight_in_grams: Math.max(1, Math.round(avg * unitWeight)),
      is_missing_weight: false,
    };
  }

  // 4. Missing explicit weight/quantity: do NOT invent a numeric weight for calorie calculation (B03)
  return {
    quantity_display: 'Vừa đủ',
    weight_in_grams: null,
    is_missing_weight: true,
  };
}

/**
 * Match all standard `nutrition_ingredients` IDs referenced in a text snippet (ingredient line or title).
 */
export function matchAllStandardIngredientsInText(
  rawText: string,
  catalog: NutritionCatalogItem[]
): number[] {
  const lower = rawText.toLowerCase();

  // Seasonings (Aji-ngon Heo / Gà, hạt nêm, nước mắm...) must NEVER trigger meat/seafood allergies
  if (SEASONING_PRODUCT_PATTERN.test(lower)) {
    return [];
  }

  const existingIds = new Set(catalog.map((c) => c.id));
  const matched: number[] = [];
  const add = (id: number) => {
    if (existingIds.has(id) && !matched.includes(id)) {
      matched.push(id);
    }
  };

  // 2: Sườn non heo (check before generic Thịt nạc heo so single-line lookup prioritizes Sườn)
  const suonCleaned = lower.replace(/sườn\s*(?:bò|cừu|chay)/giu, ' ');
  if (
    !lower.includes('chay') &&
    hasAnyWord(suonCleaned, ['sườn non', 'sườn heo', 'sườn lợn', 'sườn cọng', 'sườn cốt lết', 'sườn sụn', 'sườn'])
  ) {
    add(2);
  }

  // 4: Thịt gà ta (strip trứng gà, nấm đùi gà, gà chay before matching)
  const gaCleaned = lower
    .replace(/trứng\s*gà/giu, ' ')
    .replace(/nấm\s*đùi\s*gà/giu, ' ')
    .replace(/(?:đùi\s*)?gà\s*chay/giu, ' ');
  if (
    hasAnyWord(gaCleaned, [
      'thịt gà',
      'gà ta',
      'gà công nghiệp',
      'gà tre',
      'gà ác',
      'ức gà',
      'đùi gà',
      'cánh gà',
      'chân gà',
      'lòng gà',
      'mề gà',
      'gan gà',
      'phi lê gà',
      'xương gà',
      'nước dùng gà',
      'gà quay',
      'gà nướng',
      'gà luộc',
      'gà xé',
      'má đùi gà',
      'tỏi gà',
      'gà',
    ])
  ) {
    add(4);
  }

  // 1: Thịt nạc heo
  if (
    !lower.includes('chay') &&
    hasAnyWord(lower, [
      'thịt heo',
      'thịt lợn',
      'thịt nạc',
      'nạc heo',
      'nạc dăm',
      'nạc vai',
      'nạc thăn',
      'ba rọi',
      'ba chỉ',
      'thịt xay',
      'heo xay',
      'giò sống',
      'chả lụa',
      'giò heo',
      'chân giò',
      'tai heo',
      'bì heo',
      'xương heo',
      'thịt băm',
    ])
  ) {
    add(1);
  }

  // 3: Thịt bò bắp
  const boCleaned = lower
    .replace(/sữa\s*bò|bò\s*khai|bò\s*bía|(?:thịt\s*)?bò\s*chay/giu, ' ');
  if (
    !lower.includes('bọ') &&
    hasAnyWord(boCleaned, ['thịt bò', 'bò bắp', 'bắp bò', 'thăn bò', 'gầu bò', 'nạm bò', 'gân bò', 'bò xay', 'bò viên', 'bò'])
  ) {
    add(3);
  }

  // 5: Tôm sú tươi
  const tomCleaned = lower.replace(/mắm\s*tôm|bột\s*tôm|tôm\s*chay/giu, ' ');
  if (
    !lower.includes('chay') &&
    hasAnyWord(tomCleaned, ['tôm sú', 'tôm thẻ', 'tôm đất', 'tôm càng', 'tôm hùm', 'tôm nõn', 'tôm khô', 'tôm tươi', 'chả tôm', 'tôm'])
  ) {
    add(5);
  }

  // 6: Cá lóc phi lê
  if (
    !lower.includes('chay') &&
    hasAnyWord(lower, [
      'cá lóc',
      'cá quả',
      'cá chuối',
      'cá thu',
      'cá hồi',
      'cá basa',
      'cá diêu hồng',
      'cá chép',
      'cá rô',
      'cá bống',
      'cá nục',
      'cá ngừ',
      'cá trê',
      'cá mú',
      'cá chẽm',
      'phi lê cá',
      'thịt cá',
    ])
  ) {
    add(6);
  }

  // 7: Lươn đồng
  if (hasAnyWord(lower, ['lươn đồng', 'thịt lươn', 'lươn'])) {
    add(7);
  }

  // 8: Trứng gà
  const trungCleaned = lower.replace(
    /trứng\s*(?:vịt|cút|muối|bắc\s*thảo|cá)|đậu\s*hũ\s*trứng/giu,
    ' '
  );
  if (
    !lower.includes('cà tím') &&
    hasAnyWord(trungCleaned, ['trứng gà', 'lòng đỏ trứng', 'lòng trắng trứng', 'trứng'])
  ) {
    add(8);
  }

  // 9: Đậu hũ trắng
  if (hasAnyWord(lower, ['đậu hũ', 'tàu hũ', 'đậu phụ'])) {
    add(9);
  }

  // 10: Nấm mèo khô
  if (hasAnyWord(lower, ['nấm mèo', 'mộc nhĩ'])) {
    add(10);
  }

  // 11: Nấm rơm tươi
  if (
    hasAnyWord(lower, [
      'nấm rơm',
      'nấm kim châm',
      'nấm đùi gà',
      'nấm hương',
      'nấm đông cô',
      'nấm bào ngư',
      'nấm mỡ',
      'nấm tuyết',
    ])
  ) {
    add(11);
  }

  // 12: Cà chua
  if (hasAnyWord(lower, ['cà chua'])) {
    add(12);
  }

  // 13: Bông cải xanh
  if (hasAnyWord(lower, ['bông cải xanh', 'súp lơ xanh', 'bông cải'])) {
    add(13);
  }

  // 14: Bắp ngọt
  const bapCleaned = lower.replace(/đậu\s*bắp/giu, ' ');
  if (hasAnyWord(bapCleaned, ['bắp ngọt', 'bắp mỹ', 'ngô ngọt', 'hạt bắp', 'bắp non', 'trái bắp'])) {
    add(14);
  }

  // 15: Bạc hà (dọc mùng)
  const bacHaCleaned = lower.replace(/lá\s*bạc\s*hà|húng\s*lủi/giu, ' ');
  if (hasAnyWord(bacHaCleaned, ['bạc hà', 'dọc mùng'])) {
    add(15);
  }

  // 16: Đậu bắp
  if (hasAnyWord(lower, ['đậu bắp'])) {
    add(16);
  }

  // 17: Cải chua
  if (hasAnyWord(lower, ['cải chua', 'dưa cải chua', 'dưa cải'])) {
    add(17);
  }

  // 18: Giá đỗ
  if (hasAnyWord(lower, ['giá đỗ', 'giá sống', 'giá đậu xanh', 'cọng giá'])) {
    add(18);
  }

  // 19: Dứa (thơm)
  const duaCleaned = lower.replace(/lá\s*dứa|rau\s*thơm|gạo\s*thơm|hành\s*thơm|nấm\s*thơm/giu, ' ');
  if (!lower.includes('nước mắm') && hasAnyWord(duaCleaned, ['trái thơm', 'quả thơm', 'dứa', 'thơm'])) {
    add(19);
  }

  // 20: Đậu phộng (lạc)
  if (hasAnyWord(lower, ['đậu phộng', 'lạc rang', 'hạt lạc', 'bơ đậu phộng'])) {
    add(20);
  }

  // 21: Mực tươi
  if (
    !lower.includes('mực nước') &&
    hasAnyWord(lower, ['mực tươi', 'mực ống', 'mực lá', 'mực nang', 'mực sữa', 'mực một nắng', 'râu mực', 'mực'])
  ) {
    add(21);
  }

  // 22: Sữa bò tươi
  const suaCleaned = lower.replace(/sữa\s*(?:đậu\s*nành|dừa|hạt)/giu, ' ');
  if (hasAnyWord(suaCleaned, ['sữa bò', 'sữa tươi', 'sữa đặc', 'kem tươi', 'whipping cream'])) {
    add(22);
  }

  // 23: Bột mì đa dụng
  if (hasAnyWord(lower, ['bột mì', 'mì căn'])) {
    add(23);
  }

  // 24: Mè trắng (vừng)
  if (hasAnyWord(lower, ['mè trắng', 'mè đen', 'mè rang', 'hạt mè', 'vừng', 'dầu mè'])) {
    add(24);
  }

  // 25: Hành tây
  if (hasAnyWord(lower, ['hành tây'])) {
    add(25);
  }

  // 26: Tỏi khô
  if (
    lower.includes('hành tỏi') ||
    hasAnyWord(lower, ['tỏi khô', 'tỏi băm', 'tỏi phi', 'tép tỏi', 'củ tỏi', 'tỏi'])
  ) {
    add(26);
  }

  // 27: Ớt chuông
  if (hasAnyWord(lower, ['ớt chuông', 'ớt đà lạt'])) {
    add(27);
  }

  // 28: Bơ thực vật
  const boTvCleaned = lower.replace(/trái\s*bơ|quả\s*bơ|bơ\s*sáp|bơ\s*đậu\s*phộng/giu, ' ');
  if (hasAnyWord(boTvCleaned, ['bơ thực vật', 'bơ lạt', 'bơ mặn', 'bơ tỏi', 'bơ'])) {
    add(28);
  }

  // 29: Cơm trắng gạo tẻ
  if (hasAnyWord(lower, ['cơm trắng', 'cơm nguội', 'gạo tẻ', 'gạo thơm', 'gạo nếp', 'cơm'])) {
    add(29);
  }

  // 30: Mì Ý (spaghetti)
  if (hasAnyWord(lower, ['mì ý', 'spaghetti', 'nui'])) {
    add(30);
  }

  // 31: Cà rốt
  if (hasAnyWord(lower, ['cà rốt'])) {
    add(31);
  }

  // 32: Hành tím
  if (hasAnyWord(lower, ['hành tím', 'hành khô', 'hành phi', 'củ hành'])) {
    add(32);
  }

  return matched;
}

/**
 * Match a single ingredient name/line against the 32 standard `nutrition_ingredients` entries.
 * Returns the primary matched ingredient ID or null.
 */
export function matchSingleIngredientToCatalogId(
  rawText: string,
  catalog: NutritionCatalogItem[]
): number | null {
  const all = matchAllStandardIngredientsInText(rawText, catalog);
  return all.length > 0 ? all[0] : null;
}

function estimateFallbackNutrition(nameLower: string): { calo_per_100g: number; refuse_rate: number } {
  if (hasAnyWord(nameLower, ['muối', 'bột ngọt', 'aji-no-moto', 'nước lọc', 'nước sôi', 'nước đá', 'đá viên'])) {
    return { calo_per_100g: 0, refuse_rate: 0 };
  }
  if (hasAnyWord(nameLower, ['nước dừa', 'dừa tươi', 'dừa xiêm'])) {
    return { calo_per_100g: 19, refuse_rate: 0 };
  }
  if (hasAnyWord(nameLower, ['nước cốt dừa'])) {
    return { calo_per_100g: 230, refuse_rate: 0 };
  }
  if (hasAnyWord(nameLower, ['kem tươi', 'whipping cream'])) {
    return { calo_per_100g: 340, refuse_rate: 0 };
  }
  if (hasAnyWord(nameLower, ['sữa tươi', 'sữa không đường'])) {
    return { calo_per_100g: 61, refuse_rate: 0 };
  }
  if (hasAnyWord(nameLower, ['sữa đặc'])) {
    return { calo_per_100g: 321, refuse_rate: 0 };
  }
  if (hasAnyWord(nameLower, ['dầu ăn', 'dầu điều', 'dầu olive', 'dầu mè', 'mỡ heo', 'bơ lạt', 'bơ thực vật'])) {
    return { calo_per_100g: 884, refuse_rate: 0 };
  }
  if (hasAnyWord(nameLower, ['mayonnaise', 'aji-mayo'])) {
    return { calo_per_100g: 680, refuse_rate: 0 };
  }
  if (hasAnyWord(nameLower, ['đường', 'mật ong'])) {
    return { calo_per_100g: 387, refuse_rate: 0 };
  }
  if (hasAnyWord(nameLower, ['nước mắm', 'nước tương', 'xì dầu', 'giấm', 'dầu hào'])) {
    return { calo_per_100g: 45, refuse_rate: 0 };
  }
  if (hasAnyWord(nameLower, ['hạt nêm', 'aji-ngon', 'aji-quick', 'bột nêm'])) {
    return { calo_per_100g: 160, refuse_rate: 0 };
  }
  if (hasAnyWord(nameLower, ['vịt', 'ngan'])) {
    return { calo_per_100g: 200, refuse_rate: 25 };
  }
  if (hasAnyWord(nameLower, ['gà']) && !nameLower.includes('trứng') && !nameLower.includes('nấm')) {
    const isBoneless = nameLower.includes('ức') || nameLower.includes('phi lê');
    return { calo_per_100g: isBoneless ? 165 : 199, refuse_rate: isBoneless ? 5 : 25 };
  }
  if (hasAnyWord(nameLower, ['sườn', 'ba rọi', 'ba chỉ'])) {
    return { calo_per_100g: 277, refuse_rate: 20 };
  }
  if (hasAnyWord(nameLower, ['heo', 'lợn', 'thịt nạc', 'thịt xay', 'giò sống'])) {
    return { calo_per_100g: 145, refuse_rate: 5 };
  }
  if (hasAnyWord(nameLower, ['bò'])) {
    return { calo_per_100g: 140, refuse_rate: 5 };
  }
  if (hasAnyWord(nameLower, ['cá', 'tôm', 'mực', 'nghêu', 'sò', 'cua', 'ghẹ', 'lươn', 'ốc'])) {
    return { calo_per_100g: 95, refuse_rate: 15 };
  }
  if (hasAnyWord(nameLower, ['trứng', 'lòng đỏ'])) {
    return { calo_per_100g: nameLower.includes('lòng đỏ') ? 322 : 155, refuse_rate: nameLower.includes('lòng đỏ') ? 0 : 10 };
  }
  if (hasAnyWord(nameLower, ['đậu hũ', 'tàu hũ', 'đậu phụ'])) {
    return { calo_per_100g: 76, refuse_rate: 0 };
  }
  if (hasAnyWord(nameLower, ['măng'])) {
    return { calo_per_100g: 25, refuse_rate: 5 };
  }
  if (hasAnyWord(nameLower, ['nấm'])) {
    return { calo_per_100g: 31, refuse_rate: 5 };
  }
  if (hasAnyWord(nameLower, ['bún', 'phở', 'hủ tiếu', 'bánh phở'])) {
    return { calo_per_100g: 110, refuse_rate: 0 };
  }
  if (hasAnyWord(nameLower, ['miến', 'mì', 'bột', 'gạo', 'cơm', 'nếp', 'xôi'])) {
    return { calo_per_100g: 145, refuse_rate: 0 };
  }
  if (hasAnyWord(nameLower, ['khoai', 'bắp', 'ngô'])) {
    return { calo_per_100g: 95, refuse_rate: 15 };
  }
  if (hasAnyWord(nameLower, ['sả', 'gừng', 'tỏi', 'hành', 'ớt', 'rau', 'cải', 'cà chua', 'dưa', 'ngò', 'húng', 'mùi', 'lá'])) {
    return { calo_per_100g: 35, refuse_rate: 8 };
  }

  return { calo_per_100g: 80, refuse_rate: 5 };
}

/**
 * Parse raw scraped `parsed_instructions.ingredients_gram` or `ingredients` consistently
 * for BOTH DB calorie calculation and the dish detail nutrition table.
 */
export function parseDishIngredients(
  parsedInstructions: any,
  catalog: NutritionCatalogItem[],
  _dishTitle = ''
): ParsedDishIngredientsResult {
  const rawList: string[] =
    (Array.isArray(parsedInstructions?.ingredients_gram) && parsedInstructions.ingredients_gram.length > 0
      ? parsedInstructions.ingredients_gram
      : Array.isArray(parsedInstructions?.ingredients)
      ? parsedInstructions.ingredients
      : []) || [];

  const catalogById = new Map<number, NutritionCatalogItem>();
  for (const item of catalog) {
    catalogById.set(item.id, item);
  }

  const ingredients: ParsedDishIngredient[] = [];
  const side_notes: SideNoteItem[] = [];
  let sumCalo = 0;

  rawList.forEach((rawLine, idx) => {
    if (typeof rawLine !== 'string' || !rawLine.trim()) return;

    const noteItem = isSideNoteOrHeaderLine(rawLine);
    if (noteItem) {
      side_notes.push(noteItem);
      return;
    }

    const cleaned = rawLine.replace(/[\t\r\n]+/g, ' ').replace(/\s+/g, ' ').trim();
    const { name, rest } = splitIngredientNameAndRest(cleaned);
    const { quantity_display, weight_in_grams, is_missing_weight } = extractWeightAndDisplay(name, rest || cleaned);

    const matchedId = matchSingleIngredientToCatalogId(name, catalog) ?? matchSingleIngredientToCatalogId(cleaned, catalog);
    const catalogRow = matchedId ? catalogById.get(matchedId) : undefined;

    const nutrition = catalogRow
      ? {
          calo_per_100g: Number(catalogRow.calo_per_100g),
          refuse_rate: Number(catalogRow.refuse_rate),
        }
      : estimateFallbackNutrition(name.toLowerCase());

    const item_calo =
      weight_in_grams !== null
        ? Math.round(weight_in_grams * (1 - nutrition.refuse_rate / 100) * (nutrition.calo_per_100g / 100) * 10) / 10
        : null;
    if (item_calo !== null) {
      sumCalo += item_calo;
    }

    ingredients.push({
      ingredient_id: matchedId || idx + 1000,
      matched_ingredient_id: matchedId,
      name,
      quantity_display,
      weight_in_grams,
      calo_per_100g: nutrition.calo_per_100g,
      refuse_rate: nutrition.refuse_rate,
      item_calo,
      is_missing_weight,
    });
  });

  return {
    ingredients,
    side_notes,
    total_calo: Math.round(sumCalo),
  };
}

/**
 * Match all standard `nutrition_ingredients` contained in a dish (from ingredients list + title)
 * for `system_dish_ingredients` linkage & strict allergy filtering.
 */
export function matchStandardIngredients(
  parsedInstructions: any,
  dishTitle: string,
  catalog: NutritionCatalogItem[]
): MatchedStandardIngredient[] {
  const parsedResult = parseDishIngredients(parsedInstructions, catalog, dishTitle);
  const byId = new Map<number, MatchedStandardIngredient>();

  for (const ing of parsedResult.ingredients) {
    const matchedIds = matchAllStandardIngredientsInText(ing.name, catalog);
    if (ing.matched_ingredient_id && !matchedIds.includes(ing.matched_ingredient_id)) {
      matchedIds.unshift(ing.matched_ingredient_id);
    }
    for (const id of matchedIds) {
      const existing = byId.get(id);
      const linkWeight = ing.weight_in_grams ?? 0;
      if (existing) {
        if (id === ing.matched_ingredient_id) {
          existing.weight_in_grams += linkWeight;
        }
      } else {
        byId.set(id, {
          ingredient_id: id,
          quantity_display: ing.quantity_display,
          weight_in_grams: linkWeight,
        });
      }
    }
  }

  // Also check side_notes (except generic "Gia vị") for explicit allergens like "đậu phộng" or "cơm"
  for (const note of parsedResult.side_notes) {
    if (note.label.toLowerCase().includes('ăn kèm')) {
      for (const part of note.content.split(/[,;]/)) {
        for (const matchedId of matchAllStandardIngredientsInText(part.trim(), catalog)) {
          if (!byId.has(matchedId)) {
            byId.set(matchedId, {
              ingredient_id: matchedId,
              quantity_display: 'Ăn kèm',
              weight_in_grams: 100,
            });
          }
        }
      }
    }
  }

  // Fallback on dishTitle (catches main dish protein/ingredients like "Gà quay xốt kem nấm" -> Thịt gà ta)
  if (dishTitle) {
    for (const m of matchAllStandardIngredientsInText(dishTitle, catalog)) {
      if (!byId.has(m)) {
        byId.set(m, {
          ingredient_id: m,
          quantity_display: 'Thành phần chính',
          weight_in_grams: 200,
        });
      }
    }
  }

  return Array.from(byId.values());
}

function parseMinuteString(raw?: string | number | null): number {
  if (raw === null || raw === undefined) return 0;
  const s = String(raw).toLowerCase().trim();
  if (!s) return 0;

  // Check hour patterns first
  const hourMatch = s.match(/(\d+(?:[.,]\d+)?)\s*(?:giờ|tiếng|h)(?![\p{L}\p{N}])/iu);
  if (hourMatch) {
    const hrs = parseFloat(hourMatch[1].replace(',', '.'));
    const extraMinMatch = s.match(/(\d+)\s*(?:phút|p)(?![\p{L}\p{N}])/iu);
    const extraMins = extraMinMatch ? parseInt(extraMinMatch[1], 10) : 0;
    return Math.round(hrs * 60 + extraMins);
  }

  const minRangeMatch = s.match(/(\d+)\s*(?:[-–~]|đến|tới)\s*(\d+)\s*(?:phút|p)?/iu);
  if (minRangeMatch) {
    return parseInt(minRangeMatch[2], 10) || parseInt(minRangeMatch[1], 10) || 0;
  }

  const minMatch = s.match(/(\d+)/);
  return minMatch ? parseInt(minMatch[1], 10) : 0;
}

const PASSIVE_REST_SENTENCE_PATTERN = /(?<![\p{L}\p{N}])(ướp|thấm|ngâm|tủ lạnh|ngăn mát|ngăn đông|qua đêm|để nguội|ủ|lên men)(?![\p{L}\p{N}])/iu;
const ACTIVE_COOK_VERB_PATTERN = /(?<![\p{L}\p{N}])(nướng|hấp|kho|hầm|chiên|rán|xào|luộc|nấu|om|rim|quay|đun|lò|nồi|chảo|bếp)(?![\p{L}\p{N}])/iu;

/**
 * Format minutes into human-readable Vietnamese duration (e.g. 45 -> "45 phút", 180 -> "3 giờ", 225 -> "3 giờ 45 phút").
 */
export function formatDurationMinutes(minutes: number | null | undefined): string | null {
  if (!minutes || minutes <= 0) return null;
  if (minutes < 60) return `${minutes} phút`;
  const hrs = Math.floor(minutes / 60);
  const rem = minutes % 60;
  return rem > 0 ? `${hrs} giờ ${rem} phút` : `${hrs} giờ`;
}

/**
 * Parse servings count; returns null if missing or <= 0 (never returns 0).
 */
export function parseServingsCount(raw: unknown): number | null {
  if (raw === null || raw === undefined) return null;
  const m = String(raw).match(/(\d+)/);
  if (!m) return null;
  const n = parseInt(m[1], 10);
  return Number.isFinite(n) && n > 0 ? n : null;
}

/**
 * Compute structured cooking time breakdown (prep, wait/marinate, active cook, total).
 * Returns null for cook_time_minutes when both metadata and steps lack duration (never fakes 0 or 20).
 */
export function computeEffectiveCookTime(parsedInstructions: any): EffectiveCookTimeResult {
  const parsedCookMin = parseMinuteString(parsedInstructions?.cook_time);
  const parsedPrepMin = parseMinuteString(parsedInstructions?.prep_time);

  // Extract passive wait/marinate duration from preparation text & passive step sentences
  let waitMin = 0;
  const prepText = String(parsedInstructions?.preparation || parsedInstructions?.so_che || '');
  const extractWaitFromText = (text: string) => {
    for (const sentence of text.split(/[.!?;\n]+/)) {
      const trimmed = sentence.trim();
      if (!trimmed || !PASSIVE_REST_SENTENCE_PATTERN.test(trimmed)) continue;
      const matches = trimmed.matchAll(/(\d+(?:[.,]\d+)?)\s*(?:(?:[-–~]|đến|tới)\s*(\d+(?:[.,]\d+)?)\s*)?(phút|giờ|tiếng|h)(?![\p{L}\p{N}])/giu);
      for (const m of matches) {
        const val = parseFloat((m[2] || m[1]).replace(',', '.'));
        const unit = m[3].toLowerCase();
        const mins = unit === 'giờ' || unit === 'tiếng' || unit === 'h' ? Math.round(val * 60) : Math.round(val);
        if (mins > 0 && mins <= 720 && mins > waitMin) {
          waitMin = mins;
        }
      }
    }
  };
  if (prepText) extractWaitFromText(prepText);

  let maxStepMin = 0;
  const rawSteps = parsedInstructions?.steps || parsedInstructions?.thuc_hien || [];
  const stepLines: string[] = [];

  if (Array.isArray(rawSteps)) {
    for (const st of rawSteps) {
      if (typeof st === 'string') stepLines.push(st);
      else if (st && typeof st === 'object') stepLines.push(st.content || st.text || '');
    }
  } else if (typeof rawSteps === 'string') {
    stepLines.push(rawSteps);
  }

  for (const stepText of stepLines) {
    const sentences = stepText.split(/[.!?;\n]+/);
    for (const sentence of sentences) {
      const trimmed = sentence.trim();
      if (!trimmed) continue;
      if (PASSIVE_REST_SENTENCE_PATTERN.test(trimmed) && !ACTIVE_COOK_VERB_PATTERN.test(trimmed)) {
        extractWaitFromText(trimmed);
        continue;
      }

      const matches = trimmed.matchAll(/(\d+)\s*(?:(?:[-–~]|đến|tới)\s*(\d+)\s*)?(phút|giờ|tiếng)(?![\p{L}\p{N}])/giu);
      for (const m of matches) {
        const val = parseInt(m[2] || m[1], 10);
        const unit = m[3].toLowerCase();
        const mins = unit === 'giờ' || unit === 'tiếng' ? val * 60 : val;
        if (mins > 0 && mins <= 240 && mins > maxStepMin) {
          maxStepMin = mins;
        }
      }
    }
  }

  const effectiveCook = Math.max(parsedCookMin, maxStepMin) || (parsedPrepMin > 0 ? parsedPrepMin : 0);
  const cook_time_minutes = effectiveCook > 0 ? effectiveCook : null;
  const prep_time_minutes = parsedPrepMin > 0 ? parsedPrepMin : null;
  const wait_time_minutes = waitMin > 0 ? waitMin : null;

  // Avoid double-counting when scraper copied cook_time into prep_time identically
  let total_time_minutes: number | null = null;
  if (cook_time_minutes !== null || wait_time_minutes !== null) {
    const activeBase =
      prep_time_minutes && cook_time_minutes && prep_time_minutes !== cook_time_minutes
        ? prep_time_minutes + cook_time_minutes
        : (cook_time_minutes ?? prep_time_minutes ?? 0);
    total_time_minutes = activeBase + (wait_time_minutes ?? 0);
  }

  return {
    prep_time_minutes,
    wait_time_minutes,
    cook_time_minutes,
    total_time_minutes,
    cook_time_display: formatDurationMinutes(cook_time_minutes),
  };
}
