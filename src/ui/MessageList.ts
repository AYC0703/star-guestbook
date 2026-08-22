import type { Message } from '../types';
import { formatRelative } from '../utils/time';

export class MessageList {
  onLocate: ((starId: string) => void) | null = null;
  onClose: (() => void) | null = null;

  private panel: HTMLElement;
  private searchInput: HTMLInputElement;
  private listEl: HTMLElement;
  private countEl: HTMLElement;
  private emptyEl: HTMLElement;
  private messages: Message[] = [];

  constructor() {
    this.panel = document.createElement('aside');
    this.panel.className = 'panel list-panel';
    this.panel.setAttribute('aria-label', '留言列表');

    const header = document.createElement('div');
    header.className = 'panel-header';
    const title = document.createElement('h3');
    title.textContent = '留言列表';
    this.countEl = document.createElement('span');
    this.countEl.className = 'panel-count';
    const closeBtn = document.createElement('button');
    closeBtn.className = 'panel-close';
    closeBtn.setAttribute('aria-label', '关闭');
    closeBtn.textContent = '\u00d7';
    closeBtn.addEventListener('click', () => this.onClose?.());
    header.append(title, this.countEl, closeBtn);

    this.searchInput = document.createElement('input');
    this.searchInput.className = 'panel-search';
    this.searchInput.type = 'search';
    this.searchInput.placeholder = '搜索作者或内容…';
    this.searchInput.addEventListener('input', () => this.render());

    this.listEl = document.createElement('div');
    this.listEl.className = 'panel-list';

    this.emptyEl = document.createElement('div');
    this.emptyEl.className = 'panel-empty';
    this.emptyEl.textContent = '还没有留言，点击星星写下第一条吧。';

    this.panel.append(header, this.searchInput, this.listEl, this.emptyEl);
    document.body.appendChild(this.panel);
  }

  get isOpen(): boolean {
    return this.panel.classList.contains('panel-visible');
  }

  open(): void {
    this.panel.classList.add('panel-visible');
    this.searchInput.focus();
  }

  close(): void {
    this.panel.classList.remove('panel-visible');
  }

  toggle(): void {
    if (this.isOpen) this.close();
    else this.open();
  }

  refresh(messages: Message[]): void {
    this.messages = messages;
    this.render();
  }

  private render(): void {
    const q = this.searchInput.value.trim().toLowerCase();
    const filtered = q
      ? this.messages.filter((m) => m.author.toLowerCase().includes(q) || m.content.toLowerCase().includes(q))
      : this.messages;
    this.countEl.textContent = String(filtered.length);
    this.listEl.replaceChildren();
    this.emptyEl.style.display = filtered.length ? 'none' : 'block';

    filtered.forEach((m) => {
      const item = document.createElement('div');
      item.className = 'list-item';
      item.setAttribute('role', 'button');
      item.tabIndex = 0;

      const meta = document.createElement('div');
      meta.className = 'list-item-meta';
      const author = document.createElement('span');
      author.className = 'list-item-author';
      author.textContent = m.author || '匿名';
      const time = document.createElement('span');
      time.className = 'list-item-time';
      time.textContent = formatRelative(m.createdAt);
      meta.append(author, time);

      const snippet = document.createElement('div');
      snippet.className = 'list-item-snippet';
      snippet.textContent = m.content.replace(/\s+/g, ' ').slice(0, 80);

      item.append(meta, snippet);

      const activate = (): void => this.onLocate?.(m.starId);
      item.addEventListener('click', activate);
      item.addEventListener('keydown', (e) => {
        if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); activate(); }
      });

      this.listEl.appendChild(item);
    });
  }
}
