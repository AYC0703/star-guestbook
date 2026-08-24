import { formatRelative } from '../utils/time';

export interface NotificationItem {
  id: string;
  type: string;
  messageId: string;
  read: boolean;
  createdAt: number;
  actorUsername: string;
}

export class NotificationPanel {
  onLocate: ((messageId: string) => void) | null = null;
  onClose: (() => void) | null = null;
  onReadAll: (() => void) | null = null;

  private panel: HTMLElement;
  private listEl: HTMLElement;
  private emptyEl: HTMLElement;

  constructor() {
    this.panel = document.createElement('aside');
    this.panel.className = 'panel notification-panel';
    this.panel.setAttribute('aria-label', '通知');

    const header = document.createElement('div');
    header.className = 'panel-header';
    const title = document.createElement('h3');
    title.textContent = '通知';
    const readAllBtn = document.createElement('button');
    readAllBtn.className = 'btn btn-ghost';
    readAllBtn.textContent = '全部已读';
    readAllBtn.addEventListener('click', () => this.onReadAll?.());
    const closeBtn = document.createElement('button');
    closeBtn.className = 'panel-close';
    closeBtn.setAttribute('aria-label', '关闭');
    closeBtn.textContent = '\u00d7';
    closeBtn.addEventListener('click', () => this.onClose?.());
    header.append(title, readAllBtn, closeBtn);

    this.listEl = document.createElement('div');
    this.listEl.className = 'panel-list';
    this.emptyEl = document.createElement('div');
    this.emptyEl.className = 'panel-empty';
    this.emptyEl.textContent = '暂无通知';

    this.panel.append(header, this.listEl, this.emptyEl);
    document.body.appendChild(this.panel);
  }

  get isOpen(): boolean {
    return this.panel.classList.contains('panel-visible');
  }

  open(): void {
    this.panel.classList.add('panel-visible');
  }

  close(): void {
    this.panel.classList.remove('panel-visible');
  }

  toggle(): void {
    if (this.isOpen) this.close();
    else this.open();
  }

  refresh(items: NotificationItem[]): void {
    this.listEl.replaceChildren();
    this.emptyEl.style.display = items.length ? 'none' : 'block';
    for (const n of items) {
      const item = document.createElement('div');
      item.className = 'list-item' + (n.read ? '' : ' notification-unread');
      item.setAttribute('role', 'button');
      item.tabIndex = 0;

      const text = document.createElement('div');
      text.className = 'notification-text';
      text.textContent = (n.type === 'reply' ? '💬 ' : '❤️ ') + n.actorUsername + (n.type === 'reply' ? ' 回复了你的留言' : ' 回应了你的留言');
      const time = document.createElement('div');
      time.className = 'list-item-time';
      time.textContent = formatRelative(n.createdAt);
      item.append(text, time);

      const activate = (): void => this.onLocate?.(n.messageId);
      item.addEventListener('click', activate);
      item.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); activate(); } });

      this.listEl.appendChild(item);
    }
  }
}
