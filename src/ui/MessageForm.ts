import { validateMessage } from '../utils/validation';
import { CONFIG } from '../config';

export interface FormState {
  mode: 'create' | 'edit';
  starId: string;
  messageId?: string;
  initial?: { author: string; content: string; isPublic?: boolean };
}

export class MessageForm {
  mode: 'create' | 'edit' = 'create';
  messageId?: string;
  starId = '';

  onSubmit: ((author: string, content: string, isPublic: boolean) => void) | null = null;
  onCancel: (() => void) | null = null;

  private overlay: HTMLElement;
  private dialog: HTMLElement;
  private title: HTMLElement;
  private authorInput: HTMLInputElement;
  private contentInput: HTMLTextAreaElement;
  private counter: HTMLElement;
  private error: HTMLElement;
  private submitBtn: HTMLButtonElement;
  private cancelBtn: HTMLButtonElement;
  private publicInput: HTMLInputElement;

  constructor() {
    this.overlay = document.createElement('div');
    this.overlay.className = 'overlay form-overlay';
    this.dialog = document.createElement('div');
    this.dialog.className = 'dialog form-dialog';
    this.dialog.setAttribute('role', 'dialog');
    this.dialog.setAttribute('aria-modal', 'true');
    this.dialog.setAttribute('aria-label', '留言表单');

    this.title = document.createElement('h3');
    this.title.className = 'dialog-title';
    this.title.textContent = '写下留言';

    const labelAuthor = document.createElement('label');
    labelAuthor.className = 'field-label';
    labelAuthor.textContent = '作者';
    this.authorInput = document.createElement('input');
    this.authorInput.className = 'field-input';
    this.authorInput.type = 'text';
    this.authorInput.maxLength = CONFIG.maxAuthorLength;
    this.authorInput.placeholder = '你的名字（留空则为“匿名”）';
    labelAuthor.appendChild(this.authorInput);

    const labelContent = document.createElement('label');
    labelContent.className = 'field-label';
    labelContent.textContent = '留言内容';
    this.contentInput = document.createElement('textarea');
    this.contentInput.className = 'field-input field-textarea';
    this.contentInput.maxLength = CONFIG.maxContentLength;
    this.contentInput.rows = 6;
    this.contentInput.placeholder = '写下你想对这片星空说的话…（最多 500 字）';
    labelContent.appendChild(this.contentInput);

    this.counter = document.createElement('div');
    this.counter.className = 'field-counter';
    this.updateCounter();

    this.error = document.createElement('div');
    this.error.className = 'field-error';

    const publicRow = document.createElement('label');
    publicRow.className = 'setting-row';
    const publicLabel = document.createElement('span');
    publicLabel.className = 'setting-label';
    publicLabel.textContent = '公开（登录后所有人可见）';
    this.publicInput = document.createElement('input');
    this.publicInput.type = 'checkbox';
    this.publicInput.className = 'setting-toggle';
    publicRow.append(publicLabel, this.publicInput);

    const actions = document.createElement('div');
    actions.className = 'dialog-actions';
    this.cancelBtn = document.createElement('button');
    this.cancelBtn.className = 'btn btn-ghost';
    this.cancelBtn.textContent = '取消';
    this.submitBtn = document.createElement('button');
    this.submitBtn.className = 'btn btn-primary';
    this.submitBtn.textContent = '提交';
    actions.append(this.cancelBtn, this.submitBtn);

    this.dialog.append(this.title, labelAuthor, labelContent, publicRow, this.counter, this.error, actions);
    this.overlay.appendChild(this.dialog);
    document.body.appendChild(this.overlay);

    this.cancelBtn.addEventListener('click', () => this.onCancel?.());
    this.submitBtn.addEventListener('click', () => this.submit());
    this.contentInput.addEventListener('input', () => this.updateCounter());
    this.overlay.addEventListener('click', (e) => { if (e.target === this.overlay) this.onCancel?.(); });
    this.contentInput.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) this.submit();
    });
  }

  get isOpen(): boolean {
    return this.overlay.classList.contains('overlay-visible');
  }

  open(state: FormState): void {
    this.mode = state.mode;
    this.starId = state.starId;
    this.messageId = state.messageId;
    this.title.textContent = state.mode === 'edit' ? '编辑留言' : '写下留言';
    this.submitBtn.textContent = state.mode === 'edit' ? '保存' : '提交';
    this.authorInput.value = state.initial?.author ?? '';
    this.contentInput.value = state.initial?.content ?? '';
    this.publicInput.checked = state.initial?.isPublic ?? false;
    this.error.textContent = '';
    this.error.classList.remove('field-error-visible');
    this.updateCounter();
    this.overlay.classList.add('overlay-visible');
    (state.initial?.content ? this.contentInput : this.authorInput).focus();
  }

  hide(): void {
    this.overlay.classList.remove('overlay-visible');
  }

  showError(msg: string): void {
    this.error.textContent = msg;
    this.error.classList.add('field-error-visible');
  }

  private updateCounter(): void {
    this.counter.textContent = Array.from(this.contentInput.value).length + ' / ' + CONFIG.maxContentLength;
  }

  private submit(): void {
    const res = validateMessage(this.authorInput.value, this.contentInput.value);
    if (!res.ok) {
      this.showError(res.errors.join('；'));
      return;
    }
    this.onSubmit?.(res.author, res.content, this.publicInput.checked);
  }
}
