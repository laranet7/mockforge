import { Component, computed, DestroyRef, inject, OnInit, signal } from '@angular/core';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { ApiService, Collection, Endpoint, JsonRecord, Namespace, RecordPage, TestResult, management, message, pretty, runtimeBase } from './api.service';
import { I18nService } from './i18n.service';
import { JsonEditorComponent } from './json-editor.component';
import { RuntimeSettingsComponent } from './runtime-settings.component';
import { ModalComponent } from './modal.component';

import { GeneratorBuilderComponent, OutboundToolsComponent } from './phase-five.component';
import { TrafficDashboardComponent } from './traffic-dashboard.component';
import { InspectorComponent, MockAuthComponent } from './phase-four.component';

type Section = 'endpoints' | 'collections' | 'access' | 'inspector' | 'auth' | 'outbound' | 'dashboard';
type EditModal = { kind: 'endpoint'; item?: Endpoint } | { kind: 'collection'; item?: Collection } | { kind: 'record'; item?: JsonRecord };
interface Confirm { title: string; description: string; label: string; action: () => Promise<unknown>; reset?: boolean }

@Component({ selector: 'mf-workspace', standalone: true, imports: [RouterLink, ReactiveFormsModule, JsonEditorComponent, ModalComponent, RuntimeSettingsComponent, InspectorComponent, MockAuthComponent, GeneratorBuilderComponent, OutboundToolsComponent, TrafficDashboardComponent], templateUrl: './workspace.component.html' })
export class WorkspaceComponent implements OnInit {
  readonly i18n = inject(I18nService);
  private readonly api = inject(ApiService);
  private readonly fb = inject(FormBuilder).nonNullable;
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly destroyRef = inject(DestroyRef);
  readonly project = signal<Namespace | null>(null);
  readonly environment = signal<Namespace | null>(null);
  readonly environments = signal<Namespace[]>([]);
  readonly endpoints = signal<Endpoint[]>([]);
  readonly collections = signal<Collection[]>([]);
  readonly section = signal<Section>('endpoints');
  readonly selectedId = signal<string | null>(null);
  readonly selected = computed(() => this.collections().find(c => c.id === this.selectedId()) ?? null);
  readonly loading = signal(true);
  readonly recordsLoading = signal(false);
  readonly error = signal('');
  readonly modalError = signal('');
  readonly recordError = signal('');
  readonly busy = signal(false);
  readonly search = signal('');
  readonly methodFilter = signal('');
  readonly methods = ['GET', 'POST', 'PUT', 'PATCH', 'DELETE'];
  readonly filtered = computed(() => this.endpoints().filter(e => (!this.methodFilter() || e.method === this.methodFilter()) && (e.name + ' ' + e.path).toLowerCase().includes(this.search().toLowerCase())));
  readonly base = computed(() => { const p = this.project(), e = this.environment(); return p && e ? runtimeBase(p, e) : ''; });
  readonly url = computed(() => 'http://127.0.0.1:3000' + this.base());
  readonly copied = signal(false);
  readonly modal = signal<EditModal | null>(null);
  readonly confirmation = signal<Confirm | null>(null);
  readonly testOpen = signal(false);
  readonly result = signal<TestResult | null>(null);
  readonly testBusy = signal(false);
  readonly testError = signal('');
  readonly recordQuery = signal('');
  readonly recordSort = signal('id');
  readonly recordOrder = signal('asc');
  readonly recordPage = signal(1);
  readonly recordData = signal<RecordPage>({ items: [], total: 0, page: 1, pageSize: 10 });
  readonly pageCount = computed(() => Math.max(1, Math.ceil(this.recordData().total / this.recordData().pageSize)));
  private loadToken = 0;
  private recordsToken = 0;
  private ids = { projectId: '', environmentId: '' };
  readonly endpointPanel = signal<'response' | 'rules' | 'network' | 'sequence'>('response');
  readonly mockForm = this.fb.group({
    name: ['', [Validators.required, Validators.maxLength(100)]], method: ['GET', Validators.required], path: ['/api/products', Validators.required],
    statusCode: [200, [Validators.required, Validators.min(200), Validators.max(599)]], delayMs: [0, [Validators.required, Validators.min(0), Validators.max(5000)]],
    enabled: [true], response: ['[]', Validators.required], headers: ['{}', Validators.required],
    responseMode: ['static'], rules: ['[]', Validators.required], sequence:['[]',Validators.required],sequenceMode:['hold'], jitterMs: [0, [Validators.required, Validators.min(0), Validators.max(5000)]], failureRate: [0, [Validators.required, Validators.min(0), Validators.max(100)]], failureStatus: [503]
  });
  readonly collectionForm = this.fb.group({ name: ['', Validators.required], basePath: ['/api/products', Validators.required], enabled: [true], initialRecords: ['[]'] });
  readonly recordForm = this.fb.group({ data: ['{}', Validators.required] });
  readonly testForm = this.fb.group({ method: ['GET', Validators.required], path: ['', Validators.required], body: [''], headers: ['{}'], apiKey: [''] });
  readonly pretty = pretty;
  ngOnInit() {
    this.route.paramMap.pipe(takeUntilDestroyed(this.destroyRef)).subscribe(params => {
      const p = params.get('projectId') ?? '', e = params.get('environmentId') ?? '';
      const section = params.get('section');
      this.section.set(section === 'collections' || section === 'access' || section === 'inspector' || section === 'auth' || section === 'outbound' || section === 'dashboard' ? section : 'endpoints');
      const changed = this.ids.projectId !== p || this.ids.environmentId !== e;
      this.ids = { projectId: p, environmentId: e };
      if (changed) { this.selectedId.set(null); this.closeAll(); ++this.recordsToken; this.project.set(null); this.environment.set(null); this.endpoints.set([]); this.collections.set([]); }
      void this.load();
    });
  }
  path() { return management(this.ids.projectId, this.ids.environmentId); }
  closeTest() { this.testOpen.set(false); this.testForm.controls.apiKey.reset(''); this.result.set(null); }
  closeAll() { this.modal.set(null); this.confirmation.set(null); this.closeTest(); }
  async load() {
    const token = ++this.loadToken;
    this.loading.set(true); this.error.set('');
    const { projectId, environmentId } = this.ids, base = management(projectId, environmentId);
    try {
      const [p, e, envs, endpoints, collections] = await Promise.all([
        this.api.get<Namespace>('/api/projects/' + encodeURIComponent(projectId)), this.api.get<Namespace>(base),
        this.api.get<Namespace[]>(management(projectId)), this.api.get<Endpoint[]>(base + '/endpoints'), this.api.get<Collection[]>(base + '/collections')
      ]);
      if (token !== this.loadToken) return;
      this.project.set(p); this.environment.set(e); this.environments.set(envs); this.endpoints.set(endpoints); this.collections.set(collections);
      if (this.selectedId() && !this.selected()) this.selectedId.set(null);
      if (this.selected() && this.section() === 'collections') await this.loadRecords();
    } catch (err) { if (token === this.loadToken) this.error.set(message(err)); } finally { if (token === this.loadToken) this.loading.set(false); }
  }
  async refresh() {
    const base = this.path(), token = this.loadToken;
    try {
      const [endpoints, collections] = await Promise.all([this.api.get<Endpoint[]>(base + '/endpoints'), this.api.get<Collection[]>(base + '/collections')]);
      if (token !== this.loadToken) return;
      this.endpoints.set(endpoints); this.collections.set(collections);
      if (!this.selected()) this.selectedId.set(null);
      else await this.loadRecords();
    } catch (err) { this.error.set(message(err)); }
  }
  selectEnv(id: string) { void this.router.navigate(['/workspace', this.ids.projectId, id, this.section()]); }
  async copyUrl() {
    try { await navigator.clipboard.writeText(this.url()); this.copied.set(true); setTimeout(() => this.copied.set(false), 1800); }
    catch { this.error.set('Copy failed'); }
  }
  openEndpoint(item?: Endpoint) {
    this.modalError.set('');
    this.endpointPanel.set('response');
    this.mockForm.reset(item ? { name: item.name, method: item.method, path: item.path, statusCode: item.statusCode, delayMs: item.delayMs, enabled: item.enabled, response: pretty(item.response), headers: pretty(item.headers), responseMode: item.responseMode, rules: pretty(item.rules), sequence:pretty(item.sequence), sequenceMode:item.sequenceMode, jitterMs: item.jitterMs, failureRate: item.failureRate, failureStatus: item.failureStatus }
      : { name: '', method: 'GET', path: '/api/products', statusCode: 200, delayMs: 0, enabled: true, response: pretty([{ id: 1, name: 'Demo' }]), headers: '{}', responseMode: 'static', rules: '[]', sequence:'[]',sequenceMode:'hold', jitterMs: 0, failureRate: 0, failureStatus: 503 });
    this.modal.set({ kind: 'endpoint', item });
  }
  openCollection(item?: Collection) {
    this.modalError.set('');
    this.collectionForm.reset({ name: item?.name ?? '', basePath: item?.basePath ?? '/api/products', enabled: item?.enabled ?? true, initialRecords: pretty([{ id: 1, name: 'Demo' }]) });
    this.modal.set({ kind: 'collection', item });
  }
  openRecord(item?: JsonRecord) {
    this.modalError.set(''); this.recordForm.reset({ data: pretty(item ?? { name: 'New record' }) }); this.modal.set({ kind: 'record', item });
  }
  parse(text: string): unknown { try { return JSON.parse(text); } catch { throw new Error('JSON is invalid.'); } }
  asObject(value: unknown, error: string): JsonRecord {
    if (!value || typeof value !== 'object' || Array.isArray(value)) throw new Error(error);
    return value as JsonRecord;
  }
  async save() {
    const modal = this.modal(); if (!modal || this.busy()) return;
    this.busy.set(true); this.modalError.set('');
    try {
      const base = this.path();
      if (modal.kind === 'endpoint') {
        if (this.mockForm.invalid) return;
        const form = this.mockForm.getRawValue();
        const data = { ...form, response: this.parse(form.response), rules: this.parse(form.rules), sequence:this.parse(form.sequence), headers: this.asObject(this.parse(form.headers), 'Headers must be a JSON object.') };
        const url = base + '/endpoints';
        if (modal.item) await this.api.patch(url + '/' + modal.item.id, data); else await this.api.post(url, data);
      } else if (modal.kind === 'collection') {
        if (this.collectionForm.invalid) return;
        const { name, basePath, enabled, initialRecords } = this.collectionForm.getRawValue();
        const metadata = { name, basePath, enabled };
        const url = base + '/collections';
        if (modal.item) await this.api.patch(url + '/' + modal.item.id, metadata);
        else {
          const seed = this.parse(initialRecords);
          if (!Array.isArray(seed)) throw new Error('Initial records must be an array.');
          const c = await this.api.post<Collection>(url, { ...metadata, initialRecords: seed }); this.selectedId.set(c.id); this.recordPage.set(1);
        }
      } else {
        const c = this.selected(); if (!c || this.recordForm.invalid) return;
        const data = this.asObject(this.parse(this.recordForm.controls.data.value), 'Record must be a JSON object.');
        const url = base + '/collections/' + c.id + '/records';
        if (modal.item) await this.api.put(url + '/' + encodeURIComponent(String(modal.item['id'])), data);
        else await this.api.post(url, data);
      }
      this.modal.set(null); await this.refresh();
    } catch (err) { this.modalError.set(message(err)); } finally { this.busy.set(false); }
  }
  async toggle(item: Endpoint | Collection, kind: 'endpoints' | 'collections') {
    if (this.busy()) return; this.error.set(''); this.busy.set(true);
    try { await this.api.patch(this.path() + '/' + kind + '/' + item.id, { enabled: !item.enabled }); await this.refresh(); }
    catch (err) { this.error.set(message(err)); } finally { this.busy.set(false); }
  }
  askEndpoint(item: Endpoint) {
    const path = this.path() + '/endpoints/' + item.id;
    this.ask({ title: 'Delete endpoint?', description: 'The saved definition will be removed.', label: item.name, action: () => this.api.delete(path) });
  }
  askCollection(item: Collection, reset = false) {
    const path = this.path() + '/collections/' + item.id;
    this.ask({ title: reset ? 'Reset collection?' : 'Delete collection?', description: reset ? 'All current records will be replaced by the original dataset.' : 'This collection and all its records will be permanently deleted.', label: item.name, reset, action: () => reset ? this.api.post(path + '/reset', {}) : this.api.delete(path) });
  }
  askRecord(c: Collection, item: JsonRecord) {
    const path = this.path() + '/collections/' + c.id + '/records/' + encodeURIComponent(String(item['id']));
    this.ask({ title: 'Delete record?', description: 'Only this record will be removed.', label: String(item['id']), action: () => this.api.delete(path) });
  }
  ask(value: Confirm) { this.modalError.set(''); this.confirmation.set(value); }
  async confirm() {
    const value = this.confirmation(); if (!value || this.busy()) return;
    this.modalError.set(''); this.busy.set(true);
    try { await value.action(); if (value.reset) this.recordPage.set(1); this.confirmation.set(null); await this.refresh(); }
    catch (err) { this.modalError.set(message(err)); } finally { this.busy.set(false); }
  }
  async selectCollection(c: Collection) {
    this.selectedId.set(c.id); this.recordPage.set(1); this.recordQuery.set(''); this.recordSort.set('id'); this.recordOrder.set('asc');
    this.recordData.set({ items: [], total: 0, page: 1, pageSize: 10 });
    await this.loadRecords();
  }
  async loadRecords() {
    const c = this.selected(); if (!c) return;
    const token = ++this.recordsToken; this.recordsLoading.set(true); this.recordError.set('');
    try {
      const page = await this.api.get<RecordPage>(this.path() + '/collections/' + c.id + '/records', { page: String(this.recordPage()), pageSize: '10', q: this.recordQuery(), sort: this.recordSort(), order: this.recordOrder() });
      if (token !== this.recordsToken) return;
      const max = Math.max(1, Math.ceil(page.total / page.pageSize));
      if (this.recordPage() > max) { this.recordPage.set(max); await this.loadRecords(); return; }
      this.recordData.set(page);
    } catch (err) { if (token === this.recordsToken) this.recordError.set(message(err)); } finally { if (token === this.recordsToken) this.recordsLoading.set(false); }
  }
  applyQuery() { this.recordPage.set(1); void this.loadRecords(); }
  nextPage(delta: number) { this.recordPage.set(Math.min(this.pageCount(), Math.max(1, this.recordPage() + delta))); void this.loadRecords(); }
  openTest(method: string, path: string) {
    this.result.set(null); this.testError.set(''); this.testForm.reset({ method, path: this.base() + path.replace(/:([A-Za-z_][A-Za-z0-9_]*)/g,'1'), body: ['POST','PUT','PATCH'].includes(method) ? '{}' : '', headers: '{}', apiKey: '' }); this.testOpen.set(true);
  }
  async resetSequence(item:Endpoint){if(!window.confirm(this.i18n.t('Reset this response sequence?')))return;this.busy.set(true);try{await this.api.post(this.path()+'/endpoints/'+item.id+'/reset-sequence',{});await this.refresh();}catch(e){this.error.set(message(e));}finally{this.busy.set(false);}}
  formattedBody(body: string) { if (!body) return ''; try { return pretty(JSON.parse(body)); } catch { return body; } }
  async runTest() {
    if (this.testBusy() || this.testForm.invalid) return;
    const { path, method, body, headers, apiKey } = this.testForm.getRawValue();
    this.testError.set(''); this.result.set(null); this.testBusy.set(true);
    try {
      const target = new URL(path, window.location.origin);
      if (!path.startsWith(this.base() + '/') || target.origin !== window.location.origin || !target.pathname.startsWith(this.base() + '/')) throw new Error('The request must stay within this environment.');
      const input = ['POST','PUT','PATCH'].includes(method) ? (body.trim() ? this.parse(body) : undefined) : undefined;
      const raw = this.asObject(this.parse(headers), 'Headers must be a JSON object.');
      const requestHeaders: Record<string,string> = Object.create(null) as Record<string,string>;
      for (const [name,value] of Object.entries(raw)) {
        if (!/^x-[a-z0-9-]+$/i.test(name) || /(?:key|token|auth|cookie|secret|password|signature)/i.test(name) || typeof value !== 'string') throw new Error('Use non-sensitive x-* request headers.');
        requestHeaders[name] = value;
      }
      if (apiKey) requestHeaders['X-Mock-Api-Key'] = apiKey;
      this.result.set(await this.api.test(method, target.pathname + target.search, input, requestHeaders));
      if (['POST','PUT','PATCH','DELETE'].includes(method)) await this.refresh();
    } catch (err) { this.testError.set(message(err)); } finally { this.testBusy.set(false); }
  }
}
