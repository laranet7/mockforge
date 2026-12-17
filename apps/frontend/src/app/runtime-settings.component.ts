import { Component, Input, inject, OnChanges, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { ApiKey, ApiService, RuntimeSettings, message } from './api.service';
import { I18nService } from './i18n.service';
import { ModalComponent } from './modal.component';

@Component({ selector: 'mf-runtime-settings', standalone: true, imports: [ReactiveFormsModule, ModalComponent],
  template: `<section class="panel">
    <div class="panel-head"><div><h2>{{ i18n.t('Runtime access') }}</h2><p class="muted small">{{ i18n.t('API keys protect all mock routes in this environment.') }}</p></div><button class="primary" [disabled]="busy() || !settings()" (click)="openCreate()">+ {{ i18n.t('New API key') }}</button></div>
    <div class="settings-body form-stack">
      @if (error()) { <div class="alert" role="alert">{{ i18n.t(error()) }} <button class="text-button" (click)="load()">{{ i18n.t('Retry') }}</button></div> }
      @if (settings(); as s) {
        <label class="checkbox"><input type="checkbox" [checked]="s.requireApiKey" [disabled]="busy()" (change)="setRequired($any($event.target).checked)">{{ i18n.t('Require API key') }}</label>
        <p class="muted small">{{ i18n.t('Clients send X-Mock-Api-Key. Administrator login is separate.') }}</p>
        @if (s.requireApiKey && !s.keys.length) { <p class="warning-note">{{ i18n.t('All runtime requests are blocked until you create a key or disable this setting.') }}</p> }
        @if (s.keys.length) {
          <div class="table-scroll"><table><thead><tr><th>{{ i18n.t('Name') }}</th><th>{{ i18n.t('Key prefix') }}</th><th>{{ i18n.t('Actions') }}</th></tr></thead>
          <tbody>@for (key of s.keys; track key.id) { <tr><td><strong>{{ key.name }}</strong></td><td><code>{{ key.prefix }}…</code></td><td><button class="danger-ghost" [disabled]="busy()" (click)="revoking.set(key)">{{ i18n.t('Revoke') }}</button></td></tr> }</tbody></table></div>
        } @else { <div class="empty-state mini">{{ i18n.t('No API keys yet') }}</div> }
      } @else if (!error()) { <div class="empty-state">{{ i18n.t('Loading…') }}</div> }
    </div>
  </section>
  @if (creating()) {
    <mf-modal [title]="i18n.t('New API key')" (closed)="!busy() && creating.set(false)">
      <form class="dialog-body form-stack" [formGroup]="keyForm" (ngSubmit)="create()">
        <label>{{ i18n.t('Name') }}<input formControlName="name" required></label>
        @if (modalError()) { <div class="alert" role="alert">{{ i18n.t(modalError()) }}</div> }
        <button class="primary" type="submit" [disabled]="keyForm.invalid || busy()">{{ i18n.t('Create key') }}</button>
      </form>
    </mf-modal>
  }
  @if (revealed(); as key) {
    <mf-modal [title]="i18n.t('Copy your API key')" (closed)="revealed.set('')">
      <div class="dialog-body form-stack"><p>{{ i18n.t('This key is shown only once. Store it securely.') }}</p><code class="key-value" data-testid="revealed-key">{{ key }}</code>
      @if (modalError()) { <div class="alert" role="alert">{{ i18n.t(modalError()) }}</div> }</div>
      <footer class="dialog-foot"><button class="secondary" (click)="revealed.set('')">{{ i18n.t('Close') }}</button><button class="primary" (click)="copy(key)">{{ i18n.t(copied() ? 'Copied' : 'Copy key') }}</button></footer>
    </mf-modal>
  }
  @if (revoking(); as key) {
    <mf-modal [title]="i18n.t('Revoke API key?')" (closed)="!busy() && revoking.set(null)">
      <div class="dialog-body"><strong>{{ key.name }}</strong><p>{{ i18n.t('Clients using this key will no longer be authorized.') }}</p>@if (modalError()) { <div class="alert" role="alert">{{ i18n.t(modalError()) }}</div> }</div>
      <footer class="dialog-foot"><button class="secondary" [disabled]="busy()" (click)="revoking.set(null)">{{ i18n.t('Cancel') }}</button><button class="danger" [disabled]="busy()" (click)="revoke(key)">{{ i18n.t('Revoke') }}</button></footer>
    </mf-modal>
  }`
})
export class RuntimeSettingsComponent implements OnChanges {
  @Input({ required: true }) path = '';
  readonly i18n = inject(I18nService);
  private readonly api = inject(ApiService);
  private readonly fb = inject(FormBuilder).nonNullable;
  readonly settings = signal<RuntimeSettings | null>(null);
  readonly error = signal('');
  readonly modalError = signal('');
  readonly busy = signal(false);
  readonly creating = signal(false);
  readonly revoking = signal<ApiKey | null>(null);
  readonly revealed = signal('');
  readonly copied = signal(false);
  readonly keyForm = this.fb.group({ name: ['', [Validators.required, Validators.maxLength(100)]] });
  private loadId = 0;
  ngOnChanges() { this.settings.set(null); this.creating.set(false); this.revoking.set(null); this.revealed.set(''); void this.load(); }
  async load() {
    const id = ++this.loadId; this.error.set('');
    try { const s = await this.api.get<RuntimeSettings>(this.path + '/runtime-settings'); if (id === this.loadId) this.settings.set(s); }
    catch (err) { if (id === this.loadId) this.error.set(message(err)); }
  }
  async setRequired(requireApiKey: boolean) {
    const path = this.path; this.busy.set(true); this.error.set('');
    try { const result = await this.api.patch<RuntimeSettings>(path + '/runtime-settings', { requireApiKey }); if (path === this.path) this.settings.set(result); }
    catch (err) { this.error.set(message(err)); await this.load(); } finally { this.busy.set(false); }
  }
  openCreate() { this.keyForm.reset({ name: '' }); this.modalError.set(''); this.creating.set(true); }
  async create() {
    if (this.busy() || this.keyForm.invalid) return;
    const path = this.path; this.busy.set(true); this.modalError.set('');
    try {
      const key = await this.api.post<ApiKey & { token: string }>(path + '/runtime-settings/keys', this.keyForm.getRawValue());
      if (path !== this.path) return;
      this.creating.set(false); this.copied.set(false); this.revealed.set(key.token); await this.load();
    } catch (err) { this.modalError.set(message(err)); } finally { this.busy.set(false); }
  }
  async revoke(key: ApiKey) {
    const path = this.path; this.busy.set(true); this.modalError.set('');
    try { await this.api.delete(path + '/runtime-settings/keys/' + key.id); if (path === this.path) { this.revoking.set(null); await this.load(); } }
    catch (err) { this.modalError.set(message(err)); } finally { this.busy.set(false); }
  }
  async copy(key: string) { try { await navigator.clipboard.writeText(key); this.copied.set(true); } catch { this.modalError.set('Copy failed'); } }
}
