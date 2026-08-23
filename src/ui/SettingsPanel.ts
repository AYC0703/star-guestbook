import type { Settings } from '../types';

export class SettingsPanel {
  onChange: ((patch: Partial<Settings>) => void) | null = null;
  onExport: (() => void) | null = null;
  onImport: ((file: File) => void) | null = null;
  onClear: (() => void) | null = null;
  onClose: (() => void) | null = null;

  private panel: HTMLElement;
  private freq: HTMLInputElement;
  private freqVal: HTMLElement;
  private amp: HTMLInputElement;
  private ampVal: HTMLElement;
  private quality: HTMLSelectElement;
  private sound: HTMLInputElement;
  private motion: HTMLInputElement;
  private hint: HTMLInputElement;
  private cLines: HTMLInputElement;
  private cNames: HTMLInputElement;
  private cBounds: HTMLInputElement;
  private importInput: HTMLInputElement;

  constructor() {
    this.panel = document.createElement('aside');
    this.panel.className = 'panel settings-panel';
    this.panel.setAttribute('aria-label', '设置');

    const header = document.createElement('div');
    header.className = 'panel-header';
    const title = document.createElement('h3');
    title.textContent = '设置';
    const closeBtn = document.createElement('button');
    closeBtn.className = 'panel-close';
    closeBtn.setAttribute('aria-label', '关闭');
    closeBtn.textContent = '\u00d7';
    closeBtn.addEventListener('click', () => this.onClose?.());
    header.append(title, closeBtn);

    const body = document.createElement('div');
    body.className = 'panel-body';

    const freqRow = this.rangeRow('闪烁频率', '0.2', '3', '0.1');
    this.freq = freqRow.input;
    this.freqVal = freqRow.value;
    this.freq.addEventListener('input', () => {
      this.freqVal.textContent = Number(this.freq.value).toFixed(1) + 'x';
      this.emit();
    });

    const ampRow = this.rangeRow('闪烁强度', '0', '1', '0.05');
    this.amp = ampRow.input;
    this.ampVal = ampRow.value;
    this.amp.addEventListener('input', () => {
      this.ampVal.textContent = Math.round(Number(this.amp.value) * 100) + '%';
      this.emit();
    });

    const qualityRow = document.createElement('div');
    qualityRow.className = 'setting-row';
    const qualityLabel = document.createElement('label');
    qualityLabel.className = 'setting-label';
    qualityLabel.textContent = '画质';
    this.quality = document.createElement('select');
    this.quality.className = 'setting-select';
    [['auto', '自动'], ['low', '低'], ['medium', '中'], ['high', '高']].forEach(([v, l]) => {
      const o = document.createElement('option');
      o.value = v;
      o.textContent = l;
      this.quality.appendChild(o);
    });
    this.quality.addEventListener('change', () => this.emit());
    qualityRow.append(qualityLabel, this.quality);

    const soundRow = this.toggleRow('氛围音效');
    this.sound = soundRow.input;
    this.sound.addEventListener('change', () => this.emit());

    const motionRow = this.toggleRow('减少动态效果');
    this.motion = motionRow.input;
    this.motion.addEventListener('change', () => this.emit());

    const hintRow = this.toggleRow('显示底部操作提示');
    this.hint = hintRow.input;
    this.hint.addEventListener('change', () => this.emit());

    const cLinesRow = this.toggleRow('星座连线');
    this.cLines = cLinesRow.input;
    this.cLines.addEventListener('change', () => this.emit());

    const cNamesRow = this.toggleRow('星座命名');
    this.cNames = cNamesRow.input;
    this.cNames.addEventListener('change', () => this.emit());

    const cBoundsRow = this.toggleRow('星座边界线');
    this.cBounds = cBoundsRow.input;
    this.cBounds.addEventListener('change', () => this.emit());

    const actions = document.createElement('div');
    actions.className = 'panel-actions';
    const exportBtn = document.createElement('button');
    exportBtn.className = 'btn btn-ghost btn-block';
    exportBtn.textContent = '导出留言 (JSON)';
    exportBtn.addEventListener('click', () => this.onExport?.());
    const importBtn = document.createElement('button');
    importBtn.className = 'btn btn-ghost btn-block';
    importBtn.textContent = '导入留言 (JSON)';
    importBtn.addEventListener('click', () => this.importInput.click());
    this.importInput = document.createElement('input');
    this.importInput.type = 'file';
    this.importInput.accept = 'application/json,.json';
    this.importInput.style.display = 'none';
    this.importInput.addEventListener('change', () => {
      const f = this.importInput.files && this.importInput.files[0];
      if (f) this.onImport?.(f);
      this.importInput.value = '';
    });
    const clearBtn = document.createElement('button');
    clearBtn.className = 'btn btn-danger btn-block';
    clearBtn.textContent = '清空所有留言';
    clearBtn.addEventListener('click', () => this.onClear?.());
    actions.append(exportBtn, importBtn, this.importInput, clearBtn);

    body.append(freqRow.row, ampRow.row, qualityRow, soundRow.row, motionRow.row, hintRow.row, cLinesRow.row, cNamesRow.row, cBoundsRow.row, actions);
    this.panel.append(header, body);
    document.body.appendChild(this.panel);
  }

  private rangeRow(label: string, min: string, max: string, step: string): { row: HTMLElement; input: HTMLInputElement; value: HTMLElement } {
    const row = document.createElement('div');
    row.className = 'setting-row setting-row-col';
    const head = document.createElement('div');
    head.className = 'setting-row-head';
    const l = document.createElement('label');
    l.className = 'setting-label';
    l.textContent = label;
    const value = document.createElement('span');
    value.className = 'setting-value';
    const input = document.createElement('input');
    input.type = 'range';
    input.min = min;
    input.max = max;
    input.step = step;
    input.className = 'setting-range';
    head.append(l, value);
    row.append(head, input);
    return { row, input, value };
  }

  private toggleRow(label: string): { row: HTMLElement; input: HTMLInputElement } {
    const row = document.createElement('div');
    row.className = 'setting-row';
    const l = document.createElement('label');
    l.className = 'setting-label';
    l.textContent = label;
    const input = document.createElement('input');
    input.type = 'checkbox';
    input.className = 'setting-toggle';
    row.append(l, input);
    return { row, input };
  }

  private emit(): void {
    this.onChange?.({
      twinkleFreq: Number(this.freq.value),
      twinkleAmp: Number(this.amp.value),
      quality: this.quality.value as Settings['quality'],
      sound: this.sound.checked,
      reducedMotion: this.motion.checked,
      showHint: this.hint.checked,
      constellationLines: this.cLines.checked,
      constellationNames: this.cNames.checked,
      constellationBounds: this.cBounds.checked,
    });
  }

  get isOpen(): boolean {
    return this.panel.classList.contains('panel-visible');
  }

  open(s: Settings): void {
    this.freq.value = String(s.twinkleFreq);
    this.freqVal.textContent = s.twinkleFreq.toFixed(1) + 'x';
    this.amp.value = String(s.twinkleAmp);
    this.ampVal.textContent = Math.round(s.twinkleAmp * 100) + '%';
    this.quality.value = s.quality;
    this.sound.checked = s.sound;
    this.motion.checked = s.reducedMotion;
    this.hint.checked = s.showHint;
    this.cLines.checked = s.constellationLines;
    this.cNames.checked = s.constellationNames;
    this.cBounds.checked = s.constellationBounds;
    this.panel.classList.add('panel-visible');
  }

  close(): void {
    this.panel.classList.remove('panel-visible');
  }
}
