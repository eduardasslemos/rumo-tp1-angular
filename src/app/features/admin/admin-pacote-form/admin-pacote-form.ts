import { CurrencyPipe } from '@angular/common';
import { Component, inject, signal } from '@angular/core';
import {
  AbstractControl, FormArray, FormBuilder, FormControl, FormGroup, ReactiveFormsModule, ValidationErrors, Validators,
} from '@angular/forms';
import { RouterLink } from '@angular/router';
import { mensagemErro } from '../../../core/services/erro-api';
import { Categoria, PacoteDetalhe } from '../../../model';
import { Alerta } from '../../../shared/alerta/alerta';
import { FotoReserva } from '../../../shared/diretiva-foto-reserva';
import { CATEGORIAS, FOTO_RESERVA, ITENS_PACOTE, resumoIncluso } from '../../../shared/util/rotulos';
import { hojeIso } from '../../../shared/util/datas';
import { dataFutura } from '../../../shared/util/validadores';
import { NovoPacote, PacoteService } from '../../pacotes/services/pacote.service';

const MAX_SAIDAS = 50;
const MAX_FOTOS = 10;
const LINK = /^https?:\/\/\S+$/i;

// Números inteiros (dias, noites, vagas): só dígitos.
const INTEIRO = Validators.pattern(/^\d+$/);

/** Um dia do roteiro no formulário: título e descrição. */
type DiaRoteiro = FormGroup<{ titulo: FormControl<string>; descricao: FormControl<string> }>;

/** Mensagens de erro de cada campo, num lugar só (o mesmo padrão do cadastro). */
const MENSAGENS = {
  destino: 'Informe o destino.',
  estadoPais: 'Informe o estado ou país.',
  categoria: 'Escolha o tipo de viagem.',
  dias: 'Informe um número inteiro de 1 a 60.',
  noites: 'Informe um número inteiro, de 0 até o número de dias.',
  cidadeSaida: 'Informe a cidade de saída.',
  hospedagem: 'Informe a hospedagem.',
  descricao: 'Use no máximo 1000 caracteres.',
  preco: 'Informe um valor maior que zero.',
  vagas: 'Informe um número inteiro de 0 a 100000.',
};
type Campo = keyof typeof MENSAGENS; // 'destino' | 'estadoPais' | ... (os nomes acima)

// ---- validadores das regras da API (seção 6.2) que olham mais de um campo ----
// O Angular só tem validadores prontos para UM campo (required, min, max...).
// Quando a regra compara campos entre si, escrevemos uma função que recebe o grupo
// (ou a lista) inteiro e devolve null (ok) ou um objeto com o nome do erro.

/** Nenhuma data repetida na lista de saídas. */
function semDatasRepetidas(lista: AbstractControl): ValidationErrors | null {
  const datas = (lista as FormArray).controls.map((c) => c.value as string).filter(Boolean);
  return new Set(datas).size === datas.length ? null : { repetidas: true };
}

/** Noites de 0 até o número de dias; roteiro sem passar do número de dias. */
function regrasDoPacote(grupo: AbstractControl): ValidationErrors | null {
  const dias = Number(grupo.get('dias')?.value);
  const noites = grupo.get('noites')?.value;
  const roteiro = grupo.get('roteiro') as FormArray | null;
  const erros: ValidationErrors = {};

  if (dias > 0 && noites !== null && Number(noites) > dias) {
    erros['noitesMaiorQueDias'] = true;
  }
  if (dias > 0 && roteiro && roteiro.length > dias) {
    erros['roteiroMaiorQueDias'] = true;
  }
  return Object.keys(erros).length ? erros : null;
}

/**
 * Admin · Cadastrar pacote (página 10 do protótipo): POST /pacotes com o corpo da seção 6.2.
 * Diferenças combinadas em relação ao protótipo (a API manda):
 *  - "Tipo de viagem" é um select de categoria;
 *  - fotos são links (a API não tem upload);
 *  - "Não incluso" não é digitado: a API monta essa lista com os itens desmarcados.
 */
@Component({
  selector: 'app-admin-pacote-form',
  imports: [ReactiveFormsModule, RouterLink, CurrencyPipe, Alerta, FotoReserva],
  templateUrl: './admin-pacote-form.html',
  styleUrls: ['../admin.css', './admin-pacote-form.css'],
})
export class AdminPacoteForm {
  private fb = inject(FormBuilder);
  private pacoteService = inject(PacoteService);

  readonly categorias = CATEGORIAS;
  readonly itens = ITENS_PACOTE;
  readonly hoje = hojeIso(); // menor data que o calendário oferece
  readonly maxFotos = MAX_FOTOS;
  readonly maxSaidas = MAX_SAIDAS;
  readonly fotoReserva = FOTO_RESERVA;
  readonly cidadesSugeridas = [
    'São Paulo (GRU)', 'São Paulo (CGH)', 'Campinas (VCP)', 'Rio de Janeiro (GIG)', 'Belo Horizonte (CNF)', 'Brasília (BSB)',
  ];

  form = this.fb.group(
    {
      destino: this.fb.nonNullable.control('', [Validators.required, Validators.maxLength(100)]),
      estadoPais: this.fb.nonNullable.control('', [Validators.required, Validators.maxLength(100)]),
      categoria: this.fb.nonNullable.control<Categoria | ''>('', [Validators.required]),
      dias: this.fb.control<number | null>(null, [Validators.required, Validators.min(1), Validators.max(60), INTEIRO]),
      noites: this.fb.control<number | null>(null, [Validators.required, Validators.min(0), INTEIRO]),
      cidadeSaida: this.fb.nonNullable.control('São Paulo (GRU)', [Validators.required, Validators.maxLength(100)]),
      hospedagem: this.fb.nonNullable.control('', [Validators.required, Validators.maxLength(150)]),
      descricao: this.fb.nonNullable.control('', [Validators.maxLength(1000)]),
      preco: this.fb.control<number | null>(null, [Validators.required, Validators.min(0.01), Validators.max(99999999.99)]),
      // nonNullable: o reset() volta para 20 (e não para vazio)
      vagas: this.fb.nonNullable.control<number | null>(20, [Validators.required, Validators.min(0), Validators.max(100000), INTEIRO]),
      inclui: this.fb.nonNullable.group({
        aereo: true, hospedagem: true, cafe: false, traslado: false, passeios: false, seguro: false,
      }),
      ativo: this.fb.nonNullable.control(true),
      roteiro: this.fb.array<DiaRoteiro>([]),
      datas: this.fb.array<FormControl<string>>([this.novaData()], [semDatasRepetidas]),
      fotos: this.fb.array<FormControl<string>>([this.novaFoto()]),
    },
    { validators: regrasDoPacote },
  );

  tentouEnviar = signal(false);
  enviando = signal(false);
  erroTopo = signal<string | null>(null);
  /** Pacote devolvido pelo POST (mostra a confirmação). */
  criado = signal<PacoteDetalhe | null>(null);

  get roteiro() { return this.form.controls.roteiro; }
  get datas() { return this.form.controls.datas; }
  get fotos() { return this.form.controls.fotos; }

  // ---- prévia ao vivo do card do catálogo ----
  // Métodos simples: o template chama de novo a cada digitação, então a prévia acompanha o formulário.

  previaCard() {
    const v = this.form.getRawValue();
    const inclusos = ITENS_PACOTE.filter((i) => v.inclui[i.chave]).map((i) => i.texto);
    const foto = v.fotos.map((f) => f.trim()).find((f) => LINK.test(f));
    return {
      foto: foto ?? FOTO_RESERVA,
      estadoPais: v.estadoPais.trim() || 'Estado ou país',
      destino: v.destino.trim() || 'Destino',
      dias: v.dias,
      noites: v.noites,
      inclui: resumoIncluso(inclusos),
      preco: v.preco !== null && Number(v.preco) > 0 ? Number(v.preco) : null,
      ativo: v.ativo,
    };
  }

  /** O que a API vai mostrar em "Não está incluso": os itens desmarcados. */
  naoIncluso(): string[] {
    const inclui = this.form.getRawValue().inclui;
    return ITENS_PACOTE.filter((i) => !inclui[i.chave]).map((i) => i.texto);
  }

  // ---- listas dinâmicas ----
  private novoDia(): DiaRoteiro {
    return this.fb.nonNullable.group({
      titulo: ['', [Validators.required, Validators.maxLength(150)]],
      descricao: ['', [Validators.maxLength(500)]],
    });
  }

  private novaData(): FormControl<string> {
    return this.fb.nonNullable.control('', [Validators.required, dataFutura]);
  }

  private novaFoto(): FormControl<string> {
    return this.fb.nonNullable.control('', [Validators.pattern(LINK), Validators.maxLength(500)]);
  }

  /** O roteiro não pode ter mais dias do que o pacote. */
  podeAdicionarDia(): boolean {
    const dias = Number(this.form.controls.dias.value);
    return dias >= 1 && this.roteiro.length < dias;
  }

  adicionarDia(): void {
    if (this.podeAdicionarDia()) {
      this.roteiro.push(this.novoDia());
    }
  }

  adicionarData(): void {
    if (this.datas.length < MAX_SAIDAS) {
      this.datas.push(this.novaData());
    }
  }

  adicionarFoto(): void {
    if (this.fotos.length < MAX_FOTOS) {
      this.fotos.push(this.novaFoto());
    }
  }

  linkValido(indice: number): boolean {
    const controle = this.fotos.at(indice);
    return controle.valid && controle.value.trim() !== '';
  }

  // ---- mensagens ----
  private mostrar(controle: AbstractControl): boolean {
    return controle.invalid && (controle.touched || this.tentouEnviar());
  }

  erroDe(campo: Campo): string | null {
    const controle = this.form.controls[campo];
    const tocado = controle.touched || this.tentouEnviar();

    if (campo === 'noites' && tocado && this.form.hasError('noitesMaiorQueDias')) {
      return 'As noites não podem passar do número de dias.';
    }
    if (!this.mostrar(controle)) {
      return null;
    }
    const e = controle.errors ?? {};
    if (e['maxlength']) {
      return `Use no máximo ${e['maxlength'].requiredLength} caracteres.`;
    }
    if (campo === 'preco' && e['max']) {
      return 'O preço informado é muito alto.';
    }
    return MENSAGENS[campo];
  }

  erroData(indice: number): string | null {
    const controle = this.datas.at(indice);
    if (!this.mostrar(controle)) {
      return null;
    }
    return controle.hasError('required') ? 'Informe a data.' : 'A data de saída precisa ser futura.';
  }

  erroDatasRepetidas(): boolean {
    return this.datas.hasError('repetidas');
  }

  erroTitulo(indice: number): boolean {
    return this.mostrar(this.roteiro.at(indice).controls.titulo);
  }

  erroFoto(indice: number): boolean {
    return this.mostrar(this.fotos.at(indice));
  }

  // ---- envio ----
  salvar(): void {
    this.tentouEnviar.set(true);
    this.erroTopo.set(null);

    if (this.form.invalid) {
      this.form.markAllAsTouched();
      this.erroTopo.set(
        this.form.hasError('roteiroMaiorQueDias')
          ? 'O roteiro não pode ter mais dias do que a duração do pacote.'
          : 'Corrija os campos destacados para continuar.',
      );
      window.scrollTo({ top: 0, behavior: 'smooth' });
      return;
    }
    if (this.enviando()) {
      return;
    }

    const v = this.form.getRawValue();
    const vagas = Number(v.vagas);

    // Corpo da seção 6.2. Todas as datas usam o mesmo "Vagas por data".
    const corpo: NovoPacote = {
      destino: v.destino.trim(),
      estado_pais: v.estadoPais.trim(),
      categoria: v.categoria as Categoria,
      dias: Number(v.dias),
      noites: Number(v.noites),
      cidade_saida: v.cidadeSaida.trim(),
      hospedagem: v.hospedagem.trim(),
      descricao: v.descricao.trim() || undefined, // vazio = não envia (o JSON ignora undefined)
      preco_pessoa: Number(v.preco),
      inclui_aereo: v.inclui.aereo,
      inclui_hospedagem: v.inclui.hospedagem,
      inclui_cafe: v.inclui.cafe,
      inclui_traslado: v.inclui.traslado,
      inclui_passeios: v.inclui.passeios,
      inclui_seguro: v.inclui.seguro,
      ativo: v.ativo,
      saidas: [...v.datas].sort().map((data_saida) => ({ data_saida, vagas })),
      roteiro: v.roteiro.map((dia) => ({
        titulo: dia.titulo.trim(),
        descricao: dia.descricao.trim() || undefined,
      })),
      fotos: v.fotos.map((f) => f.trim()).filter((f) => f !== ''),
    };

    this.enviando.set(true);
    this.pacoteService.criar(corpo).subscribe({
      next: (pacote) => {
        this.criado.set(pacote);
        this.enviando.set(false);
        window.scrollTo({ top: 0, behavior: 'smooth' });
      },
      error: (e) => {
        this.erroTopo.set(mensagemErro(e, 'Não foi possível salvar o pacote.'));
        this.enviando.set(false);
        window.scrollTo({ top: 0, behavior: 'smooth' });
      },
    });
  }

  /** "Cadastrar outro": limpa o formulário. */
  recomecar(): void {
    this.roteiro.clear();
    this.datas.clear();
    this.fotos.clear();
    this.datas.push(this.novaData());
    this.fotos.push(this.novaFoto());
    // campos criados com nonNullable voltam ao valor inicial (São Paulo (GRU), 20 vagas, ativo...)
    this.form.reset();
    this.tentouEnviar.set(false);
    this.erroTopo.set(null);
    this.criado.set(null);
  }
}
