import { AfterViewInit, Component, ElementRef, EventEmitter, Input, OnChanges, OnDestroy, Output, ViewChild, inject, signal } from '@angular/core';
import type { editor } from 'monaco-editor';
import { I18nService } from './i18n.service';

@Component({
  selector: 'mf-json-editor', standalone: true,
  template: `<div class="editor-toolbar"><span>{{ label }}</span><button class="text-button" type="button" (click)="format()">{{ i18n.t('Format JSON') }}</button></div>
    <div class="json-editor" [class.editor-ready]="ready()">
      <textarea [hidden]="ready()" [attr.aria-label]="label" [value]="value" (input)="change($event)" spellcheck="false"></textarea>
      <div #mount class="monaco-host" [hidden]="!ready()"></div>
    </div>`
})
export class JsonEditorComponent implements OnChanges, AfterViewInit, OnDestroy {
  readonly i18n = inject(I18nService);
  readonly ready = signal(false);
  @Input() value = '';
  @Input() label = 'JSON';
  @Output() valueChange = new EventEmitter<string>();
  @ViewChild('mount', { static: true }) private mount!: ElementRef<HTMLDivElement>;
  private instance?: editor.IStandaloneCodeEditor;
  private disposed = false;
  async ngAfterViewInit() {
    try {
      const global = globalThis as typeof globalThis & { MonacoEnvironment?: { getWorker: (_id: string, label: string) => Worker } };
      global.MonacoEnvironment = { getWorker: (_id: string, label: string) => label === 'json'
        ? new Worker(new URL('./json.worker', import.meta.url), { type: 'module' })
        : new Worker(new URL('./editor.worker', import.meta.url), { type: 'module' }) };
      const monaco = await import('monaco-editor/esm/vs/editor/editor.api.js');
      await import('monaco-editor/esm/vs/language/json/monaco.contribution.js');
      if (this.disposed) return;
      this.ready.set(true);
      // Wait for the visible mount before measuring the editor.
      await new Promise<void>(resolve => requestAnimationFrame(() => resolve()));
      if (this.disposed) return;
      this.instance = monaco.editor.create(this.mount.nativeElement, { value: this.value, language: 'json', theme: 'vs', automaticLayout: true, minimap: { enabled: false }, fontSize: 13, tabSize: 2, scrollBeyondLastLine: false, wordWrap: 'on', autoClosingBrackets: 'never', autoClosingQuotes: 'never', autoSurround: 'never', ariaLabel: this.label });
      this.instance.onDidChangeModelContent(() => { const value = this.instance?.getValue() ?? ''; if (value !== this.value) this.valueChange.emit(value); });
      this.instance.layout();
    } catch { this.ready.set(false); }
  }
  ngOnChanges() { if (this.instance && this.instance.getValue() !== this.value) this.instance.setValue(this.value); }
  change(event: Event) { this.valueChange.emit((event.target as HTMLTextAreaElement).value); }
  format() { try { this.valueChange.emit(JSON.stringify(JSON.parse(this.value), null, 2)); } catch { /* form reports invalid JSON */ } }
  ngOnDestroy() { this.disposed = true; this.instance?.getModel()?.dispose(); this.instance?.dispose(); }
}
