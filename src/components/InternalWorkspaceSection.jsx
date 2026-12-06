import React, { useEffect, useMemo, useState } from 'react';
import {
  ArrowDown,
  ArrowUp,
  AtSign,
  Calendar,
  Check,
  CheckCircle2,
  CheckSquare,
  Copy,
  Edit3,
  ExternalLink,
  FileSpreadsheet,
  FileText,
  Filter,
  Flag,
  Flame,
  FolderKanban,
  Globe,
  HardDrive,
  Heart,
  Image as ImageIcon,
  Layers,
  Link2,
  ListChecks,
  Loader2,
  MapPin,
  Megaphone,
  MessageCircle,
  PanelTopOpen,
  Pin,
  Plus,
  Search,
  Send,
  ShieldCheck,
  Smile,
  Sparkles,
  Square,
  Trash2,
  Upload,
  UserCheck,
  Users,
  X,
} from 'lucide-react';
import { CLUB_CONFIG } from '../data/clubConfig';
import { DEPARTMENT_LABELS, DEPARTMENT_ORDER } from '../data/orgMembers';
import { optimizeCloudinaryUrl, uploadImageToCloudinary } from '../lib/cloudinary';
import ClubDriveHub from './ClubDriveHub';
import { formatVnHm, getTodayVn } from '../lib/time';

import { safeEmbedUrl, safeUrl } from '../lib/safeUrl';
import { translateNow } from '../lib/i18n';
import CommentThread, { CommentCountLabel } from './CommentThread';
import { goToProfile, useAuthorsByEmail } from '../lib/profileApi';
import { sortAnnouncements } from '../lib/sortByTime';
import { noticeDialog } from '../lib/dialog';
import { useTr } from '../lib/tr';
import { blocksWithProgress, toggleOverlay } from '../lib/taskProgress';
import TaskSubmissionPanel, { PendingReviewQueue } from './TaskSubmissionPanel';
import { DeadlineBadge, ProgressBar, TaskCompactViews, TaskStatsPanel, ViewSwitch } from './TaskExtras';

/** Ảnh người đăng ở đầu bài. Biết tên người dùng thì bấm vào được để mở trang cá nhân. */
function PostAuthorAvatar({ src, name, onOpen, label }) {
  const body = src ? (
    <img
      src={optimizeCloudinaryUrl(src, 'f_auto,q_auto,w_96,h_96,c_fill,g_face')}
      alt={name}
      loading="lazy"
      referrerPolicy="no-referrer"
      className="h-10 w-10 shrink-0 rounded-full object-cover ring-2 ring-orange-100"
    />
  ) : (
    <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-orange-100 text-sm font-extrabold text-[#FF6B2C]">
      {(name || 'I').charAt(0).toUpperCase()}
    </div>
  );
  if (!onOpen) return body;
  return (
    <button
      type="button"
      onClick={onOpen}
      aria-label={label}
      title={label}
      className="shrink-0 rounded-full outline-none transition hover:opacity-90 focus-visible:ring-2 focus-visible:ring-[#FF6B2C]"
    >
      {body}
    </button>
  );
}

const STATUS_META = {
  todo: {
    label: 'Cần làm',
    badge: 'bg-slate-100 text-slate-700 border-slate-200',
    dot: 'bg-slate-400',
  },
  in_progress: {
    label: 'Đang thực hiện',
    badge: 'bg-sky-50 text-sky-700 border-sky-200',
    dot: 'bg-sky-500',
  },
  review: {
    label: 'Chờ duyệt',
    badge: 'bg-amber-50 text-amber-800 border-amber-200',
    dot: 'bg-amber-500',
  },
  done: {
    label: 'Hoàn thành',
    badge: 'bg-emerald-50 text-emerald-700 border-emerald-200',
    dot: 'bg-emerald-500',
  },
};

const PRIORITY_META = {
  urgent: {
    label: 'Khẩn cấp',
    badge: 'bg-rose-50 text-rose-700 border-rose-200',
  },
  high: {
    label: 'Ưu tiên cao',
    badge: 'bg-orange-50 text-[#FF6B2C] border-orange-200',
  },
  normal: {
    label: 'Tiêu chuẩn',
    badge: 'bg-slate-50 text-slate-600 border-slate-200',
  },
};

const TASK_BLOCK_TYPES = [
  { type: 'checklist', label: 'Checklist đầu việc', icon: ListChecks },
  { type: 'note', label: 'Ghi chú / Tiêu chuẩn', icon: FileText },
  { type: 'image', label: 'Ảnh mẫu / Reference', icon: ImageIcon },
  { type: 'link', label: 'Link Sheet / Docs thêm', icon: Link2 },
];

const POST_BG_THEMES = [
  { id: 'none', label: 'Mặc định', className: '' },
  {
    id: 'ignisia',
    label: 'Cam lửa',
    className: 'bg-gradient-to-br from-[#FF7B39] via-[#FF6B2C] to-[#E11D48] text-white',
  },
  {
    id: 'sunset',
    label: 'Hoàng hôn',
    className: 'bg-gradient-to-br from-amber-500 via-orange-500 to-rose-500 text-white',
  },
  {
    id: 'ocean',
    label: 'Xanh hy vọng',
    className: 'bg-gradient-to-br from-sky-500 via-blue-600 to-indigo-600 text-white',
  },
  {
    id: 'emerald',
    label: 'Xanh lá',
    className: 'bg-gradient-to-br from-emerald-500 via-teal-600 to-cyan-700 text-white',
  },
  {
    id: 'night',
    label: 'Đêm sao PTNK',
    className: 'bg-gradient-to-br from-slate-800 via-indigo-950 to-slate-900 text-white',
  },
];

const POST_FEELINGS = [
  '🔥 đang tràn đầy nhiệt huyết',
  '💖 cảm thấy hạnh phúc & tự hào',
  '🎉 đang ăn mừng cột mốc mới',
  '☕ đang chạy deadline cùng ban',
  '📸 đang tác nghiệp tại hiện trường',
  '🌟 háo hức cho chuyến đi sắp tới',
];

const POST_LOCATIONS = [
  'Trường PTNK, Cơ sở 1 (Quận 5)',
  'Trường PTNK, Cơ sở 2 (Thủ Đức)',
  'Họp Online Google Meet',
  'Điểm trao quà thiện nguyện',
];

const DEPARTMENTS_WITHOUT_ALL = DEPARTMENT_ORDER.filter((d) => d !== 'ALL');

function createTaskBlock(type) {
  const id = `tblk-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
  switch (type) {
    case 'checklist':
      return {
        id,
        type: 'checklist',
        title: 'Danh sách đầu việc cần làm',
        items: [{ id: `chk-${Date.now()}`, text: '', done: false }],
      };
    case 'note':
      return { id, type: 'note', title: 'Lưu ý / Tiêu chuẩn bàn giao', text: '' };
    case 'image':
      return { id, type: 'image', url: '', caption: '' };
    case 'link':
      return { id, type: 'link', label: 'Google Sheet / Docs bổ sung', url: '' };
    default:
      return { id, type: 'note', title: '', text: '' };
  }
}

function toEmbeddableWorkspaceUrl(rawUrl) {
  if (!rawUrl) return '';
  const url = rawUrl.trim();
  const docMatch = url.match(
    /https:\/\/docs\.google\.com\/(document|spreadsheets|presentation)\/d\/([a-zA-Z0-9_-]+)/
  );
  if (docMatch) {
    return `https://docs.google.com/${docMatch[1]}/d/${docMatch[2]}/edit?rm=minimal`;
  }
  if (url.includes('docs.google.com/forms/')) {
    return url.includes('?') ? `${url}&embedded=true` : `${url}?embedded=true`;
  }
  const driveFileMatch = url.match(/https:\/\/drive\.google\.com\/file\/d\/([a-zA-Z0-9_-]+)/);
  if (driveFileMatch) {
    return `https://drive.google.com/file/d/${driveFileMatch[1]}/preview`;
  }
  const driveFolderMatch = url.match(
    /https:\/\/drive\.google\.com\/drive\/(?:u\/\d+\/)?folders\/([a-zA-Z0-9_-]+)/
  );
  if (driveFolderMatch) {
    return `https://drive.google.com/embeddedfolderview?id=${driveFolderMatch[1]}#list`;
  }
  if (url.includes('canva.com/design/') && !url.includes('embed')) {
    return url.includes('?') ? `${url}&embed` : `${url}?embed`;
  }
  return url;
}

function getTaskResources(task) {
  const list = [];
  if (task?.docUrl && task.docUrl.trim()) {
    list.push({ label: 'Tài liệu chính', url: task.docUrl.trim() });
  }
  if (task?.submissionUrl && task.submissionUrl.trim()) {
    list.push({ label: 'Sản phẩm nộp bài', url: task.submissionUrl.trim() });
  }
  if (Array.isArray(task?.taskBlocks)) {
    task.taskBlocks.forEach((b, idx) => {
      if (b.type === 'link' && b.url && b.url.trim()) {
        list.push({ label: b.label?.trim() || `Tài liệu #${idx + 1}`, url: b.url.trim() });
      }
    });
  }
  return list;
}

export default function InternalWorkspaceSection({
  clubConfig = CLUB_CONFIG,
  currentUser,
  accessInfo,
  orgMembers = [],
  tasks = [],
  announcements = [],
  activeSubTab = 'all',
  onChangeSubTab,
  onSaveTask,
  onDeleteTask,
  onSaveAnnouncement,
  onUpdateAnnouncement,
  onDeleteAnnouncement,
  onUpdateMemberAccessList,
  backendMode = 'legacy',
  onTaskProgress,
  onReload,
}) {
  const tr = useTr();
  // 'tables': dữ liệu ở bảng riêng (dot-6.sql). 'legacy': một khối JSON cũ, giữ giao diện cũ.
  const tablesMode = backendMode === 'tables';
  const [view, setView] = useState('cards');
  const [focusTaskId, setFocusTaskId] = useState('');
  const [commentsOpenId, setCommentsOpenId] = useState('');
  const [reviewTick, setReviewTick] = useState(0);
  const [selectedDept, setSelectedDept] = useState('ALL');
  const [selectedStatus, setSelectedStatus] = useState('ALL');
  const [onlyMine, setOnlyMine] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [visibleTasksCount, setVisibleTasksCount] = useState(15);

  useEffect(() => {
    setVisibleTasksCount(15);
  }, [selectedDept, selectedStatus, onlyMine, searchQuery]);

  // Modal tạo/sửa công việc
  const [taskModal, setTaskModal] = useState({ open: false, task: null });
  const [uploadingTaskBlockId, setUploadingTaskBlockId] = useState('');
  const [taskForm, setTaskForm] = useState({
    title: '',
    description: '',
    department: 'PR',
    assigneeName: '',
    assigneeEmail: '',
    priority: 'normal',
    status: 'todo',
    dueDate: '',
    docUrl: '',
    submissionUrl: '',
    submissionNote: '',
    taskBlocks: [],
    points: 0,
  });

  // Modal làm việc tại chỗ
  const [workspaceViewer, setWorkspaceViewer] = useState({
    open: false,
    task: null,
    resources: [],
    activeIndex: 0,
  });
  const [copiedWorkspaceUrl, setCopiedWorkspaceUrl] = useState(false);

  // Drawer nộp link sản phẩm
  const [submitDrawerTaskId, setSubmitDrawerTaskId] = useState(null);
  const [submissionDraft, setSubmissionDraft] = useState({ url: '', note: '' });

  useEffect(() => {
    if (!workspaceViewer.open) return;
    const onKeyDown = (e) => {
      if (e.key === 'Escape') {
        setWorkspaceViewer({ open: false, task: null, resources: [], activeIndex: 0 });
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [workspaceViewer.open]);

  // Modal Tạo bài viết kiểu Facebook (Bảng tin nội bộ)
  const [postModalOpen, setPostModalOpen] = useState(false);
  const [activeComposerAddon, setActiveComposerAddon] = useState(''); // 'media' | 'feeling' | 'location' | 'tag' | 'milestone' | ''
  const [uploadingPostImage, setUploadingPostImage] = useState(false);
  const [postForm, setPostForm] = useState({
    title: '',
    content: '',
    department: 'ALL',
    pinned: false,
    bgTheme: 'none',
    imageUrl: '',
    feeling: '',
    location: '',
    taggedPeople: '',
    milestone: '',
  });
  const [commentDrafts, setCommentDrafts] = useState({});

  // Panel quản lý danh sách email thành viên CLB
  const [accessDrawerOpen, setAccessDrawerOpen] = useState(false);
  const [newMemberEntry, setNewMemberEntry] = useState({
    email: '',
    fullName: '',
    department: 'PR',
    role: 'Member',
  });

  const isManager = accessInfo?.level === 'manager';
  const isSuperManager = Boolean(accessInfo?.isSuperManager);
  const managedDept = accessInfo?.department || 'ALL';

  const canManageDepartment = (dept) => {
    if (!isManager) return false;
    if (isSuperManager || managedDept === 'ALL') return true;
    return dept === managedDept;
  };

  const canUpdateTaskStatus = (task) => {
    if (isManager) return true;
    const userEmail = (currentUser?.email || '').toLowerCase();
    const userName = (currentUser?.fullName || '').toLowerCase();
    if (task.assigneeEmail && task.assigneeEmail.toLowerCase() === userEmail) return true;
    if (userName && (task.assigneeName || '').toLowerCase().includes(userName)) return true;
    if (accessInfo?.department && accessInfo.department === task.department) return true;
    return false;
  };

  const deptCounts = useMemo(() => {
    const map = { ALL: tasks.length };
    tasks.forEach((t) => {
      map[t.department] = (map[t.department] || 0) + 1;
    });
    return map;
  }, [tasks]);

  const filteredTasks = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const userEmail = (currentUser?.email || '').toLowerCase();
    const userName = (currentUser?.fullName || '').toLowerCase();
    return tasks.filter((t) => {
      if (focusTaskId) return t.id === focusTaskId;
      if (selectedDept !== 'ALL' && t.department !== selectedDept) return false;
      if (selectedStatus !== 'ALL' && t.status !== selectedStatus) return false;
      if (onlyMine) {
        const matchEmail = t.assigneeEmail && t.assigneeEmail.toLowerCase() === userEmail;
        const matchName = userName && (t.assigneeName || '').toLowerCase().includes(userName);
        const matchDept = accessInfo?.department && accessInfo.department === t.department;
        if (!matchEmail && !matchName && !matchDept) return false;
      }
      if (!q) return true;
      return (
        (t.title || '').toLowerCase().includes(q) ||
        (t.description || '').toLowerCase().includes(q) ||
        (t.assigneeName || '').toLowerCase().includes(q) ||
        (t.department || '').toLowerCase().includes(q)
      );
    });
  }, [tasks, selectedDept, selectedStatus, onlyMine, searchQuery, currentUser, accessInfo, focusTaskId]);

  // Bài ghim lên đầu, còn lại bài mới nhất lên trước.
  const sortedPosts = useMemo(() => sortAnnouncements(announcements), [announcements]);

  // Bài cũ chỉ lưu email tác giả: tra hồ sơ (chỉ thành viên CLB tra được) để ảnh và tên bấm vào được.
  const authorEmails = useMemo(
    () => sortedPosts.map((p) => p.authorEmail).filter(Boolean),
    [sortedPosts]
  );
  const authorMap = useAuthorsByEmail(authorEmails);

  const taskSummary = useMemo(() => {
    return {
      total: tasks.length,
      todo: tasks.filter((t) => t.status === 'todo').length,
      inProgress: tasks.filter((t) => t.status === 'in_progress' || t.status === 'review').length,
      done: tasks.filter((t) => t.status === 'done').length,
    };
  }, [tasks]);

  const openCreateTask = () => {
    const defaultDept = !isSuperManager && managedDept !== 'ALL' ? managedDept : 'PR';
    setTaskForm({
      title: '',
      description: '',
      department: defaultDept,
      assigneeName: '',
      assigneeEmail: '',
      priority: 'normal',
      status: 'todo',
      dueDate: '',
      docUrl: '',
      submissionUrl: '',
      submissionNote: '',
      taskBlocks: [],
      points: 0,
    });
    setTaskModal({ open: true, task: null });
  };

  const openEditTask = (task) => {
    setTaskForm({
      title: task.title || '',
      description: task.description || '',
      department: task.department || 'PR',
      assigneeName: task.assigneeName || '',
      assigneeEmail: task.assigneeEmail || '',
      priority: task.priority || 'normal',
      status: task.status || 'todo',
      dueDate: task.dueDate || '',
      docUrl: task.docUrl || '',
      submissionUrl: task.submissionUrl || '',
      submissionNote: task.submissionNote || '',
      taskBlocks: Array.isArray(task.taskBlocks) ? task.taskBlocks : [],
      points: Number(task.points) || 0,
    });
    setTaskModal({ open: true, task });
  };

  const addTaskBlock = (type) => {
    setTaskForm((prev) => ({
      ...prev,
      taskBlocks: [...prev.taskBlocks, createTaskBlock(type)],
    }));
  };

  const updateTaskBlock = (blockId, patch) => {
    setTaskForm((prev) => ({
      ...prev,
      taskBlocks: prev.taskBlocks.map((b) => (b.id === blockId ? { ...b, ...patch } : b)),
    }));
  };

  const duplicateTaskBlock = (index) => {
    setTaskForm((prev) => {
      const target = prev.taskBlocks[index];
      if (!target) return prev;
      const copy = {
        ...JSON.parse(JSON.stringify(target)),
        id: `tblk-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      };
      const next = [...prev.taskBlocks];
      next.splice(index + 1, 0, copy);
      return { ...prev, taskBlocks: next };
    });
  };

  const moveTaskBlock = (index, direction) => {
    setTaskForm((prev) => {
      const nextIndex = index + direction;
      if (nextIndex < 0 || nextIndex >= prev.taskBlocks.length) return prev;
      const next = [...prev.taskBlocks];
      const [moved] = next.splice(index, 1);
      next.splice(nextIndex, 0, moved);
      return { ...prev, taskBlocks: next };
    });
  };

  const removeTaskBlock = (blockId) => {
    setTaskForm((prev) => ({
      ...prev,
      taskBlocks: prev.taskBlocks.filter((b) => b.id !== blockId),
    }));
  };

  const handleTaskBlockImageUpload = async (blockId, e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadingTaskBlockId(blockId);
    try {
      const url = await uploadImageToCloudinary(file);
      updateTaskBlock(blockId, { url });
    } catch (err) {
      noticeDialog({ message: translateNow(err.message || 'Lỗi tải ảnh lên Cloudinary.'), tone: 'error' });
    } finally {
      setUploadingTaskBlockId('');
      e.target.value = '';
    }
  };

  const handleTaskSubmit = (e) => {
    e.preventDefault();
    if (!taskForm.title.trim()) return;
    const today = getTodayVn();
    const cleanSubUrl = taskForm.submissionUrl.trim();
    onSaveTask({
      ...(taskModal.task || {}),
      id: taskModal.task?.id || `task-${Date.now()}`,
      ...taskForm,
      title: taskForm.title.trim(),
      description: taskForm.description.trim(),
      assigneeName: taskForm.assigneeName.trim() || `Thành viên ban ${taskForm.department}`,
      assigneeEmail: taskForm.assigneeEmail.trim().toLowerCase(),
      submissionUrl: cleanSubUrl,
      submissionNote: taskForm.submissionNote.trim(),
      submittedBy: cleanSubUrl
        ? taskModal.task?.submittedBy || currentUser?.fullName || 'Thành viên CLB'
        : '',
      submittedAt: cleanSubUrl ? taskModal.task?.submittedAt || today : '',
      createdBy: taskModal.task?.createdBy || currentUser?.fullName || 'Quản lý CLB',
      updatedAt: today,
    });
    setTaskModal({ open: false, task: null });
  };

  const handleQuickStatusChange = (task, nextStatus) => {
    if (tablesMode && onTaskProgress) {
      onTaskProgress(task.id, nextStatus, null);
      return;
    }
    onSaveTask({
      ...task,
      status: nextStatus,
      updatedAt: getTodayVn(),
    });
  };

  const handleToggleChecklistItem = (task, blockId, itemId) => {
    if (tablesMode && onTaskProgress) {
      // Chỉ lưu trạng thái tick; chữ của checklist do Trưởng ban soạn nên người được giao không cần quyền sửa việc.
      onTaskProgress(task.id, null, toggleOverlay(task, itemId));
      return;
    }
    const nextBlocks = (task.taskBlocks || []).map((b) => {
      if (b.id !== blockId || b.type !== 'checklist') return b;
      return {
        ...b,
        items: (b.items || []).map((it) =>
          it.id === itemId ? { ...it, done: !it.done } : it
        ),
      };
    });
    onSaveTask({
      ...task,
      taskBlocks: nextBlocks,
      updatedAt: getTodayVn(),
    });
  };

  const openWorkspaceModal = (task, initialIdx = 0) => {
    const resources = getTaskResources(task);
    if (resources.length === 0) return;
    setCopiedWorkspaceUrl(false);
    setWorkspaceViewer({
      open: true,
      task,
      resources,
      activeIndex: initialIdx,
    });
  };

  const openSubmissionResource = (task, url) => {
    const fake = { ...task, submissionUrl: url };
    const idx = getTaskResources(fake).findIndex((r) => r.label === 'Sản phẩm nộp bài');
    openWorkspaceModal(fake, idx >= 0 ? idx : 0);
  };

  const openSubmissionBox = (task) => {
    setSubmitDrawerTaskId(task.id);
    setSubmissionDraft({
      url: task.submissionUrl || '',
      note: task.submissionNote || '',
    });
  };

  const handleSubmissionSave = (e, task) => {
    e.preventDefault();
    const cleanUrl = submissionDraft.url.trim();
    if (!cleanUrl) return;
    const today = getTodayVn();
    onSaveTask({
      ...task,
      submissionUrl: cleanUrl,
      submissionNote: submissionDraft.note.trim(),
      submittedBy: currentUser?.fullName || task.assigneeName || 'Thành viên CLB',
      submittedAt: today,
      status: task.status === 'done' ? 'done' : 'review',
      updatedAt: today,
    });
    setSubmitDrawerTaskId(null);
    setSubmissionDraft({ url: '', note: '' });
  };

  // Mở hộp thoại đăng bài viết mới kiểu Facebook
  const openFacebookComposer = (addon = '') => {
    setActiveComposerAddon(addon);
    setPostForm({
      title: '',
      content: '',
      department: 'ALL',
      pinned: false,
      bgTheme: 'none',
      imageUrl: '',
      feeling: '',
      location: '',
      taggedPeople: '',
      milestone: '',
    });
    setPostModalOpen(true);
  };

  const handlePostImageUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadingPostImage(true);
    try {
      const secureUrl = await uploadImageToCloudinary(file);
      setPostForm((prev) => ({ ...prev, imageUrl: secureUrl, bgTheme: 'none' }));
    } catch (err) {
      noticeDialog({ message: translateNow(err.message || 'Tải ảnh lên Cloudinary thất bại.'), tone: 'error' });
    } finally {
      setUploadingPostImage(false);
      e.target.value = '';
    }
  };

  const handleFacebookPostSubmit = (e) => {
    e.preventDefault();
    if (!postForm.content.trim() && !postForm.imageUrl.trim() && !postForm.milestone.trim()) return;
    const now = new Date();
    const dateStr = `${getTodayVn(now)} • ${formatVnHm(now)}`;
    onSaveAnnouncement({
      id: `ann-${Date.now()}`,
      title: postForm.title.trim(),
      content: postForm.content.trim(),
      department: postForm.department,
      pinned: isManager ? postForm.pinned : false,
      bgTheme: postForm.imageUrl ? 'none' : postForm.bgTheme,
      imageUrl: postForm.imageUrl.trim(),
      feeling: postForm.feeling.trim(),
      location: postForm.location.trim(),
      taggedPeople: postForm.taggedPeople.trim(),
      milestone: postForm.milestone.trim(),
      author: currentUser?.fullName || 'Thành viên IGNISIA',
      authorAvatar: currentUser?.avatarUrl || '',
      authorRole: accessInfo?.roleLabel || 'Thành viên CLB',
      authorEmail: (currentUser?.email || '').toLowerCase(),
      likes: [],
      comments: [],
      createdAt: dateStr,
    });
    setPostModalOpen(false);
  };

  const handleTogglePostLike = (post) => {
    if (!onUpdateAnnouncement) return;
    const actorKey = (currentUser?.email || currentUser?.fullName || 'member').toLowerCase();
    const currentLikes = Array.isArray(post.likes) ? post.likes : [];
    const nextLikes = currentLikes.includes(actorKey)
      ? currentLikes.filter((k) => k !== actorKey)
      : [...currentLikes, actorKey];
    onUpdateAnnouncement({
      ...post,
      likes: nextLikes,
    });
  };

  const handleAddPostComment = (e, post) => {
    e.preventDefault();
    if (!onUpdateAnnouncement) return;
    const text = (commentDrafts[post.id] || '').trim();
    if (!text) return;
    const currentComments = Array.isArray(post.comments) ? post.comments : [];
    onUpdateAnnouncement({
      ...post,
      comments: [
        ...currentComments,
        {
          id: `cmt-${Date.now()}`,
          author: currentUser?.fullName || 'Thành viên CLB',
          text,
          createdAt: formatVnHm(),
        },
      ],
    });
    setCommentDrafts((prev) => ({ ...prev, [post.id]: '' }));
  };

  const memberAccessList = Array.isArray(clubConfig.memberAccessList)
    ? clubConfig.memberAccessList
    : [];

  const handleAddMemberAccess = (e) => {
    e.preventDefault();
    const cleanEmail = newMemberEntry.email.trim().toLowerCase();
    if (!cleanEmail) return;
    const filteredList = memberAccessList.filter(
      (item) => item.email.toLowerCase() !== cleanEmail
    );
    onUpdateMemberAccessList([
      {
        email: cleanEmail,
        fullName: newMemberEntry.fullName.trim() || cleanEmail.split('@')[0],
        department: newMemberEntry.department,
        role: newMemberEntry.role,
      },
      ...filteredList,
    ]);
    setNewMemberEntry({ email: '', fullName: '', department: 'PR', role: 'Member' });
  };

  const handleRemoveMemberAccess = (emailToRemove) => {
    onUpdateMemberAccessList(
      memberAccessList.filter((item) => item.email.toLowerCase() !== emailToRemove.toLowerCase())
    );
  };

  const deptMembersForSelect = useMemo(() => {
    return orgMembers.filter(
      (m) => taskForm.department === 'ALL' || m.department === taskForm.department
    );
  }, [orgMembers, taskForm.department]);

  const activeWorkspaceResource =
    workspaceViewer.resources[workspaceViewer.activeIndex] || workspaceViewer.resources[0];

  const handleCopyWorkspaceUrl = async () => {
    if (!activeWorkspaceResource?.url) return;
    try {
      await navigator.clipboard.writeText(activeWorkspaceResource.url);
      setCopiedWorkspaceUrl(true);
      setTimeout(() => setCopiedWorkspaceUrl(false), 2000);
    } catch {
      // ignore
    }
  };

  const firstName = (currentUser?.fullName || 'Bạn').trim().split(' ').slice(-1)[0];
  const showDriveSection = activeSubTab === 'all' || activeSubTab === 'drive';
  const showFeedSection = activeSubTab === 'all' || activeSubTab === 'feed';
  const showTasksSection = activeSubTab === 'all' || activeSubTab === 'tasks';

  const subNavTabs = [
    { id: 'all', label: 'Toàn cảnh Nội bộ', icon: Layers },
    { id: 'drive', label: 'Lưu trữ (Drive tổng)', icon: HardDrive },
    { id: 'feed', label: `Bảng tin CLB (${announcements.length})`, icon: Megaphone },
    { id: 'tasks', label: `Quản lý Task (${tasks.length})`, icon: ListChecks },
  ];

  return (
    <section id="noi-bo" className="min-h-screen bg-slate-50/60 pb-20 pt-8">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="overflow-hidden rounded-3xl border border-slate-200/80 bg-white p-6 shadow-xs sm:p-8">
          <div className="flex flex-col justify-between gap-5 lg:flex-row lg:items-center">
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <span className="inline-flex items-center gap-1.5 rounded-full bg-orange-50 px-3 py-1 text-xs font-extrabold text-[#FF6B2C]">
                  <Flame className="h-3.5 w-3.5 fill-[#FF6B2C]" />
                  <span>Không gian Nội bộ {clubConfig.name}</span>
                </span>
                <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-200 bg-emerald-50 px-3 py-1 text-xs font-bold text-emerald-700">
                  <ShieldCheck className="h-3.5 w-3.5" />
                  <span>
                    {isManager
                      ? `Quyền Quản lý • ${accessInfo?.roleLabel || 'Ban Điều Hành / Head'}`
                      : `Thành viên CLB • ${accessInfo?.department || 'IGNISIA PTNK'}`}
                  </span>
                </span>
              </div>
              <h1 className="mt-2.5 text-2xl font-extrabold text-slate-900 sm:text-3xl">
                Điều phối Công việc &amp; Hoạt động Các Ban
              </h1>
              <p className="mt-1 text-sm text-slate-500">
                Khu vực làm việc nội bộ dành riêng cho thành viên {clubConfig.name} (
                {clubConfig.generation}). Người bên ngoài không thể truy cập trang này.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2.5">
              {isManager && (
                <button
                  type="button"
                  onClick={() => setAccessDrawerOpen(true)}
                  className="inline-flex items-center gap-2 rounded-2xl border border-slate-200 bg-white px-4 py-2.5 text-xs font-bold text-slate-700 shadow-2xs transition hover:border-orange-200 hover:bg-orange-50 hover:text-[#FF6B2C]"
                >
                  <UserCheck className="h-4 w-4 text-[#FF6B2C]" />
                  <span>Cấp quyền thành viên ({memberAccessList.length})</span>
                </button>
              )}
              <button
                type="button"
                onClick={() => openFacebookComposer('')}
                className="inline-flex items-center gap-2 rounded-2xl border border-slate-200 bg-slate-900 px-4 py-2.5 text-xs font-bold text-white shadow-2xs transition hover:bg-slate-800"
              >
                <Megaphone className="h-4 w-4" />
                <span>Đăng bài bảng tin</span>
              </button>
              {isManager && (
                <button
                  type="button"
                  onClick={openCreateTask}
                  className="inline-flex items-center gap-2 rounded-2xl bg-[#FF6B2C] px-5 py-2.5 text-xs font-bold text-white shadow-md shadow-orange-200 transition hover:bg-[#e85a1d]"
                >
                  <Plus className="h-4 w-4" />
                  <span>Giao công việc mới</span>
                </button>
              )}
            </div>
          </div>

          {/* Thanh chuyển nhanh 3 phân mục Nội bộ (đồng bộ với menu thả xuống Navbar) */}
          <div className="mt-6 flex flex-wrap gap-2 border-t border-slate-100 pt-5">
            {subNavTabs.map((tab) => {
              const Icon = tab.icon;
              const active = activeSubTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => onChangeSubTab && onChangeSubTab(tab.id)}
                  className={`inline-flex items-center gap-2 rounded-2xl px-4 py-2 text-xs font-extrabold transition ${
                    active
                      ? 'bg-[#FF6B2C] text-white shadow-xs'
                      : 'border border-slate-200 bg-slate-50 text-slate-600 hover:border-orange-200 hover:bg-orange-50 hover:text-[#FF6B2C]'
                  }`}
                >
                  <Icon className="h-3.5 w-3.5" />
                  <span>{tab.label}</span>
                </button>
              );
            })}
          </div>

          {showTasksSection && (
            <div className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-4">
              <div className="rounded-2xl border border-slate-100 bg-slate-50/80 p-4">
                <p className="text-xs font-bold text-slate-500">Tổng đầu việc</p>
                <p className="mt-1 text-2xl font-extrabold text-slate-900">{taskSummary.total}</p>
              </div>
              <div className="rounded-2xl border border-slate-100 bg-slate-50/80 p-4">
                <p className="text-xs font-bold text-slate-500">Cần triển khai</p>
                <p className="mt-1 text-2xl font-extrabold text-slate-700">{taskSummary.todo}</p>
              </div>
              <div className="rounded-2xl border border-sky-100 bg-sky-50/60 p-4">
                <p className="text-xs font-bold text-sky-700">Đang thực hiện / Chờ duyệt</p>
                <p className="mt-1 text-2xl font-extrabold text-sky-700">{taskSummary.inProgress}</p>
              </div>
              <div className="rounded-2xl border border-emerald-100 bg-emerald-50/60 p-4">
                <p className="text-xs font-bold text-emerald-700">Đã hoàn thành</p>
                <p className="mt-1 text-2xl font-extrabold text-emerald-700">{taskSummary.done}</p>
              </div>
            </div>
          )}
        </div>

        {/* 1. KHO DRIVE TỔNG & PHÂN QUYỀN THEO BAN */}
        {showDriveSection && <ClubDriveHub accessInfo={accessInfo} />}

        {/* 2. BẢNG TIN CÂU LẠC BỘ KIỂU FACEBOOK */}
        {showFeedSection && (
          <div className="mt-6 space-y-5">
            {/* Thanh đăng bài nhanh giống Facebook */}
            <div className="rounded-3xl border border-slate-200/80 bg-white p-4 shadow-2xs sm:p-5">
              <div className="flex items-center gap-3">
                {currentUser?.avatarUrl ? (
                  <img
                    src={currentUser.avatarUrl}
                    alt={currentUser.fullName}
                    className="h-10 w-10 shrink-0 rounded-full object-cover ring-2 ring-orange-100"
                  />
                ) : (
                  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[#FF6B2C] text-sm font-extrabold text-white">
                    {(currentUser?.fullName || 'I').charAt(0).toUpperCase()}
                  </div>
                )}
                <button
                  type="button"
                  onClick={() => openFacebookComposer('')}
                  className="flex-1 rounded-full border border-slate-200 bg-slate-100/80 px-4 py-2.5 text-left text-xs font-medium text-slate-500 transition hover:border-orange-200 hover:bg-orange-50/50 sm:text-sm"
                >
                  {`${firstName} ơi, bạn đang nghĩ gì thế? Chia sẻ hoạt động cùng CLB nhé...`}
                </button>
              </div>

              <div className="mt-3.5 grid grid-cols-3 gap-2 border-t border-slate-100 pt-3">
                <button
                  type="button"
                  onClick={() => openFacebookComposer('media')}
                  className="inline-flex items-center justify-center gap-2 rounded-xl py-2 text-xs font-bold text-slate-600 transition hover:bg-emerald-50 hover:text-emerald-700"
                >
                  <ImageIcon className="h-4 w-4 text-emerald-500" />
                  <span>Ảnh / Video</span>
                </button>
                <button
                  type="button"
                  onClick={() => openFacebookComposer('feeling')}
                  className="inline-flex items-center justify-center gap-2 rounded-xl py-2 text-xs font-bold text-slate-600 transition hover:bg-amber-50 hover:text-amber-700"
                >
                  <Smile className="h-4 w-4 text-amber-500" />
                  <span>Cảm xúc / Hoạt động</span>
                </button>
                <button
                  type="button"
                  onClick={() => openFacebookComposer('milestone')}
                  className="inline-flex items-center justify-center gap-2 rounded-xl py-2 text-xs font-bold text-slate-600 transition hover:bg-sky-50 hover:text-sky-700"
                >
                  <Flag className="h-4 w-4 text-sky-500" />
                  <span>Check-in / Cột mốc</span>
                </button>
              </div>
            </div>

            {/* Luồng bài viết Bảng tin nội bộ */}
            {sortedPosts.length > 0 && (
              <div className="grid gap-4 lg:grid-cols-2">
                {sortedPosts.map((post) => {
                  const themeObj =
                    POST_BG_THEMES.find((t) => t.id === post.bgTheme) || POST_BG_THEMES[0];
                  const hasColoredBg = Boolean(themeObj.className && !post.imageUrl);
                  const likesArr = Array.isArray(post.likes) ? post.likes : [];
                  const commentsArr = Array.isArray(post.comments) ? post.comments : [];
                  const actorKey = (
                    currentUser?.email ||
                    currentUser?.fullName ||
                    'member'
                  ).toLowerCase();
                  const isLiked = likesArr.includes(actorKey);
                  const authorInfo = authorMap[(post.authorEmail || '').toLowerCase()] || null;
                  const openAuthor = authorInfo?.username ? () => goToProfile(authorInfo.username) : null;
                  const canDeletePost =
                    isManager ||
                    (post.authorEmail &&
                      post.authorEmail === (currentUser?.email || '').toLowerCase());

                  return (
                    <article
                      key={post.id}
                      className="flex flex-col justify-between overflow-hidden rounded-3xl border border-slate-200/80 bg-white shadow-2xs"
                    >
                      <div>
                        {/* Header bài viết */}
                        <div className="flex items-start justify-between gap-2 p-4 pb-3 sm:px-5">
                          <div className="flex items-start gap-3">
                            <PostAuthorAvatar
                              src={authorInfo?.avatar_url || post.authorAvatar}
                              name={post.author}
                              onOpen={openAuthor}
                              label="Xem trang cá nhân"
                            />
                            <div>
                              <p className="text-xs font-extrabold leading-snug text-slate-900 sm:text-sm">
                                {openAuthor ? (
                                  <button
                                    type="button"
                                    onClick={openAuthor}
                                    className="text-left outline-none hover:text-[#FF6B2C] hover:underline focus-visible:underline"
                                  >
                                    {post.author}
                                  </button>
                                ) : (
                                  <span>{post.author}</span>
                                )}
                                {post.feeling && (
                                  <span className="font-medium text-slate-600">
                                    {' '}
                                    , {post.feeling}
                                  </span>
                                )}
                                {post.taggedPeople && (
                                  <span className="font-medium text-slate-600">
                                    {' '}
                                    cùng với{' '}
                                    <strong className="text-slate-800">{post.taggedPeople}</strong>
                                  </span>
                                )}
                                {post.location && (
                                  <span className="font-medium text-slate-600">
                                    {' '}
                                    tại <strong className="text-slate-800">{post.location}</strong>
                                  </span>
                                )}
                              </p>
                              <div className="mt-1 flex flex-wrap items-center gap-1.5 text-[11px] text-slate-400">
                                <span>{post.createdAt}</span>
                                <span>•</span>
                                <span className="inline-flex items-center gap-1 rounded-full bg-slate-100 px-2 py-0.5 text-[10px] font-bold text-slate-600">
                                  <Globe className="h-2.5 w-2.5" />
                                  {post.department === 'ALL'
                                    ? 'Toàn CLB'
                                    : `Ban ${post.department}`}
                                </span>
                                {post.pinned && (
                                  <span className="inline-flex items-center gap-1 rounded-full bg-orange-100 px-2 py-0.5 text-[10px] font-extrabold text-[#FF6B2C]">
                                    <Pin className="h-2.5 w-2.5" />
                                    Ghim
                                  </span>
                                )}
                              </div>
                            </div>
                          </div>

                          {canDeletePost && (
                            <button
                              type="button"
                              onClick={() => onDeleteAnnouncement(post.id)}
                              className="rounded-lg p-1.5 text-slate-400 hover:bg-red-50 hover:text-red-600"
                              title="Xóa bài viết"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </button>
                          )}
                        </div>

                        {/* Huy hiệu cột mốc (nếu có) */}
                        {post.milestone && (
                          <div className="mx-4 mb-3 flex items-center gap-2 rounded-2xl border border-sky-200 bg-sky-50 px-3.5 py-2 text-xs font-extrabold text-sky-800 sm:mx-5">
                            <Flag className="h-4 w-4 shrink-0 text-sky-600" />
                            <span>Cột mốc: {post.milestone}</span>
                          </div>
                        )}

                        {/* Nội dung bài viết */}
                        {hasColoredBg ? (
                          <div
                            className={`flex min-h-[180px] flex-col items-center justify-center px-6 py-8 text-center ${themeObj.className}`}
                          >
                            {post.title && (
                              <h3 className="mb-2 text-base font-extrabold">{post.title}</h3>
                            )}
                            <p className="whitespace-pre-line text-base font-extrabold leading-relaxed sm:text-lg">
                              {post.content}
                            </p>
                          </div>
                        ) : (
                          <div className="px-4 pb-3 sm:px-5">
                            {post.title && (
                              <h3 className="mb-1 text-sm font-extrabold text-slate-900">
                                {post.title}
                              </h3>
                            )}
                            {post.content && (
                              <p className="whitespace-pre-line text-xs leading-relaxed text-slate-700 sm:text-sm">
                                {post.content}
                              </p>
                            )}
                          </div>
                        )}

                        {/* Ảnh đính kèm (nén tự động qua Cloudinary) */}
                        {post.imageUrl && (
                          <div className="mt-1 border-y border-slate-100 bg-slate-50">
                            <img
                              src={optimizeCloudinaryUrl(post.imageUrl, 'f_auto,q_auto,w_900')}
                              alt={post.title || 'Hình ảnh bài viết CLB'}
                              loading="lazy"
                              className="max-h-80 w-full object-cover"
                            />
                          </div>
                        )}
                      </div>

                      {/* Thanh tương tác Thích & Bình luận */}
                      <div className="border-t border-slate-100 px-4 py-2.5 sm:px-5">
                        <div className="flex items-center justify-between text-[11px] text-slate-500">
                          <span>{likesArr.length} lượt thả tim</span>
                          <CommentCountLabel type="internal_post" id={post.id} legacyCount={commentsArr.length} />
                        </div>

                        <div className="mt-2 grid grid-cols-2 gap-2 border-t border-slate-100 pt-2">
                          <button
                            type="button"
                            onClick={() => handleTogglePostLike(post)}
                            className={`inline-flex items-center justify-center gap-1.5 rounded-xl py-1.5 text-xs font-bold transition ${
                              isLiked
                                ? 'bg-rose-50 text-rose-600'
                                : 'text-slate-600 hover:bg-slate-50 hover:text-[#FF6B2C]'
                            }`}
                          >
                            <Heart className={`h-3.5 w-3.5 ${isLiked ? 'fill-rose-500' : ''}`} />
                            <span>{isLiked ? 'Đã thả tim' : 'Thả tim'}</span>
                          </button>
                          <div className="inline-flex items-center justify-center gap-1.5 rounded-xl py-1.5 text-xs font-bold text-slate-600">
                            <MessageCircle className="h-3.5 w-3.5 text-slate-400" />
                            <span>Bình luận</span>
                          </div>
                        </div>

                        {/* Bình luận kiểu Facebook (v2.0): lưu ở Supabase, có phản hồi, thả tim, ảnh */}
                        <div className="mt-2.5 border-t border-slate-100 pt-2.5">
                          <CommentThread
                            targetType="internal_post"
                            targetId={post.id}
                            legacyComments={commentsArr}
                            compact
                          />
                        </div>
                      </div>
                    </article>
                  );
                })}
              </div>
            )}
          </div>
        )}

        {/* 3. QUẢN LÝ CÔNG VIỆC (TASKS) */}
        {showTasksSection && (
          <>
            <div className="mt-6 rounded-3xl border border-slate-200/80 bg-white p-5 shadow-2xs sm:p-6">
              <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
                <div className="relative max-w-md flex-1">
                  <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                  <input
                    type="text"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="Tìm đầu việc, người phụ trách, ban..."
                    className="w-full rounded-full border border-slate-200 bg-slate-50 py-2 pl-10 pr-4 text-xs outline-none focus:border-[#FF6B2C] focus:bg-white"
                  />
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <ViewSwitch value={view} onChange={setView} />
                  <button
                    type="button"
                    onClick={() => setOnlyMine((v) => !v)}
                    className={`inline-flex items-center gap-1.5 rounded-full px-3.5 py-2 text-xs font-bold transition ${
                      onlyMine
                        ? 'bg-[#FF6B2C] text-white'
                        : 'border border-slate-200 bg-white text-slate-700 hover:border-orange-200 hover:text-[#FF6B2C]'
                    }`}
                  >
                    <Sparkles className="h-3.5 w-3.5" />
                    <span>Việc của ban tôi / tôi</span>
                  </button>
                  <div className="inline-flex items-center gap-1.5 rounded-full border border-slate-200 bg-slate-50 px-3 py-1.5">
                    <Filter className="h-3.5 w-3.5 text-slate-400" />
                    <select
                      value={selectedStatus}
                      onChange={(e) => setSelectedStatus(e.target.value)}
                      className="bg-transparent text-xs font-bold text-slate-700 outline-none"
                    >
                      <option value="ALL">Tất cả trạng thái</option>
                      <option value="todo">Cần làm</option>
                      <option value="in_progress">Đang thực hiện</option>
                      <option value="review">Chờ duyệt</option>
                      <option value="done">Hoàn thành</option>
                    </select>
                  </div>
                </div>
              </div>
              <div className="mt-4 flex gap-2 overflow-x-auto pb-1">
                {DEPARTMENT_ORDER.map((dept) => {
                  const active = selectedDept === dept;
                  return (
                    <button
                      key={dept}
                      type="button"
                      onClick={() => setSelectedDept(dept)}
                      className={`shrink-0 rounded-full px-3.5 py-1.5 text-xs font-bold transition ${
                        active
                          ? 'bg-slate-900 text-white'
                          : 'border border-slate-200 bg-slate-50 text-slate-600 hover:border-orange-200 hover:bg-orange-50 hover:text-[#FF6B2C]'
                      }`}
                    >
                      {dept === 'ALL' ? 'Tất cả các ban' : dept} ({deptCounts[dept] || 0})
                    </button>
                  );
                })}
              </div>
            </div>

            {tablesMode && isManager && (
              <PendingReviewQueue
                tasks={tasks}
                reloadKey={reviewTick + tasks.length}
                onFocusTask={(t) => {
                  setFocusTaskId(t.id);
                  setView('cards');
                }}
              />
            )}
            <TaskStatsPanel tasks={tasks} isManager={isManager} useOverlay={tablesMode} />
            {focusTaskId && (
              <div className="mt-4 flex items-center justify-between gap-2 rounded-2xl border border-orange-200 bg-orange-50 px-4 py-2 text-xs font-bold text-[#C2410C]">
                <span>{tr('Đang xem riêng 1 đầu việc.', 'Showing one task only.', '正在单独查看 1 个任务。')}</span>
                <button type="button" onClick={() => setFocusTaskId('')} className="rounded-full bg-white px-3 py-1 text-[11px] font-extrabold hover:bg-orange-100">
                  {tr('Xem tất cả', 'Show all', '查看全部')}
                </button>
              </div>
            )}

            {filteredTasks.length === 0 ? (
              <div className="mt-6 rounded-3xl border border-dashed border-slate-300 bg-white p-12 text-center">
                <FolderKanban className="mx-auto h-10 w-10 text-slate-300" />
                <h3 className="mt-3 text-base font-extrabold text-slate-800">
                  Chưa có đầu việc nào trong mục này
                </h3>
                <p className="mt-1 text-xs text-slate-500">
                  {isManager
                    ? 'Bấm "Giao công việc mới" ở góc trên để tạo task cho các ban.'
                    : 'Hiện chưa có công việc nào được giao trong bộ lọc này.'}
                </p>
              </div>
            ) : (
              <>
                {view !== 'cards' && (
                  <TaskCompactViews
                    view={view}
                    tasks={filteredTasks.slice(0, visibleTasksCount)}
                    canChangeStatus={canUpdateTaskStatus}
                    canMarkDone={(t) => (tablesMode ? canManageDepartment(t.department) : isManager)}
                    onStatus={handleQuickStatusChange}
                    onOpen={(t) => {
                      setFocusTaskId(t.id);
                      setView('cards');
                    }}
                    useOverlay={tablesMode}
                  />
                )}
                {view === 'cards' && (
                <div className="mt-6 grid gap-4 md:grid-cols-2 lg:grid-cols-3">
                  {filteredTasks.slice(0, visibleTasksCount).map((task) => {
                    const st = STATUS_META[task.status] || STATUS_META.todo;
                    const pr = PRIORITY_META[task.priority] || PRIORITY_META.normal;
                    const editable = canManageDepartment(task.department);
                    const statusEditable = canUpdateTaskStatus(task);
                    const taskBlocks = blocksWithProgress(task, tablesMode);
                    const resources = getTaskResources(task);
                    const submissionResourceIdx = resources.findIndex(
                      (r) => r.label === 'Sản phẩm nộp bài'
                    );
                    return (
                      <article
                        key={task.id}
                        className="flex flex-col justify-between rounded-3xl border border-slate-200/80 bg-white p-5 shadow-2xs transition hover:-translate-y-0.5 hover:shadow-md"
                      >
                        <div>
                          <div className="flex items-start justify-between gap-2">
                            <div className="flex flex-wrap items-center gap-1.5">
                              <span className="rounded-full bg-orange-50 px-2.5 py-0.5 text-[11px] font-extrabold text-[#FF6B2C]">
                                {task.department}
                              </span>
                              <span
                                className={`rounded-full border px-2.5 py-0.5 text-[10px] font-bold ${pr.badge}`}
                              >
                                {pr.label}
                              </span>
                            </div>
                            {editable && (
                              <div className="flex items-center gap-1">
                                <button
                                  type="button"
                                  onClick={() => openEditTask(task)}
                                  className="rounded-lg p-1.5 text-slate-400 hover:bg-orange-50 hover:text-[#FF6B2C]"
                                  title="Sửa công việc"
                                >
                                  <Edit3 className="h-3.5 w-3.5" />
                                </button>
                                <button
                                  type="button"
                                  onClick={() => onDeleteTask(task.id)}
                                  className="rounded-lg p-1.5 text-slate-400 hover:bg-red-50 hover:text-red-600"
                                  title="Xóa công việc"
                                >
                                  <Trash2 className="h-3.5 w-3.5" />
                                </button>
                              </div>
                            )}
                          </div>
                          <h3 className="mt-3 text-base font-extrabold text-slate-900">
                            {task.title}
                          </h3>
                          {task.description && (
                            <p className="mt-1.5 text-xs leading-relaxed text-slate-600">
                              {task.description}
                            </p>
                          )}

                          <ProgressBar task={task} useOverlay={tablesMode} />

                          {taskBlocks.length > 0 && (
                            <div className="mt-3 space-y-2.5">
                              {taskBlocks.map((blk) => {
                                if (blk.type === 'checklist' && Array.isArray(blk.items)) {
                                  const validItems = blk.items.filter((it) => it.text?.trim());
                                  if (validItems.length === 0) return null;
                                  const doneCount = validItems.filter((it) => it.done).length;
                                  return (
                                    <div
                                      key={blk.id}
                                      className="rounded-2xl border border-slate-100 bg-slate-50/80 p-3 text-xs"
                                    >
                                      <div className="mb-1.5 flex items-center justify-between text-[11px] font-bold text-slate-700">
                                        <span>{blk.title || 'Checklist'}</span>
                                        <span className="text-[#FF6B2C]">
                                          {doneCount}/{validItems.length}
                                        </span>
                                      </div>
                                      <div className="space-y-1">
                                        {validItems.map((it) => (
                                          <button
                                            key={it.id}
                                            type="button"
                                            disabled={!statusEditable}
                                            onClick={() =>
                                              handleToggleChecklistItem(task, blk.id, it.id)
                                            }
                                            className="flex w-full items-start gap-2 text-left text-[11px] text-slate-700 hover:text-[#FF6B2C] disabled:cursor-default"
                                          >
                                            {it.done ? (
                                              <CheckSquare className="mt-0.5 h-3.5 w-3.5 shrink-0 text-emerald-600" />
                                            ) : (
                                              <Square className="mt-0.5 h-3.5 w-3.5 shrink-0 text-slate-400" />
                                            )}
                                            <span
                                              className={
                                                it.done ? 'text-slate-400 line-through' : ''
                                              }
                                            >
                                              {it.text}
                                            </span>
                                          </button>
                                        ))}
                                      </div>
                                    </div>
                                  );
                                }
                                if (blk.type === 'note' && blk.text) {
                                  return (
                                    <div
                                      key={blk.id}
                                      className="rounded-xl border-l-2 border-[#FF6B2C] bg-orange-50/50 px-3 py-2 text-[11px] text-slate-700"
                                    >
                                      {blk.title && (
                                        <p className="font-bold text-slate-900">{blk.title}</p>
                                      )}
                                      <p className="mt-0.5 whitespace-pre-line">{blk.text}</p>
                                    </div>
                                  );
                                }
                                if (blk.type === 'image' && blk.url) {
                                  return (
                                    <div
                                      key={blk.id}
                                      className="overflow-hidden rounded-xl border border-slate-200"
                                    >
                                      <img
                                        src={optimizeCloudinaryUrl(blk.url, 'f_auto,q_auto,w_800')}
                                        alt={blk.caption || task.title}
                                        loading="lazy"
                                        className="max-h-40 w-full object-cover"
                                      />
                                      {blk.caption && (
                                        <p className="bg-slate-50 px-2.5 py-1 text-[10px] text-slate-500">
                                          {blk.caption}
                                        </p>
                                      )}
                                    </div>
                                  );
                                }
                                return null;
                              })}
                            </div>
                          )}

                          <div className="mt-4 space-y-1.5 text-xs text-slate-600">
                            <div className="flex items-center gap-2">
                              <Users className="h-3.5 w-3.5 shrink-0 text-[#FF6B2C]" />
                              <span className="font-semibold">Phụ trách:</span>
                              <span className="truncate font-bold text-slate-800">
                                {task.assigneeName}
                              </span>
                            </div>
                            {task.dueDate && (
                              <div className="flex items-center gap-2">
                                <Calendar className="h-3.5 w-3.5 shrink-0 text-slate-400" />
                                <span>Deadline:</span>
                                <span className="font-bold text-slate-800">{task.dueDate}</span>
                                <DeadlineBadge task={task} />
                              </div>
                            )}

                            {resources.length > 0 && (
                              <div className="space-y-1.5 pt-2">
                                <div className="flex flex-wrap items-center gap-1.5">
                                  <button
                                    type="button"
                                    onClick={() => openWorkspaceModal(task, 0)}
                                    className="inline-flex items-center gap-1.5 rounded-xl border border-orange-200 bg-orange-50 px-3 py-1.5 text-[11px] font-extrabold text-[#FF6B2C] transition hover:bg-[#FF6B2C] hover:text-white"
                                  >
                                    <PanelTopOpen className="h-3.5 w-3.5" />
                                    <span>
                                      Làm việc tại chỗ
                                      {resources.length > 1 ? ` (${resources.length} file)` : ''}
                                    </span>
                                  </button>
                                  <a
                                    href={safeUrl(resources[0].url)}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    className="inline-flex items-center gap-1 rounded-xl border border-slate-200 bg-slate-50 px-2.5 py-1.5 text-[11px] font-bold text-slate-600 hover:border-slate-300 hover:text-slate-900"
                                    title="Mở ở tab trình duyệt mới"
                                  >
                                    <ExternalLink className="h-3 w-3" />
                                    <span>Tab mới</span>
                                  </a>
                                </div>
                                {resources.length > 1 && (
                                  <div className="flex flex-wrap gap-1">
                                    {resources.map((res, rIdx) => (
                                      <button
                                        key={rIdx}
                                        type="button"
                                        onClick={() => openWorkspaceModal(task, rIdx)}
                                        className="inline-flex items-center gap-1 rounded-lg bg-slate-100 px-2 py-0.5 text-[10px] font-bold text-slate-600 hover:bg-orange-100 hover:text-[#FF6B2C]"
                                      >
                                        <FileSpreadsheet className="h-2.5 w-2.5" />
                                        <span className="max-w-[130px] truncate">{res.label}</span>
                                      </button>
                                    ))}
                                  </div>
                                )}
                              </div>
                            )}
                          </div>

                          {tablesMode ? (
                            <div className="mt-4">
                              <TaskSubmissionPanel
                                task={task}
                                canSubmit={statusEditable}
                                canReview={editable}
                                onChanged={() => {
                                  setReviewTick((n) => n + 1);
                                  if (onReload) onReload();
                                }}
                                onOpenResource={(url) => openSubmissionResource(task, url)}
                              />
                            </div>
                          ) : (
                          <div className="mt-4 space-y-2">
                            {task.submissionUrl && (
                              <div className="rounded-2xl border border-emerald-200 bg-emerald-50/70 p-3 text-xs">
                                <div className="flex items-center justify-between gap-2">
                                  <span className="inline-flex items-center gap-1.5 font-extrabold text-emerald-800">
                                    <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600" />
                                    <span>Sản phẩm đã nộp</span>
                                  </span>
                                  {task.submittedAt && (
                                    <span className="text-[10px] font-semibold text-emerald-700">
                                      {task.submittedAt}
                                    </span>
                                  )}
                                </div>
                                {task.submittedBy && (
                                  <p className="mt-0.5 text-[11px] text-emerald-800/90">
                                    Bởi: <strong>{task.submittedBy}</strong>
                                  </p>
                                )}
                                {task.submissionNote && (
                                  <p className="mt-1 rounded-lg bg-white/80 px-2.5 py-1.5 text-[11px] text-slate-700">
                                    “{task.submissionNote}”
                                  </p>
                                )}
                                <div className="mt-2 flex flex-wrap items-center gap-1.5">
                                  <button
                                    type="button"
                                    onClick={() =>
                                      openWorkspaceModal(
                                        task,
                                        submissionResourceIdx >= 0 ? submissionResourceIdx : 0
                                      )
                                    }
                                    className="inline-flex items-center gap-1 rounded-lg bg-emerald-600 px-2.5 py-1 text-[11px] font-extrabold text-white transition hover:bg-emerald-700"
                                  >
                                    <PanelTopOpen className="h-3 w-3" />
                                    <span>Kiểm tra bài nộp tại chỗ</span>
                                  </button>
                                  <a
                                    href={safeUrl(task.submissionUrl)}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    className="inline-flex items-center gap-1 rounded-lg border border-emerald-200 bg-white px-2 py-1 text-[11px] font-bold text-emerald-700 hover:bg-emerald-50"
                                  >
                                    <ExternalLink className="h-3 w-3" />
                                    <span>Mở link</span>
                                  </a>
                                  {isManager && task.status !== 'done' && (
                                    <button
                                      type="button"
                                      onClick={() => handleQuickStatusChange(task, 'done')}
                                      className="inline-flex items-center gap-1 rounded-lg bg-slate-900 px-2.5 py-1 text-[11px] font-extrabold text-white hover:bg-slate-800"
                                    >
                                      <Check className="h-3 w-3" />
                                      <span>Duyệt đạt</span>
                                    </button>
                                  )}
                                </div>
                              </div>
                            )}

                            {statusEditable && submitDrawerTaskId !== task.id && (
                              <button
                                type="button"
                                onClick={() => openSubmissionBox(task)}
                                className="inline-flex items-center gap-1.5 rounded-xl border border-dashed border-slate-300 bg-slate-50/70 px-3 py-1.5 text-[11px] font-bold text-slate-700 transition hover:border-[#FF6B2C] hover:bg-orange-50 hover:text-[#FF6B2C]"
                              >
                                <Send className="h-3 w-3 text-[#FF6B2C]" />
                                <span>
                                  {task.submissionUrl
                                    ? 'Cập nhật link sản phẩm'
                                    : 'Nộp link sản phẩm'}
                                </span>
                              </button>
                            )}

                            {submitDrawerTaskId === task.id && (
                              <form
                                onSubmit={(e) => handleSubmissionSave(e, task)}
                                className="space-y-2 rounded-2xl border border-orange-200 bg-orange-50/60 p-3 text-xs"
                              >
                                <div className="flex items-center justify-between">
                                  <span className="font-extrabold text-[#FF6B2C]">
                                    Nộp link sản phẩm hoàn thiện
                                  </span>
                                  <button
                                    type="button"
                                    onClick={() => setSubmitDrawerTaskId(null)}
                                    className="rounded p-0.5 text-slate-400 hover:text-slate-700"
                                  >
                                    <X className="h-3.5 w-3.5" />
                                  </button>
                                </div>
                                <input
                                  type="url"
                                  required
                                  value={submissionDraft.url}
                                  onChange={(e) =>
                                    setSubmissionDraft((prev) => ({ ...prev, url: e.target.value }))
                                  }
                                  placeholder="Dán link Drive / Docs / Canva / Figma..."
                                  className="w-full rounded-xl border border-orange-200 bg-white px-3 py-1.5 text-xs outline-none focus:border-[#FF6B2C]"
                                />
                                <input
                                  type="text"
                                  value={submissionDraft.note}
                                  onChange={(e) =>
                                    setSubmissionDraft((prev) => ({
                                      ...prev,
                                      note: e.target.value,
                                    }))
                                  }
                                  placeholder="Ghi chú bàn giao cho Head / BĐH (tùy chọn)..."
                                  className="w-full rounded-xl border border-orange-200 bg-white px-3 py-1.5 text-xs outline-none focus:border-[#FF6B2C]"
                                />
                                <div className="flex justify-end gap-1.5">
                                  <button
                                    type="button"
                                    onClick={() => setSubmitDrawerTaskId(null)}
                                    className="rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-[11px] font-bold text-slate-600"
                                  >
                                    Hủy
                                  </button>
                                  <button
                                    type="submit"
                                    className="inline-flex items-center gap-1 rounded-lg bg-[#FF6B2C] px-3 py-1 text-[11px] font-extrabold text-white hover:bg-[#e85a1d]"
                                  >
                                    <Send className="h-3 w-3" />
                                    <span>Gửi nộp bài</span>
                                  </button>
                                </div>
                              </form>
                            )}
                          </div>
                          )}
                        </div>

                        <div className="mt-5 flex items-center justify-between gap-2 border-t border-slate-100 pt-3.5">
                          <span
                            className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[11px] font-bold ${st.badge}`}
                          >
                            <span className={`h-1.5 w-1.5 rounded-full ${st.dot}`} />
                            {st.label}
                          </span>
                          {statusEditable && (
                            <select
                              value={task.status}
                              onChange={(e) => handleQuickStatusChange(task, e.target.value)}
                              className="rounded-xl border border-slate-200 bg-slate-50 px-2.5 py-1.5 text-[11px] font-bold text-slate-700 outline-none focus:border-[#FF6B2C]"
                              title="Cập nhật tiến độ"
                            >
                              <option value="todo">→ Cần làm</option>
                              <option value="in_progress">→ Đang thực hiện</option>
                              <option value="review">→ Chờ duyệt</option>
                              {(tablesMode ? editable : isManager) && <option value="done">✓ Duyệt hoàn thành</option>}
                            </select>
                          )}
                        </div>
                        {tablesMode && (
                          <div className="mt-3">
                            <button
                              type="button"
                              onClick={() => setCommentsOpenId((cur) => (cur === task.id ? '' : task.id))}
                              aria-expanded={commentsOpenId === task.id}
                              className="inline-flex items-center gap-1.5 text-[11px] font-bold text-slate-500 hover:text-[#FF6B2C]"
                            >
                              <MessageCircle className="h-3.5 w-3.5" aria-hidden="true" />
                              <CommentCountLabel type="task" id={task.id} />
                            </button>
                            {commentsOpenId === task.id && (
                              <div className="mt-2 border-t border-slate-100 pt-2.5">
                                <CommentThread targetType="task" targetId={task.id} compact />
                              </div>
                            )}
                          </div>
                        )}
                      </article>
                    );
                  })}
                </div>
                )}
                {filteredTasks.length > visibleTasksCount && (
                  <div className="mt-6 text-center">
                    <button
                      type="button"
                      onClick={() => setVisibleTasksCount((c) => c + 15)}
                      className="rounded-full border border-orange-200 bg-white px-5 py-2 text-xs font-bold text-[#FF6B2C] transition hover:bg-orange-50"
                    >
                      Xem thêm công việc ({filteredTasks.length - visibleTasksCount} việc nữa)
                    </button>
                  </div>
                )}
              </>
            )}
          </>
        )}
      </div>

      {/* CỬA SỔ LÀM VIỆC TẠI CHỖ */}
      {workspaceViewer.open && activeWorkspaceResource && (
        <div
          onClick={() =>
            setWorkspaceViewer({ open: false, task: null, resources: [], activeIndex: 0 })
          }
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/70 p-3 sm:p-6"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="flex h-[85vh] w-[94vw] max-w-6xl flex-col overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-2xl"
          >
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 bg-slate-50 px-4 py-3 sm:px-6">
              <div className="flex min-w-0 items-center gap-2.5">
                <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-orange-100 text-[#FF6B2C]">
                  <FileSpreadsheet className="h-5 w-5" />
                </div>
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <span className="rounded-full bg-orange-100 px-2 py-0.5 text-[10px] font-extrabold text-[#FF6B2C]">
                      {workspaceViewer.task?.department}
                    </span>
                    <h3 className="truncate text-sm font-extrabold text-slate-900">
                      {workspaceViewer.task?.title}
                    </h3>
                  </div>
                  <p className="truncate text-[11px] text-slate-500">
                    Đang mở trực tiếp tài liệu nội bộ • Nếu chưa đăng nhập Google trên khung này, hãy
                    bấm &quot;Mở tab mới&quot;.
                  </p>
                </div>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                {workspaceViewer.resources.length > 1 && (
                  <div className="flex items-center gap-1 rounded-xl border border-slate-200 bg-white p-1">
                    {workspaceViewer.resources.map((res, idx) => (
                      <button
                        key={idx}
                        type="button"
                        onClick={() =>
                          setWorkspaceViewer((prev) => ({ ...prev, activeIndex: idx }))
                        }
                        className={`rounded-lg px-2.5 py-1 text-[11px] font-bold transition ${
                          workspaceViewer.activeIndex === idx
                            ? 'bg-[#FF6B2C] text-white'
                            : 'text-slate-600 hover:bg-slate-100'
                        }`}
                      >
                        {res.label}
                      </button>
                    ))}
                  </div>
                )}
                {isManager &&
                  workspaceViewer.task &&
                  workspaceViewer.task.status !== 'done' && (
                    <button
                      type="button"
                      onClick={() => {
                        handleQuickStatusChange(workspaceViewer.task, 'done');
                        setWorkspaceViewer((prev) => ({
                          ...prev,
                          task: { ...prev.task, status: 'done' },
                        }));
                      }}
                      className="inline-flex items-center gap-1 rounded-xl bg-emerald-600 px-3 py-2 text-xs font-extrabold text-white hover:bg-emerald-700"
                    >
                      <CheckCircle2 className="h-3.5 w-3.5" />
                      <span>Duyệt hoàn thành</span>
                    </button>
                  )}
                <button
                  type="button"
                  onClick={handleCopyWorkspaceUrl}
                  className="inline-flex items-center gap-1 rounded-xl border border-slate-200 bg-white px-2.5 py-2 text-xs font-bold text-slate-600 hover:border-[#FF6B2C] hover:text-[#FF6B2C]"
                  title="Sao chép liên kết tài liệu"
                >
                  {copiedWorkspaceUrl ? (
                    <>
                      <Check className="h-3.5 w-3.5 text-emerald-600" />
                      <span>Đã chép</span>
                    </>
                  ) : (
                    <>
                      <Copy className="h-3.5 w-3.5" />
                      <span className="hidden sm:inline">Chép link</span>
                    </>
                  )}
                </button>
                <a
                  href={safeUrl(activeWorkspaceResource.url)}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs font-bold text-slate-700 hover:border-[#FF6B2C] hover:text-[#FF6B2C]"
                >
                  <ExternalLink className="h-3.5 w-3.5" />
                  <span>Mở tab mới</span>
                </a>
                <button
                  type="button"
                  onClick={() =>
                    setWorkspaceViewer({ open: false, task: null, resources: [], activeIndex: 0 })
                  }
                  className="rounded-xl bg-slate-900 p-2 text-white hover:bg-slate-800"
                  title="Đóng khung làm việc (ESC)"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
            </div>
            <div className="relative flex-1 bg-slate-100">
              <iframe
                key={activeWorkspaceResource.url}
                src={safeEmbedUrl(toEmbeddableWorkspaceUrl(activeWorkspaceResource.url))}
                title={activeWorkspaceResource.label}
                className="h-full w-full border-0"
                allow="clipboard-read; clipboard-write"
              />
            </div>
          </div>
        </div>
      )}

      {/* MODAL TẠO BÀI VIẾT BẢNG TIN KIỂU FACEBOOK */}
      {postModalOpen && (
        <div
          onClick={() => setPostModalOpen(false)}
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/65 p-3 backdrop-blur-xs sm:p-5"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="flex max-h-[92vh] w-full max-w-lg flex-col overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-2xl"
          >
            <div className="relative flex items-center justify-center border-b border-slate-100 px-5 py-4">
              <h3 className="text-base font-extrabold text-slate-900">Tạo bài viết</h3>
              <button
                type="button"
                onClick={() => setPostModalOpen(false)}
                className="absolute right-4 rounded-full bg-slate-100 p-2 text-slate-500 transition hover:bg-slate-200 hover:text-slate-800"
                aria-label="Đóng"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <form onSubmit={handleFacebookPostSubmit} className="flex-1 overflow-y-auto p-5">
              {/* Thông tin người đăng & phạm vi */}
              <div className="flex items-center gap-3">
                {currentUser?.avatarUrl ? (
                  <img
                    src={currentUser.avatarUrl}
                    alt={currentUser.fullName}
                    className="h-10 w-10 rounded-full object-cover"
                  />
                ) : (
                  <div className="flex h-10 w-10 items-center justify-center rounded-full bg-[#FF6B2C] text-sm font-extrabold text-white">
                    {(currentUser?.fullName || 'I').charAt(0).toUpperCase()}
                  </div>
                )}
                <div className="min-w-0 flex-1">
                  <p className="text-xs font-extrabold text-slate-900">
                    {currentUser?.fullName || 'Thành viên IGNISIA'}
                    {postForm.feeling && (
                      <span className="font-normal text-slate-600">, {postForm.feeling}</span>
                    )}
                    {postForm.location && (
                      <span className="font-normal text-slate-600"> tại {postForm.location}</span>
                    )}
                  </p>
                  <div className="mt-1 flex flex-wrap items-center gap-2">
                    <select
                      value={postForm.department}
                      onChange={(e) => setPostForm({ ...postForm, department: e.target.value })}
                      className="rounded-lg border border-slate-200 bg-slate-100 px-2.5 py-1 text-[11px] font-bold text-slate-700 outline-none"
                    >
                      <option value="ALL">🌐 Toàn bộ CLB IGNISIA</option>
                      {DEPARTMENTS_WITHOUT_ALL.map((d) => (
                        <option key={d} value={d}>
                          🔒 Riêng Ban {d}
                        </option>
                      ))}
                    </select>

                    {isManager && (
                      <label className="inline-flex cursor-pointer items-center gap-1 rounded-lg bg-orange-50 px-2 py-1 text-[11px] font-bold text-[#FF6B2C]">
                        <input
                          type="checkbox"
                          checked={postForm.pinned}
                          onChange={(e) => setPostForm({ ...postForm, pinned: e.target.checked })}
                          className="accent-[#FF6B2C]"
                        />
                        <span>Ghim đầu bảng tin</span>
                      </label>
                    )}
                  </div>
                </div>
              </div>

              {/* Tiêu đề tùy chọn */}
              <input
                type="text"
                value={postForm.title}
                onChange={(e) => setPostForm({ ...postForm, title: e.target.value })}
                placeholder="Tiêu đề ngắn (tùy chọn)..."
                className="mt-3.5 w-full rounded-xl border border-slate-100 bg-slate-50/70 px-3 py-1.5 text-xs font-bold text-slate-800 outline-none focus:border-orange-200 focus:bg-white"
              />

              {/* Khung nhập nội dung chính (hỗ trợ nền màu Aa giống Facebook) */}
              {postForm.bgTheme !== 'none' && !postForm.imageUrl ? (
                <div
                  className={`mt-3 flex min-h-[170px] items-center justify-center rounded-2xl p-5 ${
                    POST_BG_THEMES.find((t) => t.id === postForm.bgTheme)?.className || ''
                  }`}
                >
                  <textarea
                    rows={4}
                    value={postForm.content}
                    onChange={(e) => setPostForm({ ...postForm, content: e.target.value })}
                    placeholder={`${firstName} ơi, bạn đang nghĩ gì thế?`}
                    className="w-full resize-none bg-transparent text-center text-base font-extrabold text-white placeholder-white/75 outline-none"
                  />
                </div>
              ) : (
                <textarea
                  rows={4}
                  value={postForm.content}
                  onChange={(e) => setPostForm({ ...postForm, content: e.target.value })}
                  placeholder={`${firstName} ơi, bạn đang nghĩ gì thế?`}
                  className="mt-3 w-full resize-none text-sm leading-relaxed text-slate-800 placeholder-slate-400 outline-none"
                />
              )}

              {/* Bộ chọn nền màu Aa */}
              {!postForm.imageUrl && (
                <div className="mt-2 flex items-center gap-1.5">
                  <span className="inline-flex h-7 w-7 items-center justify-center rounded-lg border border-slate-200 bg-gradient-to-tr from-orange-400 via-pink-500 to-indigo-500 text-[11px] font-extrabold text-white">
                    Aa
                  </span>
                  {POST_BG_THEMES.map((theme) => (
                    <button
                      key={theme.id}
                      type="button"
                      onClick={() => setPostForm({ ...postForm, bgTheme: theme.id })}
                      title={theme.label}
                      className={`h-6 w-6 rounded-lg border transition ${
                        theme.id === 'none'
                          ? 'border-slate-300 bg-slate-100'
                          : `border-white ${theme.className}`
                      } ${postForm.bgTheme === theme.id ? 'scale-110 ring-2 ring-[#FF6B2C]' : ''}`}
                    />
                  ))}
                </div>
              )}

              {/* Các khung tiện ích mở rộng khi bấm nút ở thanh công cụ dưới */}
              {activeComposerAddon === 'media' && (
                <div className="mt-3 space-y-2 rounded-2xl border border-emerald-200 bg-emerald-50/50 p-3 text-xs">
                  <div className="flex items-center justify-between">
                    <span className="font-extrabold text-emerald-800">
                      Đính kèm hình ảnh (Lưu trực tiếp Cloudinary)
                    </span>
                    <label className="inline-flex cursor-pointer items-center gap-1 rounded-full bg-emerald-600 px-3 py-1 text-[11px] font-bold text-white hover:bg-emerald-700">
                      {uploadingPostImage ? (
                        <Loader2 className="h-3 w-3 animate-spin" />
                      ) : (
                        <Upload className="h-3 w-3" />
                      )}
                      <span>{uploadingPostImage ? 'Đang tải...' : 'Chọn ảnh từ máy'}</span>
                      <input
                        type="file"
                        accept="image/*"
                        disabled={uploadingPostImage}
                        onChange={handlePostImageUpload}
                        className="hidden"
                      />
                    </label>
                  </div>
                  <input
                    type="url"
                    value={postForm.imageUrl}
                    onChange={(e) =>
                      setPostForm({ ...postForm, imageUrl: e.target.value, bgTheme: 'none' })
                    }
                    placeholder="Hoặc dán trực tiếp link ảnh (https://...)..."
                    className="w-full rounded-xl border border-emerald-200 bg-white px-3 py-1.5 text-xs outline-none"
                  />
                  {postForm.imageUrl && (
                    <div className="relative">
                      <img
                        src={optimizeCloudinaryUrl(postForm.imageUrl, 'f_auto,q_auto,w_700')}
                        alt="Xem trước ảnh bài viết"
                        className="max-h-40 w-full rounded-xl object-cover"
                      />
                      <button
                        type="button"
                        onClick={() => setPostForm({ ...postForm, imageUrl: '' })}
                        className="absolute right-2 top-2 rounded-full bg-slate-900/70 p-1 text-white"
                      >
                        <X className="h-3 w-3" />
                      </button>
                    </div>
                  )}
                </div>
              )}

              {activeComposerAddon === 'feeling' && (
                <div className="mt-3 rounded-2xl border border-amber-200 bg-amber-50/50 p-3 text-xs">
                  <p className="mb-2 font-extrabold text-amber-800">Bạn đang cảm thấy thế nào?</p>
                  <div className="flex flex-wrap gap-1.5">
                    {POST_FEELINGS.map((f) => (
                      <button
                        key={f}
                        type="button"
                        onClick={() =>
                          setPostForm({ ...postForm, feeling: postForm.feeling === f ? '' : f })
                        }
                        className={`rounded-full px-2.5 py-1 text-[11px] font-bold transition ${
                          postForm.feeling === f
                            ? 'bg-amber-500 text-white'
                            : 'bg-white text-slate-700 hover:bg-amber-100'
                        }`}
                      >
                        {f}
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {activeComposerAddon === 'location' && (
                <div className="mt-3 space-y-2 rounded-2xl border border-rose-200 bg-rose-50/50 p-3 text-xs">
                  <p className="font-extrabold text-rose-800">Check-in địa điểm</p>
                  <div className="flex flex-wrap gap-1.5">
                    {POST_LOCATIONS.map((loc) => (
                      <button
                        key={loc}
                        type="button"
                        onClick={() =>
                          setPostForm({ ...postForm, location: postForm.location === loc ? '' : loc })
                        }
                        className={`rounded-full px-2.5 py-1 text-[11px] font-bold ${
                          postForm.location === loc
                            ? 'bg-rose-500 text-white'
                            : 'bg-white text-slate-700 hover:bg-rose-100'
                        }`}
                      >
                        {loc}
                      </button>
                    ))}
                  </div>
                  <input
                    type="text"
                    value={postForm.location}
                    onChange={(e) => setPostForm({ ...postForm, location: e.target.value })}
                    placeholder="Hoặc nhập địa điểm khác..."
                    className="w-full rounded-xl border border-rose-200 bg-white px-3 py-1.5 text-xs outline-none"
                  />
                </div>
              )}

              {activeComposerAddon === 'tag' && (
                <div className="mt-3 space-y-2 rounded-2xl border border-sky-200 bg-sky-50/50 p-3 text-xs">
                  <p className="font-extrabold text-sky-800">Gắn thẻ thành viên / ban đồng hành</p>
                  <input
                    type="text"
                    value={postForm.taggedPeople}
                    onChange={(e) => setPostForm({ ...postForm, taggedPeople: e.target.value })}
                    placeholder="VD: Ban PR, Ban Media, Nguyễn Văn A..."
                    className="w-full rounded-xl border border-sky-200 bg-white px-3 py-1.5 text-xs outline-none"
                  />
                </div>
              )}

              {activeComposerAddon === 'milestone' && (
                <div className="mt-3 space-y-2 rounded-2xl border border-indigo-200 bg-indigo-50/50 p-3 text-xs">
                  <p className="font-extrabold text-indigo-800">Ghi dấu cột mốc chiến dịch</p>
                  <input
                    type="text"
                    value={postForm.milestone}
                    onChange={(e) => setPostForm({ ...postForm, milestone: e.target.value })}
                    placeholder="VD: Chiến dịch Mùa Hè Xanh đã đủ quỹ!"
                    className="w-full rounded-xl border border-indigo-200 bg-white px-3 py-1.5 text-xs outline-none"
                  />
                </div>
              )}

              {/* Thanh "Thêm vào bài viết của bạn" giống ảnh Facebook bạn gửi */}
              <div className="mt-4 flex items-center justify-between rounded-2xl border border-slate-200 px-3.5 py-2.5">
                <span className="text-xs font-extrabold text-slate-700">
                  Thêm vào bài viết của bạn
                </span>
                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    onClick={() =>
                      setActiveComposerAddon((v) => (v === 'media' ? '' : 'media'))
                    }
                    title="Ảnh / Video"
                    className={`rounded-full p-2 transition ${
                      activeComposerAddon === 'media'
                        ? 'bg-emerald-100 text-emerald-700'
                        : 'text-emerald-500 hover:bg-slate-100'
                    }`}
                  >
                    <ImageIcon className="h-4 w-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => setActiveComposerAddon((v) => (v === 'tag' ? '' : 'tag'))}
                    title="Gắn thẻ người khác"
                    className={`rounded-full p-2 transition ${
                      activeComposerAddon === 'tag'
                        ? 'bg-sky-100 text-sky-700'
                        : 'text-sky-500 hover:bg-slate-100'
                    }`}
                  >
                    <AtSign className="h-4 w-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      setActiveComposerAddon((v) => (v === 'feeling' ? '' : 'feeling'))
                    }
                    title="Cảm xúc / Hoạt động"
                    className={`rounded-full p-2 transition ${
                      activeComposerAddon === 'feeling'
                        ? 'bg-amber-100 text-amber-700'
                        : 'text-amber-500 hover:bg-slate-100'
                    }`}
                  >
                    <Smile className="h-4 w-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      setActiveComposerAddon((v) => (v === 'location' ? '' : 'location'))
                    }
                    title="Check in"
                    className={`rounded-full p-2 transition ${
                      activeComposerAddon === 'location'
                        ? 'bg-rose-100 text-rose-700'
                        : 'text-rose-500 hover:bg-slate-100'
                    }`}
                  >
                    <MapPin className="h-4 w-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      setActiveComposerAddon((v) => (v === 'milestone' ? '' : 'milestone'))
                    }
                    title="Cột mốc"
                    className={`rounded-full p-2 transition ${
                      activeComposerAddon === 'milestone'
                        ? 'bg-indigo-100 text-indigo-700'
                        : 'text-indigo-500 hover:bg-slate-100'
                    }`}
                  >
                    <Flag className="h-4 w-4" />
                  </button>
                </div>
              </div>

              <button
                type="submit"
                disabled={
                  uploadingPostImage ||
                  (!postForm.content.trim() &&
                    !postForm.imageUrl.trim() &&
                    !postForm.milestone.trim())
                }
                className="mt-4 w-full rounded-xl bg-[#FF6B2C] py-2.5 text-xs font-extrabold text-white shadow-sm transition hover:bg-[#e85a1d] disabled:cursor-not-allowed disabled:bg-slate-200 disabled:text-slate-400"
              >
                Đăng
              </button>
            </form>
          </div>
        </div>
      )}

      {/* Modal Giao / Sửa công việc */}
      {taskModal.open && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 p-3 sm:p-5">
          <div className="relative flex max-h-[92vh] w-full max-w-3xl flex-col overflow-hidden rounded-3xl bg-slate-50 shadow-2xl">
            <div className="flex items-center justify-between border-b border-slate-200 bg-white px-6 py-4">
              <div>
                <h3 className="text-lg font-extrabold text-slate-900">
                  {taskModal.task ? 'Cập nhật đầu việc' : 'Giao công việc mới cho Ban'}
                </h3>
                <p className="text-xs text-slate-500">
                  Dùng thanh công cụ dấu <strong>+</strong> bên phải để thêm checklist, ảnh mẫu hoặc
                  link Google Sheet/Docs.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setTaskModal({ open: false, task: null })}
                className="rounded-full p-2 text-slate-400 hover:bg-slate-100"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <form onSubmit={handleTaskSubmit} className="flex flex-1 overflow-hidden">
              <div className="flex-1 space-y-3.5 overflow-y-auto p-5 text-sm sm:p-6">
                <div className="space-y-3.5 rounded-2xl border border-slate-200 border-t-4 border-t-[#FF6B2C] bg-white p-4 shadow-2xs">
                  <div>
                    <label className="block text-xs font-bold text-slate-600">Tên đầu việc *</label>
                    <input
                      type="text"
                      required
                      value={taskForm.title}
                      onChange={(e) => setTaskForm({ ...taskForm, title: e.target.value })}
                      placeholder="VD: Thiết kế poster chiến dịch Mùa Hè Xanh..."
                      className="mt-1 w-full rounded-xl border border-slate-200 px-3.5 py-2 outline-none focus:border-[#FF6B2C]"
                    />
                  </div>
                  <div className="grid gap-3 sm:grid-cols-2">
                    <div>
                      <label className="block text-xs font-bold text-slate-600">Ban phụ trách *</label>
                      <select
                        value={taskForm.department}
                        onChange={(e) => setTaskForm({ ...taskForm, department: e.target.value })}
                        className="mt-1 w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-bold outline-none focus:border-[#FF6B2C]"
                      >
                        {DEPARTMENTS_WITHOUT_ALL.map((d) => (
                          <option key={d} value={d} disabled={!canManageDepartment(d)}>
                            {DEPARTMENT_LABELS[d] || d}
                          </option>
                        ))}
                      </select>
                    </div>
                    <div>
                      <label className="block text-xs font-bold text-slate-600">Mức độ ưu tiên</label>
                      <select
                        value={taskForm.priority}
                        onChange={(e) => setTaskForm({ ...taskForm, priority: e.target.value })}
                        className="mt-1 w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-bold outline-none focus:border-[#FF6B2C]"
                      >
                        <option value="normal">Tiêu chuẩn</option>
                        <option value="high">Ưu tiên cao</option>
                        <option value="urgent">Khẩn cấp</option>
                      </select>
                    </div>
                  </div>
                  <div className="grid gap-3 sm:grid-cols-2">
                    <div>
                      <label className="block text-xs font-bold text-slate-600">
                        Người thực hiện (Chọn nhanh hoặc nhập tên)
                      </label>
                      <input
                        type="text"
                        list="dept-members-list"
                        value={taskForm.assigneeName}
                        onChange={(e) => setTaskForm({ ...taskForm, assigneeName: e.target.value })}
                        placeholder="VD: Cả ban PR hoặc tên thành viên..."
                        className="mt-1 w-full rounded-xl border border-slate-200 px-3.5 py-2 text-xs outline-none focus:border-[#FF6B2C]"
                      />
                      <datalist id="dept-members-list">
                        {deptMembersForSelect.map((m) => (
                          <option key={m.id} value={`${m.fullName} (${m.role})`} />
                        ))}
                      </datalist>
                    </div>
                    <div>
                      <label className="block text-xs font-bold text-slate-600">
                        Email thành viên nhận việc (nếu có)
                      </label>
                      <input
                        type="email"
                        value={taskForm.assigneeEmail}
                        onChange={(e) => setTaskForm({ ...taskForm, assigneeEmail: e.target.value })}
                        placeholder="ten.thanhvien@example.com"
                        className="mt-1 w-full rounded-xl border border-slate-200 px-3.5 py-2 text-xs outline-none focus:border-[#FF6B2C]"
                      />
                    </div>
                  </div>
                  <div className="grid gap-3 sm:grid-cols-2">
                    <div>
                      <label className="block text-xs font-bold text-slate-600">Hạn hoàn thành</label>
                      <input
                        type="date"
                        value={taskForm.dueDate}
                        onChange={(e) => setTaskForm({ ...taskForm, dueDate: e.target.value })}
                        className="mt-1 w-full rounded-xl border border-slate-200 px-3.5 py-2 text-xs outline-none focus:border-[#FF6B2C]"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-bold text-slate-600">Trạng thái</label>
                      <select
                        value={taskForm.status}
                        onChange={(e) => setTaskForm({ ...taskForm, status: e.target.value })}
                        className="mt-1 w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-bold outline-none focus:border-[#FF6B2C]"
                      >
                        <option value="todo">Cần làm</option>
                        <option value="in_progress">Đang thực hiện</option>
                        <option value="review">Chờ duyệt</option>
                        <option value="done">Hoàn thành</option>
                      </select>
                    </div>
                  </div>
                  {tablesMode && (
                    <div>
                      <label className="block text-xs font-bold text-slate-600">
                        {tr('Điểm đóng góp khi bài nộp được duyệt (0 đến 50)', 'Contribution points when the work is approved (0 to 50)', '作品通过审核时的贡献积分（0 到 50）')}
                      </label>
                      <input
                        type="number"
                        min={0}
                        max={50}
                        value={taskForm.points}
                        onChange={(e) => setTaskForm({ ...taskForm, points: Math.max(0, Math.min(50, Number(e.target.value) || 0)) })}
                        className="mt-1 w-28 rounded-xl border border-slate-200 px-3.5 py-2 text-xs outline-none focus:border-[#FF6B2C]"
                      />
                    </div>
                  )}
                  <div>
                    <label className="block text-xs font-bold text-slate-600">
                      Link làm việc chính (Google Sheets / Google Docs / Canva / Drive)
                    </label>
                    <input
                      type="url"
                      value={taskForm.docUrl}
                      onChange={(e) => setTaskForm({ ...taskForm, docUrl: e.target.value })}
                      placeholder="https://docs.google.com/spreadsheets/d/..."
                      className="mt-1 w-full rounded-xl border border-slate-200 px-3.5 py-2 text-xs outline-none focus:border-[#FF6B2C]"
                    />
                  </div>
                  {!tablesMode && (
                  <div className="grid gap-3 sm:grid-cols-2">
                    <div>
                      <label className="block text-xs font-bold text-slate-600">
                        Link sản phẩm đã nộp (nếu có)
                      </label>
                      <input
                        type="url"
                        value={taskForm.submissionUrl}
                        onChange={(e) =>
                          setTaskForm({ ...taskForm, submissionUrl: e.target.value })
                        }
                        placeholder="https://drive.google.com/..."
                        className="mt-1 w-full rounded-xl border border-slate-200 px-3.5 py-2 text-xs outline-none focus:border-[#FF6B2C]"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-bold text-slate-600">
                        Ghi chú bài nộp
                      </label>
                      <input
                        type="text"
                        value={taskForm.submissionNote}
                        onChange={(e) =>
                          setTaskForm({ ...taskForm, submissionNote: e.target.value })
                        }
                        placeholder="VD: Bản final sau khi duyệt..."
                        className="mt-1 w-full rounded-xl border border-slate-200 px-3.5 py-2 text-xs outline-none focus:border-[#FF6B2C]"
                      />
                    </div>
                  </div>
                  )}
                  <div>
                    <label className="block text-xs font-bold text-slate-600">
                      Mô tả yêu cầu chung
                    </label>
                    <textarea
                      rows={2}
                      value={taskForm.description}
                      onChange={(e) => setTaskForm({ ...taskForm, description: e.target.value })}
                      placeholder="Ghi rõ mục tiêu chung của đầu việc..."
                      className="mt-1 w-full rounded-xl border border-slate-200 px-3.5 py-2 text-xs outline-none focus:border-[#FF6B2C]"
                    />
                  </div>
                </div>

                {/* Thanh công cụ + ngang trên mobile */}
                <div className="flex flex-wrap items-center gap-1.5 rounded-2xl border border-slate-200 bg-white p-2 sm:hidden">
                  {TASK_BLOCK_TYPES.map((bt) => {
                    const Icon = bt.icon;
                    return (
                      <button
                        key={bt.type}
                        type="button"
                        onClick={() => addTaskBlock(bt.type)}
                        className="inline-flex items-center gap-1 rounded-xl border border-slate-200 bg-slate-50 px-2.5 py-1.5 text-[11px] font-bold text-slate-700"
                      >
                        <Icon className="h-3.5 w-3.5 text-[#FF6B2C]" />
                        <span>{bt.label}</span>
                      </button>
                    );
                  })}
                </div>

                {taskForm.taskBlocks.map((block, index) => (
                  <div
                    key={block.id}
                    className="rounded-2xl border border-slate-200 border-l-4 border-l-[#FF6B2C] bg-white p-4 shadow-2xs"
                  >
                    <div className="mb-2.5 flex items-center justify-between border-b border-slate-100 pb-2">
                      <span className="text-[11px] font-extrabold uppercase text-[#FF6B2C]">
                        Mục #{index + 1} •{' '}
                        {TASK_BLOCK_TYPES.find((b) => b.type === block.type)?.label}
                      </span>
                      <div className="flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => moveTaskBlock(index, -1)}
                          disabled={index === 0}
                          className="rounded-lg p-1 text-slate-400 hover:bg-slate-100 disabled:opacity-30"
                          title="Đưa lên"
                        >
                          <ArrowUp className="h-3.5 w-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => moveTaskBlock(index, 1)}
                          disabled={index === taskForm.taskBlocks.length - 1}
                          className="rounded-lg p-1 text-slate-400 hover:bg-slate-100 disabled:opacity-30"
                          title="Đưa xuống"
                        >
                          <ArrowDown className="h-3.5 w-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => duplicateTaskBlock(index)}
                          className="rounded-lg p-1 text-slate-400 hover:bg-orange-50 hover:text-[#FF6B2C]"
                          title="Nhân bản"
                        >
                          <Copy className="h-3.5 w-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => removeTaskBlock(block.id)}
                          className="rounded-lg p-1 text-slate-400 hover:bg-red-50 hover:text-red-600"
                          title="Xóa"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </div>
                    {block.type === 'checklist' && (
                      <div className="space-y-2">
                        <input
                          type="text"
                          value={block.title || ''}
                          onChange={(e) =>
                            updateTaskBlock(block.id, { title: e.target.value })
                          }
                          placeholder="Tiêu đề checklist..."
                          className="w-full rounded-xl border border-slate-200 px-3 py-1.5 text-xs font-bold outline-none focus:border-[#FF6B2C]"
                        />
                        {(block.items || []).map((it, idx) => (
                          <div key={it.id} className="flex items-center gap-2">
                            <Square className="h-3.5 w-3.5 shrink-0 text-slate-400" />
                            <input
                              type="text"
                              value={it.text}
                              onChange={(e) => {
                                const next = [...(block.items || [])];
                                next[idx] = { ...next[idx], text: e.target.value };
                                updateTaskBlock(block.id, { items: next });
                              }}
                              placeholder={`Đầu việc nhỏ ${idx + 1}...`}
                              className="flex-1 rounded-xl border border-slate-200 px-3 py-1.5 text-xs outline-none focus:border-[#FF6B2C]"
                            />
                            <button
                              type="button"
                              onClick={() => {
                                const next = (block.items || []).filter((_, i) => i !== idx);
                                updateTaskBlock(block.id, {
                                  items: next.length
                                    ? next
                                    : [{ id: `chk-${Date.now()}`, text: '', done: false }],
                                });
                              }}
                              className="p-1 text-slate-400 hover:text-red-500"
                            >
                              <X className="h-3.5 w-3.5" />
                            </button>
                          </div>
                        ))}
                        <button
                          type="button"
                          onClick={() =>
                            updateTaskBlock(block.id, {
                              items: [
                                ...(block.items || []),
                                { id: `chk-${Date.now()}`, text: '', done: false },
                              ],
                            })
                          }
                          className="inline-flex items-center gap-1 text-xs font-bold text-[#FF6B2C] hover:underline"
                        >
                          <Plus className="h-3.5 w-3.5" />
                          <span>Thêm đầu việc con</span>
                        </button>
                      </div>
                    )}
                    {block.type === 'note' && (
                      <div className="space-y-2">
                        <input
                          type="text"
                          value={block.title || ''}
                          onChange={(e) =>
                            updateTaskBlock(block.id, { title: e.target.value })
                          }
                          placeholder="Tiêu đề lưu ý..."
                          className="w-full rounded-xl border border-slate-200 px-3 py-1.5 text-xs font-bold outline-none focus:border-[#FF6B2C]"
                        />
                        <textarea
                          rows={2}
                          value={block.text || ''}
                          onChange={(e) =>
                            updateTaskBlock(block.id, { text: e.target.value })
                          }
                          placeholder="Ghi chú kích thước ảnh, tone màu, format file..."
                          className="w-full rounded-xl border border-slate-200 px-3 py-1.5 text-xs outline-none focus:border-[#FF6B2C]"
                        />
                      </div>
                    )}
                    {block.type === 'image' && (
                      <div className="space-y-2">
                        <div className="flex flex-wrap gap-2">
                          <input
                            type="url"
                            value={block.url || ''}
                            onChange={(e) =>
                              updateTaskBlock(block.id, { url: e.target.value })
                            }
                            placeholder="Link ảnh mẫu hoặc tải lên..."
                            className="min-w-0 flex-1 rounded-xl border border-slate-200 px-3 py-1.5 text-xs outline-none focus:border-[#FF6B2C]"
                          />
                          <label className="inline-flex cursor-pointer items-center gap-1 rounded-xl border border-orange-200 bg-orange-50 px-3 py-1.5 text-xs font-bold text-[#FF6B2C]">
                            {uploadingTaskBlockId === block.id ? (
                              <Loader2 className="h-3.5 w-3.5 animate-spin" />
                            ) : (
                              <Upload className="h-3.5 w-3.5" />
                            )}
                            <span>Tải ảnh</span>
                            <input
                              type="file"
                              accept="image/*"
                              disabled={Boolean(uploadingTaskBlockId)}
                              onChange={(e) => handleTaskBlockImageUpload(block.id, e)}
                              className="hidden"
                            />
                          </label>
                        </div>
                        {block.url && (
                          <img
                            src={optimizeCloudinaryUrl(block.url, 'f_auto,q_auto,w_800')}
                            alt="Xem trước ảnh mẫu"
                            className="max-h-32 w-full rounded-xl border border-slate-200 object-cover"
                          />
                        )}
                        <input
                          type="text"
                          value={block.caption || ''}
                          onChange={(e) =>
                            updateTaskBlock(block.id, { caption: e.target.value })
                          }
                          placeholder="Mô tả ảnh mẫu..."
                          className="w-full rounded-xl border border-slate-200 px-3 py-1.5 text-xs outline-none focus:border-[#FF6B2C]"
                        />
                      </div>
                    )}
                    {block.type === 'link' && (
                      <div className="grid gap-2 sm:grid-cols-12">
                        <input
                          type="text"
                          value={block.label || ''}
                          onChange={(e) =>
                            updateTaskBlock(block.id, { label: e.target.value })
                          }
                          placeholder="Tên tài liệu (VD: Sheet ngân sách)"
                          className="rounded-xl border border-slate-200 px-3 py-1.5 text-xs font-bold outline-none focus:border-[#FF6B2C] sm:col-span-5"
                        />
                        <input
                          type="url"
                          value={block.url || ''}
                          onChange={(e) =>
                            updateTaskBlock(block.id, { url: e.target.value })
                          }
                          placeholder="https://docs.google.com/..."
                          className="rounded-xl border border-slate-200 px-3 py-1.5 text-xs outline-none focus:border-[#FF6B2C] sm:col-span-7"
                        />
                      </div>
                    )}
                  </div>
                ))}

                <div className="flex justify-end gap-2 pt-2">
                  <button
                    type="button"
                    onClick={() => setTaskModal({ open: false, task: null })}
                    className="rounded-xl border border-slate-200 bg-white px-4 py-2 text-xs font-bold text-slate-600"
                  >
                    Hủy
                  </button>
                  <button
                    type="submit"
                    disabled={Boolean(uploadingTaskBlockId)}
                    className="rounded-xl bg-[#FF6B2C] px-5 py-2 text-xs font-bold text-white shadow-sm hover:bg-[#e85a1d] disabled:opacity-50"
                  >
                    Lưu công việc
                  </button>
                </div>
              </div>

              <div className="hidden w-14 shrink-0 flex-col items-center gap-2 border-l border-slate-200 bg-white py-4 sm:flex">
                <span className="text-[10px] font-extrabold uppercase text-slate-400">Thêm</span>
                {TASK_BLOCK_TYPES.map((bt) => {
                  const Icon = bt.icon;
                  return (
                    <button
                      key={bt.type}
                      type="button"
                      onClick={() => addTaskBlock(bt.type)}
                      title={`Thêm ${bt.label}`}
                      className="flex h-9 w-9 items-center justify-center rounded-xl border border-slate-200 bg-slate-50 text-slate-600 transition hover:border-[#FF6B2C] hover:bg-orange-50 hover:text-[#FF6B2C]"
                    >
                      <Icon className="h-4 w-4" />
                    </button>
                  );
                })}
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal Cấp quyền Email thành viên CLB */}
      {accessDrawerOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 p-4">
          <div className="relative max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-3xl bg-white p-6 shadow-2xl">
            <button
              type="button"
              onClick={() => setAccessDrawerOpen(false)}
              className="absolute right-4 top-4 rounded-full p-2 text-slate-400 hover:bg-slate-100"
            >
              <X className="h-5 w-5" />
            </button>
            <h3 className="text-lg font-extrabold text-slate-900">
              Quản lý quyền truy cập Nội bộ CLB
            </h3>
            <p className="mt-1 text-xs text-slate-500">
              Thêm email (Gmail) của thành viên từng ban. Khi đăng nhập đúng email này, thành viên sẽ
              mở khóa không gian Nội bộ CLB; chọn vai trò <strong>Head / Quản lý</strong> nếu muốn
              cấp quyền giao việc.
            </p>
            <form
              onSubmit={handleAddMemberAccess}
              className="mt-4 grid gap-2.5 rounded-2xl border border-slate-200 bg-slate-50 p-4 sm:grid-cols-12"
            >
              <input
                type="email"
                required
                value={newMemberEntry.email}
                onChange={(e) => setNewMemberEntry({ ...newMemberEntry, email: e.target.value })}
                placeholder="Email thành viên (Gmail) *"
                className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs outline-none focus:border-[#FF6B2C] sm:col-span-4"
              />
              <input
                type="text"
                value={newMemberEntry.fullName}
                onChange={(e) =>
                  setNewMemberEntry({ ...newMemberEntry, fullName: e.target.value })
                }
                placeholder="Họ tên thành viên"
                className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs outline-none focus:border-[#FF6B2C] sm:col-span-3"
              />
              <select
                value={newMemberEntry.department}
                onChange={(e) =>
                  setNewMemberEntry({ ...newMemberEntry, department: e.target.value })
                }
                className="rounded-xl border border-slate-200 bg-white px-2.5 py-2 text-xs font-bold outline-none sm:col-span-2"
              >
                {DEPARTMENTS_WITHOUT_ALL.map((d) => (
                  <option key={d} value={d}>
                    {d}
                  </option>
                ))}
              </select>
              <select
                value={newMemberEntry.role}
                onChange={(e) => setNewMemberEntry({ ...newMemberEntry, role: e.target.value })}
                className="rounded-xl border border-slate-200 bg-white px-2.5 py-2 text-xs font-bold outline-none sm:col-span-2"
              >
                <option value="Member">Member</option>
                <option value="Head">Head / Quản lý</option>
              </select>
              <button
                type="submit"
                className="rounded-xl bg-[#FF6B2C] px-3 py-2 text-xs font-bold text-white hover:bg-[#e85a1d] sm:col-span-1"
                title="Thêm"
              >
                +
              </button>
            </form>
            <div className="mt-4 max-h-72 space-y-2 overflow-y-auto">
              {memberAccessList.length === 0 ? (
                <p className="py-6 text-center text-xs text-slate-500">
                  Chưa có email thành viên nào được thêm thủ công.
                </p>
              ) : (
                memberAccessList.map((item) => (
                  <div
                    key={item.email}
                    className="flex items-center justify-between gap-2 rounded-2xl border border-slate-200/80 bg-white px-4 py-2.5 text-xs"
                  >
                    <div className="min-w-0">
                      <p className="truncate font-bold text-slate-900">
                        {item.fullName}{' '}
                        <span className="font-normal text-slate-500">({item.email})</span>
                      </p>
                      <div className="mt-0.5 flex items-center gap-1.5">
                        <span className="rounded-full bg-orange-50 px-2 py-0.5 text-[10px] font-bold text-[#FF6B2C]">
                          {item.department}
                        </span>
                        <span
                          className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${
                            item.role === 'Head' || item.role === 'Vice Head'
                              ? 'bg-emerald-50 text-emerald-700'
                              : 'bg-slate-100 text-slate-600'
                          }`}
                        >
                          {item.role === 'Head' || item.role === 'Vice Head'
                            ? 'Quản lý ban'
                            : 'Thành viên'}
                        </span>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => handleRemoveMemberAccess(item.email)}
                      className="rounded-lg p-1.5 text-slate-400 hover:bg-red-50 hover:text-red-600"
                      title="Gỡ quyền"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      )}
    </section>
  );
}