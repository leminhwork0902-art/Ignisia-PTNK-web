import { createClient } from '@supabase/supabase-js';

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL?.trim();
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY?.trim();

export const isSupabaseConfigured = Boolean(supabaseUrl && supabaseAnonKey);

export const supabase = isSupabaseConfigured
  ? createClient(supabaseUrl, supabaseAnonKey, {
      auth: {
        persistSession: true,
        autoRefreshToken: true,
        detectSessionInUrl: true,
      },
    })
  : null;

export function checkIsAdminEmail(email, extraAdminEmails = []) {
  if (!email) return false;
  const normalizedEmail = email.trim().toLowerCase();
  const envRaw = import.meta.env.VITE_ADMIN_EMAILS?.trim() || '';
  const envList = envRaw
    .split(',')
    .map((item) => item.trim().toLowerCase())
    .filter(Boolean);
  const customList = Array.isArray(extraAdminEmails)
    ? extraAdminEmails.map((item) => String(item).trim().toLowerCase()).filter(Boolean)
    : [];
  const allowList = [...new Set([...envList, ...customList])];

  if (allowList.length === 0) return false;
  return allowList.includes(normalizedEmail);
}

/**
 * Phân quyền 3 cấp cho IGNISIA PTNK:
 * - 'manager': Ban Điều Hành (Executive), Web Dev, hoặc Head / Vice Head từng ban
 * - 'member': Thành viên chính thức thuộc các ban trong CLB
 * - 'public': Khách bên ngoài (không thấy không gian nội bộ CLB)
 */
export function getUserAccessInfo(user, orgMembers = [], clubConfig = {}) {
  if (!user || !user.email) {
    return {
      level: 'public',
      isManager: false,
      isSuperManager: false,
      isClubMember: false,
      department: '',
      roleLabel: 'Khách / Nhà hảo tâm',
    };
  }

  const email = user.email.trim().toLowerCase();
  const isSuperAdmin = checkIsAdminEmail(email, clubConfig?.adminEmails || []);

  // 1. Kiểm tra danh sách email cấp quyền thủ công trong Cài đặt CLB
  const accessList = Array.isArray(clubConfig?.memberAccessList)
    ? clubConfig.memberAccessList
    : [];
  const manualMatch = accessList.find(
    (item) => String(item.email || '').trim().toLowerCase() === email
  );

  // 2. Kiểm tra trong danh sách nhân sự orgMembers (nếu có trường email)
  const orgMatch = Array.isArray(orgMembers)
    ? orgMembers.find((m) => String(m.email || '').trim().toLowerCase() === email)
    : null;

  const matchedRole = manualMatch?.role || orgMatch?.role || '';
  const matchedDept = manualMatch?.department || orgMatch?.department || '';
  const normalizedRole = matchedRole.trim().toLowerCase();
  const isHeadOrExec =
    normalizedRole === 'president' ||
    normalizedRole === 'vice president' ||
    normalizedRole === 'head' ||
    normalizedRole === 'vice head';

  if (isSuperAdmin) {
    return {
      level: 'manager',
      isManager: true,
      isSuperManager: true,
      isClubMember: true,
      department: matchedDept || 'ALL',
      roleLabel: matchedRole ? `${matchedRole} • ${matchedDept}` : 'Ban Điều Hành / Web Dev',
    };
  }

  if (isHeadOrExec) {
    return {
      level: 'manager',
      isManager: true,
      isSuperManager: matchedDept === 'EXECUTIVE' || matchedDept === 'WEB DEVELOPER',
      isClubMember: true,
      department: matchedDept || 'ALL',
      roleLabel: `${matchedRole} • ${matchedDept}`,
    };
  }

  if (manualMatch || orgMatch) {
    return {
      level: 'member',
      isManager: false,
      isSuperManager: false,
      isClubMember: true,
      department: matchedDept || 'Thành viên CLB',
      roleLabel: `Thành viên • ${matchedDept || 'IGNISIA PTNK'}`,
    };
  }

  return {
    level: 'public',
    isManager: false,
    isSuperManager: false,
    isClubMember: false,
    department: '',
    roleLabel: user.roleLabel || 'Nhà hảo tâm / Khách',
  };
}