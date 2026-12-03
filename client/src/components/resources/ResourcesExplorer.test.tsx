import React from 'react';
import { render, screen, waitFor, fireEvent } from '@testing-library/react';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { ResourcesExplorer } from './ResourcesExplorer';
import { systemDishesApi } from '@/api';

const mockReplace = vi.fn();
let mockSearchParams = new URLSearchParams('search=Ph%E1%BB%9F%20B%C3%B2&category=bo_mau');

vi.mock('next/navigation', () => ({
  useRouter: () => ({ push: vi.fn(), replace: mockReplace }),
  useSearchParams: () => mockSearchParams,
  usePathname: () => '/tai-nguyen',
}));

vi.mock('@/api', () => ({
  systemDishesApi: {
    list: vi.fn(),
  },
}));

vi.mock('@/context/AuthContext', () => ({
  useAuth: () => ({ isAuthenticated: false }),
}));

vi.mock('@/components/food/MonNgonCard', () => ({
  MonNgonCard: ({ dish }: { dish: { title: string } }) => <div data-testid="dish-card">{dish.title}</div>,
}));

const dish = (id: number, title: string) => ({
  id,
  title,
  slug: `mon-${id}`,
  image_url: null,
  instructions: '{}',
  total_calo: 300,
  favourite_count: 0,
});

describe('ResourcesExplorer (kho món chuẩn vị)', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockSearchParams = new URLSearchParams('search=Ph%E1%BB%9F%20B%C3%B2&category=bo_mau');
  });

  it('đọc bộ lọc từ URL và gửi đúng tham số cho API', async () => {
    vi.mocked(systemDishesApi.list).mockResolvedValue({ status: 'success', total: 1, data: [dish(1, 'Phở Bò')] });

    render(<ResourcesExplorer />);

    const input = screen.getByLabelText('Tìm kiếm món ăn') as HTMLInputElement;
    expect(input.value).toBe('Phở Bò');
    await waitFor(() => expect(screen.getByTestId('dish-card')).toHaveTextContent('Phở Bò'));
    expect(systemDishesApi.list).toHaveBeenCalledWith({ limit: 24, offset: 0, search: 'Phở Bò', category: 'bo_mau' });
  });

  it('tải thêm món khi bấm "Xem thêm" và không lặp món đã có', async () => {
    mockSearchParams = new URLSearchParams('');
    vi.mocked(systemDishesApi.list)
      .mockResolvedValueOnce({ status: 'success', total: 3, data: [dish(1, 'Món A'), dish(2, 'Món B')] })
      .mockResolvedValueOnce({ status: 'success', total: 3, data: [dish(2, 'Món B'), dish(3, 'Món C')] });

    render(<ResourcesExplorer />);
    await waitFor(() => expect(screen.getAllByTestId('dish-card')).toHaveLength(2));

    fireEvent.click(screen.getByRole('button', { name: /Xem Thêm/ }));

    await waitFor(() => expect(screen.getAllByTestId('dish-card')).toHaveLength(3));
    expect(systemDishesApi.list).toHaveBeenLastCalledWith({ limit: 24, offset: 2, search: undefined, category: undefined });
  });

  it('hiển thị thông báo lỗi và cho phép thử lại khi API lỗi', async () => {
    vi.mocked(systemDishesApi.list).mockRejectedValueOnce(new Error('Không thể kết nối đến máy chủ'));

    render(<ResourcesExplorer />);

    await waitFor(() => expect(screen.getByText('Không thể kết nối đến máy chủ')).toBeInTheDocument());
    expect(screen.getByRole('button', { name: 'Thử lại' })).toBeInTheDocument();
  });
});
