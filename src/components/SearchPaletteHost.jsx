import React, { useEffect, useMemo, useState } from 'react';
import SearchPalette from './SearchPalette';
import { buildSearchIndex } from '../lib/siteSearch';
import { loadFaq } from '../lib/faqStore';
import { visibleFaq } from '../lib/faqEngine';
import { useIntro } from '../lib/contentApp';
import { useJourney, useTrustedOrgs } from '../lib/orgsApp';
import { supabase, isSupabaseConfigured } from '../lib/supabaseClient';
import { socialPostKey } from '../lib/socialUtil';
import { useTr } from '../lib/tr';

let postsCache = { at: 0, rows: [] };
async function fetchPosts() {
  if (!isSupabaseConfigured || !supabase) return [];
  if (Date.now() - postsCache.at < 60 * 1000) return postsCache.rows;
  try {
    const { data, error } = await supabase
      .from('social_posts')
      .select('id,title,content,source_url,status')
      .eq('status', 'published')
      .order('created_at', { ascending: false })
      .limit(300);
    if (!error && Array.isArray(data)) {
      postsCache = { at: Date.now(), rows: data.map((r) => ({ id: socialPostKey(r) || r.id, title: r.title || '', content: r.content || '' })) };
    }
  } catch {
    // dùng bản nhớ cũ
  }
  return postsCache.rows;
}

/**
 * Gắn dữ liệu cho ô tìm kiếm: ngoài những gì App đã có (trang, chiến dịch, lịch, nhân sự, giao dịch) còn nạp
 * câu hỏi thường gặp, nội dung trang Giới thiệu, bài trên bảng tin, tổ chức tin tưởng và hành trình. Chỉ nạp khi hộp tìm kiếm mở.
 */
export default function SearchPaletteHost({ open, base, isMember = false, ...rest }) {
  const tr = useTr();
  const intro = useIntro();
  const orgs = useTrustedOrgs();
  const journey = useJourney();
  const [faq, setFaq] = useState([]);
  const [posts, setPosts] = useState([]);

  useEffect(() => {
    if (!open) return undefined;
    let alive = true;
    loadFaq()
      .then((r) => alive && setFaq(visibleFaq(r.list, { member: isMember })))
      .catch(() => {});
    fetchPosts().then((r) => alive && setPosts(r));
    return () => {
      alive = false;
    };
  }, [open, isMember]);

  const index = useMemo(
    () => (open ? buildSearchIndex({ ...base, faq, intro, jd: intro && intro.jd, posts, orgs, journey, tr }) : []),
    [open, base, faq, intro, posts, orgs, journey, tr]
  );

  return <SearchPalette open={open} index={index} {...rest} />;
}
