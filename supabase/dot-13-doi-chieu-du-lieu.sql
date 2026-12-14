-- =====================================================================
-- IGNISIA PTNK — Đợt 13: đối chiếu ngày, nhiệm kỳ (Gen) với bài đăng Facebook và booklet
-- Chạy SAU dot-12e-rate-limit.sql. Hoàn tác: supabase/dot-13-rollback.sql
-- Chạy lại nhiều lần an toàn: mỗi câu lệnh chỉ đổi dòng còn NGUYÊN như bản seed cũ,
-- dòng Ban điều hành đã sửa tay trên web được giữ nguyên. Không chứa dữ liệu cá nhân.
-- Các thay đổi chính:
--   * MỘC: 15/08/2023 -> 08/08/2023 (bài fanpage "24H cùng chuyến xe bánh mì trị giá 0Đ")
--   * Tri ân lao công: 16/11/2023 -> 13/11/2023 (Ngày Thế giới Tử tế)
--   * Tri ân 2/9/2025: Gen 3.0 -> Gen 2.0 (Gen 3.0 đóng đơn tuyển 15/09/2025)
--   * Club Day 2026, vòng tay handmade, Hè trong nắng: Gen 4.0 -> Gen 3.0 (Gen 4.0 tuyển từ 17/09/2026)
--   * Ngày đổi tên Ignisia: thống nhất 23/10/2025, thuộc nhiệm kỳ Gen 3.0
-- =====================================================================

begin;

-- 1. Chi tiết chiến dịch (club_settings.config.campaignDetailsById): ngày, nhiệm kỳ, mô tả
do $$
begin
  if exists (select 1 from information_schema.tables where table_schema = 'public' and table_name = 'club_settings') then
    declare r record;
    begin
      for r in
        select * from (values
      ('camp-moc-2023', 'eventDate', '2023-08-15', '2023-08-08'),
      ('camp-moc-2023', 'storyContent', 'Chuyến đi thiện nguyện đầu tiên vào giữa tháng 08/2023, đặt viên gạch khởi đầu cho hành trình của Benignity PTNK (tiền thân Ignisia PTNK).', 'Ngày 08/08/2023, 16 thành viên Benignity PTNK (tiền thân Ignisia PTNK) dành cả buổi sáng trong một căn bếp nhỏ để làm 200 ổ bánh mì chả lụa, mỗi phần tặng kèm một chai nước suối, rồi chở bằng xe máy đi phát cho người dân Sài Gòn. Đó là chuyến đi đầu tiên của câu lạc bộ.'),
      ('camp-moc-2023', 'imageDescription', 'Khoảnh khắc đáng nhớ của nhóm học sinh sáng lập Benignity PTNK trong chuyến đi thiện nguyện đầu tiên mang tên MỘC tháng 08/2023.', 'Khoảnh khắc đáng nhớ của nhóm học sinh sáng lập Benignity PTNK trong chuyến đi thiện nguyện đầu tiên mang tên MỘC ngày 08/08/2023.'),
      ('camp-tri-an-lao-cong-2023', 'eventDate', '2023-11-16', '2023-11-13'),
      ('camp-tri-an-lao-cong-2023', 'storyContent', 'Hoạt động tri ân ngày 16/11/2023 của Gen 1.0 Benignity PTNK nhằm gửi lời cảm ơn chân thành đến các cô chú lao công đã thầm lặng giữ gìn trường lớp sạch đẹp mỗi ngày.', 'Nhân Ngày Thế giới Tử tế 13/11/2023, Gen 1.0 Benignity PTNK trao quà và lời cảm ơn đến các cô chú lao công, bảo vệ trong trường, những người thầm lặng giữ cho trường lớp sạch đẹp và an toàn mỗi ngày.'),
      ('camp-tri-an-lao-cong-2023', 'imageDescription', 'Thành viên Gen 1.0 Benignity PTNK trao quà tri ân các cô chú lao công tại sân Trường Phổ thông Năng khiếu ngày 16/11/2023.', 'Thành viên Gen 1.0 Benignity PTNK trao quà tri ân các cô chú lao công tại Trường Phổ thông Năng khiếu nhân Ngày Thế giới Tử tế 13/11/2023.'),
      ('camp-tri-an-2-9-2025', 'gen', 'gen3', 'gen2'),
      ('camp-tri-an-2-9-2025', 'genLabel', 'Gen 3.0', 'Gen 2.0'),
      ('merch-club-day-2026', 'gen', 'gen4', 'gen3'),
      ('merch-club-day-2026', 'genLabel', 'Gen 4.0', 'Gen 3.0'),
      ('merch-vong-tay-handmade-2026', 'gen', 'gen4', 'gen3'),
      ('merch-vong-tay-handmade-2026', 'genLabel', 'Gen 4.0', 'Gen 3.0'),
      ('camp-he-trong-nang-2026', 'gen', 'gen4', 'gen3'),
      ('camp-he-trong-nang-2026', 'genLabel', 'Gen 4.0', 'Gen 3.0'),
      ('camp-he-trong-nang-2026', 'storyTitle', 'Hè trong nắng – Ấm trong tim: Dấu mốc đầu tiên của thế hệ Ignisia', 'Hè trong nắng – Ấm trong tim: một ngày ở Mái ấm Truyền Tin'),
      ('camp-he-trong-nang-2026', 'storyContent', 'Chuyến đi thiện nguyện đầu tiên sau chuyển giao nhiệm kỳ và ra mắt tên gọi Ignisia PTNK ngày 20/06/2026 tại Mái ấm Truyền Tin, mang đến ngày hội vui chơi và nhu yếu phẩm cho các em nhỏ.', 'Ngày 20/06/2026, Ignisia PTNK đến Mái ấm Truyền Tin để gặp gỡ các em nhỏ, chơi những trò chơi gắn kết và gửi tặng quà. Chuyến đi được nhà tài trợ hiện kim USAS Global đồng hành.')
        ) as t(cid, field, from_val, to_val)
      loop
        update public.club_settings
           set config = jsonb_set(config, array['campaignDetailsById', r.cid, r.field], to_jsonb(r.to_val::text), false)
         where id = 'default'
           and config #>> array['campaignDetailsById', r.cid, r.field] = r.from_val;
      end loop;
    end;
  end if;
end $$;

-- 2. Tóm tắt chiến dịch (bảng public.campaigns)
do $$
begin
  if exists (select 1 from information_schema.tables where table_schema = 'public' and table_name = 'campaigns') then
    update public.campaigns c
       set summary = f.to_val
      from (values
      ('camp-moc-2023', 'Chuyến đi thiện nguyện đầu tiên vào giữa tháng 08/2023, đặt viên gạch khởi đầu cho hành trình của Benignity PTNK (tiền thân Ignisia PTNK).', 'Chuyến đi thiện nguyện đầu tiên ngày 08/08/2023: 16 thành viên tự nấu và phát 200 ổ bánh mì chả lụa kèm nước suối, đặt viên gạch khởi đầu cho Benignity PTNK (tiền thân Ignisia PTNK).'),
      ('camp-tri-an-lao-cong-2023', 'Hoạt động trao quà và lời cảm ơn gửi đến các cô chú lao công đang chăm lo từng góc lớp tại Trường Phổ thông Năng khiếu (16/11/2023).', 'Hoạt động trao quà và lời cảm ơn gửi đến các cô chú lao công, bảo vệ đang chăm lo trường lớp tại Trường Phổ thông Năng khiếu nhân Ngày Thế giới Tử tế (13/11/2023).'),
      ('camp-he-trong-nang-2026', 'Chuyến đi thiện nguyện đầu tiên sau chuyển giao nhiệm kỳ và ra mắt tên gọi Ignisia (20/06/2026), tổ chức vui chơi và trao nhu yếu phẩm cho các em nhỏ tại Mái ấm Truyền Tin.', 'Chuyến đi mùa hè 2026 (20/06/2026) tại Mái ấm Truyền Tin: giao lưu, chơi trò chơi cùng các em nhỏ và trao quà, với sự đồng hành của nhà tài trợ hiện kim USAS Global.')
      ) as f(cid, from_val, to_val)
     where c.id = f.cid and c.summary = f.from_val;
  end if;
end $$;

-- 3. Hành trình theo tháng (journey_entries)
do $$
begin
  if exists (select 1 from information_schema.tables where table_schema = 'public' and table_name = 'journey_entries') then
    update public.journey_entries set happened_on = '2023-08-08'
     where id = 'moc-2023-08' and happened_on = '2023-08-15';
    update public.journey_entries set approx = false
     where id = 'moc-2023-08' and approx = true;
    update public.journey_entries set note = '{"vi":"Ngày 08/08/2023, 16 thành viên Benignity PTNK (tiền thân Ignisia PTNK) tự tay làm 200 ổ bánh mì chả lụa kèm nước suối rồi chở đi phát cho người dân Sài Gòn. Đó là chuyến đi đầu tiên của câu lạc bộ.","en":"On 8 August 2023, 16 members of Benignity PTNK (predecessor of Ignisia PTNK) made 200 pork-roll sandwiches with bottled water and delivered them around Saigon. It was the club’s first trip.","zh":"2023 年 8 月 8 日，Benignity PTNK（Ignisia PTNK 前身）的 16 名成员亲手制作 200 个猪肉卷面包并附上瓶装水，骑车送给西贡的民众。这是社团的第一次公益行。"}'::jsonb
     where id = 'moc-2023-08' and note = '{"vi":"Chuyến thiện nguyện mở đầu hành trình Benignity PTNK (tiền thân Ignisia PTNK) vào giữa tháng 08/2023 (mốc ngày ước lượng theo hồ sơ Gen 1.0).","en":"The very first charity trip marking the founding of Benignity PTNK (predecessor of Ignisia PTNK) in mid-August 2023 (estimated date from Gen 1.0 archive).","zh":"2023 年 8 月中旬开启 Benignity PTNK（Ignisia PTNK 前身）历程的首场公益行（日期按第一届资料估算）。"}'::jsonb;
    update public.journey_entries set happened_on = '2023-11-13'
     where id = 'laocong-2023-11-16' and happened_on = '2023-11-16';
    update public.journey_entries set note = '{"vi":"Nhân Ngày Thế giới Tử tế 13/11/2023, CLB trao quà và lời cảm ơn tới các cô chú lao công, bảo vệ đang chăm lo trường lớp tại Trường Phổ thông Năng khiếu.","en":"On World Kindness Day, 13 November 2023, the club gave thank-you gifts to the custodial and security staff who look after the High School for the Gifted (PTNK).","zh":"2023 年 11 月 13 日世界善意日，社团向悉心照料天才高中校园的清洁与保安叔叔阿姨送上礼物和感谢。"}'::jsonb
     where id = 'laocong-2023-11-16' and note = '{"vi":"Trao quà và lời cảm ơn tới đội ngũ cô chú lao công đang chăm lo từng góc lớp tại Trường Phổ thông Năng khiếu.","en":"Delivered thank-you gifts and letters to the custodial staff caring for High School for the Gifted (PTNK).","zh":"向辛勤维护天才高中校园整洁的清洁员工送上礼物与感谢信。"}'::jsonb;
    update public.journey_entries set happened_on = '2025-10-23'
     where id = 'rebrand-ignisia-2025-10-20' and happened_on = '2025-10-20';
    update public.journey_entries set approx = false
     where id = 'pinocchia-2025-12' and approx = true;
    update public.journey_entries set note = '{"vi":"Chuyến đi mùa hè 2026 tại Mái ấm Truyền Tin (Q. Bình Tân): giao lưu, chơi trò chơi cùng các em nhỏ và trao quà, với sự đồng hành của nhà tài trợ hiện kim USAS Global.","en":"A summer 2026 trip to Truyen Tin Shelter (Binh Tan District): games and time with the children and gifts, supported by cash sponsor USAS Global.","zh":"2026 年夏季前往平新郡传信之家：与孩子们互动、做游戏并赠送礼物，现金赞助商 USAS Global 同行支持。"}'::jsonb
     where id = 'he-trong-nang-2026-06-20' and note = '{"vi":"Chuyến đi thiện nguyện mở màn Gen 4.0 tại Mái ấm Truyền Tin (Q. Bình Tân), tổ chức trò chơi và trao nhu yếu phẩm cho các em nhỏ.","en":"Opening Gen 4.0 charity trip to Truyen Tin Shelter (Binh Tan District) with games and essential gifts for the children.","zh":"第四届首场公益行，赴平新郡传信之家与孩子们互动并捐赠生活用品。"}'::jsonb;
  end if;
end $$;

-- 4. Câu hỏi thường gặp (faq): chỉ đổi câu còn nguyên bản seed
do $$
begin
  if exists (select 1 from information_schema.tables where table_schema = 'public' and table_name = 'faq') then
    update public.faq set a = '{"vi":"Câu lạc bộ đổi tên thành Ignisia PTNK vào ngày 23/10/2025, trong nhiệm kỳ Gen 3.0. Các giá trị cũ vẫn được kế thừa.","en":"The club was renamed Ignisia PTNK on 23 October 2025, during the Gen 3.0 term. The old values are carried forward.","zh":"社团于 2025 年 10 月 23 日在第三代任期内改名为 Ignisia PTNK，原有的价值观继续传承。"}'::jsonb where id = 'about-rename-when' and a = '{"vi":"Câu lạc bộ đổi tên thành Ignisia PTNK vào ngày 23/10/2025, mở đầu nhiệm kỳ Gen 4.0. Các giá trị cũ vẫn được kế thừa.","en":"The club was renamed Ignisia PTNK on 23 October 2025, opening the Gen 4.0 term. The old values are carried forward.","zh":"社团于 2025 年 10 月 23 日改名为 Ignisia PTNK，开启第四代任期，原有的价值观继续传承。"}'::jsonb;
    update public.faq set a = '{"vi":"Gen 1.0 (Benignity, từ 08/2023), Gen 2.0 (Benignity, tuyển thành viên 08–09/2024), Gen 3.0 (tuyển thành viên 09/2025, đổi tên thành Ignisia PTNK vào 10/2025) và Gen 4.0 (tuyển thành viên 09–10/2026). Chi tiết ở mục Giới thiệu.","en":"Gen 1.0 (Benignity, from Aug 2023), Gen 2.0 (Benignity, recruitment Aug–Sep 2024), Gen 3.0 (recruitment Sep 2025, renamed Ignisia PTNK in Oct 2025) and Gen 4.0 (recruitment Sep–Oct 2026). Details are in the About page.","zh":"第一代（Benignity，2023 年 8 月起）、第二代（Benignity，2024 年 8–9 月招新）、第三代（2025 年 9 月招新，2025 年 10 月改名为 Ignisia PTNK）和第四代（2026 年 9–10 月招新）。详情见“简介”页。"}'::jsonb where id = 'about-generations' and a = '{"vi":"Gen 1.0 (Benignity, từ 8/2023), Gen 2.0 (tuyển thành viên 8/2024), Gen 3.0 (Benignity) và Gen 4.0 (đổi tên thành Ignisia PTNK). Chi tiết ở mục Giới thiệu.","en":"Gen 1.0 (Benignity, from Aug 2023), Gen 2.0 (recruitment Aug 2024), Gen 3.0 (Benignity) and Gen 4.0 (renamed Ignisia PTNK). Details are in the About page.","zh":"第一代（Benignity，2023 年 8 月起）、第二代（2024 年 8 月招新）、第三代（Benignity）和第四代（改名为 Ignisia PTNK）。详情见“简介”页。"}'::jsonb;
    update public.faq set a = '{"vi":"Đó là chuyến từ thiện \"Mộc\" ngày 08/08/2023, ngay khi câu lạc bộ bắt đầu vận hành: 16 thành viên làm và phát 200 ổ bánh mì chả lụa, và kết quả tốt hơn mong đợi.","en":"It was the “Moc” trip on 8 August 2023, right when the club started operating: 16 members made and handed out 200 pork-roll sandwiches, and it went better than expected.","zh":"那是 2023 年 8 月 8 日、社团刚开始运作时的“Mộc”公益活动：16 名成员制作并分发了 200 个猪肉卷面包，效果超出预期。"}'::jsonb where id = 'about-first-trip' and a = '{"vi":"Đó là chuyến từ thiện \"Mộc\", diễn ra giữa tháng 8/2023 ngay khi câu lạc bộ bắt đầu vận hành, và thành công hơn mong đợi.","en":"It was the “Moc” trip in mid-August 2023, right when the club started operating, and it went better than expected.","zh":"那是 2023 年 8 月中旬、社团刚开始运作时的“Mộc”公益活动，效果超出预期。"}'::jsonb;
    update public.faq set a = '{"vi":"Diễn ra ngày 20/06/2026 tại Mái ấm Truyền Tin (TP.HCM) trong nhiệm kỳ Gen 3.0, với giao lưu, trò chơi và quà cho các em nhỏ, có nhà tài trợ hiện kim USAS Global đồng hành.","en":"Held on 20 June 2026 at Truyen Tin Shelter (HCMC) during the Gen 3.0 term, with games, time together and gifts for the children, supported by cash sponsor USAS Global.","zh":"于 2026 年 6 月 20 日第三代任期内在胡志明市 Truyen Tin 之家举办，为孩子们带去互动游戏和礼物，现金赞助商 USAS Global 同行支持。"}'::jsonb where id = 'hist-he-trong-nang-2026' and a = '{"vi":"Diễn ra ngày 20/06/2026 tại Mái ấm Truyền Tin (TP.HCM), là chuyến đi thiện nguyện đầu tiên của Gen 4.0 sau khi ra mắt tên gọi Ignisia PTNK, tổ chức vui chơi và trao nhu yếu phẩm cho các em nhỏ.","en":"Held on 20 June 2026 at Truyen Tin Shelter (HCMC), it was Gen 4.0’s first charity trip under the new Ignisia PTNK name, bringing games and essential supplies to the children.","zh":"于 2026 年 6 月 20 日在胡志明市 Truyen Tin 之家举办，是社团更名为 Ignisia PTNK 后第四代的首次公益行，为孩子们带去互动游戏与生活物资。"}'::jsonb;
    update public.faq set a = '{"vi":"Ngày 08/08/2023, 16 thành viên Benignity PTNK (tiền thân Ignisia PTNK) tự tay làm 200 ổ bánh mì chả lụa kèm nước suối rồi chở đi phát cho người dân Sài Gòn. Đó là chuyến đi đầu tiên của câu lạc bộ. Thời gian: ngày 08/08/2023.","en":"On 8 August 2023, 16 members of Benignity PTNK (predecessor of Ignisia PTNK) made 200 pork-roll sandwiches with bottled water and delivered them around Saigon. It was the club’s first trip. Time: 8 August 2023.","zh":"2023 年 8 月 8 日，Benignity PTNK（Ignisia PTNK 前身）的 16 名成员亲手制作 200 个猪肉卷面包并附上瓶装水，骑车送给西贡的民众。这是社团的第一次公益行。 时间：2023 年 8 月 8 日。"}'::jsonb where id = 'hist-j-moc-2023-08' and a = '{"vi":"Chuyến thiện nguyện mở đầu hành trình Benignity PTNK (tiền thân Ignisia PTNK) vào giữa tháng 08/2023 (mốc ngày ước lượng theo hồ sơ Gen 1.0). Thời gian: khoảng tháng 08/2023.","en":"The very first charity trip marking the founding of Benignity PTNK (predecessor of Ignisia PTNK) in mid-August 2023 (estimated date from Gen 1.0 archive). Time: around August 2023.","zh":"2023 年 8 月中旬开启 Benignity PTNK（Ignisia PTNK 前身）历程的首场公益行（日期按第一届资料估算）。 时间：约 2023 年 8 月。"}'::jsonb;
    update public.faq set a = '{"vi":"Nhân Ngày Thế giới Tử tế 13/11/2023, CLB trao quà và lời cảm ơn tới các cô chú lao công, bảo vệ đang chăm lo trường lớp tại Trường Phổ thông Năng khiếu. Thời gian: ngày 13/11/2023.","en":"On World Kindness Day, 13 November 2023, the club gave thank-you gifts to the custodial and security staff who look after the High School for the Gifted (PTNK). Time: 13 November 2023.","zh":"2023 年 11 月 13 日世界善意日，社团向悉心照料天才高中校园的清洁与保安叔叔阿姨送上礼物和感谢。 时间：2023 年 11 月 13 日。"}'::jsonb where id = 'hist-j-laocong-2023-11-16' and a = '{"vi":"Trao quà và lời cảm ơn tới đội ngũ cô chú lao công đang chăm lo từng góc lớp tại Trường Phổ thông Năng khiếu. Thời gian: ngày 16/11/2023.","en":"Delivered thank-you gifts and letters to the custodial staff caring for High School for the Gifted (PTNK). Time: 16 November 2023.","zh":"向辛勤维护天才高中校园整洁的清洁员工送上礼物与感谢信。 时间：2023 年 11 月 16 日。"}'::jsonb;
  end if;
end $$;

-- 5. Ghi chú kiến thức của Bé Lửa (bot_notes)
do $$
begin
  if exists (select 1 from information_schema.tables where table_schema = 'public' and table_name = 'bot_notes') then
    update public.bot_notes set title = 'Các thế hệ của câu lạc bộ', body = 'Gen 1.0 (08/2023 – 09/2024) mang tên Benignity PTNK, bắt đầu bằng chuyến từ thiện "Mộc" ngày 08/08/2023. Gen 2.0 (tuyển 08–09/2024, nhiệm kỳ đến 09/2025) có workshop Solace (07/12/2024), 500 phần ăn yêu thương (29/12/2024), chuyến thăm Mái ấm Kim Chi lần 2 (29/03/2025), workshop Reverie (01/06/2025) và chuyến tri ân Long Đất (02/09/2025). Gen 3.0 (tuyển 09/2025) đổi tên từ Benignity thành Ignisia PTNK ngày 23/10/2025, có workshop Pinocchia (27/12/2025), hỗ trợ miền Trung, 300 suất ăn Tết 2026, chuyến Hè trong nắng và gian hàng Club Day 2026. Gen 4.0 (tuyển 17/09 – 10/10/2026, nhiệm kỳ 10/2026 – 10/2027) có 8 ban. Mục tiêu và sứ mệnh vẫn giữ nguyên: mang lại giá trị tích cực cho xã hội và rủ thêm bạn trẻ cùng làm thiện nguyện.'
     where title = 'Các thế hệ của câu lạc bộ' and body = 'Gen 1.0 (từ 08/2023) mang tên Benignity PTNK, bắt đầu bằng chuyến từ thiện "Mộc" giữa tháng 8/2023. Gen 2.0 tuyển thành viên từ 08/2024. Gen 3.0 là nhiệm kỳ có workshop Solace (07/12/2024), 500 phần ăn yêu thương (29/12) và chuyến thăm Mái ấm Kim Chi lần 2 (29/03/2025). Gen 4.0 mang tên Ignisia PTNK, đổi tên ngày 23/10/2025, nhiệm kỳ 10/2026 – 10/2027 với 8 ban. Mục tiêu và sứ mệnh vẫn giữ nguyên: mang lại giá trị tích cực cho xã hội và rủ thêm bạn trẻ cùng làm thiện nguyện.';
    update public.bot_notes set title = 'Các hoạt động, workshop và ấn phẩm năm 2026 (cuối Gen 3.0 và Gen 4.0)', body = 'Năm 2026, Ignisia PTNK có chuỗi hoạt động. Nhiệm kỳ Gen 3.0 gồm chuyến đi "Hè trong nắng – Ấm trong tim" tại Mái ấm Truyền Tin (20/06/2026, có nhà tài trợ hiện kim USAS Global đồng hành), dự án vòng tay thủ công "Từ những đôi bàn tay nhỏ" (@ignisia.handmade, từ 07/07/2026) và gian hàng 19 tại Club Day 2026 cơ sở Đông Hòa (26/08/2026) với bộ sưu tập áo và túi tote giới hạn. Nhiệm kỳ Gen 4.0 gồm gian hàng "Thời Niên Khiếu" mừng 30 năm Trường PTNK, làm cùng Art Club PTNK, Mặt Trời Năng Khiếu và EarthiTects (11/2026); bộ ấn phẩm Giáng sinh "Wrapped in Wonder" và Workshop Giáng sinh "Springlebell" (làm nến thơm cát, tô tượng, giao lưu âm nhạc tại Hội trường lầu 5 PTNK cơ sở An Đông, 153 Nguyễn Chí Thanh, Q.5).'
     where id = md5('dot11-gen4-2026')::uuid and body = 'Năm 2026, Ignisia PTNK Gen 4.0 triển khai chuỗi hoạt động: chuyến đi "Hè trong nắng – Ấm trong tim" tại Mái ấm Truyền Tin (20/06/2026, mở đầu sau khi ra mắt tên Ignisia); dự án vòng tay thủ công "Từ những đôi bàn tay nhỏ" (@ignisia.handmade, từ 07/07/2026); gian hàng 19 tại Club Day 2026 cơ sở Đông Hòa (26/08/2026) với bộ sưu tập áo và túi tote giới hạn; đồng hành truyền thông chiến dịch "Thời Niên Khiếu" kỷ niệm 30 năm Trường PTNK (11/2026); bộ ấn phẩm Giáng sinh "Wrapped in Wonder" và Workshop Giáng sinh "Springlebell" (làm nến thơm cát, tô tượng, giao lưu âm nhạc tại Hội trường lầu 5 PTNK cơ sở An Đông, 153 Nguyễn Chí Thanh, Q.5).';
    update public.bot_notes set title = 'Các dấu mốc bổ sung từ Gen 1.0 đến Gen 3.0 (Đợt 11)', body = 'Ngoài các mốc chính trong booklet, hồ sơ 4 thế hệ của CLB ghi nhận thêm: Tri ân cô chú lao công PTNK nhân Ngày Thế giới Tử tế (13/11/2023, Gen 1.0); Set quà 8/3 & Ấn phẩm vở học sinh Benignity đầu năm 2025 gây quỹ cho Mái ấm Kim Chi lần 2 (Gen 2.0); Workshop "Reverie" (01/06/2025) và hoạt động Tri ân 80 năm Quốc khánh 2/9 (02/09/2025) thuộc Gen 2.0; chương trình "Người lái đò thầm lặng" 20/11/2025 và "Gói gọn yêu thương – 300 suất ăn Tết" đầu năm 2026 thuộc Gen 3.0.'
     where id = md5('dot11-gen1-to-gen3')::uuid and body = 'Ngoài các mốc chính trong booklet, hồ sơ 4 thế hệ của CLB ghi nhận thêm: Tri ân cô chú lao công PTNK (16/11/2023, Gen 1.0); Set quà 8/3 & Ấn phẩm vở học sinh Benignity đầu năm 2025 gây quỹ cho Mái ấm Kim Chi lần 2 (Gen 2.0); Workshop "Reverie" (2025), hoạt động Tri ân 80 năm Quốc khánh 2/9 (2025), chương trình "Người lái đò thầm lặng" 20/11 (2025) và "Gói gọn yêu thương – 300 suất ăn Tết" đầu năm 2026 (Gen 3.0).';
  end if;
end $$;

commit;
