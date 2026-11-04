<?php

namespace Database\Seeders;

use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;

class CommunitySeeder extends Seeder
{
    public function run(): void
    {
        // 1. Seed or ensure Community Authors in `users`
        $authors = [
            [
                'email' => 'me_bong@angi.vn',
                'password_hash' => password_hash('password123', PASSWORD_BCRYPT),
                'display_name' => 'Mẹ Bống - Bếp Gia Đình',
                'avatar_url' => 'https://images.unsplash.com/photo-1544005313-94ddf0286df2?w=150&auto=format&fit=crop&q=80',
                'role' => 'USER',
                'status' => 'ACTIVE',
                'created_at' => now(),
                'updated_at' => now(),
            ],
            [
                'email' => 'chef_tuan@angi.vn',
                'password_hash' => password_hash('password123', PASSWORD_BCRYPT),
                'display_name' => 'Chef Tuấn Anh',
                'avatar_url' => 'https://images.unsplash.com/photo-1577219491135-ce391730fb2c?w=150&auto=format&fit=crop&q=80',
                'role' => 'USER',
                'status' => 'ACTIVE',
                'created_at' => now(),
                'updated_at' => now(),
            ],
            [
                'email' => 'lan_healthy@angi.vn',
                'password_hash' => password_hash('password123', PASSWORD_BCRYPT),
                'display_name' => 'Lan Vy Eat Clean',
                'avatar_url' => 'https://images.unsplash.com/photo-1494790108377-be9c29b29330?w=150&auto=format&fit=crop&q=80',
                'role' => 'USER',
                'status' => 'ACTIVE',
                'created_at' => now(),
                'updated_at' => now(),
            ],
            [
                'email' => 'annhien_chay@angi.vn',
                'password_hash' => password_hash('password123', PASSWORD_BCRYPT),
                'display_name' => 'An Nhiên - Món Chay Thanh Tịnh',
                'avatar_url' => 'https://images.unsplash.com/photo-1438761681033-6461ffad8d80?w=150&auto=format&fit=crop&q=80',
                'role' => 'USER',
                'status' => 'ACTIVE',
                'created_at' => now(),
                'updated_at' => now(),
            ],
            [
                'email' => 'hoang_cuoituan@angi.vn',
                'password_hash' => password_hash('password123', PASSWORD_BCRYPT),
                'display_name' => 'Hoàng Bách - Món Nhậu & Tiệc',
                'avatar_url' => 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=150&auto=format&fit=crop&q=80',
                'role' => 'USER',
                'status' => 'ACTIVE',
                'created_at' => now(),
                'updated_at' => now(),
            ],
        ];

        foreach ($authors as $author) {
            $existing = DB::table('users')->where('email', $author['email'])->first();
            if (!$existing) {
                DB::table('users')->insert($author);
            }
        }

        $userMap = DB::table('users')->pluck('id', 'email');
        $u1 = $userMap['me_bong@angi.vn'] ?? 1;
        $u2 = $userMap['chef_tuan@angi.vn'] ?? 1;
        $u3 = $userMap['lan_healthy@angi.vn'] ?? 1;
        $u4 = $userMap['annhien_chay@angi.vn'] ?? 1;
        $u5 = $userMap['hoang_cuoituan@angi.vn'] ?? 1;

        // 2. Seed 6 Community Topics
        $topicsData = [
            [
                'title' => 'Cơm Nhà Chuẩn Vị',
                'slug' => 'com-nha-chuan-vi',
                'description' => 'Những mâm cơm gia đình ấm cúng, đậm đà phong vị ba miền Bắc - Trung - Nam đưa cơm ngày thường.',
                'cover_image' => 'https://images.unsplash.com/photo-1546069901-ba9599a7e63c?w=800&auto=format&fit=crop&q=80',
                'created_by' => $u1,
            ],
            [
                'title' => 'Ăn Kiêng & Eat Clean',
                'slug' => 'an-kieng-eat-clean',
                'description' => 'Công thức dinh dưỡng dưới 400 Kcal, dồi dào protein, giảm mỡ thừa và tốt cho vóc dáng, sức khỏe.',
                'cover_image' => 'https://images.unsplash.com/photo-1512621776951-a57141f2eefd?w=800&auto=format&fit=crop&q=80',
                'created_by' => $u3,
            ],
            [
                'title' => 'Món Chay Thanh Tịnh',
                'slug' => 'mon-chay-thanh-tinh',
                'description' => 'Món chay thuần khiết từ rau củ, nấm, đậu hũ tươi ngon, thanh lọc tâm hồn và cơ thể.',
                'cover_image' => 'https://images.unsplash.com/photo-1540420773420-3366772f4999?w=800&auto=format&fit=crop&q=80',
                'created_by' => $u4,
            ],
            [
                'title' => 'Bữa Sáng Nhanh Gọn (Dưới 20p)',
                'slug' => 'bua-sang-nhanh-gon',
                'description' => 'Bí kíp nấu bữa sáng ngon lành, đủ năng lượng cho cả nhà chỉ trong 15-20 phút bận rộn.',
                'cover_image' => 'https://images.unsplash.com/photo-1533089860892-a7c6f0a88666?w=800&auto=format&fit=crop&q=80',
                'created_by' => $u1,
            ],
            [
                'title' => 'Món Nhậu & Tiệc Cuối Tuần',
                'slug' => 'mon-nhau-va-tiec-cuoi-tuan',
                'description' => 'Công thức các món nướng, lẩu, xào thơm nức mũi để tụ họp gia đình, bạn bè ngày cuối tuần thư giãn.',
                'cover_image' => 'https://images.unsplash.com/photo-1555939594-58d7cb561ad1?w=800&auto=format&fit=crop&q=80',
                'created_by' => $u5,
            ],
            [
                'title' => 'Tráng Miệng & Ăn Vặt',
                'slug' => 'trang-mieng-an-vat',
                'description' => 'Các món chè thanh mát, bánh ngọt dễ làm và thức ăn vặt thơm ngon giải nhiệt ngày hè.',
                'cover_image' => 'https://images.unsplash.com/photo-1551024709-8f23befc6f87?w=800&auto=format&fit=crop&q=80',
                'created_by' => $u2,
            ],
        ];

        foreach ($topicsData as $td) {
            $exTopic = DB::table('community_topics')->where('slug', $td['slug'])->first();
            if (!$exTopic) {
                DB::table('community_topics')->insert([
                    'title' => $td['title'],
                    'slug' => $td['slug'],
                    'description' => $td['description'],
                    'cover_image' => $td['cover_image'],
                    'created_by' => $td['created_by'],
                    'post_count' => 0,
                    'created_at' => now(),
                    'updated_at' => now(),
                ]);
            }
        }

        $topicMap = DB::table('community_topics')->pluck('id', 'slug');
        $tCom = $topicMap['com-nha-chuan-vi'] ?? 1;
        $tClean = $topicMap['an-kieng-eat-clean'] ?? 2;
        $tChay = $topicMap['mon-chay-thanh-tinh'] ?? 3;
        $tSang = $topicMap['bua-sang-nhanh-gon'] ?? 4;
        $tTiec = $topicMap['mon-nhau-va-tiec-cuoi-tuan'] ?? 5;
        $tTrangMieng = $topicMap['trang-mieng-an-vat'] ?? 6;

        // 3. Clear existing sample posts to avoid duplicates if re-run
        // DB::table('community_posts')->whereIn('title', [...])->delete();

        // 4. Seed 25 Detailed Community Recipes
        $posts = [
            // ================= DANH MỤC 1: CƠM NHÀ CHUẨN VỊ =================
            [
                'topic_id' => $tCom,
                'author_id' => $u1,
                'title' => 'Sườn Xào Chua Ngọt Miền Bắc Chuẩn Vị Mẹ Nấu',
                'story' => 'Mỗi lần xa nhà, món mình thèm nhất luôn là dĩa sườn xào chua ngọt của mẹ. Sườn không tẩm quá nhiều bột mà được rán vàng xém cạnh, sốt sánh óng ánh màu hổ phách, cắn vào thịt mềm mọng nước, vị chua thanh từ giấm gạo hòa cùng vị ngọt dịu của đường phèn. Ăn cùng cơm nóng và dưa leo thì nồi cơm hết veo trong chớp mắt!',
                'servings' => 4,
                'cook_time' => '35 phút',
                'ingredients_json' => json_encode([
                    '600g sườn non heo (chọn dẻ sườn nhiều sụn non, thịt hồng tươi)',
                    '3 củ hành tím băm nhuyễn',
                    '4 tép tỏi đập dập, băm nhỏ',
                    '2 muỗng canh nước mắm truyền thống cốt nhĩ',
                    '2.5 muỗng canh đường phèn (hoặc đường hoa mai tạo màu đẹp)',
                    '2 muỗng canh giấm gạo lên men (hoặc nước cốt 1 quả chanh)',
                    '1 muỗng canh tương cà chua (ketchup tạo độ sánh óng)',
                    '1/2 muỗng cà phê tiêu đen xay',
                    '2 nhánh hành lá, ngò rí và ớt sừng tỉa hoa',
                    'Dầu ăn để chiên',
                ], JSON_UNESCAPED_UNICODE),
                'steps_json' => json_encode([
                    [
                        'step' => 1,
                        'text' => 'Chặt sườn thành miếng vừa ăn khoảng 3-4 cm. Ngâm nước muối loãng 10 phút, rửa sạch rồi chần qua nước sôi kèm vài lát gừng để khử mùi hôi. Vớt ra để ráo nước.',
                        'image' => 'https://images.unsplash.com/photo-1544025162-d76694265947?w=600&auto=format&fit=crop&q=80',
                    ],
                    [
                        'step' => 2,
                        'text' => 'Ướp sườn với 1 muỗng nước mắm, 1/2 muỗng hành tỏi băm và chút tiêu xay trong 15 phút cho ngấm đều gia vị.',
                        'image' => '',
                    ],
                    [
                        'step' => 3,
                        'text' => 'Bắc chảo dầu nóng, cho sườn vào áp chảo với lửa vừa cho đến khi hai mặt xém vàng cánh gián đẹp mắt thì gắp ra đĩa lót giấy thấm dầu.',
                        'image' => 'https://images.unsplash.com/photo-1529042410759-befb1204b468?w=600&auto=format&fit=crop&q=80',
                    ],
                    [
                        'step' => 4,
                        'text' => 'Pha chén nước sốt thần thánh: 2 muỗng nước mắm, 2 muỗng đường, 2 muỗng giấm, 1 muỗng tương cà và 3 muỗng nước lọc, khuấy tan.',
                        'image' => '',
                    ],
                    [
                        'step' => 5,
                        'text' => 'Phi thơm phần hành tỏi băm còn lại, trút chén sốt vào nấu sôi nhẹ đến khi hơi sệt lại thì đổ sườn vào đảo đều tay với lửa nhỏ trong 5-7 phút cho sốt áo đều từng miếng sườn. Tắt bếp, rắc hành lá và tiêu thơm.',
                        'image' => 'https://images.unsplash.com/photo-1544025162-d76694265947?w=600&auto=format&fit=crop&q=80',
                    ],
                ], JSON_UNESCAPED_UNICODE),
            ],
            [
                'topic_id' => $tCom,
                'author_id' => $u2,
                'title' => 'Canh Chua Cá Lóc Đồng Nam Bộ Thanh Mát Ngày Hè',
                'story' => 'Bữa cơm trưa hè miền Nam mà có bát canh chua cá lóc bốc khói nghi ngút, thơm lừng mùi ngò gai, rau ngổ, cắn miếng thịt cá lóc đồng ngọt dai chấm nước mắm ớt cay xé lưỡi thì không sơn hào hải vị nào sánh bằng.',
                'servings' => 4,
                'cook_time' => '30 phút',
                'ingredients_json' => json_encode([
                    '1 con cá lóc đồng khoảng 700g (làm sạch nhớt với muối và giấm)',
                    '50g vắt me chua chín',
                    '1/4 quả thơm (dứa) thái lát xéo',
                    '2 quả cà chua bổ múi cau',
                    '100g bạc hà (dọc mùng) tước vỏ bóp muối',
                    '100g đậu bắp xắt lát chéo',
                    '100g giá đỗ tươi',
                    'Rau thơm: ngò gai (mùi tàu), rau ngổ (ngò om), ớt hiểm xắt lát',
                    'Gia vị: nước mắm nhĩ, đường, hạt nêm, dầu ăn, tỏi băm phi vàng',
                ], JSON_UNESCAPED_UNICODE),
                'steps_json' => json_encode([
                    [
                        'step' => 1,
                        'text' => 'Cá lóc cắt khúc vừa ăn. Ướp cá với 1 muỗng nước mắm, 1/2 muỗng tiêu và hành tím băm 15 phút. Me dầm với nửa chén nước ấm rồi lọc lấy nước cốt me.',
                        'image' => 'https://images.unsplash.com/photo-1534422298391-e4f8c172dddb?w=600&auto=format&fit=crop&q=80',
                    ],
                    [
                        'step' => 2,
                        'text' => 'Phi thơm tỏi băm làm tỏi phi vàng giòn vớt ra chén riêng. Cho cà chua và thơm vào xào sơ cho ra màu nước dùng tự nhiên.',
                        'image' => '',
                    ],
                    [
                        'step' => 3,
                        'text' => 'Đổ 1.2 lít nước vào nồi đun sôi, cho nước cốt me vào. Thả cá lóc vào nấu chín với lửa vừa, thường xuyên hớt bọt để nước canh thật trong. Khi cá chín tới thì vớt cá ra đĩa riêng để không bị nát.',
                        'image' => '',
                    ],
                    [
                        'step' => 4,
                        'text' => 'Nêm vào nồi: 2 muỗng đường, 2 muỗng nước mắm, 1 muỗng hạt nêm sao cho có vị chua ngọt hài hòa. Cho đậu bắp, bạc hà vào nấu 2 phút, tiếp tục cho giá đỗ và cà chua vào rồi tắt bếp ngay.',
                        'image' => '',
                    ],
                    [
                        'step' => 5,
                        'text' => 'Múc canh ra tô lớn, xếp cá lóc lên trên, rắc ngò gai, rau ngổ thái nhỏ, ớt hiểm và rải một muỗng tỏi phi giòn rụm lên bề mặt. Dùng nóng kèm cơm trắng và đĩa mắm mặn giã ớt cay.',
                        'image' => 'https://images.unsplash.com/photo-1547592180-85f173990554?w=600&auto=format&fit=crop&q=80',
                    ],
                ], JSON_UNESCAPED_UNICODE),
            ],
            [
                'topic_id' => $tCom,
                'author_id' => $u1,
                'title' => 'Thịt Kho Tàu Nước Dừa Hột Vịt Béo Ngậy Đậm Đà',
                'story' => 'Món thịt kho hột vịt không chỉ xuất hiện trong ngày Tết mà còn là món ruột của mọi gia đình Việt. Bí quyết để miếng thịt trong veo, phần mỡ mềm tan không ngấy và quả trứng thấm vị chính là dùng hoàn toàn nước dừa xiêm tươi và kho lửa liu riu.',
                'servings' => 5,
                'cook_time' => '1 giờ 15 phút',
                'ingredients_json' => json_encode([
                    '800g thịt ba chỉ hoặc thịt đùi có bì mỏng, dính mỡ nạc đan xen',
                    '6 quả trứng vịt (hoặc trứng gà/trứng cút)',
                    '1 lít nước dừa xiêm tươi ngọt thanh',
                    '4 tép tỏi, 3 củ hành tím giã nhuyễn',
                    '3 muỗng canh nước mắm ngon độ đạm cao',
                    '1.5 muỗng canh đường phèn (để thắng nước màu hổ phách)',
                    '1 muỗng cà phê hạt tiêu sọ giã dập',
                    '1 quả ớt sừng không cay hoặc ớt hiểm nguyên trái',
                ], JSON_UNESCAPED_UNICODE),
                'steps_json' => json_encode([
                    [
                        'step' => 1,
                        'text' => 'Thịt rửa sạch với muối, thái khối vuông to cỡ bao diêm (4x4cm). Chần qua nước sôi 2 phút rồi vớt ra xả sạch để ráo.',
                        'image' => '',
                    ],
                    [
                        'step' => 2,
                        'text' => 'Ướp thịt với hành tỏi băm, 3 muỗng nước mắm, tiêu và ớt trong ít nhất 40 phút. Đem phơi nắng nhẹ 20 phút để phần mỡ trong veo khi kho.',
                        'image' => '',
                    ],
                    [
                        'step' => 3,
                        'text' => 'Luộc trứng vịt vừa chín tới, bóc vỏ sạch sẽ. Dùng tăm xăm nhẹ quanh quả trứng để khi kho trứng thấm đều màu nâu óng.',
                        'image' => '',
                    ],
                    [
                        'step' => 4,
                        'text' => 'Cho đường vào nồi thắng nước màu cánh gián, trút thịt vào xào săn thơm. Sau đó đổ toàn bộ nước dừa tươi vào ngập thịt, đun sôi rồi hạ lửa nhỏ nhất, đậy hờ nắp nồi.',
                        'image' => '',
                    ],
                    [
                        'step' => 5,
                        'text' => 'Kho liu riu khoảng 45 phút cho thịt mềm thì thả trứng vịt vào kho tiếp 20 phút cho nước cạn bớt sóng sánh. Miếng thịt đỏ au, mỡ trong veo như thạch, thơm lừng.',
                        'image' => 'https://images.unsplash.com/photo-1544025162-d76694265947?w=600&auto=format&fit=crop&q=80',
                    ],
                ], JSON_UNESCAPED_UNICODE),
            ],
            [
                'topic_id' => $tCom,
                'author_id' => $u2,
                'title' => 'Bò Xào Hoa Thiên Lý Giòn Ngọt Thơm Lừng',
                'story' => 'Hoa thiên lý vào mùa vừa giòn, vừa thơm ngọt thanh mát, kết hợp với thịt bò mềm ngọt là món xào thanh cảnh, bổ dưỡng xua tan mệt mỏi sau ngày dài làm việc.',
                'servings' => 3,
                'cook_time' => '15 phút',
                'ingredients_json' => json_encode([
                    '300g thịt thăn bò mềm, thái lát mỏng ngang thớ',
                    '300g hoa thiên lý tươi, nhặt bỏ cuống già, rửa nhẹ tay',
                    '1 củ tỏi ta băm nhỏ',
                    '1 muỗng canh dầu hào hảo hạng',
                    '1 muỗng canh nước tương đậu nành',
                    '1 muỗng cà phê dầu mè thơm',
                    'Tiêu xay, hạt nêm, dầu ăn',
                ], JSON_UNESCAPED_UNICODE),
                'steps_json' => json_encode([
                    [
                        'step' => 1,
                        'text' => 'Ướp thịt bò với 1 muỗng dầu hào, 1 muỗng nước tương, 1 muỗng cà phê dầu ăn, nửa chỗ tỏi băm và chút tiêu xay trong 15 phút. Dầu ăn giúp thịt bò xào luôn mềm mọng.',
                        'image' => '',
                    ],
                    [
                        'step' => 2,
                        'text' => 'Hoa thiên lý rửa sạch nhẹ nhàng dưới vòi nước chảy để không dập nụ hoa, vớt ra rổ để ráo.',
                        'image' => '',
                    ],
                    [
                        'step' => 3,
                        'text' => 'Làm nóng chảo với lửa lớn, phi thơm tỏi băm, trút thịt bò vào đảo nhanh tay trong 1-2 phút cho thịt vừa chín tái thì trút ngay ra đĩa riêng.',
                        'image' => '',
                    ],
                    [
                        'step' => 4,
                        'text' => 'Vẫn chảo đó, cho thêm chút dầu, trút hoa thiên lý vào xào với lửa lớn khoảng 1.5 phút, nêm chút hạt nêm. Khi hoa vừa chín tới chuyển màu xanh mướt thì đổ đĩa thịt bò vào đảo đều 30 giây.',
                        'image' => '',
                    ],
                    [
                        'step' => 5,
                        'text' => 'Tắt bếp, rưới vài giọt dầu mè và rắc tiêu thơm. Bày ra đĩa ăn kèm cơm nóng giòn sần sật.',
                        'image' => 'https://images.unsplash.com/photo-1546069901-ba9599a7e63c?w=600&auto=format&fit=crop&q=80',
                    ],
                ], JSON_UNESCAPED_UNICODE),
            ],
            [
                'topic_id' => $tCom,
                'author_id' => $u1,
                'title' => 'Canh Cua Rau Đay Mồng Tơi Mướp Hương Cà Pháo',
                'story' => 'Món canh dân dã gắn liền với ký ức tuổi thơ của người con đất Bắc. Bát canh ngọt mát vị cua đồng tự nhiên, gạch cua đóng thành từng tảng dày dặn nổi trên mặt bát, ăn kèm quả cà pháo giòn tan thì bao nhiêu mệt nhọc tan biến hết.',
                'servings' => 4,
                'cook_time' => '30 phút',
                'ingredients_json' => json_encode([
                    '400g cua đồng tươi sống (giã nhuyễn lọc lấy 1.2 lít nước cốt)',
                    '1 bó rau đay non',
                    '1 bó mồng tơi tươi giòn',
                    '1 quả mướp hương bánh tẻ ngọt thơm',
                    '1 muỗng cà phê mắm tôm nguyên chất (bí quyết tạo hương vị đặc trưng)',
                    '1 muỗng cà phê muối hạt tinh khiết',
                    'Gia vị: hạt nêm, nước mắm, hành khô phi thơm gạch cua',
                    'Cà pháo muối chua giòn ăn kèm',
                ], JSON_UNESCAPED_UNICODE),
                'steps_json' => json_encode([
                    [
                        'step' => 1,
                        'text' => 'Rau đay, mồng tơi nhặt lá non, rửa sạch, thái nhỏ cỡ 1cm. Mướp gọt vỏ, bổ đôi rồi thái vát chéo vừa ăn.',
                        'image' => '',
                    ],
                    [
                        'step' => 2,
                        'text' => 'Khuấy đều nước lọc cua với muối và mắm tôm. Đặt lên bếp đun với lửa vừa, dùng đũa khuấy nhẹ theo một chiều để thịt cua không lắng cháy ở đáy nồi.',
                        'image' => '',
                    ],
                    [
                        'step' => 3,
                        'text' => 'Khi nước bắt đầu lăn tăn nóng và thịt cua nổi lên đóng thành mảng lớn thì hạ lửa thật nhỏ, gạt nhẹ tảng thịt cua sang một bên thành nồi.',
                        'image' => '',
                    ],
                    [
                        'step' => 4,
                        'text' => 'Thả mướp hương vào trước khoảng 1 phút, sau đó cho rau đay và mồng tơi vào dìm nhẹ xuống nước canh. Nấu sôi bùng lại 2 phút là rau chín mướt xanh.',
                        'image' => '',
                    ],
                    [
                        'step' => 5,
                        'text' => 'Phi thơm hành khô với gạch cua đã khêu, trút vào nồi canh cho dậy màu vàng óng. Múc canh ra tô, thưởng thức cùng đĩa cà pháo giòn rụm.',
                        'image' => 'https://images.unsplash.com/photo-1547592180-85f173990554?w=600&auto=format&fit=crop&q=80',
                    ],
                ], JSON_UNESCAPED_UNICODE),
            ],

            // ================= DANH MỤC 2: ĂN KIÊNG & EAT CLEAN =================
            [
                'topic_id' => $tClean,
                'author_id' => $u3,
                'title' => 'Ức Gà Áp Chảo Sốt Chanh Dây Mọng Nước Không Khô',
                'story' => 'Nhiều bạn than phiền ức gà ăn kiêng khô ráp như rơm, nhưng chỉ cần biết mẹo ngâm nước muối loãng (brining) và canh nhiệt độ áp chảo, miếng ức gà sẽ mọng nước từng thớ thịt kết hợp sốt chanh leo chua ngọt thơm ngào ngạt!',
                'servings' => 2,
                'cook_time' => '20 phút',
                'ingredients_json' => json_encode([
                    '400g ức gà tươi không da, bỏ màng trắng',
                    '2 quả chanh dây (chanh leo) chín mọng lọc lấy cốt',
                    '1 muỗng canh mật ong hoa rừng nguyên chất',
                    '1 muỗng cà phê dầu ô liu hảo hạng',
                    '1/2 muỗng cà phê bột tỏi và lá hương thảo (rosemary) khô',
                    'Rau củ ăn kèm: 100g súp lơ xanh (bông cải), 5 quả cà chua bi',
                    'Muối hồng Himalaya, tiêu đen xay nhuyễn',
                ], JSON_UNESCAPED_UNICODE),
                'steps_json' => json_encode([
                    [
                        'step' => 1,
                        'text' => 'Khía vát ca-rô nhẹ trên bề mặt ức gà. Ngâm ức gà vào 500ml nước ấm pha 1 muỗng muối trong 15 phút. Vớt ra thấm thật khô bằng khăn giấy.',
                        'image' => 'https://images.unsplash.com/photo-1604908176997-125f25cc6f3d?w=600&auto=format&fit=crop&q=80',
                    ],
                    [
                        'step' => 2,
                        'text' => 'Xoa đều bột tỏi, lá hương thảo, chút muối hồng và tiêu xay lên hai mặt thịt gà trong 5 phút.',
                        'image' => '',
                    ],
                    [
                        'step' => 3,
                        'text' => 'Làm nóng chảo chống dính với 1 muỗng dầu ô liu. Áp chảo ức gà với lửa vừa khoảng 5 phút mỗi mặt cho xém vàng óng rồi gắp ra đĩa đậy nắp 3 phút để nước thịt phân bổ đều (resting).',
                        'image' => '',
                    ],
                    [
                        'step' => 4,
                        'text' => 'Làm sốt: Đun sôi nước cốt chanh dây cùng 1 muỗng mật ong và 2 muỗng nước lọc với lửa nhỏ cho đến khi sốt hơi sệt lại bóng bẩy.',
                        'image' => '',
                    ],
                    [
                        'step' => 5,
                        'text' => 'Thái ức gà thành các lát xéo dày 1cm, xếp lên đĩa cùng súp lơ luộc và rưới sốt chanh dây vàng ươm lên trên. Tổng năng lượng chỉ khoảng 340 Kcal!',
                        'image' => 'https://images.unsplash.com/photo-1604908176997-125f25cc6f3d?w=600&auto=format&fit=crop&q=80',
                    ],
                ], JSON_UNESCAPED_UNICODE),
            ],
            [
                'topic_id' => $tClean,
                'author_id' => $u3,
                'title' => 'Salad Cá Hồi Áp Chảo Bơ Sáp Sốt Sữa Chua Hy Lạp',
                'story' => 'Một đĩa salad hội tụ đầy đủ chất béo tốt Omega-3 từ cá hồi Na Uy, chất xơ từ xà lách giòn rụm và sốt kem béo ngậy từ sữa chua Hy Lạp giàu lợi khuẩn. Đây là công thức cứu tinh cho những ngày ăn kiêng không ngán!',
                'servings' => 1,
                'cook_time' => '15 phút',
                'ingredients_json' => json_encode([
                    '180g phi-lê cá hồi tươi nguyên miếng có da',
                    '1/2 quả bơ sáp chín tới, thái hạt lựu lớn',
                    '100g xà lách Romaine và rau rocket (rau bina)',
                    '6 quả cà chua bi bổ đôi',
                    '1 hộp sữa chua Hy Lạp không đường (100g)',
                    '1 muỗng cà phê mù tạt vàng Dijon',
                    '1 muỗng nước cốt chanh vàng, muối tiêu, dầu ô liu',
                ], JSON_UNESCAPED_UNICODE),
                'steps_json' => json_encode([
                    [
                        'step' => 1,
                        'text' => 'Cá hồi thấm khô, rắc nhẹ chút muối hồng và tiêu đen. Rau xà lách ngâm nước đá cho thật giòn rồi vẩy ráo nước.',
                        'image' => 'https://images.unsplash.com/photo-1546069901-ba9599a7e63c?w=600&auto=format&fit=crop&q=80',
                    ],
                    [
                        'step' => 2,
                        'text' => 'Pha sốt dressing: Trộn đều sữa chua Hy Lạp, mù tạt vàng, nước cốt chanh, 1 muỗng dầu ô liu và chút muối tiêu cho hỗn hợp sánh mịn.',
                        'image' => '',
                    ],
                    [
                        'step' => 3,
                        'text' => 'Làm nóng chảo, áp chảo cá hồi mặt da trước khoảng 3-4 phút cho da giòn rụm, lật mặt thịt áp thêm 2 phút là cá vừa chín tới giữ trọn vị béo ngọt.',
                        'image' => '',
                    ],
                    [
                        'step' => 4,
                        'text' => 'Bày rau xà lách, bơ sáp và cà chua bi ra đĩa sâu lòng. Đặt miếng cá hồi áp chảo lên trên, rưới sốt sữa chua mát lạnh và thưởng thức.',
                        'image' => 'https://images.unsplash.com/photo-1540420773420-3366772f4999?w=600&auto=format&fit=crop&q=80',
                    ],
                ], JSON_UNESCAPED_UNICODE),
            ],
            [
                'topic_id' => $tClean,
                'author_id' => $u3,
                'title' => 'Bún Gạo Lứt Xào Thịt Bò Rau Củ Ngũ Sắc',
                'story' => 'Bún gạo lứt là nguồn tinh bột chuyển hóa chậm (Slow Carb) hoàn hảo cho người tập gym và giảm cân. Đĩa bún xào ngũ sắc rực rỡ bắt mắt, sợi bún dai mềm ngấm sốt tương tỏi cay nhẹ, thơm ngậy thịt bò mềm ngọt.',
                'servings' => 2,
                'cook_time' => '25 phút',
                'ingredients_json' => json_encode([
                    '150g bún gạo lứt khô huyết rồng',
                    '200g thịt thăn bò thái lát mỏng',
                    '1/2 củ cà rốt thái sợi chỉ',
                    '1/2 quả ớt chuông vàng và đỏ thái sợi',
                    '100g nấm đùi gà non thái lát dài',
                    '1 củ hành tây nhỏ thái múi cau',
                    '2 muỗng canh nước tương lên men, 1 muỗng dầu hào chay, tỏi băm, mè rang',
                ], JSON_UNESCAPED_UNICODE),
                'steps_json' => json_encode([
                    [
                        'step' => 1,
                        'text' => 'Luộc bún gạo lứt trong nước sôi 6 phút cho vừa chín tới. Vớt ra xả ngay qua nước lạnh rồi trộn với 1 muỗng cà phê dầu mè để sợi bún tơi giòn.',
                        'image' => '',
                    ],
                    [
                        'step' => 2,
                        'text' => 'Ướp thịt bò với tỏi băm, nước tương và chút tiêu trong 10 phút. Phi thơm tỏi xào bò chín tái trên lửa lớn rồi trút ra đĩa.',
                        'image' => '',
                    ],
                    [
                        'step' => 3,
                        'text' => 'Cho cà rốt, ớt chuông và nấm vào chảo xào nhanh tay với lửa lớn trong 2 phút để giữ độ giòn ngọt tự nhiên.',
                        'image' => '',
                    ],
                    [
                        'step' => 4,
                        'text' => 'Cho bún gạo lứt và thịt bò vào chảo đảo đều tay cùng 2 muỗng nước sốt tương trong 1 phút cho ngấm vị đều. Tắt bếp, rắc mè rang thơm lừng.',
                        'image' => 'https://images.unsplash.com/photo-1569718212165-3a8278d5f624?w=600&auto=format&fit=crop&q=80',
                    ],
                ], JSON_UNESCAPED_UNICODE),
            ],
            [
                'topic_id' => $tClean,
                'author_id' => $u3,
                'title' => 'Trứng Cuộn Rong Biển Đậu Phụ Hấp Dẫn Dưới 280 Kcal',
                'story' => 'Một món ăn nhẹ bụng, giàu đạm thực vật và protein lành mạnh. Miếng trứng vàng óng cuộn lớp rong biển thơm lừng và đậu phụ non thanh mát, chấm cùng tương ớt chua ngọt ăn hoài không chán.',
                'servings' => 2,
                'cook_time' => '15 phút',
                'ingredients_json' => json_encode([
                    '3 quả trứng gà ta tươi',
                    '1 miếng đậu phụ trắng non (150g)',
                    '2 lá rong biển cuộn cơm (nori)',
                    '1 nhánh hành lá xắt nhuyễn',
                    '1/2 củ cà rốt nhỏ băm nhuyễn tạo màu sắc',
                    'Gia vị: hạt nêm nấm, tiêu xay, dầu ô liu xịt chảo',
                ], JSON_UNESCAPED_UNICODE),
                'steps_json' => json_encode([
                    [
                        'step' => 1,
                        'text' => 'Đậu phụ non dùng nĩa dằm nhuyễn mịn. Đập 3 quả trứng gà vào tô cùng đậu phụ, hành lá, cà rốt băm, nêm 1/2 muỗng hạt nêm và đánh tan đều.',
                        'image' => '',
                    ],
                    [
                        'step' => 2,
                        'text' => 'Xịt một lớp mỏng dầu ô liu lên chảo chống dính đáy bằng, làm nóng chảo với lửa nhỏ vừa.',
                        'image' => '',
                    ],
                    [
                        'step' => 3,
                        'text' => 'Đổ một lớp trứng mỏng dàn đều chảo, đặt 1 miếng lá rong biển lên trên mặt trứng khi trứng còn hơi ướt, nhẹ nhàng cuộn trứng lại một nửa.',
                        'image' => '',
                    ],
                    [
                        'step' => 4,
                        'text' => 'Kéo cuộn trứng về một góc chảo, đổ tiếp phần trứng còn lại vào chảo và cuộn tiếp cho đến hết tạo thành khối trứng cuộn dày dặn.',
                        'image' => '',
                    ],
                    [
                        'step' => 5,
                        'text' => 'Lăn đều 4 mặt trứng trên chảo cho vàng đều, lấy ra thớt để nguội 3 phút rồi dùng dao sắc cắt khoanh tròn 2cm đẹp mắt.',
                        'image' => 'https://images.unsplash.com/photo-1540420773420-3366772f4999?w=600&auto=format&fit=crop&q=80',
                    ],
                ], JSON_UNESCAPED_UNICODE),
            ],

            // ================= DANH MỤC 3: MÓN CHAY THANH TỊNH =================
            [
                'topic_id' => $tChay,
                'author_id' => $u4,
                'title' => 'Nấm Đùi Gà Kho Tiêu Gừng Đậm Đà Đưa Cơm',
                'story' => 'Món chay nhưng hương vị đậm đà không thua kém gì thịt kho mặn. Nấm đùi gà dai giòn sần sật, kho trong nồi đất với nước dừa tươi, gừng tươi giã nhỏ và tiêu sọ cay nồng, ăn cùng bát cơm gạo tám thơm lừng ngày rằm.',
                'servings' => 3,
                'cook_time' => '25 phút',
                'ingredients_json' => json_encode([
                    '400g nấm đùi gà tươi loại cây nhỏ đều',
                    '1 nhánh gừng tươi cạo vỏ thái sợi mỏng',
                    '2 quả ớt chỉ thiên cay nồng',
                    '2 muỗng canh nước tương đậu nành hảo hạng',
                    '1 muỗng canh dầu hào chay từ nấm hương',
                    '1 muỗng canh đường nâu (đường mía tạo màu)',
                    '1 muỗng cà phê tiêu đen nguyên hạt giã dập',
                    'Hành boa-rô (tỏi tây) phi thơm',
                ], JSON_UNESCAPED_UNICODE),
                'steps_json' => json_encode([
                    [
                        'step' => 1,
                        'text' => 'Nấm đùi gà cắt gốc, ngâm nước muối loãng 5 phút, rửa sạch để ráo. Khía vát ca-rô trên thân nấm hoặc cắt khoanh tròn dày 1.5 cm.',
                        'image' => '',
                    ],
                    [
                        'step' => 2,
                        'text' => 'Áp chảo sơ các mặt nấm trên chảo khô với chút dầu boa-rô cho nấm săn lại và sém cạnh thơm nức.',
                        'image' => '',
                    ],
                    [
                        'step' => 3,
                        'text' => 'Pha chén sốt kho: 2 muỗng nước tương, 1 muỗng dầu hào chay, 1 muỗng đường, 1/2 muỗng tiêu và nửa chén nước dừa tươi hoặc nước lọc.',
                        'image' => '',
                    ],
                    [
                        'step' => 4,
                        'text' => 'Xếp gừng thái sợi dưới đáy tộ đất, xếp nấm lên trên, rưới toàn bộ nước sốt kho và ớt trái vào. Đun sôi rồi hạ lửa liu riu 15 phút cho nước kho keo lại óng ả màu hổ phách.',
                        'image' => '',
                    ],
                    [
                        'step' => 5,
                        'text' => 'Rắc thật nhiều tiêu giã dập và boa-rô thái nhỏ lên trên mặt. Dùng nóng với cơm trắng và dưa chuột giòn mát.',
                        'image' => 'https://images.unsplash.com/photo-1540420773420-3366772f4999?w=600&auto=format&fit=crop&q=80',
                    ],
                ], JSON_UNESCAPED_UNICODE),
            ],
            [
                'topic_id' => $tChay,
                'author_id' => $u4,
                'title' => 'Canh Rong Biển Đậu Hũ Non Hạt Sen Thanh Lọc',
                'story' => 'Bát canh thanh mát giải nhiệt độc đáo với vị ngọt từ hạt sen tươi và củ sen ninh nhừ, kết hợp với đậu hũ non mềm mịn và rong biển giàu khoáng chất. Rất thích hợp cho những ngày thanh lọc cơ thể sau chuỗi ngày tiệc tùng dầu mỡ.',
                'servings' => 4,
                'cook_time' => '30 phút',
                'ingredients_json' => json_encode([
                    '20g rong biển khô Hàn Quốc (ngâm nở)',
                    '1 cây đậu hũ non thái khoanh tròn',
                    '100g hạt sen tươi bỏ tâm đắng',
                    '1 củ cà rốt nhỏ tỉa hoa',
                    '1 nhánh gừng tươi đập dập (khử tính hàn của rong biển)',
                    'Gia vị: muối hầm, hạt nêm nấm chay, dầu mè thơm',
                ], JSON_UNESCAPED_UNICODE),
                'steps_json' => json_encode([
                    [
                        'step' => 1,
                        'text' => 'Rong biển ngâm nước ấm 10 phút cho nở đều, rửa sạch rồi bóp sơ với gừng giã nhỏ để khử mùi tanh, cắt khúc vừa ăn.',
                        'image' => '',
                    ],
                    [
                        'step' => 2,
                        'text' => 'Hạt sen luộc sơ 5 phút cho hết bọt bẩn rồi vớt ra rửa sạch.',
                        'image' => '',
                    ],
                    [
                        'step' => 3,
                        'text' => 'Đun sôi 1 lít nước, cho hạt sen và cà rốt vào hầm nhỏ lửa khoảng 15 phút cho hạt sen chín bở bùi ngọt.',
                        'image' => '',
                    ],
                    [
                        'step' => 4,
                        'text' => 'Thả đậu hũ non và rong biển vào nồi, nêm 1.5 muỗng hạt nêm nấm chay và chút muối cho vừa miệng. Nấu sôi lại 2 phút.',
                        'image' => '',
                    ],
                    [
                        'step' => 5,
                        'text' => 'Tắt bếp, nhỏ vài giọt dầu mè thơm ngậy. Múc ra bát dùng nóng làm món khai vị hoặc canh cơm thanh nhã.',
                        'image' => 'https://images.unsplash.com/photo-1547592180-85f173990554?w=600&auto=format&fit=crop&q=80',
                    ],
                ], JSON_UNESCAPED_UNICODE),
            ],
            [
                'topic_id' => $tChay,
                'author_id' => $u4,
                'title' => 'Nem Rán Chay Rau Củ Giòn Rụm Chấm Nước Mắm Chua Ngọt',
                'story' => 'Món nem chay rán giòn rụm với nhân nấm hương mộc nhĩ thơm nức, củ đậu ngọt nước và miến dong dai ngon. Từng cuốn nem vàng ruộm cuốn cùng rau sống chấm nước mắm chua ngọt chay thanh tao là món ăn khiến ai cũng thích mê.',
                'servings' => 4,
                'cook_time' => '40 phút',
                'ingredients_json' => json_encode([
                    '1 tập bánh đa nem (bánh tráng đậu xanh rán giòn)',
                    '100g nấm hương tươi băm nhỏ',
                    '3 tai mộc nhĩ ngâm nở thái sợi nhuyễn',
                    '1/2 củ đậu (củ sắn) vắt bớt nước',
                    '1 củ cà rốt bào sợi ngắn',
                    '50g miến dong ngâm mềm cắt khúc 2cm',
                    '1 bìa đậu phụ tươi bóp nát tạo độ kết dính',
                    'Gia vị: hạt tiêu xay, hạt nêm nấm, dầu ăn để chiên',
                ], JSON_UNESCAPED_UNICODE),
                'steps_json' => json_encode([
                    [
                        'step' => 1,
                        'text' => 'Trộn đều tất cả nguyên liệu nhân gồm nấm, mộc nhĩ, củ đậu, cà rốt, miến và đậu phụ trong một tô lớn cùng 1 muỗng hạt nêm chay và 1/2 muỗng tiêu xay.',
                        'image' => '',
                    ],
                    [
                        'step' => 2,
                        'text' => 'Trải bánh đa nem ra mặt phẳng sạch, thoa nhẹ chút nước giấm pha loãng lên mép bánh để bánh khi rán được giòn lâu.',
                        'image' => '',
                    ],
                    [
                        'step' => 3,
                        'text' => 'Múc lượng nhân vừa phải đặt vào đầu bánh, gập hai mép bên hông lại rồi cuộn tròn chặt tay vừa phải.',
                        'image' => '',
                    ],
                    [
                        'step' => 4,
                        'text' => 'Đun nóng dầu ăn ngập nửa chảo, hạ lửa vừa và thả nem vào rán. Rán 2 lần lửa: Lần 1 rán sơ chín nhân, lần 2 trước khi ăn rán nhanh lửa lớn cho vỏ ngoài vàng giòn rụm.',
                        'image' => '',
                    ],
                    [
                        'step' => 5,
                        'text' => 'Gắp nem ra đĩa có lót giấy thấm dầu. Cắt đôi nem, ăn kèm rau sống, bún và chén nước mắm chay chua ngọt tỏi ớt.',
                        'image' => 'https://images.unsplash.com/photo-1544025162-d76694265947?w=600&auto=format&fit=crop&q=80',
                    ],
                ], JSON_UNESCAPED_UNICODE),
            ],
            [
                'topic_id' => $tChay,
                'author_id' => $u4,
                'title' => 'Cà Tím Nướng Mỡ Hành Chay Nước Tương Tỏi Ớt',
                'story' => 'Món ăn dân dã mà hấp dẫn lạ kỳ. Cà tím nướng than thơm lừng mùi khói, thịt cà mềm ngọt mọng nước, chan ngập lớp dầu boa-rô béo ngậy rắc đậu phộng rang giòn rụm, chấm đẫm nước tương tỏi ớt cay tê lưỡi.',
                'servings' => 3,
                'cook_time' => '20 phút',
                'ingredients_json' => json_encode([
                    '3 quả cà tím thon dài vỏ bóng bẩy',
                    '2 cây hành boa-rô (hoặc hành lá nếu ăn chay linh hoạt)',
                    '3 muỗng canh dầu ăn',
                    '50g đậu phộng (lạc) rang giã dập',
                    'Pha nước tương: 3 muỗng nước tương, 1 muỗng đường, 1 muỗng nước cốt chanh, tỏi ớt băm nhuyễn',
                ], JSON_UNESCAPED_UNICODE),
                'steps_json' => json_encode([
                    [
                        'step' => 1,
                        'text' => 'Cà tím rửa sạch, dùng nĩa châm vài lỗ nhỏ quanh thân cà để khi nướng không bị nổ hơi.',
                        'image' => '',
                    ],
                    [
                        'step' => 2,
                        'text' => 'Nướng cà trên bếp than hoặc nồi chiên không dầu ở nhiệt độ 200 độ C trong 15 phút cho đến khi vỏ ngoài cháy sém nhăn nheo, ruột mềm nhũn.',
                        'image' => '',
                    ],
                    [
                        'step' => 3,
                        'text' => 'Cà chín lấy ra lột bỏ lớp vỏ cháy xém bên ngoài, giữ lại phần ruột trắng mềm đặt ngay ngắn ra đĩa.',
                        'image' => '',
                    ],
                    [
                        'step' => 4,
                        'text' => 'Làm mỡ hành chay: Đun sôi dầu ăn rồi trút nhanh vào bát hành boa-rô thái nhỏ, nêm chút muối tạo vị đậm đà.',
                        'image' => '',
                    ],
                    [
                        'step' => 5,
                        'text' => 'Dùng nĩa dằm nhẹ thân cà tím, chan đều mỡ hành lên mặt, rắc đậu phộng rang và rưới nước tương tỏi ớt thơm lừng.',
                        'image' => 'https://images.unsplash.com/photo-1540420773420-3366772f4999?w=600&auto=format&fit=crop&q=80',
                    ],
                ], JSON_UNESCAPED_UNICODE),
            ],

            // ================= DANH MỤC 4: BỮA SÁNG NHANH GỌN =================
            [
                'topic_id' => $tSang,
                'author_id' => $u1,
                'title' => 'Bánh Mì Chảo Trứng Ốp La Xúc Xích Pate Nhà Làm',
                'story' => 'Bữa sáng quốc dân cho những ngày cuối tuần lười biếng. Chiếc chảo gang xèo xèo nóng hổi với trứng lòng đào béo ngậy, miếng pate gan thơm nức mũi, xúc xích giòn rụm và nước sốt sánh mịn đậm đà quẹt cùng ổ bánh mì giòn tan.',
                'servings' => 2,
                'cook_time' => '15 phút',
                'ingredients_json' => json_encode([
                    '2 ổ bánh mì truyền thống giòn rụm',
                    '4 quả trứng gà ta',
                    '2 cây xúc xích Đức khía hoa',
                    '100g pate gan heo thơm béo',
                    '2 quả cà chua chín mọng băm nhuyễn làm sốt',
                    '1/2 củ hành tây thái mỏng',
                    'Bơ nhạt thực vật, tương ớt, xì dầu, ngò rí và tiêu đen',
                ], JSON_UNESCAPED_UNICODE),
                'steps_json' => json_encode([
                    [
                        'step' => 1,
                        'text' => 'Làm sốt cà chua: Phi thơm tỏi với chút bơ, cho cà chua băm vào xào nhuyễn cùng 1 muỗng xì dầu, 1/2 muỗng đường, 1 muỗng tương ớt và 50ml nước. Đun sệt lại.',
                        'image' => '',
                    ],
                    [
                        'step' => 2,
                        'text' => 'Đặt chảo gang nhỏ lên bếp, cho 1 muỗng bơ nhạt vào đun chảy thơm lừng.',
                        'image' => '',
                    ],
                    [
                        'step' => 3,
                        'text' => 'Cho xúc xích vào chiên xém mặt, gạt sang góc chảo. Đập 2 quả trứng gà vào chảo ốp la giữ lòng đào.',
                        'image' => '',
                    ],
                    [
                        'step' => 4,
                        'text' => 'Đặt lát pate gan vào chảo, múc 3 muỗng nước sốt cà chua rưới xung quanh lòng chảo đang sôi xèo xèo.',
                        'image' => '',
                    ],
                    [
                        'step' => 5,
                        'text' => 'Rắc hành tây thái mỏng, cọng ngò rí và tiêu xay. Bê nguyên chảo gang nóng hổi ra bàn ăn cùng bánh mì giòn rụm chấm đẫm sốt.',
                        'image' => 'https://images.unsplash.com/photo-1533089860892-a7c6f0a88666?w=600&auto=format&fit=crop&q=80',
                    ],
                ], JSON_UNESCAPED_UNICODE),
            ],
            [
                'topic_id' => $tSang,
                'author_id' => $u2,
                'title' => 'Miến Gà Nấu Nấm Nhanh Gọn Nước Dùng Trong Ngọt',
                'story' => 'Một tô miến gà buổi sáng ấm bụng với nước dùng trong veo, ngọt lịm xương gà ninh cùng nấm hương thơm lừng, thịt gà ta xé dai mềm chấm muối tiêu chanh ớt chua cay kích thích vị giác đầu ngày.',
                'servings' => 3,
                'cook_time' => '20 phút',
                'ingredients_json' => json_encode([
                    '200g miến dong sợi nhỏ dai ngon',
                    '400g thịt gà ta luộc sẵn (xé phay thịt, giữ lại nước luộc gà)',
                    '10 cái nấm hương khô ngâm nở',
                    '1 củ hành tây nhỏ thái lát mỏng',
                    'Hành lá, rau răm thái nhuyễn, ớt sừng',
                    'Gia vị: hạt nêm gà, nước mắm ngon, tiêu xay',
                ], JSON_UNESCAPED_UNICODE),
                'steps_json' => json_encode([
                    [
                        'step' => 1,
                        'text' => 'Miến dong ngâm nước ấm 5 phút cho mềm, cắt ngắn bớt rồi chần qua nước sôi 1 phút, vớt ra rổ xóc ráo nước.',
                        'image' => '',
                    ],
                    [
                        'step' => 2,
                        'text' => 'Nấm hương ngâm nở, rửa sạch vắt ráo, thái đôi. Phi thơm chút đầu hành xào nấm hương với 1/2 muỗng hạt nêm.',
                        'image' => '',
                    ],
                    [
                        'step' => 3,
                        'text' => 'Đun sôi nồi nước luộc gà (khoảng 1 lít), trút nấm hương vào nấu 5 phút cho nước dùng ngọt thơm mùi nấm. Nêm nếm nước mắm và hạt nêm vừa miệng.',
                        'image' => '',
                    ],
                    [
                        'step' => 4,
                        'text' => 'Chia miến ra các tô, xếp thịt gà xé phay, hành tây thái mỏng, hành lá và rau răm lên trên.',
                        'image' => '',
                    ],
                    [
                        'step' => 5,
                        'text' => 'Chan nước dùng gà nấm đang sôi sùng sục vào tô ngập miến. Rắc tiêu đen thơm phức và dùng ngay khi còn bốc khói.',
                        'image' => 'https://images.unsplash.com/photo-1569718212165-3a8278d5f624?w=600&auto=format&fit=crop&q=80',
                    ],
                ], JSON_UNESCAPED_UNICODE),
            ],
            [
                'topic_id' => $tSang,
                'author_id' => $u1,
                'title' => 'Sandwich Bơ Trứng Lòng Đào Bữa Sáng Tràn Năng Lượng',
                'story' => 'Bữa sáng kiểu Âu tiện lợi chỉ tốn đúng 10 phút chuẩn bị. Bánh mì sandwich nướng giòn tan bơ tỏi, kẹp lớp bơ tươi béo ngậy và quả trứng luộc lòng đào sốt béo ngậy rắc mè đen dinh dưỡng.',
                'servings' => 1,
                'cook_time' => '10 phút',
                'ingredients_json' => json_encode([
                    '2 lát bánh mì sandwich nguyên cám hoặc ngũ cốc',
                    '1/2 quả bơ sáp chín nghiền mịn',
                    '1 quả trứng gà luộc 6 phút lòng đào dẻo quánh',
                    '1 muỗng cà phê dầu ô liu, muối hồng, ớt bột paprika',
                    'Vài lá xà lách tươi và hạt mè đen rang',
                ], JSON_UNESCAPED_UNICODE),
                'steps_json' => json_encode([
                    [
                        'step' => 1,
                        'text' => 'Luộc trứng gà trong nước sôi đúng 6 phút, vớt ra ngâm ngay vào bát nước đá lạnh 5 phút rồi bóc vỏ nhẹ nhàng.',
                        'image' => '',
                    ],
                    [
                        'step' => 2,
                        'text' => 'Nướng 2 lát bánh mì bằng máy nướng hoặc áp chảo khô cho hai mặt vàng giòn.',
                        'image' => '',
                    ],
                    [
                        'step' => 3,
                        'text' => 'Bơ sáp dằm nhuyễn với chút muối hồng và nước cốt chanh. Phết đều lớp bơ lên lát bánh mì nướng.',
                        'image' => '',
                    ],
                    [
                        'step' => 4,
                        'text' => 'Cắt đôi quả trứng lòng đào đặt lên lớp bơ, rắc nhẹ ớt bột paprika, tiêu xay và mè đen lên trên.',
                        'image' => 'https://images.unsplash.com/photo-1525351484163-7529414344d8?w=600&auto=format&fit=crop&q=80',
                    ],
                ], JSON_UNESCAPED_UNICODE),
            ],

            // ================= DANH MỤC 5: MÓN NHẬU & TIỆC CUỐI TUẦN =================
            [
                'topic_id' => $tTiec,
                'author_id' => $u5,
                'title' => 'Gà Nướng Muối Ớt Da Giòn Thịt Ngọt Đậm Vị',
                'story' => 'Món nhậu khoái khẩu đỉnh cao cho các buổi họp mặt gia đình cuối tuần. Con gà nướng vàng ruộm óng ánh, lớp da giòn sần sật mặn mặn cay cay, xé từng thớ thịt ngọt lịm chấm muối ớt chanh hạt tiêu lá chanh thì uống bia mát lạnh không biết say.',
                'servings' => 5,
                'cook_time' => '50 phút',
                'ingredients_json' => json_encode([
                    '1 con gà ta thả vườn khoảng 1.4 - 1.6kg (mổ phanh bụng)',
                    '2 muỗng canh muối hạt giã nhuyễn',
                    '5 quả ớt hiểm đỏ cay xé lưỡi băm nhỏ',
                    '1 muỗng canh mật ong rừng quét da gà',
                    '1 củ tỏi, 2 củ hành tím giã vắt lấy nước cốt',
                    '1 muỗng canh dầu hào, 1 muỗng cà phê bột ngọt',
                    'Lá chanh non thái sợi chỉ, muối tiêu chanh ăn kèm',
                ], JSON_UNESCAPED_UNICODE),
                'steps_json' => json_encode([
                    [
                        'step' => 1,
                        'text' => 'Gà làm sạch, dùng dao khía nhẹ mặt trong đùi và ức để ngấm gia vị. Dùng muối hạt chà xát sạch rồi rửa sạch thấm khô ráo.',
                        'image' => '',
                    ],
                    [
                        'step' => 2,
                        'text' => 'Làm sốt ướp: Trộn đều nước cốt hành tỏi, muối giã nhuyễn, ớt hiểm, dầu hào và tiêu. Xoa bóp đều toàn bộ mặt trong và ngoài thân gà trong 30 phút.',
                        'image' => '',
                    ],
                    [
                        'step' => 3,
                        'text' => 'Pha hỗn hợp quét da gà: 1 muỗng mật ong pha với 1 muỗng nước cốt chanh và chút dầu ăn để da gà nướng lên màu cánh gián giòn rụm.',
                        'image' => '',
                    ],
                    [
                        'step' => 4,
                        'text' => 'Nướng gà bằng lò nướng hoặc nồi chiên không dầu: Lần 1 nướng mặt trong ở 175 độ C trong 25 phút. Lật mặt da, quét hỗn hợp mật ong nướng tiếp ở 190 độ C trong 15-20 phút cho da giòn nổ rôm rốp.',
                        'image' => '',
                    ],
                    [
                        'step' => 5,
                        'text' => 'Chặt gà hoặc đeo găng tay xé phay từng miếng lớn. Rắc lá chanh thái chỉ lên trên và thưởng thức cùng chén muối tiêu chanh ớt đỏ au.',
                        'image' => 'https://images.unsplash.com/photo-1555939594-58d7cb561ad1?w=600&auto=format&fit=crop&q=80',
                    ],
                ], JSON_UNESCAPED_UNICODE),
            ],
            [
                'topic_id' => $tTiec,
                'author_id' => $u5,
                'title' => 'Mực Hấp Gừng Sả Giòn Sần Sật Chấm Muối Ớt Xanh',
                'story' => 'Mực tươi vừa câu về làm sạch hấp ngay với gừng non và sả cây là giữ được vị giòn ngọt nguyên bản nhất của biển cả. Chấm miếng mực đẫm nước sốt muối ớt xanh thơm ngát cay nồng thì chỉ có xuýt xoa.',
                'servings' => 4,
                'cook_time' => '15 phút',
                'ingredients_json' => json_encode([
                    '600g mực ống tươi hoặc mực lá dày mình',
                    '5 nhánh sả cây đập dập cắt khúc',
                    '1 củ gừng non thái chỉ',
                    '2 quả ớt sừng thái sợi',
                    '1 nắm hành lá cắt khúc 4cm',
                    'Pha sốt chấm: 3 quả ớt xiêm xanh, sữa đặc, nước cốt chanh, muối hạt và lá chanh non xay nhuyễn mịn',
                ], JSON_UNESCAPED_UNICODE),
                'steps_json' => json_encode([
                    [
                        'step' => 1,
                        'text' => 'Mực rút mai, làm sạch túi mực và màng ngoài, rửa qua với chút rượu trắng và gừng đập dập để khử tanh, khía nhẹ vảy rồng trên thân mực.',
                        'image' => '',
                    ],
                    [
                        'step' => 2,
                        'text' => 'Rải một lớp sả đập dập và gừng thái chỉ dưới đáy xửng hấp.',
                        'image' => '',
                    ],
                    [
                        'step' => 3,
                        'text' => 'Xếp mực lên trên lớp sả gừng, rắc thêm ớt sừng và hành lá lên thân mực.',
                        'image' => '',
                    ],
                    [
                        'step' => 4,
                        'text' => 'Đun nước xửng thật sôi bốc khói rồi mới đặt đĩa mực vào hấp đúng 7-8 phút với lửa lớn. Mực vừa chín tới giòn ngọt, không hấp quá lâu sẽ bị dai teo thịt.',
                        'image' => '',
                    ],
                    [
                        'step' => 5,
                        'text' => 'Bê đĩa mực hấp nóng hổi ra bàn, chấm kèm chén sốt muối ớt xanh chua cay sánh mịn đặc sản.',
                        'image' => 'https://images.unsplash.com/photo-1534422298391-e4f8c172dddb?w=600&auto=format&fit=crop&q=80',
                    ],
                ], JSON_UNESCAPED_UNICODE),
            ],
            [
                'topic_id' => $tTiec,
                'author_id' => $u5,
                'title' => 'Bò Bơ Tỏi Nướng Giấy Bạc Thơm Nức Mũi',
                'story' => 'Thịt bò tơ mềm ngọt ướp sốt bơ tỏi đậm đà, gói trong giấy bạc nướng xèo xèo giữ trọn nước thịt ngọt lịm. Mở gói giấy bạc ra, khói bốc nghi ngút cùng mùi bơ tỏi thơm lừng khiến ai cũng phải nuốt nước miếng.',
                'servings' => 4,
                'cook_time' => '25 phút',
                'ingredients_json' => json_encode([
                    '500g bắp bò hoa hoặc thăn bò mềm',
                    '50g bơ lạt hảo hạng',
                    '2 củ tỏi ta băm nhuyễn',
                    '1 củ hành tây thái múi cau',
                    '100g nấm kim châm hoặc nấm đùi gà',
                    '2 muỗng canh dầu hào, 1 muỗng mật ong, 1 muỗng tiêu đen xay',
                    'Giấy bạc nướng thực phẩm chuyên dụng',
                ], JSON_UNESCAPED_UNICODE),
                'steps_json' => json_encode([
                    [
                        'step' => 1,
                        'text' => 'Bò thái miếng vuông dày 1cm. Ướp với dầu hào, tỏi băm, mật ong, tiêu xay và 1 muỗng dầu ăn trong 20 phút.',
                        'image' => '',
                    ],
                    [
                        'step' => 2,
                        'text' => 'Trải 2 lớp giấy bạc lên khay nướng. Lót nấm kim châm và hành tây thái múi cau ở dưới đáy.',
                        'image' => '',
                    ],
                    [
                        'step' => 3,
                        'text' => 'Xếp thịt bò đã ngấm đều gia vị lên trên lớp nấm. Cắt các khối bơ nhỏ rải đều khắp bề mặt thịt bò.',
                        'image' => '',
                    ],
                    [
                        'step' => 4,
                        'text' => 'Gấp kín mép giấy bạc lại tạo thành một túi phồng kín khí để hơi nước và gia vị không thoát ra ngoài.',
                        'image' => '',
                    ],
                    [
                        'step' => 5,
                        'text' => 'Nướng trên than hoa hoặc lò nướng ở 200 độ C trong 15 phút. Rạch túi giấy bạc, rắc tiêu và ăn nóng kèm bánh mì nướng bơ tỏi.',
                        'image' => 'https://images.unsplash.com/photo-1544025162-d76694265947?w=600&auto=format&fit=crop&q=80',
                    ],
                ], JSON_UNESCAPED_UNICODE),
            ],
            [
                'topic_id' => $tTiec,
                'author_id' => $u2,
                'title' => 'Lẩu Nấm Bò Mỹ Chua Cay Đậm Đà Tụ Họp Bạn Bè',
                'story' => 'Nồi lẩu bốc khói nghi ngút là tâm điểm của mọi cuộc vui cuối tuần. Nước dùng chua cay đậm đà ninh từ xương ống và cà chua thơm lừng, nhúng từng lát ba chỉ bò Mỹ cuộn nấm kim châm béo ngậy ngọt lịm.',
                'servings' => 6,
                'cook_time' => '45 phút',
                'ingredients_json' => json_encode([
                    '600g ba chỉ bò Mỹ thái mỏng cuộn tròn',
                    '500g các loại nấm tươi (nấm kim châm, nấm đùi gà, nấm linh chi nâu, nấm bào ngư)',
                    '1kg xương ống heo hầm lấy 2.5 lít nước dùng ngọt thanh',
                    '3 quả cà chua, 1/4 quả dứa, 3 nhánh sả, 1 củ riềng nhỏ',
                    '2 muỗng canh gia vị lẩu Thái chua cay',
                    'Rau ăn lẩu: cải cúc (tần ô), rau muống non, hoa chuối bào',
                    'Mì tôm hoặc bún tươi ăn kèm',
                ], JSON_UNESCAPED_UNICODE),
                'steps_json' => json_encode([
                    [
                        'step' => 1,
                        'text' => 'Hầm xương ống heo trong 1 giờ để lấy nước dùng trong ngọt, thường xuyên hớt bọt bẩn.',
                        'image' => '',
                    ],
                    [
                        'step' => 2,
                        'text' => 'Phi thơm sả đập dập, riềng và tỏi. Cho cà chua và dứa vào xào thơm ra màu đỏ đẹp rồi trút vào nồi nước dùng xương.',
                        'image' => '',
                    ],
                    [
                        'step' => 3,
                        'text' => 'Nêm gia vị lẩu Thái, nước mắm, đường và nước cốt tắc/chanh sao cho nước lẩu có vị chua thanh cay nồng hài hòa.',
                        'image' => '',
                    ],
                    [
                        'step' => 4,
                        'text' => 'Các loại nấm cắt gốc ngâm nước muối loãng 5 phút, rửa sạch để ráo bày ra đĩa lớn. Bò cuộn xếp tròn quanh đĩa đẹp mắt.',
                        'image' => '',
                    ],
                    [
                        'step' => 5,
                        'text' => 'Đặt nồi lẩu lên bếp từ giữa bàn, khi nước sôi sùng sục thì thả nấm và nhúng từng lát bò Mỹ chấm xì dầu tỏi ớt cay nồng.',
                        'image' => 'https://images.unsplash.com/photo-1547592180-85f173990554?w=600&auto=format&fit=crop&q=80',
                    ],
                ], JSON_UNESCAPED_UNICODE),
            ],

            // ================= DANH MỤC 6: TRÁNG MIỆNG & ĂN VẶT =================
            [
                'topic_id' => $tTrangMieng,
                'author_id' => $u2,
                'title' => 'Chè Khúc Bạch Hạnh Nhân Thanh Mát Trắng Ngần',
                'story' => 'Món chè thanh tao với từng viên khúc bạch trắng ngần mềm mịn, béo ngậy vị whipping cream và sữa tươi, hòa cùng nước đường phèn hoa nhài ngọt mát và hạnh nhân lát rang vàng giòn rụm.',
                'servings' => 4,
                'cook_time' => '30 phút',
                'ingredients_json' => json_encode([
                    '250ml whipping cream (kem tươi béo ngậy)',
                    '250ml sữa tươi không đường',
                    '20g bột gelatin (ngâm nở với 60ml nước)',
                    '80g đường cát trắng',
                    '100g nhãn tươi bóc vỏ bỏ hạt (hoặc vải thiều ngâm)',
                    '50g hạnh nhân lát rang vàng giòn',
                    'Nước đường phèn hoa nhài thơm ngát',
                ], JSON_UNESCAPED_UNICODE),
                'steps_json' => json_encode([
                    [
                        'step' => 1,
                        'text' => 'Đun ấm sữa tươi, whipping cream và đường trên lửa nhỏ (không đun sôi bùng). Cho gelatin đã ngâm nở vào khuấy tan hoàn toàn.',
                        'image' => '',
                    ],
                    [
                        'step' => 2,
                        'text' => 'Đổ hỗn hợp qua rây vào khuôn vuông, để nguội rồi cho vào ngăn mát tủ lạnh ít nhất 4 giờ cho đông đặc mịn màng.',
                        'image' => '',
                    ],
                    [
                        'step' => 3,
                        'text' => 'Nấu nước đường phèn: Đun 600ml nước với 120g đường phèn cho tan trong, thả vài bông hoa nhài tươi vào cho thơm ngát rồi để thật nguội.',
                        'image' => '',
                    ],
                    [
                        'step' => 4,
                        'text' => 'Dùng dao lượn sóng cắt khúc bạch thành các viên vuông quân cờ xinh xắn.',
                        'image' => '',
                    ],
                    [
                        'step' => 5,
                        'text' => 'Múc khúc bạch, nhãn tươi và đá viên vào bát, chan nước đường phèn hoa nhài mát lạnh, rắc hạnh nhân lát rang vàng giòn lên trên mặt.',
                        'image' => 'https://images.unsplash.com/photo-1551024709-8f23befc6f87?w=600&auto=format&fit=crop&q=80',
                    ],
                ], JSON_UNESCAPED_UNICODE),
            ],
            [
                'topic_id' => $tTrangMieng,
                'author_id' => $u1,
                'title' => 'Tàu Hũ Nước Đường Gừng Nóng Mềm Mịn Tan Trong Miệng',
                'story' => 'Chiều mưa lành lạnh được bưng bát tàu hũ nóng hổi mềm mịn như nhung, chan nước đường thốt nốt thơm lừng vị gừng cay the the ấm áp cả cỗ họng. Món ăn vặt tuổi thơ mộc mạc mà lắng đọng.',
                'servings' => 4,
                'cook_time' => '35 phút',
                'ingredients_json' => json_encode([
                    '200g đậu nành hạt ngâm nở 6-8 tiếng',
                    '1.2 lít nước lọc xay đậu',
                    '2g đường nho Pháp (tạo đông an toàn tự nhiên)',
                    '150g đường thốt nốt An Giang màu nâu thơm',
                    '1 nhánh gừng già thái lát mỏng hoặc giã dập',
                    'Lá dứa thơm (lá nếp)',
                ], JSON_UNESCAPED_UNICODE),
                'steps_json' => json_encode([
                    [
                        'step' => 1,
                        'text' => 'Xay nhuyễn đậu nành với nước lọc, lọc qua túi vải vắt kiệt lấy nước sữa đậu nành thật mịn không còn bã.',
                        'image' => '',
                    ],
                    [
                        'step' => 2,
                        'text' => 'Đun sữa đậu nành cùng bó lá dứa trên lửa nhỏ vừa, khuấy liên tục để không khê đáy nồi. Khi sôi lăn tăn 10 phút thì tắt bếp.',
                        'image' => '',
                    ],
                    [
                        'step' => 3,
                        'text' => 'Hòa tan đường nho với 1 muỗng nước đun sôi để nguội tráng đều quanh đáy và thành nồi cơm điện hoặc nồi ủ.',
                        'image' => '',
                    ],
                    [
                        'step' => 4,
                        'text' => 'Đổ dứt khoát sữa đậu nành đang nóng (khoảng 85-90 độ C) vào nồi đường nho. Hớt nhanh bọt trên mặt, đậy nắp ủ yên tĩnh trong 30 phút cho tàu hũ đông mịn.',
                        'image' => '',
                    ],
                    [
                        'step' => 5,
                        'text' => 'Nấu nước đường: Nấu đường thốt nốt với 200ml nước và gừng lát cho sôi sánh vàng. Dùng muỗng phẳng hớt từng lát mỏng tàu hũ vào chén, chan nước đường gừng nóng hổi thơm phức.',
                        'image' => 'https://images.unsplash.com/photo-1551024709-8f23befc6f87?w=600&auto=format&fit=crop&q=80',
                    ],
                ], JSON_UNESCAPED_UNICODE),
            ],
            [
                'topic_id' => $tTrangMieng,
                'author_id' => $u2,
                'title' => 'Bánh Chuối Nướng Nồi Chiên Không Dầu Thơm Bơ Nước Cốt Dừa',
                'story' => 'Tận dụng những quả chuối xiêm chín muồi thơm nồng để làm món bánh chuối nướng mềm ẩm, thơm lừng mùi bơ và nước cốt dừa béo ngậy. Bánh nướng bằng nồi chiên không dầu tiện lợi, vỏ ngoài se vàng cánh gián, cắn miếng nào tan miếng đó.',
                'servings' => 6,
                'cook_time' => '45 phút',
                'ingredients_json' => json_encode([
                    '6 quả chuối sứ (chuối xiêm) chín đốm trứng cuốc',
                    '100g bột mì đa dụng',
                    '150ml nước cốt dừa đóng lon béo ngậy',
                    '40g bơ lạt đun chảy',
                    '1 quả trứng gà',
                    '50g đường nâu, 1 ống vani thơm, chút muối',
                ], JSON_UNESCAPED_UNICODE),
                'steps_json' => json_encode([
                    [
                        'step' => 1,
                        'text' => 'Lột vỏ 4 quả chuối dùng nĩa dằm nhuyễn mịn. 2 quả còn lại thái lát mỏng dọc thân để xếp mặt bánh trang trí.',
                        'image' => '',
                    ],
                    [
                        'step' => 2,
                        'text' => 'Trộn đều chuối dằm với đường, bơ đun chảy, nước cốt dừa, trứng gà và vani cho hòa quyện.',
                        'image' => '',
                    ],
                    [
                        'step' => 3,
                        'text' => 'Rây bột mì vào âu chuối, trộn nhẹ tay theo kiểu fold đến khi hỗn hợp bột dẻo mịn đồng nhất.',
                        'image' => '',
                    ],
                    [
                        'step' => 4,
                        'text' => 'Lót giấy nến vào khuôn bánh, đổ bột vào dàn đều. Xếp các lát chuối thái mỏng lên mặt bánh cho đẹp mắt.',
                        'image' => '',
                    ],
                    [
                        'step' => 5,
                        'text' => 'Nướng bằng nồi chiên không dầu ở 160 độ C trong 30 phút, sau đó tăng lên 175 độ C trong 5 phút cho mặt bánh xém vàng thơm lừng. Để nguội cắt miếng tam giác thưởng thức.',
                        'image' => 'https://images.unsplash.com/photo-1551024709-8f23befc6f87?w=600&auto=format&fit=crop&q=80',
                    ],
                ], JSON_UNESCAPED_UNICODE),
            ],
            [
                'topic_id' => $tTrangMieng,
                'author_id' => $u2,
                'title' => 'Bánh Bột Lọc Huế Nhân Tôm Thịt Trong Suốt Dai Giòn',
                'story' => 'Từng chiếc bánh bột lọc nhỏ nhắn trong suốt nhìn thấu con tôm đỏ au và miếng thịt ba chỉ kho mặn ngọt đậm đà bên trong. Bánh chấm ngập trong chén nước mắm ớt cay xè chuẩn phong vị cố đô Huế.',
                'servings' => 4,
                'cook_time' => '45 phút',
                'ingredients_json' => json_encode([
                    '300g tinh bột năng hảo hạng',
                    '200g tôm sông nhỏ cắt đầu đuôi',
                    '150g thịt ba chỉ thái con chì nhỏ',
                    'Dầu màu điều tạo sắc đỏ cam hấp dẫn',
                    'Nước mắm cốt, đường, tiêu cay, hành tỏi băm',
                    'Nước sôi nóng già 100 độ C để nhồi bột',
                    'Ớt chỉ thiên xanh đỏ giã nước mắm ăn kèm',
                ], JSON_UNESCAPED_UNICODE),
                'steps_json' => json_encode([
                    [
                        'step' => 1,
                        'text' => 'Xào nhân: Phi thơm hành tỏi với dầu điều, cho thịt ba chỉ và tôm vào xào săn với 2 muỗng nước mắm, 1 muỗng đường và tiêu cho rim keo đậm đà.',
                        'image' => '',
                    ],
                    [
                        'step' => 2,
                        'text' => 'Nhồi bột: Cho bột năng vào âu, đổ từ từ nước sôi sùng sục vào dùng muôi khuấy nhanh rồi dùng tay nhồi kỹ thành khối bột dẻo mịn không dính tay.',
                        'image' => '',
                    ],
                    [
                        'step' => 3,
                        'text' => 'Nặn bánh: Ngắt viên bột nhỏ cán mỏng, cho 1 con tôm và 1 miếng thịt vào giữa, gập đôi mép bánh lại rồi miết chặt viền hình bán nguyệt.',
                        'image' => '',
                    ],
                    [
                        'step' => 4,
                        'text' => 'Đun nồi nước sôi bùng, thả bánh vào luộc với lửa vừa. Khi bánh nổi lên mặt nước và vỏ bột chuyển sang trong suốt thì vớt ra ngâm ngay vào âu nước lạnh 2 phút cho bánh dai giòn.',
                        'image' => '',
                    ],
                    [
                        'step' => 5,
                        'text' => 'Vớt bánh ra đĩa, trộn đều với chút mỡ hành để các chiếc bánh không dính nhau. Chấm cùng nước mắm nguyên chất pha ớt cay nồng.',
                        'image' => 'https://images.unsplash.com/photo-1544025162-d76694265947?w=600&auto=format&fit=crop&q=80',
                    ],
                ], JSON_UNESCAPED_UNICODE),
            ],
            [
                'topic_id' => $tClean,
                'author_id' => $u3,
                'title' => 'Cháo Yến Mạch Tôm Nấm Rơm Ấm Bụng Bữa Sáng',
                'story' => 'Một tô cháo yến mạch sánh mịn nấu nhanh trong 10 phút, cung cấp dồi dào chất xơ beta-glucan tốt cho tim mạch và tiêu hóa. Tôm tươi ngọt giòn cùng nấm rơm mọng nước hòa quyện trong từng thìa cháo thơm nức mùi hành hoa.',
                'servings' => 2,
                'cook_time' => '15 phút',
                'ingredients_json' => json_encode([
                    '80g yến mạch cán dẹt (rolled oats)',
                    '150g tôm sú tươi bóc nõn rút chỉ đen',
                    '100g nấm rơm búp tươi chẻ đôi',
                    '500ml nước luộc gà hoặc nước lọc',
                    'Hành tím phi, hành lá, ngò rí, tiêu xay',
                    'Gia vị: hạt nêm nấm, nước mắm, dầu ô liu',
                ], JSON_UNESCAPED_UNICODE),
                'steps_json' => json_encode([
                    [
                        'step' => 1,
                        'text' => 'Tôm bóc nõn băm sơ, ướp chút hạt nêm và đầu hành lá. Nấm rơm ngâm nước muối loãng 5 phút, rửa sạch để ráo.',
                        'image' => '',
                    ],
                    [
                        'step' => 2,
                        'text' => 'Phi thơm chút dầu ô liu xào nhanh tôm và nấm rơm cho săn thơm trong 2 phút rồi trút ra bát riêng.',
                        'image' => '',
                    ],
                    [
                        'step' => 3,
                        'text' => 'Đun sôi nước dùng, cho yến mạch vào khuấy đều tay trên lửa nhỏ khoảng 5-7 phút cho yến mạch nở bung sánh mịn như cháo hoa.',
                        'image' => '',
                    ],
                    [
                        'step' => 4,
                        'text' => 'Trút toàn bộ tôm và nấm đã xào vào nồi cháo, nêm thêm chút nước mắm ngon cho vừa khẩu vị, nấu thêm 2 phút là hoàn thành.',
                        'image' => '',
                    ],
                    [
                        'step' => 5,
                        'text' => 'Múc cháo ra tô, rắc hành hoa, ngò rí và tiêu xay thơm phức. Ăn nóng buổi sáng nhẹ bụng mà tràn đầy năng lượng.',
                        'image' => 'https://images.unsplash.com/photo-1547592180-85f173990554?w=600&auto=format&fit=crop&q=80',
                    ],
                ], JSON_UNESCAPED_UNICODE),
            ],
            [
                'topic_id' => $tSang,
                'author_id' => $u1,
                'title' => 'Bánh Cuốn Tráng Chảo Chống Dính Thần Tốc Tại Nhà',
                'story' => 'Không cần nồi hấp chuyên dụng, chỉ với một chiếc chảo chống dính quen thuộc trong bếp, bạn hoàn toàn có thể tráng được những chiếc bánh cuốn mỏng dính, dai mềm trắng tinh tươm. Nhân thịt mộc nhĩ giòn sần sật cuộn tròn chấm nước mắm cà cuống thơm lừng.',
                'servings' => 3,
                'cook_time' => '30 phút',
                'ingredients_json' => json_encode([
                    '200g bột gạo tẻ lọc',
                    '100g bột năng hảo hạng',
                    '700ml nước lọc nguội (pha bột nghỉ 30 phút)',
                    '200g thịt nạc heo xay nhuyễn',
                    '4 tai mộc nhĩ băm nhỏ',
                    'Hành phi vàng giòn rụm',
                    'Chả lụa (giò lụa) thái lát, giá đỗ chần, rau thơm ăn kèm',
                    'Nước mắm chua ngọt ấm nóng pha tỏi ớt',
                ], JSON_UNESCAPED_UNICODE),
                'steps_json' => json_encode([
                    [
                        'step' => 1,
                        'text' => 'Khuấy tan bột gạo, bột năng, 700ml nước và 1/2 muỗng cà phê muối. Để bột nghỉ 30 phút cho lắng trong.',
                        'image' => '',
                    ],
                    [
                        'step' => 2,
                        'text' => 'Xào nhân: Phi thơm hành khô xào thịt xay và mộc nhĩ cho săn ráo nước, nêm hạt nêm và hạt tiêu đậm đà.',
                        'image' => '',
                    ],
                    [
                        'step' => 3,
                        'text' => 'Làm nóng chảo chống dính, quét lớp dầu thật mỏng. Múc 1 muôi bột tráng đều quanh chảo, đậy nắp vung kín 30 giây là bánh chín trong suốt.',
                        'image' => '',
                    ],
                    [
                        'step' => 4,
                        'text' => 'Úp chảo lên đĩa phẳng sạch đã thoa dầu. Cho 1 muỗng nhân thịt vào giữa cuộn tròn bánh lại.',
                        'image' => '',
                    ],
                    [
                        'step' => 5,
                        'text' => 'Cắt bánh cuốn vừa ăn, rắc hành phi giòn tan lên trên, ăn kèm chả lụa, giá chần và chén nước mắm chua ngọt ấm áp.',
                        'image' => 'https://images.unsplash.com/photo-1544025162-d76694265947?w=600&auto=format&fit=crop&q=80',
                    ],
                ], JSON_UNESCAPED_UNICODE),
            ],
            [
                'topic_id' => $tTiec,
                'author_id' => $u5,
                'title' => 'Ốc Hương Rang Muối Ớt Kẹo Vị Cay Nồng Hấp Dẫn',
                'story' => 'Ốc hương rang muối tuyết trắng muốt bao quanh con ốc giòn sần sật, vị mặn ngọt cay cay đậm đà phủ kín vỏ ngoài. Càng ăn càng cuốn, vừa khêu ốc vừa hít hà nhâm nhi cùng bạn bè ngày mưa thì hết sảy.',
                'servings' => 3,
                'cook_time' => '20 phút',
                'ingredients_json' => json_encode([
                    '500g ốc hương tươi sống ngâm nước ớt cắt sạch cát',
                    '2 muỗng canh muối Tây Ninh hạt to giã nhỏ',
                    '1 muỗng canh đường cát trắng',
                    '1 muỗng cà phê ớt bột Hàn Quốc tạo màu đỏ tươi',
                    '3 quả ớt hiểm đỏ băm nhuyễn',
                    'Rau răm tươi và chanh ớt ăn kèm',
                ], JSON_UNESCAPED_UNICODE),
                'steps_json' => json_encode([
                    [
                        'step' => 1,
                        'text' => 'Ốc hương ngâm nước vo gạo và ớt hiểm 2 tiếng cho nhả hết cát bẩn. Rửa sạch chà xát vỏ ốc rồi để ráo.',
                        'image' => '',
                    ],
                    [
                        'step' => 2,
                        'text' => 'Luộc sơ ốc trong nồi nước sôi có vài nhánh sả đập dập khoảng 2 phút rồi vớt ra để ráo nước.',
                        'image' => '',
                    ],
                    [
                        'step' => 3,
                        'text' => 'Trộn hỗn hợp muối ớt: Muối Tây Ninh, đường, ớt băm, ớt bột và 3 muỗng canh nước lọc khuấy tan trong chảo rộng.',
                        'image' => '',
                    ],
                    [
                        'step' => 4,
                        'text' => 'Bật bếp đun sôi hỗn hợp muối ớt, trút toàn bộ ốc hương vào đảo liên tục trên lửa vừa.',
                        'image' => '',
                    ],
                    [
                        'step' => 5,
                        'text' => 'Đảo đều tay đến khi nước muối cạn kiệt và kết tinh bám thành lớp tuyết trắng đỏ bọc đều quanh từng vỏ ốc. Tắt bếp, dọn ra đĩa cùng rau răm tươi.',
                        'image' => 'https://images.unsplash.com/photo-1534422298391-e4f8c172dddb?w=600&auto=format&fit=crop&q=80',
                    ],
                ], JSON_UNESCAPED_UNICODE),
            ],
            [
                'topic_id' => $tCom,
                'author_id' => $u1,
                'title' => 'Cá Bống Kho Tiêu Tộ Đất Chuẩn Vị Miền Trung',
                'story' => 'Con cá bống nhỏ bằng ngón tay săn chắc, kho trong tộ đất với nước mắm cá cơm nguyên chất, mật mía và ớt hiểm xanh giòn ngọt. Thịt cá bùi béo dính chặt xương mềm, ăn vào ngày se lạnh cắn miếng cá thơm lừng đưa cơm vô cùng.',
                'servings' => 3,
                'cook_time' => '40 phút',
                'ingredients_json' => json_encode([
                    '400g cá bống cát tươi sống',
                    '2 muỗng canh nước mắm truyền thống cốt',
                    '1 muỗng canh mật mía hoặc nước màu đường phèn',
                    '10 quả ớt hiểm xanh nguyên cuống',
                    '1 củ tỏi đập dập, 2 củ hành tím',
                    '1 muỗng cà phê tiêu đen nguyên hạt giã dập',
                    '50g mỡ phần heo thái hạt lựu chiên lấy tóp mỡ giòn',
                ], JSON_UNESCAPED_UNICODE),
                'steps_json' => json_encode([
                    [
                        'step' => 1,
                        'text' => 'Cá bống làm sạch vảy và ruột, xóc nhẹ với muối hạt và giấm cho sạch nhớt, rửa sạch thấm ráo nước.',
                        'image' => '',
                    ],
                    [
                        'step' => 2,
                        'text' => 'Ướp cá với nước mắm, mật mía, tỏi hành băm, tiêu và ớt hiểm trong 30 phút cho cá săn cứng thịt lại.',
                        'image' => '',
                    ],
                    [
                        'step' => 3,
                        'text' => 'Xếp cá ngay ngắn vào tộ đất, rải tóp mỡ heo và ớt hiểm xung quanh.',
                        'image' => '',
                    ],
                    [
                        'step' => 4,
                        'text' => 'Đun sôi tộ cá trên lửa lớn 3 phút cho cá săn lại, sau đó hạ lửa thật nhỏ liu riu, không đậy nắp để thịt cá dẻo quánh.',
                        'image' => '',
                    ],
                    [
                        'step' => 5,
                        'text' => 'Kho đến khi nước kho cạn sệt, bám một lớp bóng bẩy quanh thân cá. Rắc tiêu sọ giã thơm, ăn với cơm cháy hoặc cơm nóng.',
                        'image' => 'https://images.unsplash.com/photo-1544025162-d76694265947?w=600&auto=format&fit=crop&q=80',
                    ],
                ], JSON_UNESCAPED_UNICODE),
            ],
        ];

        foreach ($posts as $p) {
            $exPost = DB::table('community_posts')->where('title', $p['title'])->first();
            if (!$exPost) {
                $insertedId = DB::table('community_posts')->insertGetId([
                    'topic_id' => $p['topic_id'],
                    'author_id' => $p['author_id'],
                    'title' => $p['title'],
                    'story' => $p['story'],
                    'servings' => $p['servings'],
                    'cook_time' => $p['cook_time'],
                    'ingredients_json' => $p['ingredients_json'],
                    'steps_json' => $p['steps_json'],
                    'status' => 'PUBLISHED',
                    'created_at' => now()->subHours(rand(1, 120)),
                    'updated_at' => now(),
                ]);

                // Update post count for the topic
                DB::table('community_topics')->where('id', $p['topic_id'])->increment('post_count');

                // Seed 1-2 realistic Cooksnap comments
                DB::table('community_comments')->insert([
                    [
                        'post_id' => $insertedId,
                        'user_id' => $u2,
                        'parent_comment_id' => null,
                        'content' => 'Mình vừa thực hành trưa nay theo đúng công thức của bạn, gia vị nêm nếm rất chuẩn vị, cả nhà ai cũng khen nức nở!',
                        'image_url' => json_encode(['https://images.unsplash.com/photo-1546069901-ba9599a7e63c?w=500&auto=format&fit=crop&q=80']),
                        'status' => 'PUBLISHED',
                        'created_at' => now()->subHours(rand(1, 24)),
                        'updated_at' => now(),
                    ],
                    [
                        'post_id' => $insertedId,
                        'user_id' => $u3,
                        'parent_comment_id' => null,
                        'content' => 'Công thức viết cực kỳ chi tiết và dễ hiểu, mẹo canh nhiệt độ rất chuẩn xác. Cảm ơn bạn đã chia sẻ!',
                        'image_url' => null,
                        'status' => 'PUBLISHED',
                        'created_at' => now()->subHours(rand(1, 12)),
                        'updated_at' => now(),
                    ],
                ]);
            }
        }
    }
}

