import { Component, Input, OnChanges, inject, signal, computed } from '@angular/core';
import { ApiService, message } from './api.service';
import { I18nService } from './i18n.service';

interface Count { label:string; count:number }
interface Traffic { at:string; total:number; success:number; failed:number }
interface Summary {
  enabled:boolean; range:string; from:string; to:string; bucketMinutes:number;
  total:number; success:number; failed:number; averageDurationMs:number; traffic:Traffic[];
  methods:Count[]; statuses:Count[]; topRoutes:Count[]; otherRoutes:number;
}

@Component({
  selector:'mf-traffic-dashboard',standalone:true,
  template:`
    <section class="panel">
      <div class="panel-head dashboard-head">
        <div><h2>{{t('Traffic dashboard')}}</h2><p class="muted small">{{t('Completed runtime requests in this environment')}}</p></div>
        <div class="inline-actions dashboard-actions">
          <label><span class="sr-only">{{t('Time range')}}</span><select [value]="range()" (change)="changeRange($any($event.target).value)" [disabled]="busy()">
              <option value="1h">{{t('Last hour')}}</option><option value="6h">{{t('Last 6 hours')}}</option><option value="24h">{{t('Last 24 hours')}}</option>
            </select></label>
          <button class="secondary" [disabled]="busy()" (click)="load()">{{t('Refresh')}}</button>
        </div>
      </div>
      <div class="phase4-body dashboard-body">
        @if(error()){<div class="alert" role="alert">{{t(error())}}</div>}
        @if(data();as d){
          <div class="dashboard-settings">
            <label class="checkbox"><input type="checkbox" [checked]="d.enabled" [disabled]="busy()" (change)="setEnabled($any($event.target).checked)">{{t('Enable traffic metrics')}}</label>
            <button class="secondary" [disabled]="busy() || !d.enabled" (click)="clear()">{{t('Clear metrics')}}</button>
          </div>
          <p class="muted small">{{t('Metrics are opt-in and memory-only: up to 24 hours in 20 recently active environments. Restart, clearing or disabling removes them. No request bodies, headers or concrete paths are collected.')}}</p>
          @if(!d.enabled){<div class="empty-state"><strong>{{t('Traffic metrics are disabled')}}</strong><p>{{t('Enable metrics and send requests to your mocks to see activity here.')}}</p></div>}
          @else{
            <div class="metric-grid">
              <div class="metric-card"><span>{{t('Total requests')}}</span><strong data-testid="metric-total">{{d.total}}</strong></div>
              <div class="metric-card"><span>{{t('Successful requests')}}</span><strong class="metric-good">{{d.success}}</strong><small>{{percentage(d.success,d.total)}}% · HTTP 2xx/3xx</small></div>
              <div class="metric-card"><span>{{t('Failed requests')}}</span><strong class="metric-bad">{{d.failed}}</strong><small>{{percentage(d.failed,d.total)}}% · HTTP 4xx/5xx</small></div>
              <div class="metric-card"><span>{{t('Average duration')}}</span><strong>{{d.total?d.averageDurationMs:'—'}} <small>ms</small></strong></div>
            </div>
            <section class="metric-panel">
              <div class="metric-panel-head"><h3>{{t('Request traffic')}}</h3><div class="metric-legend"><span><i class="legend-good"></i>{{t('Successful')}}</span><span><i class="legend-bad"></i>{{t('Failed')}}</span></div></div>
              @if(d.total){
                <div class="metric-chart" role="img" [attr.aria-label]="t('Request traffic') + ': ' + d.total">
                  @for(point of d.traffic;track point.at){<div class="metric-slot" [title]="time(point.at) + ' · ' + point.total + ' · ' + t('Failed') + ': ' + point.failed">
                    <div class="metric-bar" [style.height.%]="point.total/peak()*100">
                      <div class="metric-bar-bad" [style.flex-grow]="point.failed"></div><div class="metric-bar-good" [style.flex-grow]="point.success"></div>
                    </div>
                  </div>}
                </div>
                <div class="metric-axis"><span>{{time(d.from)}}</span><span>{{d.bucketMinutes}} min</span><span>{{time(d.to)}}</span></div>
                <details><summary>{{t('Traffic data')}}</summary><div class="table-scroll"><table><thead><tr><th>{{t('Time')}}</th><th>{{t('Total requests')}}</th><th>{{t('Successful')}}</th><th>{{t('Failed')}}</th></tr></thead><tbody>@for(point of d.traffic;track point.at){<tr><td>{{time(point.at)}}</td><td>{{point.total}}</td><td>{{point.success}}</td><td>{{point.failed}}</td></tr>}</tbody></table></div></details>
              }@else{<div class="empty-state">{{t('No requests in this time range')}}</div>}
            </section>
            <div class="metric-split">
              <section class="metric-panel"><h3>{{t('HTTP methods')}}</h3>@for(row of d.methods;track row.label){<div class="metric-breakdown"><span>{{row.label}}</span><div class="metric-track"><div [style.width.%]="percentage(row.count,d.total)"></div></div><strong>{{row.count}}</strong></div>}@empty{<p class="muted small">{{t('No requests in this time range')}}</p>}</section>
              <section class="metric-panel"><h3>{{t('HTTP statuses')}}</h3>@for(row of d.statuses;track row.label){<div class="metric-breakdown"><span>{{row.label}}</span><div class="metric-track"><div [class.bad]="row.label >= '400'" [style.width.%]="percentage(row.count,d.total)"></div></div><strong>{{row.count}}</strong></div>}@empty{<p class="muted small">{{t('No requests in this time range')}}</p>}</section>
            </div>
            <section class="metric-panel"><h3>{{t('Most used routes')}}</h3><p class="muted small">{{t('Grouped by configured route, not by individual IDs. Up to 25 routes per five-minute bucket; overflow is grouped.')}}</p>
              @if(d.topRoutes.length){<div class="table-scroll"><table><thead><tr><th>{{t('Route')}}</th><th>{{t('Total requests')}}</th></tr></thead><tbody>@for(row of d.topRoutes;track row.label){<tr><td><code>{{t(row.label)}}</code></td><td>{{row.count}}</td></tr>}@if(d.otherRoutes){<tr><td>{{t('Other configured routes')}}</td><td>{{d.otherRoutes}}</td></tr>}</tbody></table></div>}@else{<p class="muted small">{{t('No requests in this time range')}}</p>}
            </section>
          }
        }@else if(busy()){<div class="empty-state">{{t('Loading…')}}</div>}
        @else{<button class="secondary" (click)="load()">{{t('Retry')}}</button>}
      </div>
    </section>
  `,styles:[`
    .dashboard-head,.dashboard-actions,.dashboard-settings,.metric-panel-head,.metric-legend,.metric-axis{display:flex;align-items:center;justify-content:space-between;gap:12px;flex-wrap:wrap}
    .dashboard-body{display:grid;gap:18px}
    .dashboard-settings p{margin:0}
    .metric-grid{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:12px}
    .metric-card,.metric-panel{border:1px solid var(--border);border-radius:8px;background:white;padding:16px;min-width:0}
    .metric-card{display:flex;flex-direction:column;gap:8px}
    .metric-card span,.metric-card small{font-size:12px;color:var(--muted)}
    .metric-card strong{font-size:27px;line-height:1.15;font-variant-numeric:tabular-nums}
    .metric-card strong small{font-size:14px}
    .metric-good{color:#147a69}.metric-bad{color:#b44343}
    .metric-panel h3{margin:0 0 8px;font-size:15px}
    .metric-legend{font-size:12px;color:var(--muted);justify-content:flex-end}
    .metric-legend span{display:flex;align-items:center;gap:5px}.metric-legend i{width:10px;height:10px;border-radius:2px}
    .legend-good,.metric-bar-good,.metric-track>div{background:#229681}.legend-bad,.metric-bar-bad,.metric-track>div.bad{background:#cd6767}
    .metric-chart{height:160px;display:flex;align-items:stretch;gap:4px;border-bottom:1px solid var(--border);margin:12px 0 6px;background:repeating-linear-gradient(to top,transparent 0,transparent calc(25% - 1px),#e9eeee calc(25% - 1px),#e9eeee 25%)}
    .metric-slot{flex:1;display:flex;align-items:flex-end;justify-content:center;min-width:0}
    .metric-bar{width:min(100%,26px);display:flex;flex-direction:column;overflow:hidden;border-radius:3px 3px 0 0}.metric-bar>div{flex-basis:0;min-height:0}
    .metric-axis,details{font-size:12px;color:var(--muted)}details{margin-top:14px}summary{cursor:pointer}
    .metric-split{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:12px}
    .metric-breakdown{display:grid;grid-template-columns:65px 1fr 45px;gap:10px;align-items:center;margin-top:12px;font-size:13px}
    .metric-breakdown strong{text-align:right}.metric-track{height:8px;background:#e8efee;border-radius:4px;overflow:hidden}.metric-track>div{height:100%}
    @media(max-width:1050px){.metric-grid{grid-template-columns:repeat(2,minmax(0,1fr))}}
    @media(max-width:620px){.metric-split{grid-template-columns:1fr}.metric-grid{gap:8px}.metric-card,.metric-panel{padding:12px}.metric-card strong{font-size:23px}}
  `]
})
export class TrafficDashboardComponent implements OnChanges {
  @Input({required:true}) path='';
  private readonly api=inject(ApiService);
  private readonly i18n=inject(I18nService);
  readonly data=signal<Summary|null>(null);
  readonly error=signal('');
  readonly range=signal('1h');
  readonly busy=signal(false);
  readonly peak=computed(()=>Math.max(1,...(this.data()?.traffic.map(p=>p.total)??[])));
  private generation=0;
  t(label:string){return this.i18n.t(label);}
  percentage(count:number,total:number){return total?Math.round(count/total*100):0;}
  time(value:string){return new Date(value).toLocaleString(this.i18n.language()==='es'?'es-CL':'en-US',{month:'short',day:'numeric',hour:'2-digit',minute:'2-digit'});}
  ngOnChanges(){this.data.set(null);void this.load();}
  changeRange(range:string){this.range.set(range);void this.load();}
  async load(){await this.update(async path=>this.api.get<Summary>(path,{range:this.range()}));}
  async setEnabled(enabled:boolean){await this.update(async path=>{await this.api.patch(path+'/settings',{enabled});return this.api.get<Summary>(path,{range:this.range()});});}
  async clear(){if(!window.confirm(this.t('Clear traffic metrics in this environment?')))return;await this.update(async path=>{await this.api.delete(path);return this.api.get<Summary>(path,{range:this.range()});});}
  private async update(work:(path:string)=>Promise<Summary>){
    const generation=++this.generation;this.busy.set(true);this.error.set('');
    try{const result=await work(this.path+'/metrics');if(generation===this.generation)this.data.set(result);}
    catch(error){if(generation===this.generation)this.error.set(message(error));}
    finally{if(generation===this.generation)this.busy.set(false);}
  }
}
