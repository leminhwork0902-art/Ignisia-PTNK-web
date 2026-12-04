import crypto from 'node:crypto';
import { createClient } from '@supabase/supabase-js';

function isValidSecret(provided, expected) {
  if (!provided || !expected) return false;
  const a = Buffer.from(provided, 'utf8');
  const b = Buffer.from(expected, 'utf8');
  if (a.length !== b.length) return false;
  return crypto.timingSafeEqual(a, b);
}

const MAX_INCOMING_ROWS = 5000;
const ID_CHUNK_SIZE = 200;

function safeHttpUrl(value) {
  const raw = String(value || '').trim();
  if (!raw) return '';
  try {
    const parsed = new URL(raw);
    return parsed.protocol === 'https:' || parsed.protocol === 'http:' ? parsed.toString() : '';
  } catch {
    return '';
  }
}

function chunk(list, size) {
  const out = [];
  for (let i = 0; i < list.length; i += size) out.push(list.slice(i, i + size));
  return out;
}

export default async function handler(req, res) {
  res.setHeader('Cache-Control', 'no-store');
  res.setHeader('X-Content-Type-Options', 'nosniff');

  if (req.method !== 'GET' && req.method !== 'POST') {
    return res.status(405).json({ ok: false, error: 'Method Not Allowed' });
  }

  const expectedSecret = (process.env.CRON_SECRET || '').trim();
  const authHeader = String(req.headers.authorization || '');
  const bearerSecret = authHeader.startsWith('Bearer ')
    ? authHeader.slice(7).trim()
    : '';
  // Mặc định chỉ nhận bí mật qua header (Vercel Cron tự gửi "Authorization: Bearer <CRON_SECRET>").
  // Đưa bí mật lên URL (?secret=) sẽ làm nó lọt vào nhật ký truy cập và lịch sử trình duyệt,
  // nên chỉ bật khi thật sự cần bằng ALLOW_QUERY_SECRET=true.
  const allowQuerySecret = process.env.ALLOW_QUERY_SECRET === 'true';
  const providedSecret = String(
    bearerSecret ||
      req.headers['x-sync-secret'] ||
      req.headers['x-cron-secret'] ||
      (allowQuerySecret ? req.query?.secret : '') ||
      ''
  ).trim();

  if (!isValidSecret(providedSecret, expectedSecret)) {
    return res
      .status(401)
      .json({ ok: false, error: 'Unauthorized: Invalid CRON_SECRET' });
  }

  const appsScriptUrl = process.env.APPS_SCRIPT_URL?.trim();
  const supabaseUrl = (
    process.env.SUPABASE_URL || process.env.VITE_SUPABASE_URL
  )?.trim();
  const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY?.trim();

  if (!appsScriptUrl || !supabaseUrl || !serviceRoleKey) {
    return res.status(500).json({
      ok: false,
      error:
        'Thiếu biến môi trường APPS_SCRIPT_URL, SUPABASE_URL hoặc SUPABASE_SERVICE_ROLE_KEY.',
    });
  }

  try {
    // 1. Lấy dữ liệu sao kê mới nhất từ Google Apps Script (timeout 15s)
    const sheetRes = await fetch(appsScriptUrl, {
      signal: AbortSignal.timeout(15000),
    });
    if (!sheetRes.ok) {
      throw new Error(`Apps Script trả về mã lỗi ${sheetRes.status}`);
    }

    const payload = await sheetRes.json();
    const incoming = Array.isArray(payload.transactions)
      ? payload.transactions.slice(0, MAX_INCOMING_ROWS)
      : [];

    if (incoming.length === 0) {
      return res.status(200).json({
        ok: true,
        fetched: 0,
        inserted: 0,
        message: 'Không có giao dịch nào từ Google Sheets.',
      });
    }

    const supabaseAdmin = createClient(supabaseUrl, serviceRoleKey, {
      auth: { persistSession: false },
    });

    // 2. Delta Sync: Chỉ lấy cột transaction_id đang có để lọc trùng
    const normalizedRows = incoming
      .map((tx) => {
        const txId = String(tx.transaction_id || tx.id || '').trim();
        if (!txId) return null;
        return {
          transaction_id: txId,
          tx_date: String(tx.date || '').trim(),
          tx_type: tx.type === 'OUT' ? 'OUT' : 'IN',
          sender: String(tx.sender || 'Ẩn danh').trim(),
          note: String(tx.note || '').trim(),
          campaign: String(tx.campaign || 'Quỹ chung IGNISIA').trim(),
          amount: Math.max(0, Number(tx.amount) || 0),
          receipt_url: safeHttpUrl(
            tx.receiptUrl || tx.receipt || tx.chung_tu || tx.hoa_don || tx.proof
          ),
        };
      })
      .filter(Boolean);

    // Chia nhỏ danh sách mã giao dịch để câu truy vấn không vượt giới hạn độ dài URL
    const incomingIds = normalizedRows.map((r) => r.transaction_id);
    const existingIdSet = new Set();
    for (const idChunk of chunk(incomingIds, ID_CHUNK_SIZE)) {
      const { data: existingRows, error: selectErr } = await supabaseAdmin
        .from('transactions')
        .select('transaction_id')
        .in('transaction_id', idChunk);

      if (selectErr) {
        throw new Error(`Lỗi truy vấn Supabase: ${selectErr.message}`);
      }
      (existingRows || []).forEach((row) => existingIdSet.add(String(row.transaction_id)));
    }
    const deltaRows = normalizedRows.filter(
      (row) => !existingIdSet.has(row.transaction_id)
    );

    if (deltaRows.length > 0) {
      const { error: insertErr } = await supabaseAdmin
        .from('transactions')
        .upsert(deltaRows, {
          onConflict: 'transaction_id',
          ignoreDuplicates: true,
        });

      if (insertErr) {
        throw new Error(`Lỗi ghi giao dịch mới: ${insertErr.message}`);
      }
    }

    return res.status(200).json({
      ok: true,
      fetched: normalizedRows.length,
      inserted: deltaRows.length,
      syncedAt: new Date().toISOString(),
    });
  } catch (err) {
    console.error('[sync-statement]', err?.message || err);
    return res.status(500).json({
      ok: false,
      error: 'Đồng bộ sao kê thất bại. Xem nhật ký hàm trên Vercel để biết chi tiết.',
    });
  }
}