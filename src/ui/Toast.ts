export type ToastType = 'info' | 'error' | 'success';

export class Toast {
  private container: HTMLElement;

  constructor() {
    this.container = document.createElement('div');
    this.container.className = 'toast-container';
    this.container.setAttribute('role', 'status');
    this.container.setAttribute('aria-live', 'polite');
    document.body.appendChild(this.container);
  }

  show(message: string, type: ToastType = 'info', duration = 2600): void {
    const t = document.createElement('div');
    t.className = 'toast toast-' + type;
    t.textContent = message;
    this.container.appendChild(t);
    requestAnimationFrame(() => t.classList.add('toast-visible'));
    setTimeout(() => {
      t.classList.remove('toast-visible');
      setTimeout(() => t.remove(), 400);
    }, duration);
  }
}
