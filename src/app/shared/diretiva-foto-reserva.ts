import { Directive, HostListener, ElementRef, inject } from '@angular/core';
import { FOTO_RESERVA } from './util/rotulos';

/** Troca a imagem pelo placeholder quando o link da foto falha. Uso: <img appFotoReserva ...> */
@Directive({ selector: 'img[appFotoReserva]' })
export class FotoReserva {
  private el = inject<ElementRef<HTMLImageElement>>(ElementRef);

  @HostListener('error')
  aoFalhar(): void {
    const img = this.el.nativeElement;
    if (!img.src.endsWith(FOTO_RESERVA)) {
      img.src = FOTO_RESERVA;
    }
  }
}
