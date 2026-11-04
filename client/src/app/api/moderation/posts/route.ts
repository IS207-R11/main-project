import { NextRequest, NextResponse } from 'next/server';
import { getDbPool } from '@/lib/db';
import type { RowDataPacket, ResultSetHeader } from 'mysql2/promise';

// GET: Lấy danh sách các bài viết cộng đồng đang chờ duyệt (status = 'PENDING')
export async function GET(request: NextRequest) {
  try {
    const pool = getDbPool();
    const searchParams = request.nextUrl.searchParams;
    const status = searchParams.get('status') || 'PENDING';

    const [posts] = await pool.query<RowDataPacket[]>(
      `SELECT p.id, p.topic_id, p.author_id, p.title, p.story, p.servings, p.cook_time, 
              p.ingredients_json, p.steps_json, p.status, p.created_at,
              u.display_name as author_name, u.avatar_url as author_avatar,
              t.title as topic_title
       FROM community_posts p
       LEFT JOIN users u ON p.author_id = u.id
       LEFT JOIN community_topics t ON p.topic_id = t.id
       WHERE p.status = ?
       ORDER BY p.created_at DESC`,
      [status]
    );

    posts.forEach((p: any) => {
      try {
        p.ingredients = typeof p.ingredients_json === 'string' ? JSON.parse(p.ingredients_json) : p.ingredients_json;
      } catch {
        p.ingredients = [];
      }
      try {
        p.steps = typeof p.steps_json === 'string' ? JSON.parse(p.steps_json) : p.steps_json;
      } catch {
        p.steps = [];
      }
    });

    return NextResponse.json({
      status: 'success',
      data: posts,
    });
  } catch (error: any) {
    return NextResponse.json({ status: 'error', message: error.message }, { status: 500 });
  }
}

// POST: Admin thực hiện Duyệt (APPROVE) hoặc Từ chối / Xóa (REJECT / DELETE)
export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { post_id, action, admin_id } = body; // action: 'APPROVE' | 'REJECT'

    if (!post_id || !action) {
      return NextResponse.json(
        { status: 'error', message: 'Thiếu mã bài viết hoặc hành động kiểm duyệt.' },
        { status: 400 }
      );
    }

    const pool = getDbPool();

    // Check post existence
    const [rows] = await pool.query<RowDataPacket[]>(
      'SELECT id, topic_id, status FROM community_posts WHERE id = ?',
      [post_id]
    );

    if (rows.length === 0) {
      return NextResponse.json({ status: 'error', message: 'Không tìm thấy bài viết.' }, { status: 404 });
    }

    const currentPost = rows[0];

    if (action === 'APPROVE') {
      await pool.query("UPDATE community_posts SET status = 'PUBLISHED' WHERE id = ?", [post_id]);
      // Tăng post_count của topic nếu trước đó chưa PUBLISHED
      if (currentPost.status !== 'PUBLISHED' && currentPost.topic_id) {
        await pool.query('UPDATE community_topics SET post_count = post_count + 1 WHERE id = ?', [currentPost.topic_id]);
      }
      return NextResponse.json({
        status: 'success',
        message: 'Đã phê duyệt và xuất bản món ăn lên Cộng đồng Bếp Việt!',
      });
    } else if (action === 'REJECT') {
      await pool.query("UPDATE community_posts SET status = 'DELETED' WHERE id = ?", [post_id]);
      return NextResponse.json({
        status: 'success',
        message: 'Đã từ chối và loại bỏ món ăn này.',
      });
    }

    return NextResponse.json({ status: 'error', message: 'Hành động không hợp lệ.' }, { status: 400 });
  } catch (error: any) {
    return NextResponse.json({ status: 'error', message: error.message }, { status: 500 });
  }
}
