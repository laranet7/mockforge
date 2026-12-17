import { Component, EventEmitter, Input, OnChanges, Output, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ApiService, message, pretty } from './api.service';
import { I18nService } from './i18n.service';
interface Field { key:string; kind:string; min:number; max:number; choices:string }
const field=(key='',kind='name'):Field=>({key,kind,min:1,max:100,choices:'["Demo A","Demo B"]'});
@Component({selector:'mf-generator-builder',standalone:true,imports:[FormsModule],template:`
<details class="advanced-form generator-builder"><summary>{{t('Visual generator and schema')}}</summary>
<div class="form-stack advanced-content"><p class="muted small">{{t('Build synthetic fields, then apply the generated template to your response. The JSON Schema describes the same shape.') }}</p>
<label>{{t('Number of records (0 = single object)')}}<input type="number" min="0" max="100" [(ngModel)]="count" [ngModelOptions]="standalone"></label>
@for(f of fields;track $index;let i=$index){
<div class="generator-row"><label>{{t('Field name')}}<input maxlength="64" [(ngModel)]="f.key" [ngModelOptions]="standalone"></label><label>{{t('Generator type')}}<select [(ngModel)]="f.kind" [ngModelOptions]="standalone">@for(kind of kinds;track kind){<option [value]="kind">{{kind}}</option>}</select></label><button type="button" class="danger-ghost" [attr.aria-label]="t('Remove field')+' '+(i+1)" (click)="remove(i)">{{t('Remove')}}</button>
@if(f.kind==='integer'){<label>{{t('Minimum')}}<input type="number" [(ngModel)]="f.min" [ngModelOptions]="standalone"></label><label>{{t('Maximum')}}<input type="number" [(ngModel)]="f.max" [ngModelOptions]="standalone"></label>}
@if(f.kind==='choice'){<label class="generator-wide">{{t('Choices (JSON array)')}}<textarea class="code-input" rows="2" [(ngModel)]="f.choices" [ngModelOptions]="standalone"></textarea></label>}</div>}
<div class="inline-actions"><button type="button" class="secondary" [disabled]="fields.length>=30" (click)="add()">{{t('Add field')}}</button><button type="button" class="secondary" (click)="preview()">{{t('Preview schema')}}</button><button type="button" class="primary" (click)="apply()">{{t('Apply generator')}}</button></div>
@if(error()){<div class="alert" role="alert">{{t(error())}}</div>}
@if(schema()){<label>{{t('JSON Schema')}}<textarea class="code-input" readonly rows="10" [value]="schema()"></textarea></label><button type="button" class="secondary" (click)="copySchema()">{{t('Copy schema')}}</button>}
</div></details>`})
export class GeneratorBuilderComponent{
  @Output() readonly generated=new EventEmitter<string>();
  readonly i18n=inject(I18nService);t(k:string){return this.i18n.t(k);}readonly standalone={standalone:true};
  readonly kinds=['uuid','name','email','integer','boolean','timestamp','choice'];
  fields=[field('id','uuid'),field('name','name')];count=3;readonly schema=signal('');readonly error=signal('');
  add(){this.fields=[...this.fields,field()];this.schema.set('');}remove(i:number){this.fields=this.fields.filter((_,index)=>index!==i);this.schema.set('');}
  private build(){
    if(!Number.isInteger(this.count)||this.count<0||this.count>100||!this.fields.length)throw Error('Enter 1–30 fields and a valid record count.');
    const names=new Set<string>(),generators:Record<string,unknown>=Object.create(null),properties:Record<string,unknown>=Object.create(null);
    for(const f of this.fields){
      const key=f.key.trim();
      if(!/^[A-Za-z_][A-Za-z0-9_-]{0,63}$/.test(key)||['__proto__','prototype','constructor'].includes(key)||names.has(key))throw Error('Field names must be unique and URL-safe.');
      names.add(key);
      if(f.kind==='integer'){
        if(!Number.isInteger(f.min)||!Number.isInteger(f.max)||f.min<-1000000000||f.max>1000000000||f.min>f.max)throw Error('Invalid integer range.');
        generators[key]={$generate:'integer',min:f.min,max:f.max};properties[key]={type:'integer',minimum:f.min,maximum:f.max};
      }else if(f.kind==='choice'){
        const values=JSON.parse(f.choices);if(!Array.isArray(values)||!values.length||values.length>100)throw Error('Choices require 1–100 JSON values.');
        generators[key]={$generate:'choice',values};properties[key]={enum:values};
      }else{
        generators[key]={$generate:f.kind};properties[key]=f.kind==='boolean'?{type:'boolean'}:{type:'string',...(f.kind==='uuid'?{format:'uuid'}:f.kind==='email'?{format:'email'}:f.kind==='timestamp'?{format:'date-time'}:{})};
      }
    }
    const schema={type:'object',properties,required:[...names],additionalProperties:false};
    const template=this.count?{$generate:'repeat',count:this.count,template:generators}:generators;
    this.schema.set(pretty({$schema:'https://json-schema.org/draft/2020-12/schema',...(this.count?{type:'array',minItems:this.count,maxItems:this.count,items:schema}:schema)}));
    return pretty(template);
  }
  preview(){this.error.set('');try{this.build();}catch(e){this.schema.set('');this.error.set(message(e));}}
  apply(){this.error.set('');try{this.generated.emit(this.build());}catch(e){this.schema.set('');this.error.set(message(e));}}
  async copySchema(){try{await navigator.clipboard.writeText(this.schema());}catch(e){this.error.set(message(e));}}
}

interface ProxyConfig {enabled:boolean;origin:string;methods:string[];paths:string[];origins:string[];requireApiKey:boolean}
interface Hook {id:string;name:string;origin:string;path:string;payload:unknown;enabled:boolean}
@Component({selector:'mf-outbound-tools',standalone:true,imports:[FormsModule],template:`
<section class="panel"><div class="panel-head"><h2>{{t('Outbound API tools')}}</h2><button class="secondary" [disabled]="busy()" (click)="load()">{{t('Refresh')}}</button></div>
<div class="phase4-body form-stack">
<p class="muted">{{t('Only synthetic requests to explicitly allowlisted origins are permitted. Configure MOCKFORGE_OUTBOUND_ORIGINS on the backend and restart. No credentials or cookies are forwarded.')}}</p>
@if(error()){<div class="alert" role="alert">{{t(error())}}</div>}
@if(config();as c){
@if(!c.origins.length){<p class="warning-note">{{t('No outbound origins are configured. Network calls are disabled.')}}</p>}
<h3>{{t('Upstream fallback proxy')}}</h3>
<p class="muted small">{{t('Local endpoints and collections take precedence. Enable a runtime API key before enabling the fallback. Only configured methods and path prefixes are forwarded.')}}</p>
<form class="form-stack" (ngSubmit)="saveProxy()">
<label class="checkbox"><input type="checkbox" name="proxyEnabled" [(ngModel)]="enabled">{{t('Enable upstream fallback')}}</label>
<label>{{t('Allowed origin')}}<select name="origin" [(ngModel)]="origin"><option value="">—</option>@for(o of c.origins;track o){<option [value]="o">{{o}}</option>}@if(origin&&!c.origins.includes(origin)){<option [value]="origin">{{origin}} ({{t('Not allowlisted')}})</option>}</select></label>
<div class="form-grid"><label>{{t('Methods (comma-separated)')}}<input name="methods" [(ngModel)]="methods" placeholder="GET,POST"></label><label>{{t('Path prefixes (comma-separated)')}}<input name="paths" [(ngModel)]="paths" placeholder="/api/products,/api/orders"></label></div>
@if(!c.requireApiKey){<p class="warning-note">{{t('Runtime API key is not required yet. Configure it under Runtime access.') }}</p>}
<div><button class="primary" [disabled]="busy()">{{t('Save')}}</button></div>
</form>
<div class="panel-subhead"><h3>{{t('Simulated webhooks')}}</h3></div>
<p class="muted small">{{t('Create a synthetic JSON event and explicitly send it. Delivery shows status and latency; no automatic retry or response body is stored.') }}</p>
<form class="form-stack" (ngSubmit)="saveHook()">
<div class="form-grid"><label>{{t('Name')}}<input name="hookName" required maxlength="100" [(ngModel)]="hookName"></label><label>{{t('Webhook origin')}}<select name="hookOrigin" required [(ngModel)]="hookOrigin"><option value="">—</option>@for(o of c.origins;track o){<option [value]="o">{{o}}</option>}</select></label></div>
<label>{{t('Destination path')}}<input name="hookPath" required [(ngModel)]="hookPath" placeholder="/events"></label>
<label>{{t('Event JSON')}}<textarea rows="4" name="hookPayload" required class="code-input" [(ngModel)]="hookPayload"></textarea></label>
<label class="checkbox"><input type="checkbox" name="hookEnabled" [(ngModel)]="hookEnabled">{{t('Enabled')}}</label>
<div class="inline-actions"><button class="primary" [disabled]="busy()||!c.origins.length">{{t(editId?'Save':'New webhook')}}</button>@if(editId){<button type="button" class="secondary" (click)="resetHook()">{{t('Cancel')}}</button>}</div></form>
<div class="table-scroll"><table><thead><tr><th>{{t('Name')}}</th><th>{{t('Destination path')}}</th><th>{{t('Status')}}</th><th>{{t('Actions')}}</th></tr></thead><tbody>
@for(hook of hooks();track hook.id){<tr><td>{{hook.name}}</td><td><code>{{hook.origin}}{{hook.path}}</code></td><td>{{t(hook.enabled?'Enabled':'Disabled')}}</td><td><div class="inline-actions"><button class="secondary" [disabled]="busy()||!hook.enabled||!c.origins.includes(hook.origin)" (click)="send(hook)">{{t('Send event')}}</button><button class="text-button" (click)="edit(hook)" [disabled]="busy()">{{t('Edit')}}</button><button class="danger-ghost" (click)="remove(hook)" [disabled]="busy()">{{t('Delete')}}</button></div></td></tr>}
@empty{<tr><td colspan="4" class="empty-state">{{t('No simulated webhooks')}}</td></tr>}</tbody></table></div>
@if(delivery();as d){<div class="generation-help" role="status"><strong>{{t('Delivery result')}} · {{d.name}}</strong><p>HTTP {{d.status}} · {{d.durationMs}} ms · {{t(d.ok?'Delivered':'Rejected by destination')}}</p></div>}
}@else{<p>{{t('Loading…')}}</p>}
</div></section>`})
export class OutboundToolsComponent implements OnChanges{
  @Input({required:true}) path='';readonly api=inject(ApiService);readonly i18n=inject(I18nService);t(k:string){return this.i18n.t(k);}
  readonly busy=signal(false);readonly error=signal('');readonly config=signal<ProxyConfig|null>(null);readonly hooks=signal<Hook[]>([]);readonly delivery=signal<{name:string;status:number;durationMs:number;ok:boolean}|null>(null);
  enabled=false;origin='';methods='GET';paths='';hookName='';hookOrigin='';hookPath='/events';hookPayload='{"event":"demo.created","id":1}';hookEnabled=true;editId='';private generation=0;
  private reset(){this.config.set(null);this.hooks.set([]);this.delivery.set(null);this.resetHook();}
  resetHook(){this.editId='';this.hookName='';this.hookOrigin=this.config()?.origins[0]??'';this.hookPath='/events';this.hookPayload='{"event":"demo.created","id":1}';this.hookEnabled=true;}
  ngOnChanges(){this.reset();void this.load();}
  async load(){const g=++this.generation,p=this.path+'/outbound';this.busy.set(true);this.error.set('');try{
    const [c,h]=await Promise.all([this.api.get<ProxyConfig>(p+'/proxy'),this.api.get<Hook[]>(p+'/webhooks')]);if(g!==this.generation)return;
    this.config.set(c);this.hooks.set(h);this.enabled=c.enabled;this.origin=c.origin;this.methods=c.methods.join(',');this.paths=c.paths.join(',');if(!this.hookOrigin)this.hookOrigin=c.origins[0]??'';
  }catch(e){if(g===this.generation)this.error.set(message(e));}finally{if(g===this.generation)this.busy.set(false);}}
  private list(s:string){return s.split(',').map(x=>x.trim()).filter(Boolean);}
  private async action(work:()=>Promise<unknown>,reset=false){if(this.busy())return;const p=this.path;this.busy.set(true);this.error.set('');try{await work();if(p===this.path){if(reset)this.resetHook();await this.load();}}catch(e){if(p===this.path){this.error.set(message(e));this.busy.set(false);}}}
  saveProxy(){return this.action(()=>this.api.patch(this.path+'/outbound/proxy',{enabled:this.enabled,origin:this.origin,methods:this.list(this.methods),paths:this.list(this.paths)}));}
  saveHook(){return this.action(()=>{const body={name:this.hookName,origin:this.hookOrigin,path:this.hookPath,payload:JSON.parse(this.hookPayload),enabled:this.hookEnabled};const p=this.path+'/outbound/webhooks';return this.editId?this.api.patch(p+'/'+this.editId,body):this.api.post(p,body);},true);}
  edit(h:Hook){this.editId=h.id;this.hookName=h.name;this.hookOrigin=h.origin;this.hookPath=h.path;this.hookPayload=pretty(h.payload);this.hookEnabled=h.enabled;}
  remove(h:Hook){if(window.confirm(this.t('Delete this webhook?')))return this.action(()=>this.api.delete(this.path+'/outbound/webhooks/'+h.id),true);}
  async send(h:Hook){if(this.busy()||!window.confirm(this.t('Send the synthetic event to this destination?')+' '+h.origin+h.path))return;const p=this.path;this.busy.set(true);this.error.set('');this.delivery.set(null);try{const result=await this.api.post<{status:number;durationMs:number;ok:boolean}>(p+'/outbound/webhooks/'+h.id+'/send',{});if(p===this.path)this.delivery.set({...result,name:h.name});}catch(e){if(p===this.path)this.error.set(message(e));}finally{if(p===this.path)this.busy.set(false);}}
}
