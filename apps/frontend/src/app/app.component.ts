import { Component, inject, signal, OnInit } from '@angular/core';
import { RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { AuthService } from './auth.service';
import { message } from './api.service';
import { ApiService } from './api.service';
import { I18nService } from './i18n.service';

@Component({
  selector: 'mf-root', standalone: true, imports: [RouterLink, RouterLinkActive, RouterOutlet, ReactiveFormsModule],
  template: `<div class="app-shell">
    <aside class="sidebar">
      <a class="brand" routerLink="/projects"><span class="brand-mark"><span></span><span></span><span></span></span><span>mock<span class="brand-accent">forge</span><small>DEV TOOLKIT</small></span></a>
      <p class="nav-label">{{ i18n.t('Management') }}</p>
      @if (auth.status()?.authenticated) { <nav><a class="nav-item" routerLink="/projects" routerLinkActive="active"><span class="nav-symbol" aria-hidden="true">▦</span>{{ i18n.t('Projects') }}</a>
      <a class="nav-item" routerLink="/guide" routerLinkActive="active"><span class="nav-symbol" aria-hidden="true">▤</span>{{ i18n.t('Documentation') }}</a>
      <a class="nav-item" href="/docs" target="_blank" rel="noopener noreferrer"><span class="nav-symbol" aria-hidden="true">↗</span>{{ i18n.t('API documentation') }}</a></nav> }
      <div class="sidebar-foot"><div class="local-mark"><span class="connection-dot"></span>{{ i18n.t('Local workspace') }}</div><span>{{ i18n.t(auth.status()?.enabled ? 'Admin login · localhost only' : 'No login · localhost only') }}</span><small>v1.0.0-rc.1</small></div>
    </aside>
    <div class="main-shell"><header class="topbar"><div class="topbar-title"><span class="muted">{{ i18n.t('Workspace') }}</span><span class="breadcrumb-sep">/</span><strong>MockForge</strong></div>
      <div class="topbar-actions"><button class="connection" type="button" (click)="check()" [attr.aria-label]="i18n.t('Retry')"><span class="connection-dot" [class.offline]="health() === 'Disconnected'"></span>{{ i18n.t(health()) }}</button>
      @if (auth.status()?.enabled && auth.status()?.authenticated) { <button class="secondary logout-button" (click)="logout()">{{ i18n.t('Sign out') }}</button> }<label class="language"><span class="sr-only">{{ i18n.t('Language') }}</span><select [value]="i18n.language()" (change)="i18n.set($any($event.target).value)"><option value="en">EN</option><option value="es">ES</option></select></label></div></header>
      <main class="content">
        @if (auth.status()?.authenticated) { <router-outlet></router-outlet> }
        @else if (auth.status()?.enabled) {
          <section class="panel login-panel">
            <div class="login-header"><h1>{{ i18n.t('Administrator sign in') }}</h1><p class="muted">{{ i18n.t('Sign in to manage your local mock APIs.') }}</p></div>
            <form class="form-stack" [formGroup]="loginForm" (ngSubmit)="login()">
              <label>{{ i18n.t('Username') }}<input autocomplete="username" formControlName="username" required></label>
              <label>{{ i18n.t('Password') }}<input type="password" autocomplete="current-password" formControlName="password" required></label>
              @if (authError()) { <div role="alert" class="alert">{{ i18n.t(authError()) }}</div> }
              <button class="primary" [disabled]="loginForm.invalid || authBusy()" type="submit">{{ i18n.t(authBusy() ? 'Signing in…' : 'Sign in') }}</button>
            </form>
          </section>
        } @else { <div class="panel empty-state">@if (authError()) { <p role="alert">{{ i18n.t(authError()) }}</p><button class="secondary" (click)="checkAuth()">{{ i18n.t('Retry') }}</button> } @else { {{ i18n.t('Loading…') }} }</div> }
      </main>
    </div>
  </div>`
})
export class AppComponent implements OnInit {
  readonly i18n = inject(I18nService);
  private readonly api = inject(ApiService);
  readonly auth = inject(AuthService);
  private readonly fb = inject(FormBuilder).nonNullable;
  readonly loginForm = this.fb.group({ username: ['admin', Validators.required], password: ['', Validators.required] });
  readonly authError = signal('');
  readonly authBusy = signal(false);
  async checkAuth() { this.authError.set(''); try { await this.auth.check(); } catch (err) { this.authError.set(message(err)); } }
  async login() {
    if (this.loginForm.invalid || this.authBusy()) return;
    this.authError.set(''); this.authBusy.set(true);
    try { const { username, password } = this.loginForm.getRawValue(); await this.auth.login(username, password); }
    catch (err) { this.authError.set(message(err)); }
    finally { this.loginForm.controls.password.reset(''); this.authBusy.set(false); }
  }
  async logout() { try { await this.auth.logout(); } catch (err) { this.authError.set(message(err)); } }
  readonly health = signal('Checking connection');
  ngOnInit() { this.i18n.set(this.i18n.language()); void this.check(); void this.checkAuth(); }
  async check() {
    this.health.set('Checking connection');
    try { await this.api.get('/health'); this.health.set('Connected'); } catch { this.health.set('Disconnected'); }
  }
}
