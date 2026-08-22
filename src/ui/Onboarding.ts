export class Onboarding {
  onDismiss: (() => void) | null = null;

  private overlay: HTMLElement;

  constructor() {
    this.overlay = document.createElement('div');
    this.overlay.className = 'overlay onboarding-overlay';
    const box = document.createElement('div');
    box.className = 'onboarding';
    box.setAttribute('role', 'dialog');
    box.setAttribute('aria-modal', 'true');
    box.innerHTML =
      '<div class="onboarding-logo">✦</div>' +
      '<h2 class="onboarding-title">欢迎来到星语</h2>' +
      '<p class="onboarding-subtitle">一片属于你的私人星空留言簿</p>' +
      '<ul class="onboarding-list">' +
      '<li>拖拽鼠标旋转视角，滚轮缩放，右键平移</li>' +
      '<li>键盘 WASD 或方向键在星空中漫游</li>' +
      '<li>金色微光的星星上藏着留言，点击查看</li>' +
      '<li>点击任意安静的星星，写下你的第一条留言</li>' +
      '<li>留言保存在本地浏览器中，可随时导出</li>' +
      '</ul>' +
      '<button class="btn btn-primary btn-block onboarding-btn">开始探索</button>';
    this.overlay.appendChild(box);
    this.overlay.querySelector('.onboarding-btn')!.addEventListener('click', () => this.close());
    document.body.appendChild(this.overlay);
  }

  get isOpen(): boolean {
    return this.overlay.classList.contains('overlay-visible');
  }

  open(): void {
    this.overlay.classList.add('overlay-visible');
  }

  close(): void {
    this.overlay.classList.remove('overlay-visible');
    this.onDismiss?.();
  }
}
