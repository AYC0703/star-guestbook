import { ApiError } from '../api/client';
import { login, register } from '../api/auth';

export class LoginDialog {
  onSuccess: (() => void) | null = null;

  private overlay: HTMLElement;
  private title: HTMLElement;
  private usernameInput: HTMLInputElement;
  private passwordInput: HTMLInputElement;
  private error: HTMLElement;
  private submitBtn: HTMLButtonElement;
  private toggleBtn: HTMLButtonElement;
  private mode: 'login' | 'register' = 'login';

  constructor() {
    this.overlay = document.createElement('div');
    this.overlay.className = 'overlay';
    const dialog = document.createElement('div');
    dialog.className = 'dialog';
    dialog.setAttribute('role', 'dialog');
    dialog.setAttribute('aria-modal', 'true');
    dialog.setAttribute('aria-label', '登录注册');

    this.title = document.createElement('h3');
    this.title.className = 'dialog-title';
    this.title.textContent = '登录';

    const usernameLabel = document.createElement('label');
    usernameLabel.className = 'field-label';
    usernameLabel.textContent = '用户名';
    this.usernameInput = document.createElement('input');
    this.usernameInput.className = 'field-input';
    this.usernameInput.type = 'text';
    this.usernameInput.maxLength = 32;
    this.usernameInput.placeholder = '3-32 位字母/数字/下划线';
    usernameLabel.appendChild(this.usernameInput);

    const passwordLabel = document.createElement('label');
    passwordLabel.className = 'field-label';
    passwordLabel.textContent = '密码';
    this.passwordInput = document.createElement('input');
    this.passwordInput.className = 'field-input';
    this.passwordInput.type = 'password';
    this.passwordInput.maxLength = 128;
    this.passwordInput.placeholder = '至少 8 位';
    passwordLabel.appendChild(this.passwordInput);

    this.error = document.createElement('div');
    this.error.className = 'field-error';

    const actions = document.createElement('div');
    actions.className = 'dialog-actions';
    this.toggleBtn = document.createElement('button');
    this.toggleBtn.className = 'btn btn-ghost';
    this.toggleBtn.textContent = '没有账号？注册';
    const cancelBtn = document.createElement('button');
    cancelBtn.className = 'btn btn-ghost';
    cancelBtn.textContent = '取消';
    this.submitBtn = document.createElement('button');
    this.submitBtn.className = 'btn btn-primary';
    this.submitBtn.textContent = '登录';
    actions.append(this.toggleBtn, cancelBtn, this.submitBtn);

    dialog.append(this.title, usernameLabel, passwordLabel, this.error, actions);
    this.overlay.appendChild(dialog);
    document.body.appendChild(this.overlay);

    cancelBtn.addEventListener('click', () => this.hide());
    this.toggleBtn.addEventListener('click', () => this.toggleMode());
    this.submitBtn.addEventListener('click', () => this.submit());
    this.overlay.addEventListener('click', (e) => { if (e.target === this.overlay) this.hide(); });
    this.passwordInput.addEventListener('keydown', (e) => { if (e.key === 'Enter') this.submit(); });
  }

  private toggleMode(): void {
    this.mode = this.mode === 'login' ? 'register' : 'login';
    this.applyMode();
  }

  private applyMode(): void {
    const isLogin = this.mode === 'login';
    this.title.textContent = isLogin ? '登录' : '注册';
    this.submitBtn.textContent = isLogin ? '登录' : '注册';
    this.toggleBtn.textContent = isLogin ? '没有账号？注册' : '已有账号？登录';
    this.error.textContent = '';
    this.error.classList.remove('field-error-visible');
  }

  get isOpen(): boolean {
    return this.overlay.classList.contains('overlay-visible');
  }

  open(mode: 'login' | 'register' = 'login'): void {
    this.mode = mode;
    this.applyMode();
    this.usernameInput.value = '';
    this.passwordInput.value = '';
    this.error.textContent = '';
    this.error.classList.remove('field-error-visible');
    this.overlay.classList.add('overlay-visible');
    this.usernameInput.focus();
  }

  hide(): void {
    this.overlay.classList.remove('overlay-visible');
  }

  private showError(msg: string): void {
    this.error.textContent = msg;
    this.error.classList.add('field-error-visible');
  }

  private async submit(): Promise<void> {
    const username = this.usernameInput.value.trim();
    const password = this.passwordInput.value;
    if (!username || !password) {
      this.showError('请输入用户名和密码');
      return;
    }
    if (this.mode === 'register' && password.length < 8) {
      this.showError('密码至少 8 位');
      return;
    }
    this.submitBtn.disabled = true;
    try {
      if (this.mode === 'login') await login(username, password);
      else await register(username, password);
      this.hide();
      this.onSuccess?.();
    } catch (e) {
      this.showError(e instanceof ApiError ? e.message : '操作失败，请重试');
    } finally {
      this.submitBtn.disabled = false;
    }
  }
}
