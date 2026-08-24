import type { SearchResult } from '../api/client';
import { formatRelative } from '../utils/time';

export class SearchDialog {
  onSearch: ((q: string) => Promise<SearchResult[]>) | null = null;
  onLocate: ((starId: string) => void) | null = null;
  onClose: (() => void) | null = null;

  private overlay: HTMLElement;
  private input: HTMLInputElement;
  private resultsEl: HTMLElement;
  private emptyEl: HTMLElement;
  private timer: number | null = null;

  constructor() {
    this.overlay = document.createElement('div');
    this.overlay.className = 'overlay search-overlay';
    const dialog = document.createElement('div');
    dialog.className = 'dialog search-dialog';
    dialog.setAttribute('role', 'dialog');
    dialog.setAttribute('aria-modal', 'true');
    dialog.setAttribute('aria-label', '搜索公开留言');

    const title = document.createElement('h3');
    title.className = 'dialog-title';
    title.textContent = '搜索公开留言';

    this.input = document.createElement('input');
    this.input.className = 'field-input';
    this.input.type = 'search';
    this.input.placeholder = '输入关键词搜索作者或内容…';
    this.input.addEventListener('input', () => this.scheduleSearch());

    this.resultsEl = document.createElement('div');
    this.resultsEl.className = 'search-results';
    this.emptyEl = document.createElement('div');
    this.emptyEl.className = 'panel-empty';
    this.emptyEl.textContent = '输入关键词开始搜索';

    dialog.append(title, this.input, this.resultsEl, this.emptyEl);
    this.overlay.appendChild(dialog);
    document.body.appendChild(this.overlay);

    this.overlay.addEventListener('click', (e) => { if (e.target === this.overlay) this.close(); });
  }

  get isOpen(): boolean {
    return this.overlay.classList.contains('overlay-visible');
  }

  open(): void {
    this.overlay.classList.add('overlay-visible');
    this.input.value = '';
    this.resultsEl.replaceChildren();
    this.emptyEl.textContent = '输入关键词开始搜索';
    this.emptyEl.style.display = 'block';
    this.input.focus();
  }

  close(): void {
    this.overlay.classList.remove('overlay-visible');
    this.onClose?.();
  }

  private scheduleSearch(): void {
    if (this.timer) clearTimeout(this.timer);
    this.timer = window.setTimeout(() => { this.search(); }, 300);
  }

  private async search(): Promise<void> {
    const q = this.input.value.trim();
    if (!q) {
      this.resultsEl.replaceChildren();
      this.emptyEl.textContent = '输入关键词开始搜索';
      this.emptyEl.style.display = 'block';
      return;
    }
    const results = await (this.onSearch?.(q) ?? Promise.resolve([]));
    this.renderResults(results);
  }

  private renderResults(results: SearchResult[]): void {
    this.resultsEl.replaceChildren();
    this.emptyEl.style.display = results.length ? 'none' : 'block';
    this.emptyEl.textContent = '没有找到相关留言';
    for (const r of results) {
      const item = document.createElement('div');
      item.className = 'list-item';
      item.setAttribute('role', 'button');
      item.tabIndex = 0;

      const meta = document.createElement('div');
      meta.className = 'list-item-meta';
      const author = document.createElement('span');
      author.className = 'list-item-author';
      author.textContent = r.author || '匿名';
      const time = document.createElement('span');
      time.className = 'list-item-time';
      time.textContent = formatRelative(r.createdAt);
      meta.append(author, time);
      item.appendChild(meta);

      const snippet = document.createElement('div');
      snippet.className = 'list-item-snippet';
      snippet.textContent = r.content.replace(/\s+/g, ' ').slice(0, 80);
      item.appendChild(snippet);

      const activate = (): void => this.onLocate?.(r.starId);
      item.addEventListener('click', activate);
      item.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); activate(); } });

      this.resultsEl.appendChild(item);
    }
  }
}
