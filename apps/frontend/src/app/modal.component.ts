import { AfterViewInit, Component, ElementRef, EventEmitter, Input, Output, ViewChild, inject } from '@angular/core';
import { I18nService } from './i18n.service';

@Component({
  selector: 'mf-modal', standalone: true,
  template: `<dialog #dialog [class.wide]="wide" [attr.aria-label]="title" (cancel)="cancel($event)">
    <div class="dialog-head"><h2>{{ title }}</h2><button type="button" class="icon-button" [attr.aria-label]="i18n.t('Close')" (click)="closed.emit()">×</button></div>
    <ng-content></ng-content>
  </dialog>`
})
export class ModalComponent implements AfterViewInit {
  readonly i18n = inject(I18nService);
  @Input({ required: true }) title = '';
  @Input() wide = false;
  @Output() closed = new EventEmitter<void>();
  @ViewChild('dialog', { static: true }) private dialog!: ElementRef<HTMLDialogElement>;
  ngAfterViewInit() { this.dialog.nativeElement.showModal(); }
  cancel(event: Event) { event.preventDefault(); this.closed.emit(); }
}
