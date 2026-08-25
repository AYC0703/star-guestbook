import './style.css';
import { SceneManager } from './scene/SceneManager';
import { store } from './data/store';
import { loadSettings, saveSettings } from './data/settings';
import { Toast } from './ui/Toast';
import { ConfirmDialog } from './ui/ConfirmDialog';
import { MessageCard } from './ui/MessageCard';
import { MessageForm } from './ui/MessageForm';
import { MessageList } from './ui/MessageList';
import { SettingsPanel } from './ui/SettingsPanel';
import { Onboarding } from './ui/Onboarding';
import { AmbientAudio } from './utils/audio';
import { exportMessages, parseImport } from './data/exportImport';
import { exportMessageCard } from './ui/exportCard';
import { ExportDialog } from './ui/ExportDialog';
import { loadCatalog } from './data/catalog';
import type { CatalogData } from './data/catalog';
import type { Settings, Message } from './types';
import { api, apiMessageToMessage, apiMessageToPublicMessage, apiMessageToSearchResult, apiReplyToReply, ApiError } from './api/client';
import type { PublicMessage, Reply } from './api/client';
import { isLoggedIn, logout, restoreSession, currentUsername } from './api/auth';
import { LoginDialog } from './ui/LoginDialog';
import { NotificationPanel } from './ui/NotificationPanel';
import { SearchDialog } from './ui/SearchDialog';

async function bootstrap(): Promise<void> {
  const canvas = document.getElementById('scene') as HTMLCanvasElement | null;
  if (!canvas) throw new Error('找不到 #scene 画布');

  const loading = document.createElement('div');
  loading.className = 'catalog-loading';
  loading.textContent = '正在加载星表…';
  document.body.appendChild(loading);

  let catalog: CatalogData | null = null;
  try {
    catalog = await loadCatalog();
  } catch (e) {
    console.warn('[star-guestbook] 星表加载失败，回退到程序化星场', e);
  }
  loading.remove();

  const scene = new SceneManager(canvas, catalog);
  const settings = loadSettings();

  function applySettings(s: Settings): void {
    scene.setTwinkle(s.twinkleFreq, s.twinkleAmp);
    scene.setReduceMotion(s.reducedMotion);
    scene.setDrift(!s.reducedMotion);
    scene.setQuality(s.quality);
    scene.setConstellationLines(s.constellationLines);
    scene.setConstellationBounds(s.constellationBounds);
    document.body.classList.toggle('reduce-motion', s.reducedMotion);
  }
  applySettings(settings);

  const toast = new Toast();
  const confirm = new ConfirmDialog();
  const card = new MessageCard();
  const exportDialog = new ExportDialog();
  const form = new MessageForm();
  const list = new MessageList();
  const settingsPanel = new SettingsPanel();
  const onboarding = new Onboarding();
  const audio = new AmbientAudio();
  const loginDialog = new LoginDialog();
  const notificationPanel = new NotificationPanel();
  const searchDialog = new SearchDialog();

  // ---- 认证与云端同步 ----
  async function syncCloud(): Promise<void> {
    const all: Message[] = [];
    let offset = 0;
    const limit = 100;
    while (true) {
      const r = await api.getMessages({ limit, offset });
      all.push(...r.messages.map(apiMessageToMessage));
      if (all.length >= r.total) break;
      offset += limit;
    }
    await store.replaceAll(all);
  }

  async function loadPublicMessages(starId: string): Promise<PublicMessage[]> {
    try {
      const r = await api.getPublicMessages(starId, { limit: 100 });
      return r.messages.map(apiMessageToPublicMessage);
    } catch {
      return [];
    }
  }

  async function createMessage(input: { starId: string; author: string; content: string; isPublic?: boolean }): Promise<void> {
    if (isLoggedIn()) {
      await api.createMessage({ starId: input.starId, content: input.content, author: input.author, isPublic: input.isPublic ?? false });
      await syncCloud();
    } else {
      await store.add({ starId: input.starId, author: input.author, content: input.content });
    }
  }

  async function updateMessage(id: string, patch: { author?: string; content?: string; isPublic?: boolean }): Promise<void> {
    if (isLoggedIn()) {
      await api.updateMessage(id, patch);
      await syncCloud();
    } else if (patch.author !== undefined || patch.content !== undefined) {
      await store.update(id, { author: patch.author ?? '', content: patch.content ?? '' });
    }
  }

  async function removeMessage(id: string): Promise<void> {
    if (isLoggedIn()) {
      await api.deleteMessage(id);
      await syncCloud();
    } else {
      await store.remove(id);
    }
  }

  async function onAuthenticated(): Promise<void> {
    const localMessages = store.getAll();
    let merged = localMessages.length === 0;
    if (localMessages.length > 0) {
      try {
        await api.importMessages(localMessages.map((m) => ({
          starId: m.starId,
          content: m.content,
          author: m.author,
          createdAt: new Date(m.createdAt).toISOString(),
        })));
        merged = true;
      } catch (e) {
        toast.show('本地留言迁移失败，请重新登录后重试', 'error');
      }
    }
    if (merged) {
      try {
        await syncCloud();
      } catch (e) {
        toast.show('云端同步失败，请检查网络后重试', 'error');
      }
    }
  }

  function updateAuthButton(): void {
    const btn = document.getElementById('btn-auth');
    if (!btn) return;
    if (isLoggedIn()) {
      btn.textContent = (currentUsername() ?? '账户').slice(0, 8);
      btn.title = '点击退出登录';
    } else {
      btn.textContent = '登录';
      btn.title = '登录 / 注册';
    }
  }

  loginDialog.onSuccess = async () => {
    await onAuthenticated();
    updateAuthButton();
    updateNotifyBadge();
    toast.show('已登录' + (currentUsername() ? '：' + currentUsername() : ''), 'success');
  };

  let session: { index: number; starId: string; messageId: string | null } | null = null;

  function openStar(index: number): void {
    if (session) return;
    const star = scene.starField.getStar(index);
    const msgs = store.getByStar(star.id);
    session = { index, starId: star.id, messageId: msgs.length ? msgs[0].id : null };
    scene.lockControls(true);
    scene.setInteractionEnabled(false);

    const publicPromise = loadPublicMessages(star.id);

    scene.beginStarFlight(index, async () => {
      if (!session) return;
      const publicMessages = await publicPromise;
      const m = session.messageId ? store.getById(session.messageId) : null;
      card.show({
        message: m ?? null,
        starId: session.starId,
        publicMessages,
        isPublic: m?.isPublic ?? false,
        loggedIn: isLoggedIn(),
      }, settings.reducedMotion);
    });
  }

  function closeStar(): void {
    if (!session) return;
    card.hide();
    form.hide();
    scene.endStarFlight(() => {
      session = null;
      scene.lockControls(false);
      scene.setInteractionEnabled(true);
    });
  }

  function openFormForCreate(): void {
    if (!session) return;
    card.hide();
    form.open({ mode: 'create', starId: session.starId });
  }

  function openFormForEdit(): void {
    if (!session || !session.messageId) return;
    const m = store.getById(session.messageId);
    if (!m) return;
    card.hide();
    form.open({ mode: 'edit', starId: session.starId, messageId: m.id, initial: { author: m.author, content: m.content, isPublic: m.isPublic ?? false } });
  }

  // 交互
  scene.interaction.onSelect = (index) => {
    if (form.isOpen || card.isOpen) return;
    if (list.isOpen) list.close();
    if (settingsPanel.isOpen) settingsPanel.close();
    openStar(index);
  };

  scene.interaction.onBackgroundClick = () => {
    if (form.isOpen || card.isOpen) closeStar();
    else if (list.isOpen) list.close();
    else if (notificationPanel.isOpen) notificationPanel.close();
    else if (searchDialog.isOpen) searchDialog.close();
    else if (settingsPanel.isOpen) settingsPanel.close();
  };

  // 卡片
  card.onWrite = () => openFormForCreate();
  card.onEdit = () => openFormForEdit();
  card.onExport = async () => {
    if (!session || !session.messageId) return;
    const m = store.getById(session.messageId);
    if (!m) return;
    const star = scene.starField.getStar(session.index);
    const choice = await exportDialog.open(m, star.color);
    if (!choice) return;
    exportMessageCard(m, star.color, choice);
    toast.show('留言图片已导出', 'success');
  };
  card.onTogglePublic = async (isPublic) => {
    if (!session || !session.messageId) return;
    try {
      await updateMessage(session.messageId, { isPublic });
      toast.show(isPublic ? '已设为公开' : '已设为私密', 'success');
    } catch (e) {
      toast.show(e instanceof ApiError ? e.message : '操作失败', 'error');
    }
  };
  card.onReact = async (messageId, emoji) => {
    try {
      if (emoji === '') await api.unreact(messageId);
      else await api.react(messageId, emoji);
      if (session) {
        const publicMessages = await loadPublicMessages(session.starId);
        card.refreshPublicMessages(publicMessages, isLoggedIn());
      }
    } catch (e) {
      toast.show(e instanceof ApiError ? e.message : '操作失败', 'error');
    }
  };
  card.onLoadReplies = async (messageId) => {
    try {
      const r = await api.getReplies(messageId);
      return r.replies.map(apiReplyToReply);
    } catch {
      return [] as Reply[];
    }
  };
  card.onReply = async (messageId, content) => {
    await api.createReply(messageId, content);
  };
  card.onDelete = async () => {
    if (!session || !session.messageId) return;
    const ok = await confirm.open('删除留言', '确定要删除这条留言吗？此操作不可撤销。', '删除');
    if (!ok) return;
    await removeMessage(session.messageId);
    toast.show('留言已删除', 'success');
    closeStar();
  };
  card.onClose = () => closeStar();

  // 表单
  form.onSubmit = async (author, content, isPublic) => {
    if (!session) return;
    try {
      if (form.mode === 'edit' && form.messageId) {
        await updateMessage(form.messageId, { author, content, isPublic });
        toast.show('留言已更新', 'success');
      } else {
        await createMessage({ starId: session.starId, author, content, isPublic });
        toast.show('留言已写入这颗星星', 'success');
      }
      form.hide();
      closeStar();
    } catch (e) {
      toast.show(e instanceof ApiError ? e.message : '保存失败，请重试', 'error');
    }
  };
  form.onCancel = () => { form.hide(); closeStar(); };

  // 列表
  list.onLocate = (starId) => {
    const idx = scene.starField.indexOf(starId);
    if (idx < 0) return;
    list.close();
    scene.setInteractionEnabled(false);
    scene.flyCameraToStar(idx, () => openStar(idx));
  };
  list.onClose = () => list.close();

  // 设置
  settingsPanel.onChange = (patch) => {
    Object.assign(settings, patch);
    saveSettings(settings);
    applySettings(settings);
    syncSound();
    if (patch.showHint !== undefined) {
      document.getElementById('hint')?.classList.toggle('hint-visible', patch.showHint);
    }
  };
  settingsPanel.onExport = () => {
    exportMessages(store.getAll());
    toast.show('已导出 JSON 文件', 'success');
  };
  settingsPanel.onImport = async (file) => {
    try {
      const text = await file.text();
      const msgs = parseImport(text);
      const ok = await confirm.open('导入留言', '将导入 ' + msgs.length + ' 条留言，并替换当前所有留言。确定继续？', '导入');
      if (!ok) return;
      await store.replaceAll(msgs);
      toast.show('成功导入 ' + msgs.length + ' 条留言', 'success');
    } catch (e) {
      toast.show('导入失败：文件格式不正确', 'error');
    }
  };
  settingsPanel.onClear = async () => {
    const ok = await confirm.open('清空数据', '将删除所有留言，此操作不可撤销。确定继续？', '清空');
    if (!ok) return;
    await store.clear();
    toast.show('已清空所有留言', 'success');
  };
  settingsPanel.onClose = () => settingsPanel.close();

  // 顶部栏
  async function syncSound(): Promise<void> {
    const btn = document.getElementById('btn-sound');
    btn?.classList.toggle('active', settings.sound);
    try {
      if (settings.sound) await audio.start();
      else await audio.stop();
    } catch { /* ignore */ }
  }

  function wireTopBar(): void {
    const btnList = document.getElementById('btn-list');
    const btnHelp = document.getElementById('btn-help');
    const btnSound = document.getElementById('btn-sound');
    const btnSettings = document.getElementById('btn-settings');
    const hint = document.getElementById('hint');
    const hintClose = document.getElementById('hint-close');
    const hintText = document.getElementById('hint-text');
    if (hintText && typeof matchMedia !== 'undefined' && matchMedia('(pointer: coarse)').matches) {
      hintText.textContent = '单指旋转 · 双指缩放/平移 · 点按星星留下留言';
    }

    btnList?.addEventListener('click', () => { if (session) closeStar(); list.toggle(); });
    btnHelp?.addEventListener('click', () => { if (session) closeStar(); onboarding.open(); });
    btnSound?.addEventListener('click', () => {
      settings.sound = !settings.sound;
      saveSettings(settings);
      syncSound();
      toast.show(settings.sound ? '氛围音效已开启' : '氛围音效已关闭', 'info');
    });
    btnSettings?.addEventListener('click', () => { if (session) closeStar(); settingsPanel.open(settings); });
    hintClose?.addEventListener('click', () => {
      hint?.classList.remove('hint-visible');
      settings.showHint = false;
      saveSettings(settings);
    });
    btnSound?.classList.toggle('active', settings.sound);
  }
  wireTopBar();

  const btnAuth = document.getElementById('btn-auth');
  btnAuth?.addEventListener('click', async () => {
    if (session) closeStar();
    if (isLoggedIn()) {
      const ok = await confirm.open('退出登录', '确定要退出登录吗？本地缓存将清空（云端数据保留）。', '退出');
      if (!ok) return;
      await logout();
      await store.clear();
      updateAuthButton();
      toast.show('已退出登录', 'info');
    } else {
      loginDialog.open('login');
    }
  });
  updateAuthButton();

  const btnNotify = document.getElementById('btn-notify');
  const notifyBadge = document.getElementById('notify-badge');

  async function updateNotifyBadge(): Promise<void> {
    if (!notifyBadge) return;
    if (!isLoggedIn()) { notifyBadge.hidden = true; return; }
    try {
      const r = await api.getUnreadCount();
      if (r.count > 0) {
        notifyBadge.textContent = r.count > 99 ? '99+' : String(r.count);
        notifyBadge.hidden = false;
      } else {
        notifyBadge.hidden = true;
      }
    } catch {
      notifyBadge.hidden = true;
    }
  }

  async function refreshNotifications(): Promise<void> {
    try {
      const r = await api.getNotifications({ limit: 100 });
      notificationPanel.refresh(r.notifications.map((n) => ({
        id: n.id,
        type: n.type,
        messageId: n.messageId,
        read: n.read,
        createdAt: new Date(n.createdAt).getTime(),
        actorUsername: n.actorUsername,
      })));
    } catch {
      toast.show('通知加载失败', 'error');
    }
  }

  btnNotify?.addEventListener('click', async () => {
    if (!isLoggedIn()) { toast.show('请先登录', 'info'); return; }
    notificationPanel.toggle();
    if (notificationPanel.isOpen) {
      await refreshNotifications();
      await api.readAllNotifications();
      updateNotifyBadge();
    }
  });
  notificationPanel.onClose = () => notificationPanel.close();
  notificationPanel.onReadAll = async () => {
    await api.readAllNotifications();
    updateNotifyBadge();
    await refreshNotifications();
  };
  notificationPanel.onLocate = (messageId) => {
    notificationPanel.close();
    const msg = store.getById(messageId);
    if (msg) {
      const idx = scene.starField.indexOf(msg.starId);
      if (idx >= 0) {
        scene.setInteractionEnabled(false);
        scene.flyCameraToStar(idx, () => openStar(idx));
      }
    }
  };

  setInterval(() => { updateNotifyBadge(); }, 30000);

  const btnSearch = document.getElementById('btn-search');
  btnSearch?.addEventListener('click', () => {
    if (session) closeStar();
    searchDialog.open();
  });
  searchDialog.onSearch = async (q) => {
    try {
      const r = await api.searchMessages(q, { limit: 50 });
      return r.messages.map(apiMessageToSearchResult);
    } catch {
      return [];
    }
  };
  searchDialog.onLocate = (starId) => {
    searchDialog.close();
    const idx = scene.starField.indexOf(starId);
    if (idx >= 0) {
      scene.setInteractionEnabled(false);
      scene.flyCameraToStar(idx, () => openStar(idx));
    }
  };
  searchDialog.onClose = () => searchDialog.close();

  // 数据同步
  await store.init();
  store.subscribe(() => {
    scene.starField.setMessageStars(store.starIdSet());
    list.refresh(store.getAll());
  });

  // Escape 键
  window.addEventListener('keydown', (e) => {
    if (e.key !== 'Escape') return;
    if (form.isOpen) { form.hide(); closeStar(); }
    else if (loginDialog.isOpen) loginDialog.hide();
    else if (searchDialog.isOpen) searchDialog.close();
    else if (exportDialog.isOpen) exportDialog.close();
    else if (card.isOpen) closeStar();
    else if (confirm.isOpen) confirm.close();
    else if (list.isOpen) list.close();
    else if (notificationPanel.isOpen) notificationPanel.close();
    else if (settingsPanel.isOpen) settingsPanel.close();
    else if (onboarding.isOpen) onboarding.close();
  });

  // FPS 徽标
  const fpsBadge = document.getElementById('fps-badge');
  setInterval(() => {
    if (fpsBadge) {
      fpsBadge.textContent = Math.round(scene.monitor.currentFps) + ' fps · ' + scene.quality.currentTier;
    }
  }, 1000);

  // 引导 / 提示
  onboarding.onDismiss = () => {
    settings.onboarded = true;
    saveSettings(settings);
    if (settings.showHint) document.getElementById('hint')?.classList.add('hint-visible');
  };

  if (!settings.onboarded) {
    onboarding.open();
  } else if (settings.showHint) {
    document.getElementById('hint')?.classList.add('hint-visible');
  }

  scene.start();

  // 异步恢复会话并同步云端（不阻塞首屏）
  restoreSession()
    .then(async (restored) => {
      if (restored) await onAuthenticated();
      updateAuthButton();
      updateNotifyBadge();
    })
    .catch(() => updateAuthButton());
}

bootstrap().catch((e) => {
  console.error('[star-guestbook] 启动失败', e);
  const el = document.createElement('div');
  el.style.cssText = 'position:fixed;inset:0;display:flex;align-items:center;justify-content:center;color:#e6ecf5;background:#020308;z-index:9999;font-family:monospace;padding:24px;text-align:center';
  el.textContent = '应用启动失败：' + (e instanceof Error ? e.message : String(e)) + '。请使用支持 WebGL2 的现代浏览器。';
  document.body.appendChild(el);
});
