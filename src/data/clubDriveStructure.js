// Tự động chuyển mọi link Google Drive / Docs / Sheets sang link nhúng xem thu nhỏ
export function toDrivePreviewUrl(rawUrl, explicitType = '') {
  if (!rawUrl) return '';
  const url = rawUrl.trim();

  // Dạng https://docs.google.com/(document|spreadsheets|presentation)/d/<ID>/...
  const docsMatch = url.match(
    /https:\/\/docs\.google\.com\/(document|spreadsheets|presentation)\/d\/([a-zA-Z0-9_-]+)/
  );
  if (docsMatch) {
    return `https://docs.google.com/${docsMatch[1]}/d/${docsMatch[2]}/preview`;
  }

  // Dạng https://drive.google.com/drive/folders/<ID>
  const folderMatch = url.match(
    /https:\/\/drive\.google\.com\/drive\/(?:u\/\d+\/)?folders\/([a-zA-Z0-9_-]+)/
  );
  if (folderMatch) {
    return `https://drive.google.com/embeddedfolderview?id=${folderMatch[1]}#list`;
  }

  // Dạng https://drive.google.com/open?id=<ID> hoặc /file/d/<ID>
  const idMatch =
    url.match(/[?&]id=([a-zA-Z0-9_-]+)/) ||
    url.match(/https:\/\/drive\.google\.com\/file\/d\/([a-zA-Z0-9_-]+)/);

  if (idMatch) {
    const driveId = idMatch[1];
    // ID thư mục Google Drive dài <= 35 ký tự; ID file Docs/Sheets/Slides dài 44 ký tự
    const isFolder = explicitType === 'folder' || driveId.length <= 35;
    return isFolder
      ? `https://drive.google.com/embeddedfolderview?id=${driveId}#list`
      : `https://drive.google.com/file/d/${driveId}/preview`;
  }

  return url;
}

export const ROOT_CLUB_DRIVE = {
  title: 'INS | TOÀN CLB | DRIVE TỔNG',
  subtitle: 'Hệ thống lưu trữ & tài liệu vận hành nội bộ IGNISIA PTNK',
  url: 'https://drive.google.com/drive/folders/1CcbcffCn9luWxGTMsS0jCYRLtXyH0C6v?usp=sharing',
  sharedSheet: {
    title: 'INS | KẾ HOẠCH TRUYỀN THÔNG (Tổng)',
    url: 'https://drive.google.com/open?id=1Yy4bSrUfPO9HH3bm58p8ar9spJvessN0i_Xzs2d8Tlg&usp=drive_copy',
  },
};

// accessType:
// - 'BOD_ONLY': Chỉ Ban Điều Hành (isSuperManager / managedDept === 'ALL') được truy cập
// - 'DEPARTMENT': BOD + Thành viên đúng phân ban được truy cập
export const CLUB_DRIVE_SECTIONS = [
  // ==================== NHÓM PHÂN BAN ====================
  {
    id: 'dept-logs',
    label: 'INS | PHÂN BAN | LOGS',
    shortName: 'LOGS',
    accessType: 'DEPARTMENT',
    allowedDepartments: ['LOGS'],
    folderUrl: 'https://drive.google.com/open?id=1iuJBiLBKXNLIcmOLr9-bW4JcCqmo8QMp&usp=drive_copy',
    quickNotes: [
      'Hoàn thành khảo sát tốt nhất 1–2 ngày sau khi nhận task (quá 4 ngày chưa fill sheet sẽ chuyển task).',
      'Khảo sát tối thiểu 5 nguồn bán; ghi rõ quy cách combo/thùng ở cột Mô tả.',
      'Chỉ mua khi có duyệt từ Head/Vice/BOD; báo trước nếu cần CLB thanh toán trực tiếp.',
      'Chủ động báo hoạt động đã làm cho HR để cộng điểm.',
    ],
    items: [
      {
        id: 'logs-training',
        title: 'INS | LOGS | TRAINING',
        type: 'file',
        url: 'https://drive.google.com/open?id=1nNmu7m25_Txc8E9-H2bn2Z7F_4cnhLtVxKJR6FpXP1s&usp=drive_copy',
      },
      {
        id: 'logs-ks-vatdung',
        title: 'INS | LOGS | KHẢO SÁT VẬT DỤNG WORKSHOP SPRINGLEBELL',
        type: 'file',
        url: 'https://drive.google.com/open?id=1pQ0VlNn1M2jqQngnfAlTLwvohy6QiNO1iyz9690f7NI&usp=drive_copy',
      },
      {
        id: 'logs-ks-banh',
        title: 'INS | LOGS | KHẢO SÁT BÁNH BONDING',
        type: 'file',
        url: 'https://drive.google.com/open?id=106i6g44H28odUyqUuZwZMK6wMt8ldK-sFI9LXgYwtR8&usp=drive_copy',
      },
      {
        id: 'logs-dutru',
        title: 'INS | LOGS | DỰ TRÙ KINH PHÍ WORKSHOP SPRINGLEBELL',
        type: 'file',
        url: 'https://drive.google.com/open?id=10ltrXPkNr-z-4hxegoTdWDVuJyan06W0RtSvdd2DBx0&usp=drive_copy',
      },
      {
        id: 'logs-phancong',
        title: 'INS | LOGS | PHÂN CÔNG TASK',
        type: 'file',
        url: 'https://drive.google.com/open?id=10BMftud_IwUvAv_I6BSRtZV698iEyuOe3WHgUQpTf5o&usp=drive_copy',
      },
      {
        id: 'logs-saoke',
        title: 'INS | LOGS | SAO KÊ',
        type: 'file',
        url: 'https://drive.google.com/open?id=1znMXZYgquWjCInZ-ZWR0t-XR7cJgua9_q0mI096SEo8&usp=drive_copy',
      },
    ],
  },
  {
    id: 'dept-hcns',
    label: 'INS | PHÂN BAN | HCNS',
    shortName: 'HCNS',
    accessType: 'DEPARTMENT',
    allowedDepartments: ['HCNS', 'HR', 'ER', 'HR - ER'],
    folderUrl: 'https://drive.google.com/open?id=15v5srHnaR6Ga4a7MNa9t3PC7K0gYdZSs&usp=drive_copy',
    items: [
      {
        id: 'hcns-training',
        title: 'INS | HCNS | TÀI LIỆU TRAINING',
        type: 'folder',
        url: 'https://drive.google.com/open?id=1ybHN8TAEk82wPF5mpsg6fucVKTVcd_2n&usp=drive_copy',
      },
      {
        id: 'hcns-diemcong',
        title: 'INS | HCNS | KEEP TRACK ĐIỂM CỘNG',
        type: 'file',
        url: 'https://drive.google.com/open?id=1-6wlqxEGcERjtvbn5mkjNCGYu-sWfFd7sCciUVpwYtk&usp=drive_copy',
      },
      {
        id: 'hcns-er-mp',
        title: 'INS | HCNS | ER MASTERPLAN',
        type: 'file',
        url: 'https://drive.google.com/open?id=1xFIyhlRgaVPpfw39caQkAMqfF9cHh64wrfjY_pg_O_Y&usp=drive_copy',
      },
      {
        id: 'hcns-kt-ntt',
        title: 'INS | HCNS | KEEP TRACK NTT',
        type: 'folder',
        url: 'https://drive.google.com/open?id=1VOAGFXW4DJAgKD787BK0H11WAynyEcV5&usp=drive_copy',
      },
      {
        id: 'hcns-ntt-ws',
        title: 'INS | HCNS | NTT WORKSHOP SPRINGLEBELL',
        type: 'folder',
        url: 'https://drive.google.com/open?id=1n4WfFRjvhQgRNZsVqXXHr08R9rYxghIv&usp=drive_copy',
      },
      {
        id: 'hcns-er-mat',
        title: 'INS | HCNS | ER MATERIALS',
        type: 'folder',
        url: 'https://drive.google.com/open?id=1MwOmCJhgWKgpXLUnPdmzCmbyyrruIhO5&usp=drive_copy',
      },
      {
        id: 'hcns-bt-er',
        title: 'INS | HCNS | BÀI TẬP ER',
        type: 'folder',
        url: 'https://drive.google.com/open?id=181Z_LJDNBhO3AboQsZX5GChezW7igP0C&usp=drive_copy',
      },
      {
        id: 'hcns-mm',
        title: 'INS | HCNS | TỔNG HỢP MEETING MINUTES',
        type: 'folder',
        url: 'https://drive.google.com/open?id=1RBOr2090c97PKbLrw4d3J7sXKQOupEMH&usp=drive_copy',
      },
      {
        id: 'hcns-thungo',
        title: 'INS | HCNS | TỔNG HỢP THƯ NGỎ',
        type: 'folder',
        url: 'https://drive.google.com/open?id=15xK7vvIPFtPe-L3vTOPn149wbps7oLxF&usp=drive_copy',
      },
    ],
  },
  {
    id: 'dept-design',
    label: 'INS | PHÂN BAN | DESIGN',
    shortName: 'DESIGN',
    accessType: 'DEPARTMENT',
    allowedDepartments: ['DESIGN'],
    folderUrl: 'https://drive.google.com/open?id=1RwJ8-zt34WJOJ5__83azVWprJUhnJoya&usp=drive_copy',
    items: [
      {
        id: 'des-training',
        title: "INS'27 | DESIGN | TÀI LIỆU TRAINING",
        type: 'file',
        url: 'https://drive.google.com/open?id=1nSdDWAWE4tupSydWfiImtNqOndQBqZulkG6-Oz--Bv0&usp=drive_copy',
      },
    ],
  },
  {
    id: 'dept-photo',
    label: 'INS | PHÂN BAN | PHOTO',
    shortName: 'PHOTO',
    accessType: 'DEPARTMENT',
    allowedDepartments: ['PHOTO', 'PHOTOGRAPHY'],
    folderUrl: 'https://drive.google.com/open?id=1LGXUGFFjx6bX_in38CenLkMOg-jIYCqT&usp=drive_copy',
    items: [
      {
        id: 'photo-training',
        title: 'INS | PHOTO | TRAINING',
        type: 'file',
        url: 'https://drive.google.com/open?id=1p0cNGmrb0lvr54gf7RgO6Lw1Mnxw14U_g75rx_qsE6A&usp=drive_copy',
      },
      {
        id: 'photo-chuyenmon',
        title: 'TÀI LIỆU CHUYÊN MÔN',
        type: 'folder',
        url: 'https://drive.google.com/open?id=1I3sfEJD00tmXyfxdor1I-1goOSOV3RXR&usp=drive_copy',
      },
      {
        id: 'photo-2011',
        title: 'INS | PHOTO | 20/11',
        type: 'folder',
        url: 'https://drive.google.com/open?id=180H_G6nfHTHH77XRtfL3eg6atmEQ_nC_&usp=drive_copy',
      },
      {
        id: 'photo-30nam',
        title: 'INS | PHOTO | 30 NĂM PTNK',
        type: 'folder',
        url: 'https://drive.google.com/open?id=1ork38kdxJgXWMnBFldY-123VeqFjjrKJ&usp=drive_copy',
      },
      {
        id: 'photo-ttws',
        title: 'INS | PHOTO | CHUỖI TT WORKSHOP',
        type: 'folder',
        url: 'https://drive.google.com/open?id=1JNGgBijendiG9hOKMZZeA1CxqQLnQUFg&usp=drive_copy',
      },
      {
        id: 'photo-merch',
        title: 'INS | PHOTO | PRE-ORDER MERCH',
        type: 'folder',
        url: 'https://drive.google.com/open?id=11Rp3dplMK-E-HrYI-PWxTCopLexFX8Rs&usp=drive_copy',
      },
    ],
  },
  {
    id: 'dept-pr',
    label: 'INS | PHÂN BAN | PR',
    shortName: 'PR',
    accessType: 'DEPARTMENT',
    allowedDepartments: ['PR'],
    folderUrl: 'https://drive.google.com/open?id=1gRtbanKcd3nLJT3wfo9tljag1vaV8EEn&usp=drive_copy',
    items: [
      {
        id: 'pr-tiktok',
        title: 'INS | PR | TIKTOK',
        type: 'folder',
        url: 'https://drive.google.com/open?id=1eKbbYZJQOcRLt5FhOOfuyY8f87lEf7Jp&usp=drive_copy',
      },
      {
        id: 'pr-khtt',
        title: 'INS | KẾ HOẠCH TRUYỀN THÔNG',
        type: 'file',
        url: 'https://drive.google.com/open?id=1Yy4bSrUfPO9HH3bm58p8ar9spJvessN0i_Xzs2d8Tlg&usp=drive_copy',
      },
    ],
  },
  {
    id: 'dept-content',
    label: 'INS | PHÂN BAN | CONTENT',
    shortName: 'CONTENT',
    accessType: 'DEPARTMENT',
    allowedDepartments: ['CONTENT'],
    folderUrl: 'https://drive.google.com/open?id=1L17bp-rHLILIbQVXXuRVnKYIYoLpeJbt&usp=drive_copy',
    emptyNote:
      'Ban Content hiện trao đổi và lưu trữ bài viết trực tiếp trên nhóm Facebook của CLB (bạn vẫn có thể mở thư mục Drive của ban ở nút góc phải).',
    items: [],
  },

  // ==================== NHÓM CHỈ DÀNH CHO BOD ====================
  {
    id: 'bod-ao',
    label: 'INS | BOD | ÁO CLB',
    shortName: 'ÁO',
    accessType: 'BOD_ONLY',
    allowedDepartments: [],
    folderUrl: 'https://drive.google.com/open?id=171QfjghtEjl3v8_1UJiVIpy2TSh4isCQ&usp=drive_copy',
    items: [
      {
        id: 'ao-design',
        title: 'INS | DESIGN ÁO',
        type: 'folder',
        url: 'https://drive.google.com/open?id=14noqKHYdtbyQQ8Z4MXLCh8IgXELNPYa5&usp=drive_copy',
      },
      {
        id: 'ao-clb',
        title: 'INS | ÁO CLB',
        type: 'file',
        url: 'https://drive.google.com/open?id=1E4CNPuQmVJfRg5ML7iIYu7MbKFCJPmW13BYH1yXrRGM&usp=drive_copy',
      },
      {
        id: 'ao-keeptrack',
        title: 'INS | KEEP TRACK THANH TOÁN ÁO CLB',
        type: 'file',
        url: 'https://drive.google.com/open?id=1Yjum3q8UAlASZ8I36VV3I0VkWOPOnxdZPpOv_TEKC40&usp=drive_copy',
      },
    ],
  },
  {
    id: 'bod-tong-hop',
    label: 'INS | BOD | TỔNG HỢP',
    shortName: 'TỔNG HỢP',
    accessType: 'BOD_ONLY',
    allowedDepartments: [],
    folderUrl: 'https://drive.google.com/open?id=1_hGEoA2uqe_o6w8aoCH4PqufJwqszFKN&usp=drive_copy',
    items: [
      {
        id: 'th-directory',
        title: 'INS | DIRECTORY GEN 4.0',
        type: 'file',
        url: 'https://drive.google.com/open?id=1bMEC9qykoAwgrCfkGtusjeN91PKDFgCYNH8bhO8Zaok&usp=drive_copy',
      },
      {
        id: 'th-masterplan',
        title: 'INS | MASTERPLAN',
        type: 'file',
        url: 'https://drive.google.com/open?id=1EurG5vUaFD223Gz_s_j3us4bwXUfvLEiL4zVS2k5qm0&usp=drive_copy',
      },
      {
        id: 'th-logo',
        title: 'INS | LOGO',
        type: 'folder',
        url: 'https://drive.google.com/open?id=1SyFOtn6-D0ir7OdiH22P96E4UqYm2nlg&usp=drive_copy',
      },
      {
        id: 'th-tuyentv',
        title: 'INS | TUYỂN THÀNH VIÊN',
        type: 'folder',
        url: 'https://drive.google.com/open?id=1kEHNHDEvNNY9PCcyedW9zxOZPaSQSnDB&usp=drive_copy',
      },
    ],
  },
  {
    id: 'bod-workshop',
    label: 'INS | BOD | WORKSHOP',
    shortName: 'WORKSHOP',
    accessType: 'BOD_ONLY',
    allowedDepartments: [],
    folderUrl: 'https://drive.google.com/open?id=1lP2j_2PMpVC1jjvk09Nxroqe7ArlhP1l&usp=drive_copy',
    items: [
      {
        id: 'ws-idea',
        title: 'INS | IDEA WORKSHOP',
        type: 'file',
        url: 'https://drive.google.com/open?id=1gWA3rBVl1h_nNMwTrQvwo-_8g8447tMe1t5b8CeERHg&usp=drive_copy',
      },
      {
        id: 'ws-masterplan',
        title: 'INS | WS MASTERPLAN',
        type: 'file',
        url: 'https://drive.google.com/open?id=1XIzTaVpW_cCuJJMRj3-amV7ibC_BgzETm65V9Z2y-VY&usp=drive_copy',
      },
      {
        id: 'ws-khtt',
        title: 'INS | KẾ HOẠCH TRUYỀN THÔNG',
        type: 'file',
        url: 'https://drive.google.com/open?id=1Yy4bSrUfPO9HH3bm58p8ar9spJvessN0i_Xzs2d8Tlg&usp=drive_copy',
      },
    ],
  },
];