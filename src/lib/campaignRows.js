import { useCallback, useEffect, useState } from 'react';
import { isSupabaseConfigured, supabase } from './supabaseClient';

/**
 * Đọc các dòng của một bảng theo chiến dịch và tự làm mới khi có thay đổi (Realtime) hoặc sau mỗi 90 giây khi tab đang mở.
 * Bảng chưa tạo (chưa chạy dot-10b.sql) thì trả danh sách rỗng, không báo lỗi.
 */
export function useCampaignRows(table, campaignId, { select = '*', order = 'created_at' } = {}) {
  const [rows, setRows] = useState([]);
  const [status, setStatus] = useState(isSupabaseConfigured && supabase ? 'loading' : 'offline');

  const load = useCallback(async () => {
    if (!isSupabaseConfigured || !supabase || !campaignId) return;
    try {
      const { data, error } = await supabase
        .from(table)
        .select(select)
        .eq('campaign_id', String(campaignId))
        .order(order, { ascending: false })
        .limit(100);
      if (error) {
        setStatus('error');
        return;
      }
      setRows(Array.isArray(data) ? data : []);
      setStatus('ready');
    } catch {
      setStatus('error');
    }
  }, [table, campaignId, select, order]);

  useEffect(() => {
    if (!isSupabaseConfigured || !supabase || !campaignId) return undefined;
    load();
    let channel = null;
    let timer = null;
    let debounce = null;
    const again = () => {
      if (debounce) return;
      debounce = setTimeout(() => {
        debounce = null;
        load();
      }, 300);
    };
    try {
      channel = supabase
        .channel(`cr-${table}-${campaignId}`)
        .on('postgres_changes', { event: '*', schema: 'public', table, filter: `campaign_id=eq.${campaignId}` }, again)
        .subscribe();
    } catch {
      channel = null;
    }
    timer = setInterval(() => {
      if (typeof document === 'undefined' || document.visibilityState === 'visible') load();
    }, 90000);
    return () => {
      if (timer) clearInterval(timer);
      if (debounce) clearTimeout(debounce);
      try {
        if (channel) supabase.removeChannel(channel);
      } catch {
        // bỏ qua
      }
    };
  }, [table, campaignId, load]);

  return { rows, status, reload: load };
}
