export class ConfirmDialog {
  private overlay: HTMLElement;
  private titleEl: HTMLElement;
  private messageEl: HTMLElement;
  private confirmBtn: HTMLButtonElement;
  private resolve: ((v: boolean) => void) | null = null;

  constructor() {
    this.overlay = document.createElement('div');
    this.overlay.className = 'overlay confirm-overlay';

    const dialog = document.createElement('div');
    dialog.className = 'dialog confirm-dialog';
    dialog.setAttribute('role', 'alertdialog');
    dialog.setAttribute('aria-modal', 'true');

    this.titleEl = document.createElement('h3');
    this.titleEl.className = 'dialog-title';
    this.messageEl = document.createElement('p');
    this.messageEl.className = 'dialog-message';

    const actions = document.createElement('div');
    actions.className = 'dialog-actions';
    const cancelBtn = document.createElement('button');
    cancelBtn.className = 'btn btn-ghost';
    cancelBtn.textContent = '取消';
    this.confirmBtn = document.createElement('button');
    this.confirmBtn.className = 'btn btn-danger';
    this.confirmBtn.textContent = '确认';
    actions.append(cancelBtn, this.confirmBtn);

    dialog.append(this.titleEl, this.messageEl, actions);
    this.overlay.appendChild(dialog);
    document.body.appendChild(this.overlay);

    cancelBtn.addEventListener('click', () => this.settle(false));
    this.confirmBtn.addEventListener('click', () => this.settle(true));
    this.overlay.addEventListener('click', (e) => { if (e.target === this.overlay) this.settle(false); });
  }

  get isOpen(): boolean {
    return this.overlay.classList.contains('overlay-visible');
  }

  open(title: string, message: string, confirmLabel = '确认'): Promise<boolean> {
    this.titleEl.textContent = title;
    this.messageEl.textContent = message;
    this.confirmBtn.textContent = confirmLabel;
    this.overlay.classList.add('overlay-visible');
    this.confirmBtn.focus();
    return new Promise((res) => { this.resolve = res; });
  }

  close(): void {
    this.settle(false);
  }

  private settle(v: boolean): void {
    this.overlay.classList.remove('overlay-visible');
    if (this.resolve) {
      const r = this.resolve;
      this.resolve = null;
      r(v);
    }
  }
}
