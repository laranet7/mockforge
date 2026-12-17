import { Component, inject, signal, OnInit } from '@angular/core';
import { RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { ApiService } from './api.service';
import { I18nService } from './i18n.service';

@Component({
  selector: 'mf-root', standalone: true, imports: [RouterLink, RouterLinkActive, RouterOutlet],
  template: `<div class="app-shell">
    <aside class="sidebar">
      <a class="brand" routerLink="/projects"><span class="brand-mark"><span></span><span></span><span></span></span><span>mock<span class="brand-accent">forge</span><small>DEV TOOLKIT</small></span></a>
      <p class="nav-label">{{ i18n.t('Management') }}</p>
      <nav><a class="nav-item" routerLink="/projects" routerLinkActive="active"><span class="nav-symbol">▦</span>{{ i18n.t('Projects') }}</a>
      <a class="nav-item" href="http://127.0.0.1:3000/docs" target="_blank" rel="noopener noreferrer"><span class="nav-symbol">↗</span>{{ i18n.t('API documentation') }}</a></nav>
      <div class="sidebar-foot"><div class="local-mark"><span class="connection-dot"></span>{{ i18n.t('Local workspace') }}</div><span>{{ i18n.t('No login · localhost only') }}</span><small>v0.2.0</small></div>
    </aside>
    <div class="main-shell"><header class="topbar"><div class="topbar-title"><span class="muted">{{ i18n.t('Workspace') }}</span><span class="breadcrumb-sep">/</span><strong>MockForge</strong></div>
      <div class="topbar-actions"><button class="connection" type="button" (click)="check()" [attr.aria-label]="i18n.t('Retry')"><span class="connection-dot" [class.offline]="health() === 'Disconnected'"></span>{{ i18n.t(health()) }}</button>
      <label class="language"><span class="sr-only">{{ i18n.t('Language') }}</span><select [value]="i18n.language()" (change)="i18n.set($any($event.target).value)"><option value="en">EN</option><option value="es">ES</option></select></label></div></header>
      <main class="content"><router-outlet></router-outlet></main>
    </div>
  </div>`
})
export class AppComponent implements OnInit {
  readonly i18n = inject(I18nService);
  private readonly api = inject(ApiService);
  readonly health = signal('Checking connection');
  ngOnInit() { this.i18n.set(this.i18n.language()); void this.check(); }
  async check() {
    this.health.set('Checking connection');
    try { await this.api.get('/health'); this.health.set('Connected'); } catch { this.health.set('Disconnected'); }
  }
}
