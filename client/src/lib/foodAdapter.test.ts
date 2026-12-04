import { describe, it, expect } from 'vitest';
import { mapSystemDishToFoodItem, stripFoodCode } from './foodAdapter';

describe('foodAdapter - mapSystemDishToFoodItem', () => {
  it('1. Map món hệ thống sang thẻ: độ hiếm theo lượt yêu thích, mô tả từ instructions JSON', () => {
    const item = mapSystemDishToFoodItem({
      id: 7,
      title: 'Canh chua cá lóc',
      image_url: 'https://example.com/canh.jpg',
      instructions: JSON.stringify({ description: 'Món canh miền Tây' }),
      total_calo: '420.5',
      favourite_count: 75,
      is_favourited: true,
    });

    expect(item.id).toBe(7);
    expect(item.name).toBe('Canh chua cá lóc');
    expect(item.description).toBe('Món canh miền Tây');
    expect(item.rarity).toBe('SR');
    expect(item.cd).toBe(420.5);
    expect(item.is_favorited).toBe(true);
    expect(item.sessions).toContain('Giữa trưa');
  });

  it('2. Dữ liệu thiếu / instructions không phải JSON vẫn trả về giá trị mặc định an toàn', () => {
    const item = mapSystemDishToFoodItem({ id: 1, title: '', instructions: 'Nấu chín.', favourite_count: null });

    expect(item.name).toBe('Món ngon');
    expect(item.rarity).toBe('C');
    expect(item.description).toBe('Nấu chín.');
    expect(item.imagePath).toBe('/logos/main-logo.png');
    expect(item.is_favorited).toBe(false);
  });

  describe('stripFoodCode', () => {
    it('Loại bỏ mã hex hoặc hash random ở cuối tên món', () => {
      expect(stripFoodCode('Pho Ga 6ac4f54d3a645')).toBe('Pho Ga');
      expect(stripFoodCode('Banh Mi 6ac6838f6d551')).toBe('Banh Mi');
      expect(stripFoodCode('Food C 6ac50246a0376')).toBe('Food C');
      expect(stripFoodCode('Bún Bò Huế #12')).toBe('Bún Bò Huế');
      expect(stripFoodCode('Bún Bò Huế (#12)')).toBe('Bún Bò Huế');
      expect(stripFoodCode('Cơm Tấm #abc123')).toBe('Cơm Tấm');
      expect(stripFoodCode('Cơm Tấm (#abc123)')).toBe('Cơm Tấm');
    });

    it('Giữ nguyên tên món bình thường không có mã', () => {
      expect(stripFoodCode('Phở Bò Tái Nạm')).toBe('Phở Bò Tái Nạm');
      expect(stripFoodCode('Chicken Noodle Soup')).toBe('Chicken Noodle Soup');
      expect(stripFoodCode('')).toBe('');
    });
  });
});
