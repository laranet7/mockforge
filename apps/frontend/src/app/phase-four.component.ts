import { Component, EventEmitter, Input, OnChanges, Output, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ApiService, message, Namespace, pretty } from './api.service';
import { I18nService } from './i18n.service';

interface InspectorPage { items: {id:string; at:string; method:string; path:string; status:number; durationMs:number; variant:string; queryKeys:string[]; requestHeaders:unknown;responseHeaders:unknown;requestBody?:unknown;responseBody?:unknown}[]; total:number; page:number; pageSize:number }
@Component({selector:'mf-inspector',standalone:true,imports:[FormsModule],template:`
<section class="panel"><div class="panel-head"><h2>{{t('Request inspector')}}</h2><button class="secondary" [disabled]="busy()" (click)="load()">{{t('Refresh')}}</button></div>
<div class="form-stack phase4-body"><p class="muted">{{t('Capture is optional. Use only synthetic data. History is lost on restart and limited to 200 requests per environment, 1000 globally, or 24 hours.')}}</p>
<div class="inline-actions"><label class="checkbox"><input type="checkbox" [(ngModel)]="enabled">{{t('Enable capture')}}</label><label class="checkbox"><input type="checkbox" [(ngModel)]="bodies" [disabled]="!enabled">{{t('Capture JSON previews')}}</label><button class="primary" [disabled]="busy()" (click)="save()">{{t('Save')}}</button></div>
<p class="muted small">{{t('Only selected headers and query names are stored; credential fields are redacted. Auth request and response bodies are always omitted.')}}</p>
<div class="table-tools"><label>{{t('Path')}}<input [(ngModel)]="query" maxlength="256" (keydown.enter)="page=1;load()"></label><label>{{t('Method')}}<select [(ngModel)]="method"><option value="">—</option>@for(m of methods;track m){<option>{{m}}</option>}</select></label><label>{{t('HTTP status')}}<input [(ngModel)]="status" maxlength="3" placeholder="200"></label><button class="secondary" [disabled]="busy()" (click)="page=1;load()">{{t('Apply')}}</button><button class="danger-ghost" [disabled]="busy()" (click)="clear()">{{t('Clear history')}}</button></div>
@if(error()){<div class="alert" role="alert">{{t(error())}}</div>}
@if(data();as d){<div class="table-scroll"><table><thead><tr><th>{{t('Time')}}</th><th>{{t('Method')}}</th><th>{{t('Path')}}</th><th>{{t('HTTP status')}}</th><th>{{t('Duration')}}</th><th>{{t('Variant')}}</th><th></th></tr></thead><tbody>
@for(row of d.items;track row.id){<tr><td>{{formatDate(row.at)}}</td><td><span class="method">{{row.method}}</span></td><td><code>{{row.path}}</code></td><td><span class="status-number" [class.error-status]="row.status>=400">{{row.status}}</span></td><td>{{row.durationMs}} ms</td><td>{{row.variant}}</td><td><button class="text-button" (click)="selected.set(selected()?.id===row.id?null:row)">{{t('Details')}}</button></td></tr>
@if(selected()?.id===row.id){<tr><td colspan="7"><pre class="record-preview phase4-preview">{{pretty(row)}}</pre></td></tr>}}
@empty{<tr><td colspan="7" class="empty-state">{{t('No captured requests')}}</td></tr>}</tbody></table></div><div class="pagination"><span>{{d.total}} · {{t('Page')}} {{d.page}}</span><div class="inline-actions"><button class="secondary" [disabled]="busy()||page<=1" (click)="page=page-1;load()">{{t('Previous')}}</button><button class="secondary" [disabled]="busy()||page*d.pageSize>=d.total" (click)="page=page+1;load()">{{t('Next')}}</button></div></div>}
</div></section>`})
export class InspectorComponent implements OnChanges {
  @Input({required:true}) path=''; readonly api=inject(ApiService);readonly i18n=inject(I18nService);t(key:string){return this.i18n.t(key);}
  enabled=false;bodies=false;page=1;query='';method='';status='';methods=['GET','POST','PUT','PATCH','DELETE','HEAD','OPTIONS'];
  readonly busy=signal(false);readonly error=signal('');readonly data=signal<InspectorPage|null>(null);readonly selected=signal<InspectorPage['items'][number]|null>(null);readonly pretty=pretty;
  private generation=0;
  formatDate(value:string){return new Date(value).toLocaleString(this.i18n.language()==='es'?'es-CL':'en-US');}
  ngOnChanges(){this.data.set(null);this.selected.set(null);this.page=1;this.query='';this.method='';this.status='';void this.load(true);}
  async load(settings=false){const g=++this.generation,path=this.path+'/inspector';this.busy.set(true);this.error.set('');this.selected.set(null);try{const params:Record<string,string>={page:String(this.page)};if(this.query)params['q']=this.query;if(this.status)params['status']=this.status;if(this.method)params['method']=this.method;const [d,s]=await Promise.all([this.api.get<InspectorPage>(path,params),settings?this.api.get<{enabled:boolean;bodies:boolean}>(path+'/settings'):Promise.resolve(null)]);if(g!==this.generation)return;this.data.set(d);if(s){this.enabled=s.enabled;this.bodies=s.bodies;}}catch(e){if(g===this.generation)this.error.set(message(e));}finally{if(g===this.generation)this.busy.set(false);}}
  async save(){const p=this.path;this.busy.set(true);try{await this.api.patch(p+'/inspector/settings',{enabled:this.enabled,bodies:this.enabled&&this.bodies});if(p===this.path)await this.load(true);}catch(e){if(p===this.path){this.error.set(message(e));this.busy.set(false);}}}
  async clear(){if(!window.confirm(this.t('Clear all captured requests in this environment?')))return;const p=this.path;this.busy.set(true);try{await this.api.delete(p+'/inspector');if(p===this.path){this.page=1;await this.load();}}catch(e){if(p===this.path){this.error.set(message(e));this.busy.set(false);}}}
}

interface MockUser {id:string;username:string;roles:string[];permissions:string[];blocked:boolean}
interface AuthConfig {enabled:boolean;ttlSeconds:number;policies:unknown[];users:MockUser[]}
@Component({selector:'mf-mock-auth',standalone:true,imports:[FormsModule],template:`
<section class="panel"><div class="panel-head"><h2>{{t('Mock authentication')}}</h2></div><div class="form-stack phase4-body">
<p class="muted">{{t('Simulate application login with synthetic users. This is separate from administrator login and runtime API keys. Never use real credentials.')}}</p>
@if(error()){<div class="alert" role="alert">{{t(error())}}</div>}
@if(config()){<form class="form-stack" (ngSubmit)="save()"><label class="checkbox"><input type="checkbox" name="enabled" [(ngModel)]="enabled">{{t('Enable mock authentication')}}</label>
<label>{{t('Access token lifetime (seconds)')}}<input type="number" name="ttl" min="5" max="3600" required [(ngModel)]="ttl"></label>
<label>{{t('Protected paths (JSON array)')}}<textarea name="policies" rows="5" class="code-input" spellcheck="false" [(ngModel)]="policies"></textarea></label>
<small class="muted">{{t('Longest matching path prefix wins. Any listed role and all permissions are required. Empty lists require only a valid token.')}}</small>
<code>{{policyExample}}</code><div><button class="primary" [disabled]="busy()">{{t('Save')}}</button></div></form>
<div class="panel-subhead"><h3>{{t('Synthetic users')}}</h3></div>
<form class="form-stack" (ngSubmit)="saveUser()"><div class="form-grid"><label>{{t('Username')}}<input name="user" [(ngModel)]="username" required [disabled]="!!editId"></label>
@if(!editId){<label>{{t('Password')}}<input type="password" name="password" autocomplete="new-password" minlength="8" maxlength="128" required [(ngModel)]="password"></label>}</div>
<div class="form-grid"><label>{{t('Roles (comma-separated)')}}<input name="roles" [(ngModel)]="roles" placeholder="reader"></label><label>{{t('Permissions (comma-separated)')}}<input name="permissions" [(ngModel)]="permissions" placeholder="products.read"></label></div>
<div class="inline-actions"><button class="primary" [disabled]="busy()">{{t(editId?'Save':'Create user')}}</button>@if(editId){<button type="button" class="secondary" (click)="resetUser()">{{t('Cancel')}}</button>}</div></form>
<div class="table-scroll"><table><thead><tr><th>{{t('Username')}}</th><th>{{t('Roles')}}</th><th>{{t('Permissions')}}</th><th>{{t('Status')}}</th><th>{{t('Actions')}}</th></tr></thead><tbody>
@for(u of config()?.users??[];track u.id){<tr><td>{{u.username}}</td><td>{{u.roles.join(', ')}}</td><td>{{u.permissions.join(', ')}}</td><td>{{t(u.blocked?'Blocked':'Enabled')}}</td><td><div class="inline-actions"><button class="text-button" [disabled]="busy()" (click)="edit(u)">{{t('Edit')}}</button><button class="secondary" [disabled]="busy()" (click)="block(u)">{{t(u.blocked?'Unblock':'Block')}}</button><button class="danger-ghost" [disabled]="busy()" (click)="remove(u)">{{t('Delete')}}</button></div></td></tr>}
@empty{<tr><td colspan="5" class="empty-state">{{t('No synthetic users')}}</td></tr>}</tbody></table></div>
<h3>{{t('Runtime routes')}}</h3><code>POST {{base}}/auth/login</code><code>POST {{base}}/auth/refresh</code><code>GET {{base}}/auth/me</code><code>POST {{base}}/auth/logout</code><p class="muted small">{{t('Use Authorization: Bearer ACCESS_TOKEN for protected routes, me and logout. Refresh uses the refreshToken JSON field.')}}</p>
}@else{<p>{{t('Loading…')}}</p>}</div></section>`})
export class MockAuthComponent implements OnChanges {
  @Input({required:true}) path='';@Input({required:true}) base='';readonly api=inject(ApiService);readonly i18n=inject(I18nService);t(k:string){return this.i18n.t(k);}
  readonly busy=signal(false);readonly error=signal('');readonly config=signal<AuthConfig|null>(null);enabled=false;ttl=900;policies='[]';username='';password='';roles='';permissions='';editId='';private blocked=false;private generation=0;
  readonly policyExample='[{"path":"/api/products","roles":["reader"],"permissions":["products.read"]}]';
  resetUser(){this.username='';this.password='';this.roles='';this.permissions='';this.editId='';this.blocked=false;}
  ngOnChanges(){this.config.set(null);this.resetUser();void this.load();}
  async load(){const g=++this.generation;this.busy.set(true);this.error.set('');try{const c=await this.api.get<AuthConfig>(this.path+'/mock-auth');if(g!==this.generation)return;this.config.set(c);this.enabled=c.enabled;this.ttl=c.ttlSeconds;this.policies=pretty(c.policies);}catch(e){if(g===this.generation)this.error.set(message(e));}finally{if(g===this.generation)this.busy.set(false);}}
  private async action(work:()=>Promise<unknown>,reset=false){if(this.busy())return;const p=this.path;this.busy.set(true);this.error.set('');try{await work();if(p===this.path){if(reset)this.resetUser();await this.load();}}catch(e){if(p===this.path){this.error.set(message(e));this.busy.set(false);}}}
  save(){return this.action(()=>this.api.patch(this.path+'/mock-auth',{enabled:this.enabled,ttlSeconds:this.ttl,policies:JSON.parse(this.policies)}));}
  private split(s:string){return s.split(',').map(x=>x.trim()).filter(Boolean);}
  saveUser(){const roles=this.split(this.roles),permissions=this.split(this.permissions);return this.action(()=>this.editId?this.api.patch(this.path+'/mock-auth/users/'+this.editId,{roles,permissions,blocked:this.blocked}):this.api.post(this.path+'/mock-auth/users',{username:this.username,password:this.password,roles,permissions}),true);}
  edit(u:MockUser){this.editId=u.id;this.username=u.username;this.password='';this.roles=u.roles.join(', ');this.permissions=u.permissions.join(', ');this.blocked=u.blocked;}
  block(u:MockUser){return this.action(()=>this.api.patch(this.path+'/mock-auth/users/'+u.id,{roles:u.roles,permissions:u.permissions,blocked:!u.blocked}));}
  remove(u:MockUser){if(window.confirm(this.t('Delete this synthetic user?')))return this.action(()=>this.api.delete(this.path+'/mock-auth/users/'+u.id),true);}
}

@Component({selector:'mf-project-tools',standalone:true,imports:[FormsModule],template:`
<section class="panel"><div class="panel-head"><h2>{{t('Import and export')}}</h2><button class="secondary" (click)="closed.emit()">{{t('Close')}}</button></div><div class="form-stack phase4-body">
@if(error()){<div class="alert" role="alert">{{t(error())}}</div>}
@if(project){<div class="form-stack"><h3>{{t('Export project')}} · {{project.name}}</h3><label class="checkbox"><input type="checkbox" [(ngModel)]="records">{{t('Include current collection records')}}</label><p class="muted small">{{t('Exports contain synthetic mock definitions and records, not managed credentials or inspector data. Review custom JSON before sharing.')}}</p><div><button class="secondary" [disabled]="busy()" (click)="export()">{{t('Download JSON')}}</button></div></div>}
<h3>{{t('Import as new project')}}</h3><form class="form-stack" (ngSubmit)="import()"><label>{{t('Import format')}}<select name="mode" [(ngModel)]="mode"><option value="bundle">MockForge JSON</option><option value="openapi">OpenAPI 3 JSON</option><option value="postman">Postman v2.1 JSON</option></select></label>
<div class="form-grid"><label>{{t('Name')}}<input name="name" [(ngModel)]="name" [required]="mode!=='bundle'" maxlength="100"></label><label>{{t('Slug')}}<input name="slug" [(ngModel)]="slug" required maxlength="64" pattern="[a-z0-9]+(-[a-z0-9]+)*"></label></div>
<label>{{t('JSON file')}}<input type="file" accept=".json,application/json" (change)="file($event)"></label><label>{{t('JSON data')}}<textarea name="source" [(ngModel)]="source" rows="8" spellcheck="false" class="code-input" required></textarea></label><p class="muted small">{{t('Maximum portable JSON: 240 KiB. Existing projects are never overwritten. OpenAPI supports literal paths and response examples; unsupported operations are reported.')}}</p>
<div><button class="primary" [disabled]="busy()">{{t('Import')}}</button></div></form>
@if(warnings().length){<div class="generation-help"><strong>{{t('Import warnings')}}</strong><ul>@for(w of warnings();track $index){<li>{{t(w)}}</li>}</ul></div>}
</div></section>`})
export class ProjectToolsComponent {
  @Input() project:Namespace|null=null;@Output() readonly closed=new EventEmitter<void>();@Output() readonly imported=new EventEmitter<string>();readonly api=inject(ApiService);readonly i18n=inject(I18nService);t(k:string){return this.i18n.t(k);}
  readonly busy=signal(false);readonly error=signal('');readonly warnings=signal<string[]>([]);records=false;mode='bundle';name='';slug='';source='';
  async file(event:Event){const file=(event.target as HTMLInputElement).files?.[0];if(!file)return;this.error.set('');if(file.size>240*1024){this.error.set('Portable JSON exceeds 240 KiB');return;}try{this.source=await file.text();}catch(e){this.error.set(message(e));}}
  async export(){if(!this.project)return;this.busy.set(true);this.error.set('');try{const data=await this.api.get<unknown>('/api/project-tools/'+this.project.id+'/export',{records:String(this.records)});const url=URL.createObjectURL(new Blob([JSON.stringify(data)],{type:'application/json'}));const a=document.createElement('a');a.href=url;a.download=this.project.slug+'.mockforge.json';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);}catch(e){this.error.set(message(e));}finally{this.busy.set(false);}}
  async import(){this.busy.set(true);this.error.set('');this.warnings.set([]);try{const parsed=JSON.parse(this.source),body={...(this.name?{name:this.name}:{}),slug:this.slug,[this.mode==='bundle'?'bundle':'document']:parsed};const result=await this.api.post<{project:Namespace;warnings:string[]}>('/api/project-tools/'+(this.mode==='bundle'?'import':this.mode),body);this.warnings.set(result.warnings);this.source='';this.imported.emit(result.project.id);}catch(e){this.error.set(message(e));}finally{this.busy.set(false);}}
}
