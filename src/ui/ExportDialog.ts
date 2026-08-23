import { ASPECT_RATIOS, renderMessageCard } from './exportCard';
import type { AspectRatio, ExportOptions } from './exportCard';
import type { Message } from '../types';

export class ExportDialog {
  private overlay: HTMLElement;
  private ratioButtons = new Map<AspectRatio, HTMLButtonElement>();
  private truncateInput: HTMLInputElement;
  private previewImg: HTMLImageElement;
  private selected: AspectRatio = '3:4';
  private message: Message | null = null;
  private starColor: [number, number, number] = [1, 1, 1];
  private resolve: ((v: ExportOptions | null) => void) | null = null;

  constructor() {
    this.overlay = document.createElement('div');
    this.overlay.className = 'overlay export-overlay';

    const dialog = document.createElement('div');
    dialog.className = 'dialog export-dialog';
    dialog.setAttribute('role', 'dialog');
    dialog.setAttribute('aria-modal', 'true');
    dialog.setAttribute('aria-label', '导出图片选项');

    const title = document.createElement('h3');
    title.className = 'dialog-title';
    title.textContent = '导出图片';

    const previewWrap = document.createElement('div');
    previewWrap.className = 'preview-wrap';
    this.previewImg = document.createElement('img');
    this.previewImg.className = 'preview-img';
    this.previewImg.alt = '导出预览';
    previewWrap.appendChild(this.previewImg);

    const ratioLabel = document.createElement('label');
    ratioLabel.className = 'field-label';
    ratioLabel.textContent = '选择比例';
    const grid = document.createElement('div');
    grid.className = 'ratio-grid';
    for (const r of ASPECT_RATIOS) {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'ratio-btn';
      btn.textContent = r;
      btn.addEventListener('click', () => this.select(r));
      this.ratioButtons.set(r, btn);
      grid.appendChild(btn);
    }
    ratioLabel.appendChild(grid);

    const truncateRow = document.createElement('label');
    truncateRow.className = 'setting-row';
    const truncateLabel = document.createElement('span');
    truncateLabel.className = 'setting-label';
    truncateLabel.textContent = '内容超出时截断并加省略号';
    this.truncateInput = document.createElement('input');
    this.truncateInput.type = 'checkbox';
    this.truncateInput.className = 'setting-toggle';
    truncateRow.append(truncateLabel, this.truncateInput);

    const actions = document.createElement('div');
    actions.className = 'dialog-actions';
    const cancelBtn = document.createElement('button');
    cancelBtn.className = 'btn btn-ghost';
    cancelBtn.textContent = '取消';
    const exportBtn = document.createElement('button');
    exportBtn.className = 'btn btn-primary';
    exportBtn.textContent = '导出';
    actions.append(cancelBtn, exportBtn);

    dialog.append(title, previewWrap, ratioLabel, truncateRow, actions);
    this.overlay.appendChild(dialog);
    document.body.appendChild(this.overlay);

    cancelBtn.addEventListener('click', () => this.settle(null));
    exportBtn.addEventListener('click', () => this.settle({ ratio: this.selected, truncate: this.truncateInput.checked }));
    this.overlay.addEventListener('click', (e) => { if (e.target === this.overlay) this.settle(null); });
    this.truncateInput.addEventListener('change', () => this.renderPreview());

    this.select(this.selected);
  }

  private select(r: AspectRatio): void {
    this.selected = r;
    this.ratioButtons.forEach((btn, key) => {
      btn.classList.toggle('ratio-btn-active', key === r);
    });
    this.renderPreview();
  }

  private renderPreview(): void {
    if (!this.message) return;
    const canvas = renderMessageCard(this.message, this.starColor, { ratio: this.selected, truncate: this.truncateInput.checked });
    this.previewImg.src = canvas.toDataURL('image/png');
  }

  get isOpen(): boolean {
    return this.overlay.classList.contains('overlay-visible');
  }

  open(message: Message, starColor: [number, number, number]): Promise<ExportOptions | null> {
    this.message = message;
    this.starColor = starColor;
    this.ratioButtons.forEach((btn, key) => {
      btn.classList.toggle('ratio-btn-active', key === this.selected);
    });
    this.renderPreview();
    this.overlay.classList.add('overlay-visible');
    return new Promise((res) => { this.resolve = res; });
  }

  close(): void {
    this.settle(null);
  }

  private settle(v: ExportOptions | null): void {
    this.overlay.classList.remove('overlay-visible');
    if (this.resolve) {
      const r = this.resolve;
      this.resolve = null;
      r(v);
    }
  }
}
