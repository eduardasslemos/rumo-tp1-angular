import { CurrencyPipe, DatePipe } from '@angular/common';
import { Component, computed, inject, OnInit, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { AvisoService } from '../../../core/services/aviso.service';
import { mensagemErro } from '../../../core/services/erro-api';
import { PacoteDetalhe } from '../../../model';
import { Alerta } from '../../../shared/alerta/alerta';
import { FotoReserva } from '../../../shared/diretiva-foto-reserva';
import { QuantidadeControle } from '../../../shared/quantidade-controle/quantidade-controle';
import { FOTO_RESERVA } from '../../../shared/util/rotulos';
import { CarrinhoService } from '../../carrinho/services/carrinho.service';
import { PacoteService } from '../services/pacote.service';

/** Detalhe do pacote (página 6 do protótipo): GET /pacotes/{id} e "Adicionar ao carrinho". */
@Component({
  selector: 'app-pacote-detalhe',
  imports: [RouterLink, FormsModule, CurrencyPipe, DatePipe, Alerta, QuantidadeControle, FotoReserva],
  templateUrl: './pacote-detalhe.html',
  styleUrl: './pacote-detalhe.css',
})
export class PacoteDetalhePagina implements OnInit {
  private rota = inject(ActivatedRoute);
  private router = inject(Router);
  private pacoteService = inject(PacoteService);
  private carrinhoService = inject(CarrinhoService);
  private avisoService = inject(AvisoService);

  pacote = signal<PacoteDetalhe | null>(null);
  carregando = signal(true);
  erro = signal<string | null>(null);

  /** Id da SAÍDA escolhida (é ele que vai para o carrinho, não o id do pacote). */
  saidaId = signal<number | null>(null);
  viajantes = signal(2);
  adicionando = signal(false);
  erroAdicionar = signal<string | null>(null);

  fotos = computed(() => {
    const fotos = this.pacote()?.fotos ?? [];
    return (fotos.length ? fotos : [FOTO_RESERVA]).slice(0, 5);
  });

  saida = computed(() => this.pacote()?.saidas.find((s) => s.id === this.saidaId()) ?? null);
  temVagas = computed(() => (this.pacote()?.saidas ?? []).some((s) => s.vagas > 0));

  /**
   * Conta só de exibição ("2 x R$ 3.290 = R$ 6.580"), permitida pela documentação.
   * O valor oficial é o subtotal que a API devolve no carrinho.
   */
  subtotalExibido = computed(() => (this.pacote()?.preco_pessoa ?? 0) * this.viajantes());

  ngOnInit(): void {
    const id = Number(this.rota.snapshot.paramMap.get('id'));

    this.pacoteService.detalhar(id).subscribe({
      next: (pacote) => {
        this.pacote.set(pacote);
        // começa na primeira data que ainda tem vagas
        const primeiraComVagas = pacote.saidas.find((s) => s.vagas > 0);
        this.saidaId.set(primeiraComVagas ? primeiraComVagas.id : null);
        this.carregando.set(false);
      },
      error: (e) => {
        this.erro.set(mensagemErro(e, 'Não foi possível carregar o pacote.')); // ex.: 404 "Pacote não encontrado."
        this.carregando.set(false);
      },
    });
  }

  escolherSaida(valor: string | number): void {
    this.saidaId.set(Number(valor));
    this.erroAdicionar.set(null);
  }

  adicionar(): void {
    const pacote = this.pacote();
    const saidaId = this.saidaId();
    if (!pacote || saidaId === null || this.adicionando()) {
      return;
    }

    this.adicionando.set(true);
    this.erroAdicionar.set(null);

    this.carrinhoService.adicionar(saidaId, this.viajantes()).subscribe({
      next: () => {
        this.avisoService.definir(`${pacote.destino} foi adicionado ao carrinho.`, 'info');
        this.router.navigate(['/carrinho']);
      },
      error: (e) => {
        // ex.: 409 "Vagas insuficientes para ..." — mostra a mensagem da API
        this.erroAdicionar.set(mensagemErro(e, 'Não foi possível adicionar ao carrinho.'));
        this.adicionando.set(false);
      },
    });
  }
}
