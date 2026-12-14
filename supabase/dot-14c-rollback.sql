-- =====================================================================
-- IGNISIA PTNK - Hoàn tác Đợt 14c: đưa 59 bài đã bị ẩn ở dot-14c-an-bai-trung.sql về lại trạng thái published
-- Chỉ dùng khi lọc nhầm. Hoàn tác xong thì bảng tin lại hiện bài trùng.
-- Tạm tắt trigger "bài mới" để không bắn 59 thông báo "Bài mới" lên chuông. Chạy lại nhiều lần an toàn.
-- =====================================================================
begin;

alter table public.social_posts disable trigger notice_post_trg;

update public.social_posts
set status = 'published', updated_at = now()
where status = 'hidden'
  and id in (
  '0060b625-5ea6-41ab-a6ab-47fe96597ff7',
  '08be4d0b-c141-4560-abdf-dcea9b9de76f',
  '0954a4ef-ebd9-4a4c-be16-fc69a4849351',
  '0a5b1d67-b2c5-4b04-acf1-b388d71e83b8',
  '113bb275-dc27-4969-a6c0-abccb9e5c149',
  '159f172f-56af-4484-bb13-ec2fb2954671',
  '19f41f51-3674-4ab2-916a-fc031078c00d',
  '19f56dcd-feed-4cea-8667-a6e605032f8c',
  '1f4e4502-af2d-4bac-b796-a992b91f5eb8',
  '21bbb962-a509-444b-b1cb-21c024a61fd1',
  '2a33703a-2217-4c99-8f3e-8626c8f63fd3',
  '31798df4-1411-4d05-8e72-5869c10bfd71',
  '31a24edd-abba-4dad-b63c-b39b1c14aaeb',
  '31c1bf8c-6436-470a-97a3-e59cf73f9a3c',
  '32aedc0c-9fe5-4d82-9600-cacd47fa6957',
  '35be15a9-8155-4a96-b831-d584ea6dcfa7',
  '36573530-f579-429a-aa3f-eb5a7d69f56b',
  '36c7c3c3-934f-4911-955b-c3dd6e4a994d',
  '40245b8b-8a44-4583-8eb3-08934550bc8b',
  '41a4e273-6e14-4b4e-a4a6-26eb49287f79',
  '43e2629e-b957-4d5f-a168-daec13f79e0f',
  '4712e980-3a4c-463c-b781-f917d87eed69',
  '4c39949a-2a96-4790-b889-5212428193a1',
  '50296cbd-fc03-41ff-9500-367a9d0af285',
  '54efa801-b3d7-40e9-815a-3df023ab2c0e',
  '5e800b54-19cb-46b3-8009-7b76738c68da',
  '61ab3414-fda0-47e1-9db7-f2937f9b2b84',
  '6346bea6-199c-498c-a1e3-efedc9d6da00',
  '652c8392-4de9-426d-8ea9-16d1638fd447',
  '693843f8-5c2d-42da-8fe4-b7a536cce3ef',
  '6e8341ab-a535-42b9-9e22-a73b908b1aec',
  '72d1db0e-2a7f-4d83-9c73-f77b07ce258d',
  '75d2aa0a-66aa-479d-962f-b44f952aa17e',
  '80417525-550f-465d-9f38-2b88dc902062',
  '86175783-0f76-4fe0-85d4-9e7407bd57e6',
  '86f95f80-406f-4512-a73a-1a43a6e76cdb',
  '8b918aec-25a8-458e-9a19-d15a668fa21d',
  '914d1c26-a176-4db4-a819-8dca94fccb35',
  'a38fa2b1-4c62-42cc-a2c8-28c9ca0bab9b',
  'a6722d56-c22f-4254-90bc-8df9e1cd1b9c',
  'ac18c63d-4559-43de-993b-892dbc2d394c',
  'b23dd63e-fce8-4e1f-b7bd-3b2977e33962',
  'b411ac7e-a7b9-48d7-b120-afac0b6f2906',
  'b4795732-544e-4ac7-a160-96d5ec5cf348',
  'b47b00ac-8965-44e5-9c5e-64737d8c41c4',
  'bb03d4f8-c0f0-4b5b-b5e8-f58a088b6267',
  'bed18799-dc2a-4493-80b4-6550ecbb160f',
  'cbb2b34c-f7b8-40d1-9236-00383283cd71',
  'cedfc995-87c1-410e-867e-69aac44251aa',
  'd3535918-4732-4e83-bf9b-fe051278ec02',
  'd678944e-4859-43ea-9bdc-0746b64705b2',
  'd92fa245-80db-4430-a249-812e9488d5fc',
  'e5461dec-d377-49d5-a7fd-b96437fd7edb',
  'e7979190-ec87-4af3-92a9-b86b08c9b404',
  'ed900438-23ec-4aa6-b991-a0697a1ed726',
  'f484e9ed-7cce-46bb-94bd-2a3f16758aad',
  'f4ed8173-e3e4-4c69-8060-e429a39cc37c',
  'feada098-e601-43c9-8713-8c716a4be061',
  'fec93728-9f2b-4ab3-93bc-a8c28cf60e78'
  );

alter table public.social_posts enable trigger notice_post_trg;

commit;
