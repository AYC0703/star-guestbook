import type { Message } from '../types';
import { ALLOWED_REACTIONS } from '../api/client';
import type { PublicMessage, Reply } from '../api/client';
import { formatRelative, formatAbsolute } from '../utils/time';

export interface CardData {
  message: Message | null;
  starId: string;
  publicMessages: PublicMessage[];
  isPublic: boolean;
  loggedIn: boolean;
}

export class MessageCard {
  onWrite: (() => void) | null = null;
  onExport: (() => void) | null = null;
  onEdit: (() => void) | null = null;
  onDelete: (() => void) | null = null;
  onClose: (() => void) | null = null;
  onTogglePublic: ((isPublic: boolean) => void) | null = null;
  onReact: ((messageId: string, emoji: string) => void) | null = null;
  onLoadReplies: ((messageId: string) => Promise<Reply[]>) | null = null;
  onReply: ((messageId: string, content: string) => Promise<void>) | null = null;

  private overlay: HTMLElement;
  private card: HTMLElement;
  private content: HTMLElement;
  private actions: HTMLElement;
  private closeBtn: HTMLButtonElement;
  private reduceMotion = false;

  constructor() {
    this.overlay = document.createElement('div');
    this.overlay.className = 'overlay card-overlay';

    this.card = document.createElement('div');
    this.card.className = 'message-card';
    this.card.setAttribute('role', 'dialog');
    this.card.setAttribute('aria-modal', 'true');
    this.card.setAttribute('aria-label', '留言卡片');

    this.closeBtn = document.createElement('button');
    this.closeBtn.className = 'card-close';
    this.closeBtn.setAttribute('aria-label', '关闭');
    this.closeBtn.textContent = '\u00d7';
    this.closeBtn.addEventListener('click', () => this.onClose?.());

    this.content = document.createElement('div');
    this.content.className = 'card-content';
    this.actions = document.createElement('div');
    this.actions.className = 'card-actions';

    this.card.append(this.closeBtn, this.content, this.actions);
    this.overlay.appendChild(this.card);
    this.overlay.addEventListener('click', (e) => { if (e.target === this.overlay) this.onClose?.(); });
    document.body.appendChild(this.overlay);
  }

  get isOpen(): boolean {
    return this.overlay.classList.contains('overlay-visible');
  }

  show(data: CardData, reduceMotion: boolean): void {
    this.reduceMotion = reduceMotion;
    this.content.replaceChildren();
    this.actions.replaceChildren();
    if (data.message) this.renderMessage(data.message, data.isPublic, data.loggedIn);
    else this.renderEmpty();
    this.renderPublic(data.publicMessages, data.loggedIn);
    this.overlay.classList.add('overlay-visible');
    this.closeBtn.focus();
  }

  refreshPublicMessages(messages: PublicMessage[], loggedIn: boolean): void {
    const el = this.content.querySelector('.public-section');
    if (el) el.remove();
    this.renderPublic(messages, loggedIn);
  }

  hide(): void {
    this.overlay.classList.remove('overlay-visible');
  }

  private renderMessage(m: Message, isPublic: boolean, loggedIn: boolean): void {
    const head = document.createElement('div');
    head.className = 'card-head';
    const author = document.createElement('span');
    author.className = 'card-author';
    author.textContent = m.author || '匿名';
    const time = document.createElement('span');
    time.className = 'card-time';
    time.textContent = formatRelative(m.createdAt);
    time.title = formatAbsolute(m.createdAt) + (m.updatedAt !== m.createdAt ? ' · 已编辑' : '');
    head.append(author, time);
    this.content.appendChild(head);

    const text = document.createElement('div');
    text.className = 'card-text';
    const lines = m.content.split('\n');
    lines.forEach((line, i) => {
      const lineEl = document.createElement('div');
      lineEl.className = 'card-line';
      lineEl.textContent = line || ' ';
      if (!this.reduceMotion) lineEl.style.animationDelay = Math.min(i * 70, 800) + 'ms';
      text.appendChild(lineEl);
    });
    this.content.appendChild(text);

    const publicRow = document.createElement('label');
    publicRow.className = 'setting-row card-public-row';
    const publicLabel = document.createElement('span');
    publicLabel.className = 'setting-label';
    publicLabel.textContent = '公开（所有人可见）';
    const checkbox = document.createElement('input');
    checkbox.type = 'checkbox';
    checkbox.className = 'setting-toggle';
    checkbox.checked = isPublic;
    checkbox.addEventListener('change', () => this.onTogglePublic?.(checkbox.checked));
    publicRow.append(publicLabel, checkbox);
    this.content.appendChild(publicRow);

    if (loggedIn) this.content.appendChild(this.renderReplySection(m.id));

    if (!this.reduceMotion) {
      text.addEventListener('click', () => {
        text.querySelectorAll('.card-line').forEach((el) => el.classList.add('revealed'));
      });
    }

    const exportBtn = document.createElement('button');
    exportBtn.className = 'btn btn-ghost';
    exportBtn.textContent = '导出图片';
    exportBtn.addEventListener('click', () => this.onExport?.());
    const editBtn = document.createElement('button');
    editBtn.className = 'btn btn-ghost';
    editBtn.textContent = '编辑';
    editBtn.addEventListener('click', () => this.onEdit?.());
    const delBtn = document.createElement('button');
    delBtn.className = 'btn btn-danger';
    delBtn.textContent = '删除';
    delBtn.addEventListener('click', () => this.onDelete?.());
    this.actions.append(exportBtn, editBtn, delBtn);

    if (this.reduceMotion) {
      text.querySelectorAll('.card-line').forEach((el) => el.classList.add('revealed'));
    } else {
      requestAnimationFrame(() => {
        text.querySelectorAll('.card-line').forEach((el) => el.classList.add('revealed'));
      });
    }
  }

  private renderEmpty(): void {
    const head = document.createElement('div');
    head.className = 'card-head';
    const title = document.createElement('span');
    title.className = 'card-author';
    title.textContent = '这颗星星还空着';
    head.appendChild(title);
    this.content.appendChild(head);

    const text = document.createElement('div');
    text.className = 'card-text';
    const line = document.createElement('div');
    line.className = 'card-line revealed';
    line.textContent = '成为第一个在这里留下心愿的人吧。';
    text.appendChild(line);
    this.content.appendChild(text);

    const writeBtn = document.createElement('button');
    writeBtn.className = 'btn btn-primary';
    writeBtn.textContent = '写下留言';
    writeBtn.addEventListener('click', () => this.onWrite?.());
    this.actions.appendChild(writeBtn);
  }

  private renderPublic(messages: PublicMessage[], loggedIn: boolean): void {
    const section = document.createElement('div');
    section.className = 'public-section';
    const title = document.createElement('div');
    title.className = 'public-title';
    title.textContent = '这颗星上的公开留言（' + messages.length + '）';
    section.appendChild(title);

    if (messages.length === 0) {
      const empty = document.createElement('div');
      empty.className = 'public-empty';
      empty.textContent = '还没有公开留言';
      section.appendChild(empty);
    } else {
      for (const m of messages) {
        section.appendChild(this.renderPublicItem(m, loggedIn));
      }
    }
    this.content.appendChild(section);
  }

  private renderPublicItem(m: PublicMessage, loggedIn: boolean): HTMLElement {
    const item = document.createElement('div');
    item.className = 'public-item';

    const meta = document.createElement('div');
    meta.className = 'public-meta';
    const author = document.createElement('span');
    author.className = 'public-author';
    author.textContent = m.author || '匿名';
    const time = document.createElement('span');
    time.className = 'public-time';
    time.textContent = formatRelative(m.createdAt);
    meta.append(author, time);
    item.appendChild(meta);

    const text = document.createElement('div');
    text.className = 'public-text';
    text.textContent = m.content;
    item.appendChild(text);

    const reactions = document.createElement('div');
    reactions.className = 'reaction-row';
    for (const emoji of ALLOWED_REACTIONS) {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'reaction-btn' + (m.myReaction === emoji ? ' reaction-active' : '');
      btn.textContent = emoji + ' ' + (m.reactionCounts[emoji] ?? 0);
      btn.addEventListener('click', () => this.onReact?.(m.id, m.myReaction === emoji ? '' : emoji));
      reactions.appendChild(btn);
    }
    item.appendChild(reactions);

    if (loggedIn) item.appendChild(this.renderReplySection(m.id));

    return item;
  }

  private renderReplySection(messageId: string): HTMLElement {
    const wrapper = document.createElement('div');
    wrapper.className = 'reply-section';

    const toggleBtn = document.createElement('button');
    toggleBtn.type = 'button';
    toggleBtn.className = 'btn btn-ghost reply-toggle';
    toggleBtn.textContent = '💬 回复';
    wrapper.appendChild(toggleBtn);

    const body = document.createElement('div');
    body.className = 'reply-body';
    body.style.display = 'none';
    wrapper.appendChild(body);

    let loaded = false;
    toggleBtn.addEventListener('click', async () => {
      const open = body.style.display !== 'none';
      body.style.display = open ? 'none' : 'block';
      if (!open && !loaded) {
        loaded = true;
        body.textContent = '加载中…';
        const replies = await (this.onLoadReplies?.(messageId) ?? Promise.resolve([]));
        body.replaceChildren();
        this.renderReplyBody(body, messageId, replies);
      }
    });

    return wrapper;
  }

  private renderReplyBody(body: HTMLElement, messageId: string, replies: Reply[]): void {
    if (replies.length === 0) {
      const empty = document.createElement('div');
      empty.className = 'reply-empty';
      empty.textContent = '还没有回复';
      body.appendChild(empty);
    } else {
      for (const r of replies) {
        const item = document.createElement('div');
        item.className = 'reply-item';
        const name = document.createElement('span');
        name.className = 'reply-author';
        name.textContent = r.authorUsername + '：';
        const txt = document.createElement('span');
        txt.className = 'reply-content';
        txt.textContent = r.content;
        item.append(name, txt);
        body.appendChild(item);
      }
    }

    const input = document.createElement('textarea');
    input.className = 'field-input reply-input';
    input.rows = 2;
    input.placeholder = '写下回复…';
    const sendBtn = document.createElement('button');
    sendBtn.type = 'button';
    sendBtn.className = 'btn btn-primary reply-send';
    sendBtn.textContent = '发送';
    sendBtn.addEventListener('click', async () => {
      const content = input.value.trim();
      if (!content) return;
      sendBtn.disabled = true;
      try {
        await this.onReply?.(messageId, content);
        input.value = '';
        const updated = await (this.onLoadReplies?.(messageId) ?? Promise.resolve([]));
        body.replaceChildren();
        this.renderReplyBody(body, messageId, updated);
      } finally {
        sendBtn.disabled = false;
      }
    });
    body.append(input, sendBtn);
  }
}
