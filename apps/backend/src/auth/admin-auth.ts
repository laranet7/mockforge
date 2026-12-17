import { CanActivate, Controller, ExecutionContext, Get, HttpCode, HttpException, Injectable, Module, Post, Req, Res, SetMetadata, UnauthorizedException, Body } from '@nestjs/common';
import { APP_GUARD, Reflector } from '@nestjs/core';
import { ApiProperty, ApiTags } from '@nestjs/swagger';
import { IsString, Length } from 'class-validator';
import { createHash, randomBytes, timingSafeEqual } from 'node:crypto';
import type { Request, Response } from 'express';

const PUBLIC = Symbol('public');
export const PublicRoute = () => SetMetadata(PUBLIC, true);
const COOKIE = 'mockforge_admin';
const TTL = 8 * 60 * 60 * 1000;
const digest = (value: string) => createHash('sha256').update(value).digest();
const tokenKey = (token: string) => digest(token).toString('hex');
const cookieOptions = { httpOnly: true, sameSite: 'strict' as const, path: '/api' };

function sessionToken(req: Request): string | undefined {
  const values = (req.headers.cookie ?? '').split(';').map(part => part.trim()).filter(part => part.startsWith(COOKIE + '='));
  if (values.length !== 1) return undefined;
  const value = values[0]!.slice(COOKIE.length + 1);
  return /^[a-f0-9]{64}$/.test(value) ? value : undefined;
}

@Injectable()
export class AdminAuthService {
  private readonly password = process.env.MOCKFORGE_ADMIN_PASSWORD ?? '';
  private readonly username = process.env.MOCKFORGE_ADMIN_USERNAME || 'admin';
  private readonly sessions = new Map<string, number>();
  private failures = 0;
  private windowStart = 0;
  constructor() {
    if (this.password && (this.password.length < 12 || this.password.length > 256)) throw new Error('MOCKFORGE_ADMIN_PASSWORD must contain 12–256 characters');
    if (this.username.length > 100) throw new Error('MOCKFORGE_ADMIN_USERNAME must contain at most 100 characters');
  }
  get enabled() { return this.password.length > 0; }
  authenticated(req: Request) {
    if (!this.enabled) return true;
    const token = sessionToken(req);
    if (!token) return false;
    const key = tokenKey(token), expires = this.sessions.get(key);
    if (!expires || expires <= Date.now()) { this.sessions.delete(key); return false; }
    return true;
  }
  login(username: string, password: string): string {
    if (!this.enabled) throw new HttpException('Admin login is disabled', 409);
    const now = Date.now();
    if (now - this.windowStart >= 60000) { this.windowStart = now; this.failures = 0; }
    if (this.failures >= 8) throw new HttpException('Too many login attempts; try again later', 429);
    const userOk = timingSafeEqual(digest(username), digest(this.username));
    const passwordOk = timingSafeEqual(digest(password), digest(this.password));
    if (!userOk || !passwordOk) { this.failures++; throw new UnauthorizedException('Invalid credentials'); }
    this.failures = 0;
    for (const [key, expires] of this.sessions) if (expires <= now) this.sessions.delete(key);
    while (this.sessions.size >= 100) {
      const oldest = this.sessions.keys().next().value;
      if (oldest !== undefined) this.sessions.delete(oldest); else break;
    }
    const token = randomBytes(32).toString('hex');
    this.sessions.set(tokenKey(token), now + TTL);
    return token;
  }
  logout(req: Request) { const token = sessionToken(req); if (token) this.sessions.delete(tokenKey(token)); }
}

@Injectable()
export class AdminGuard implements CanActivate {
  constructor(private readonly auth: AdminAuthService, private readonly reflector: Reflector) {}
  canActivate(context: ExecutionContext): boolean {
    if (this.reflector.getAllAndOverride<boolean>(PUBLIC, [context.getHandler(), context.getClass()])) return true;
    const http = context.switchToHttp();
    http.getResponse<Response>().set('Cache-Control', 'no-store');
    if (!this.auth.authenticated(http.getRequest<Request>())) throw new UnauthorizedException('Administrator login required');
    return true;
  }
}
class LoginDto {
  @ApiProperty({ example: 'admin' }) @IsString() @Length(1, 100) username!: string;
  @ApiProperty({ format: 'password', writeOnly: true }) @IsString() @Length(1, 256) password!: string;
}
@ApiTags('Administrator')
@Controller('api/auth')
export class AdminAuthController {
  constructor(private readonly auth: AdminAuthService) {}
  @PublicRoute()
  @Get('status')
  status(@Req() req: Request, @Res({ passthrough: true }) res: Response) {
    res.set('Cache-Control', 'no-store');
    return { enabled: this.auth.enabled, authenticated: this.auth.authenticated(req) };
  }
  @PublicRoute()
  @Post('login') @HttpCode(200)
  login(@Body() dto: LoginDto, @Req() req: Request, @Res({ passthrough: true }) res: Response) {
    res.set('Cache-Control', 'no-store');
    const token = this.auth.login(dto.username, dto.password);
    this.auth.logout(req);
    res.cookie(COOKIE, token, { ...cookieOptions, maxAge: TTL });
    return { enabled: true, authenticated: true };
  }
  @Post('logout') @HttpCode(204)
  logout(@Req() req: Request, @Res({ passthrough: true }) res: Response) {
    this.auth.logout(req); res.clearCookie(COOKIE, cookieOptions);
  }
}
@Module({ controllers: [AdminAuthController], providers: [AdminAuthService, { provide: APP_GUARD, useClass: AdminGuard }] })
export class AdminAuthModule {}
