import { CurrencyPipe, DatePipe } from '@angular/common';
import { Component, computed, input } from '@angular/core';
import { RouterLink } from '@angular/router';
import { MatIconModule } from '@angular/material/icon';
import { PacoteResumo } from '../../../model';
import { FotoReserva } from '../../../shared/diretiva-foto-reserva';
import { FOTO_RESERVA, resumoIncluso, rotuloCategoria } from '../../../shared/util/rotulos';

/** Card do catálogo (um PacoteResumo do GET /pacotes). */
@Component({
  selector: 'app-card-pacote',
  imports: [RouterLink, CurrencyPipe, DatePipe, MatIconModule, FotoReserva],
  templateUrl: './card-pacote.html',
  styleUrl: './card-pacote.css',
})
export class CardPacote {
  pacote = input.required<PacoteResumo>();

  foto = computed(() => this.pacote().foto_capa ?? FOTO_RESERVA);
  categoria = computed(() => rotuloCategoria(this.pacote().categoria));
  /** "Aéreo + hospedagem + café", montado a partir de incluso. */
  inclui = computed(() => resumoIncluso(this.pacote().incluso));
}
