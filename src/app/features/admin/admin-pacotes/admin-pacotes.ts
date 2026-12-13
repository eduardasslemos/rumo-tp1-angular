import { CurrencyPipe, DatePipe } from '@angular/common';
import { Component, inject, OnInit, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { MatIconModule } from '@angular/material/icon';
import { MatTooltipModule } from '@angular/material/tooltip';
import { mensagemErro } from '../../../core/services/erro-api';
import { PacoteResumo } from '../../../model';
import { Alerta } from '../../../shared/alerta/alerta';
import { FotoReserva } from '../../../shared/diretiva-foto-reserva';
import { FOTO_RESERVA, rotuloCategoria } from '../../../shared/util/rotulos';
import { PacoteService } from '../../pacotes/services/pacote.service';

/**
 * Admin · Gerenciar pacotes (sem layout no protótipo). Lista o catálogo (GET /pacotes).
 * Editar e desativar ficam desabilitados: a API não tem esses endpoints (seção 9).
 */
@Component({
  selector: 'app-admin-pacotes',
  imports: [RouterLink, CurrencyPipe, DatePipe, MatIconModule, MatTooltipModule, Alerta, FotoReserva],
  templateUrl: './admin-pacotes.html',
  styleUrls: ['../admin.css', './admin-pacotes.css'],
})
export class AdminPacotes implements OnInit {
  private pacoteService = inject(PacoteService);

  readonly fotoReserva = FOTO_RESERVA;
  readonly categoria = rotuloCategoria;

  pacotes = signal<PacoteResumo[]>([]);
  carregando = signal(true);
  erro = signal<string | null>(null);

  ngOnInit(): void {
    this.pacoteService.listar().subscribe({
      next: (pacotes) => {
        this.pacotes.set(pacotes);
        this.carregando.set(false);
      },
      error: (e) => {
        this.erro.set(mensagemErro(e, 'Não foi possível carregar os pacotes.'));
        this.carregando.set(false);
      },
    });
  }
}
