import { CurrencyPipe } from '@angular/common';
import { Component, computed, inject, OnInit, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { AvisoService } from '../../../core/services/aviso.service';
import { mensagemErro } from '../../../core/services/erro-api';
import { PacoteResumo } from '../../../model';
import { Alerta } from '../../../shared/alerta/alerta';
import { FotoReserva } from '../../../shared/diretiva-foto-reserva';
import { CATEGORIAS, ITENS_PACOTE } from '../../../shared/util/rotulos';
import { CardPacote } from '../card-pacote/card-pacote';
import { PacoteService } from '../services/pacote.service';

const PRECO_MINIMO = 1000;
const PRECO_MAXIMO = 15000; // posição "sem limite" da barra de preço

/** Valores iniciais dos filtros (é para cá que o "Limpar" volta). */
function filtrosIniciais() {
  return {
    categoria: '',
    destino: '',
    mes: '',
    viajantes: '2',
    preco_max: PRECO_MAXIMO,
    duracao: '',
    cidade_saida: '',
    inclui: [] as string[],
    ordem: 'menor_preco',
  };
}

/** Início e Pacotes (página 2 do protótipo): busca, chips de categoria, filtros e cards. */
@Component({
  selector: 'app-lista-pacotes',
  imports: [FormsModule, CurrencyPipe, CardPacote, Alerta, FotoReserva],
  templateUrl: './lista-pacotes.html',
  styleUrl: './lista-pacotes.css',
})
export class ListaPacotes implements OnInit {
  private pacoteService = inject(PacoteService);
  private avisoService = inject(AvisoService);

  // listas fixas usadas nos campos da tela
  readonly categorias = CATEGORIAS;
  readonly itensFiltro = ITENS_PACOTE.slice(0, 4); // o protótipo mostra aéreo, hospedagem, café e traslado
  readonly duracoes = [
    { valor: 'ate-4', rotulo: 'Até 4 dias' },
    { valor: '5-7', rotulo: '5 a 7 dias' },
    { valor: '8-12', rotulo: '8 a 12 dias' },
    { valor: '13-mais', rotulo: '13+ dias' },
  ];
  readonly meses = ['Janeiro', 'Fevereiro', 'Março', 'Abril', 'Maio', 'Junho',
    'Julho', 'Agosto', 'Setembro', 'Outubro', 'Novembro', 'Dezembro'];
  readonly opcoesViajantes = [1, 2, 3, 4, 5, 6, 8, 10];
  readonly precoMinimo = PRECO_MINIMO;
  readonly precoMaximo = PRECO_MAXIMO;

  /** Filtros ligados aos campos da tela com [(ngModel)]. */
  filtros = filtrosIniciais();

  // resultado da busca
  pacotes = signal<PacoteResumo[]>([]);
  carregando = signal(true);
  erro = signal<string | null>(null);
  aviso = signal(this.avisoService.consumir()); // mensagem deixada pela tela anterior, ex.: "Conta criada!"

  // opções dos selects "Destino" e "Cidade de saída", tiradas do catálogo completo
  destinos = signal<string[]>([]);
  cidades = signal<string[]>([]);

  filtrosAbertos = signal(false); // no celular os filtros laterais começam fechados

  /** "7 pacotes saindo de São Paulo": só quando todos saem da mesma cidade. */
  cidadeUnica = computed(() => {
    const cidades = [...new Set(this.pacotes().map((p) => p.cidade_saida))];
    // "São Paulo (GRU)" -> "São Paulo": tira o código do aeroporto entre parênteses
    return cidades.length === 1 ? cidades[0].replace(/\s*\(.*\)$/, '') : '';
  });

  ngOnInit(): void {
    // catálogo sem filtro só para montar as listas de destinos e cidades
    this.pacoteService.listar().subscribe({
      next: (todos) => {
        this.destinos.set([...new Set(todos.map((p) => p.destino))].sort());
        this.cidades.set([...new Set(todos.map((p) => p.cidade_saida))].sort());
      },
      error: () => {}, // o erro aparece pela busca principal
    });
    this.buscar();
  }

  /** GET /pacotes com os filtros da tela. Campos vazios não são enviados (o serviço cuida disso). */
  buscar(): void {
    const f = this.filtros;
    this.carregando.set(true);
    this.erro.set(null);
    this.filtrosAbertos.set(false);

    this.pacoteService
      .listar({
        categoria: f.categoria,
        destino: f.destino,
        mes: f.mes,
        viajantes: f.viajantes,
        preco_max: f.preco_max < PRECO_MAXIMO ? f.preco_max : '',
        duracao: f.duracao,
        cidade_saida: f.cidade_saida,
        inclui: f.inclui.join(','),
        ordem: f.ordem,
      })
      .subscribe({
        next: (pacotes) => {
          this.pacotes.set(pacotes);
          this.carregando.set(false);
        },
        error: (e) => {
          this.erro.set(mensagemErro(e, 'Não foi possível carregar os pacotes.'));
          this.pacotes.set([]);
          this.carregando.set(false);
        },
      });
  }

  escolherCategoria(categoria: string): void {
    this.filtros.categoria = categoria;
    this.buscar();
  }

  /** Botões de duração: clicar de novo no mesmo desmarca. */
  alternarDuracao(valor: string): void {
    this.filtros.duracao = this.filtros.duracao === valor ? '' : valor;
  }

  /** Caixas "O pacote inclui": guarda as chaves marcadas (ex.: ['aereo', 'cafe']). */
  alternarInclui(chave: string, marcado: boolean): void {
    const outras = this.filtros.inclui.filter((i) => i !== chave);
    this.filtros.inclui = marcado ? [...outras, chave] : outras;
  }

  temFiltro(): boolean {
    const f = this.filtros;
    return !!(f.categoria || f.destino || f.mes || f.duracao || f.cidade_saida || f.inclui.length || f.preco_max < PRECO_MAXIMO);
  }

  limpar(): void {
    this.filtros = filtrosIniciais();
    this.buscar();
  }
}
