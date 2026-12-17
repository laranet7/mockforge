import { Component, ElementRef, Injectable, afterRenderEffect, computed, inject, signal, viewChild } from '@angular/core';
import { ActivatedRoute, RouterLink, RouterLinkActive } from '@angular/router';
import { toSignal } from '@angular/core/rxjs-interop';
import { ApiService, type Namespace, message } from './api.service';
import { I18nService } from './i18n.service';
import { chapters, type Localized } from './guide-content';

interface Demo { project: Namespace; environment: Namespace }
const normalize = (value: string) => value.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase();

@Injectable({ providedIn: 'root' })
class GuideDemoState {
  readonly demo = signal<Demo | null>(null);
  readonly busy = signal(false);
  readonly error = signal('');
  private readonly api = inject(ApiService);
  async create() {
    if (this.busy()) return;
    this.busy.set(true);
    this.error.set('');
    try {
      this.demo.set(await this.api.post<Demo>('/api/demo-projects', {}));
    } catch (err) {
      this.error.set(message(err));
    } finally {
      this.busy.set(false);
    }
  }
}

@Component({
  selector: 'mf-guide', standalone: true, imports: [RouterLink, RouterLinkActive],
  templateUrl: './guide.component.html', styleUrl: './guide.component.css',
})
export class GuideComponent {
  readonly i18n = inject(I18nService);
  readonly demoState = inject(GuideDemoState);
  private readonly params = toSignal(inject(ActivatedRoute).paramMap);
  readonly search = signal('');
  readonly copied = signal<number | null>(null);
  readonly copyFailed = signal<number | null>(null);
  readonly chapter = computed(() => chapters.find(c => c.id === this.params()?.get('chapter')) ?? chapters[0]!);
  readonly filtered = computed(() => {
    const lang = this.i18n.language();
    const query = normalize(this.search().trim()).split(/\s+/).filter(Boolean);
    return chapters.filter(chapter => query.every(word => normalize([chapter.title[lang], chapter.summary[lang],
      ...chapter.blocks.flatMap(block => block.kind === 'steps' ? block.items.map(item => item[lang]) :
        block.kind === 'code' ? [block.label[lang], block.code] : [block.text[lang]])
    ].join(' ')).includes(word)));
  });
  readonly base = computed(() => {
    const demo = this.demoState.demo();
    return 'http://127.0.0.1:3000/mock/' + (demo ? demo.project.slug + '/' + demo.environment.slug : 'demo-store/dev');
  });
  private readonly reader = viewChild<ElementRef<HTMLElement>>('reader');
  readonly previous = computed(() => chapters[chapters.indexOf(this.chapter()) - 1]);
  readonly next = computed(() => chapters[chapters.indexOf(this.chapter()) + 1]);
  tr(value: Localized) { return value[this.i18n.language()]; }
  label(en: string, es: string) { return this.i18n.language() === 'es' ? es : en; }
  snippet(value: string) { return value.replaceAll('__MOCK_QA_BASE__', this.base().replace(/\/dev$/, '/qa')).replaceAll('__MOCK_BASE__', this.base()); }
  constructor() {
    // Route changes (including history) reset the reader, not the page or the chapter list.
    // Angular may reuse this component when navigating between chapters.
    afterRenderEffect({
      write: () => {
        this.chapter();
        const reader = this.reader()?.nativeElement;
        if (reader) reader.scrollTop = 0;
        this.copied.set(null);
        this.copyFailed.set(null);
      },
    });
  }
  async copy(value: string, index: number) {
    this.copied.set(null); this.copyFailed.set(null);
    try {
      await navigator.clipboard.writeText(this.snippet(value));
      this.copied.set(index);
    } catch {
      this.copyFailed.set(index);
    }
  }
}
