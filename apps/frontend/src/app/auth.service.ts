import { Injectable, inject, signal } from '@angular/core';
import { HttpClient, HttpErrorResponse, HttpInterceptorFn } from '@angular/common/http';
import { catchError, firstValueFrom, throwError } from 'rxjs';

interface AuthStatus { enabled: boolean; authenticated: boolean }
@Injectable({ providedIn: 'root' })
export class AuthService {
  private readonly http = inject(HttpClient);
  readonly status = signal<AuthStatus | null>(null);
  async check() {
    const value = await firstValueFrom(this.http.get<AuthStatus>('/api/auth/status'));
    this.status.set(value);
  }
  async login(username: string, password: string) {
    const value = await firstValueFrom(this.http.post<AuthStatus>('/api/auth/login', { username, password }));
    this.status.set(value);
  }
  async logout() {
    try { await firstValueFrom(this.http.post('/api/auth/logout', {})); }
    finally { this.expire(); }
  }
  expire() {
    if (this.status()?.enabled) this.status.set({ enabled: true, authenticated: false });
  }
}
export const sessionInterceptor: HttpInterceptorFn = (request, next) => {
  const auth = inject(AuthService);
  return next(request).pipe(catchError(error => {
    // Runtime 401 is an expected mock response, never an administrative logout.
    if (error instanceof HttpErrorResponse && error.status === 401 && request.url.startsWith('/api/') && !request.url.startsWith('/api/auth/')) auth.expire();
    return throwError(() => error);
  }));
};
