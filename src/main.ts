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
import type { Settings } from './types';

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

  let session: { index: number; starId: string; messageId: string | null } | null = null;

  function openStar(index: number): void {
    if (session) return;
    const star = scene.starField.getStar(index);
    const msgs = store.getByStar(star.id);
    session = { index, starId: star.id, messageId: msgs.length ? msgs[0].id : null };
    scene.lockControls(true);
    scene.setInteractionEnabled(false);
    scene.beginStarFlight(index, () => {
      if (!session) return;
      if (session.messageId) {
        const m = store.getById(session.messageId);
        card.show({ message: m ?? null, starId: session.starId }, settings.reducedMotion);
      } else {
        card.show({ message: null, starId: session.starId }, settings.reducedMotion);
      }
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
    form.open({ mode: 'edit', starId: session.starId, messageId: m.id, initial: { author: m.author, content: m.content } });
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
  card.onDelete = async () => {
    if (!session || !session.messageId) return;
    const ok = await confirm.open('删除留言', '确定要删除这条留言吗？此操作不可撤销。', '删除');
    if (!ok) return;
    await store.remove(session.messageId);
    toast.show('留言已删除', 'success');
    closeStar();
  };
  card.onClose = () => closeStar();

  // 表单
  form.onSubmit = async (author, content) => {
    if (!session) return;
    try {
      if (form.mode === 'edit' && form.messageId) {
        await store.update(form.messageId, { author, content });
        toast.show('留言已更新', 'success');
      } else {
        await store.add({ starId: session.starId, author, content });
        toast.show('留言已写入这颗星星', 'success');
      }
      form.hide();
      closeStar();
    } catch (e) {
      toast.show('保存失败，请重试', 'error');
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
    else if (exportDialog.isOpen) exportDialog.close();
    else if (card.isOpen) closeStar();
    else if (confirm.isOpen) confirm.close();
    else if (list.isOpen) list.close();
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
}

bootstrap().catch((e) => {
  console.error('[star-guestbook] 启动失败', e);
  const el = document.createElement('div');
  el.style.cssText = 'position:fixed;inset:0;display:flex;align-items:center;justify-content:center;color:#e6ecf5;background:#020308;z-index:9999;font-family:monospace;padding:24px;text-align:center';
  el.textContent = '应用启动失败：' + (e instanceof Error ? e.message : String(e)) + '。请使用支持 WebGL2 的现代浏览器。';
  document.body.appendChild(el);
});
