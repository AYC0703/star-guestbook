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

    const isTouch = typeof matchMedia !== 'undefined' && matchMedia('(pointer: coarse)').matches;
    const line1 = isTouch ? '单指拖拽旋转视角，双指缩放/平移' : '拖拽鼠标旋转视角，滚轮缩放，右键平移';
    const line2 = isTouch ? '点按任意星星，查看或写下留言' : '键盘 WASD 或方向键在星空中漫游';

    box.innerHTML =
      '<div class="onboarding-logo">✦</div>' +
      '<h2 class="onboarding-title">欢迎来到星语</h2>' +
      '<p class="onboarding-subtitle">一片属于你的星空留言簿</p>' +
      '<ul class="onboarding-list">' +
      '<li>' + line1 + '</li>' +
      '<li>' + line2 + '</li>' +
      '<li>金色微光的星星上藏着留言，点击查看</li>' +
      '<li>登录后可同步、公开留言、反应、回复、搜索</li>' +
      '<li>未登录时留言保存在本地浏览器，可随时导出</li>' +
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
