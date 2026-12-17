import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { ApiService, Namespace, management, message } from './api.service';
import { I18nService } from './i18n.service';
import { ModalComponent } from './modal.component';

import { ProjectToolsComponent } from './phase-four.component';

@Component({ selector: 'mf-projects', standalone: true, imports: [ReactiveFormsModule, RouterLink, ModalComponent, ProjectToolsComponent], templateUrl: './projects.component.html' })
export class ProjectsComponent implements OnInit {
  readonly i18n = inject(I18nService);
  private readonly api = inject(ApiService);
  private readonly fb = inject(FormBuilder).nonNullable;
  readonly toolsOpen = signal(false);
  readonly projects = signal<Namespace[]>([]);
  readonly environments = signal<Namespace[]>([]);
  readonly selected = signal<Namespace | null>(null);
  readonly search = signal('');
  readonly loading = signal(true);
  readonly loadingEnvironments = signal(false);
  readonly error = signal('');
  readonly busy = signal(false);
  readonly modalError = signal('');
  readonly modal = signal<{ kind: 'project' | 'environment'; resource?: Namespace } | null>(null);
  readonly confirmation = signal<{ kind: 'project' | 'environment'; resource: Namespace } | null>(null);
  readonly form = this.fb.group({ name: ['', [Validators.required, Validators.maxLength(100)]], slug: ['', [Validators.required, Validators.pattern(/^[a-z0-9]+(?:-[a-z0-9]+)*$/), Validators.maxLength(64)]] });
  readonly filtered = computed(() => this.projects().filter(p => (p.name + ' ' + p.slug).toLowerCase().includes(this.search().toLowerCase())));
  private envToken = 0;
  ngOnInit() { void this.load(); }
  async load(preferred?: string) {
    this.loading.set(true); this.error.set('');
    try {
      const projects = await this.api.get<Namespace[]>('/api/projects'); this.projects.set(projects);
      const p = projects.find(item => item.id === (preferred ?? this.selected()?.id)) ?? projects[0] ?? null;
      await this.select(p);
    } catch (err) { this.error.set(message(err)); } finally { this.loading.set(false); }
  }
  async select(project: Namespace | null) {
    const token = ++this.envToken;
    this.selected.set(project); this.environments.set([]); this.error.set('');
    if (!project) return;
    this.loadingEnvironments.set(true);
    try { const result = await this.api.get<Namespace[]>(management(project.id)); if (token === this.envToken) this.environments.set(result); }
    catch (err) { if (token === this.envToken) this.error.set(message(err)); }
    finally { if (token === this.envToken) this.loadingEnvironments.set(false); }
  }
  open(kind: 'project' | 'environment', resource?: Namespace) {
    this.modalError.set(''); this.form.reset({ name: resource?.name ?? '', slug: resource?.slug ?? '' }); this.modal.set({ kind, resource });
  }
  suggest() {
    if (!this.modal()?.resource && !this.form.controls.slug.dirty) this.form.controls.slug.setValue(this.form.controls.name.value.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 64));
  }
  async save() {
    const form = this.modal(); if (!form || this.form.invalid || this.busy()) { this.form.markAllAsTouched(); return; }
    this.busy.set(true); this.modalError.set('');
    try {
      const base = form.kind === 'project' ? '/api/projects' : management(this.selected()!.id);
      const resource = form.resource ? await this.api.patch<Namespace>(base + '/' + form.resource.id, this.form.getRawValue()) : await this.api.post<Namespace>(base, this.form.getRawValue());
      this.modal.set(null); await this.load(form.kind === 'project' ? resource.id : this.selected()?.id);
    } catch (err) { this.modalError.set(message(err)); } finally { this.busy.set(false); }
  }
  ask(kind: 'project' | 'environment', resource: Namespace) { this.modalError.set(''); this.confirmation.set({ kind, resource }); }
  async remove() {
    const item = this.confirmation(); if (!item || this.busy()) return;
    this.busy.set(true); this.modalError.set('');
    try {
      await this.api.delete((item.kind === 'project' ? '/api/projects' : management(this.selected()!.id)) + '/' + item.resource.id);
      this.confirmation.set(null); await this.load();
    } catch (err) { this.modalError.set(message(err)); } finally { this.busy.set(false); }
  }
}
