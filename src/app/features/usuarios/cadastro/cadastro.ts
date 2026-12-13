import { Component, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { AvisoService } from '../../../core/services/aviso.service';
import { mensagemErro } from '../../../core/services/erro-api';
import { SessaoService } from '../../../core/services/sessao.service';
import { Alerta } from '../../../shared/alerta/alerta';
import { FotoReserva } from '../../../shared/diretiva-foto-reserva';
import { hojeIso } from '../../../shared/util/datas';
import { apenasDigitos, mascaraCep, mascaraCpf, mascaraTelefone } from '../../../shared/util/mascaras';
import { dataNaoFutura, senhaForte, UFS } from '../../../shared/util/validadores';
import { CepService } from '../services/cep.service';
import { NovoUsuario, UsuarioService } from '../services/usuario.service';

/** Mensagem mostrada embaixo de cada campo inválido. */
const MENSAGENS = {
  nome: 'Informe o nome completo.',
  cpf: 'Informe os 11 dígitos do CPF.',
  dataNascimento: 'Informe a data de nascimento (não pode ser uma data futura).',
  telefone: 'Informe o telefone com DDD (10 ou 11 dígitos).',
  email: 'Informe um e-mail válido.',
  cep: 'Informe os 8 dígitos do CEP.',
  estado: 'Escolha o estado.',
  cidade: 'Informe a cidade.',
  bairro: 'Informe o bairro.',
  rua: 'Informe a rua.',
  numero: 'Informe o número.',
  complemento: '',
  senha: 'Use de 8 a 72 caracteres, com letras e números.',
  confirmacao: 'Repita a senha.',
  termos: 'É preciso aceitar os termos para criar a conta.',
};

type Campo = keyof typeof MENSAGENS; // um dos nomes de campo acima ('nome', 'email', ...)

/** Criar conta (página 3 do protótipo): POST /usuarios com o corpo da seção 6.1. */
@Component({
  selector: 'app-cadastro',
  imports: [ReactiveFormsModule, RouterLink, Alerta, FotoReserva],
  templateUrl: './cadastro.html',
  styleUrl: './cadastro.css',
})
export class Cadastro {
  private fb = inject(FormBuilder);
  private router = inject(Router);
  private usuarioService = inject(UsuarioService);
  private cepService = inject(CepService);
  private sessao = inject(SessaoService);
  private avisoService = inject(AvisoService);

  readonly ufs = UFS;
  readonly hoje = hojeIso(); // limite do campo de data de nascimento

  // As validações repetem as da API, para o erro aparecer antes de enviar.
  // CPF, telefone e CEP têm máscara, então "completo" = tamanho mínimo do texto com máscara.
  form = this.fb.nonNullable.group({
    nome: ['', Validators.required],
    cpf: ['', [Validators.required, Validators.pattern(/^\d{3}\.\d{3}\.\d{3}-\d{2}$/)]], // 000.000.000-00
    dataNascimento: ['', [Validators.required, dataNaoFutura]],
    telefone: ['', [Validators.required, Validators.pattern(/^\(\d{2}\) \d{4,5}-\d{4}$/)]], // (00) 0000-0000 ou (00) 00000-0000
    email: ['', [Validators.required, Validators.email]],
    cep: ['', [Validators.required, Validators.pattern(/^\d{5}-\d{3}$/)]], // 00000-000
    estado: ['', Validators.required],
    cidade: ['', Validators.required],
    bairro: ['', Validators.required],
    rua: ['', Validators.required],
    numero: ['', Validators.required],
    complemento: [''],
    senha: ['', [Validators.required, senhaForte]],
    confirmacao: ['', Validators.required],
    termos: [false, Validators.requiredTrue],
  });

  tentouEnviar = signal(false);
  enviando = signal(false);
  erroTopo = signal<string | null>(null);
  buscandoCep = signal(false);
  avisoCep = signal<string | null>(null);

  /** Mensagem de erro do campo, ou null. Só aparece depois de mexer no campo ou de tentar enviar. */
  erroDe(campo: Campo): string | null {
    const controle = this.form.controls[campo];
    if (!controle.touched && !this.tentouEnviar()) {
      return null;
    }
    if (campo === 'confirmacao' && controle.value && controle.value !== this.form.controls.senha.value) {
      return 'As senhas não são iguais.';
    }
    return controle.invalid ? MENSAGENS[campo] : null;
  }

  /** Barra de força da senha: 0 = vazia, 1 = fraca, 2 = média, 3 = forte. */
  forca(): number {
    const senha = this.form.controls.senha.value;
    if (!senha) {
      return 0;
    }
    const letrasENumeros = /[A-Za-z]/.test(senha) && /\d/.test(senha);
    if (letrasENumeros && senha.length >= 12) {
      return 3;
    }
    if (letrasENumeros && senha.length >= 8) {
      return 2;
    }
    return 1;
  }

  rotuloForca(): string {
    return ['', 'fraca', 'média', 'forte'][this.forca()];
  }

  /** Aplica a máscara enquanto a pessoa digita. */
  mascarar(campo: 'cpf' | 'telefone' | 'cep'): void {
    const controle = this.form.controls[campo];
    if (campo === 'cpf') {
      controle.setValue(mascaraCpf(controle.value));
    } else if (campo === 'telefone') {
      controle.setValue(mascaraTelefone(controle.value));
    } else {
      controle.setValue(mascaraCep(controle.value));
    }
  }

  /** "Buscar CEP": consulta o ViaCEP e preenche estado, cidade, bairro e rua. */
  buscarCep(): void {
    const cep = apenasDigitos(this.form.controls.cep.value);
    this.avisoCep.set(null);
    if (cep.length !== 8) {
      this.form.controls.cep.markAsTouched(); // mostra "Informe os 8 dígitos do CEP."
      return;
    }

    this.buscandoCep.set(true);
    this.cepService.buscar(cep).subscribe({
      next: (resposta) => {
        this.buscandoCep.set(false);
        if (resposta.erro) {
          this.avisoCep.set('CEP não encontrado. Confira o número ou preencha o endereço manualmente.');
          return;
        }
        this.form.patchValue({
          estado: resposta.uf,
          cidade: resposta.localidade,
          bairro: resposta.bairro,
          rua: resposta.logradouro,
        });
      },
      error: () => {
        this.buscandoCep.set(false);
        this.avisoCep.set('Não foi possível consultar o CEP agora. Preencha o endereço manualmente.');
      },
    });
  }

  criarConta(): void {
    this.tentouEnviar.set(true);
    this.erroTopo.set(null);

    const v = this.form.getRawValue();
    if (this.form.invalid || v.senha !== v.confirmacao) {
      this.erroTopo.set('Corrija os campos destacados para continuar.');
      return;
    }

    // Corpo do POST /usuarios (seção 6.1). A API aceita CPF, telefone e CEP com ou sem máscara.
    const corpo: NovoUsuario = {
      nome: v.nome.trim(),
      email: v.email.trim(),
      senha: v.senha,
      cpf: v.cpf,
      data_nascimento: v.dataNascimento,
      telefone: v.telefone,
      endereco: {
        cep: v.cep,
        estado: v.estado,
        cidade: v.cidade.trim(),
        bairro: v.bairro.trim(),
        rua: v.rua.trim(),
        numero: v.numero.trim(),
        complemento: v.complemento.trim() || undefined, // opcional: vazio não é enviado
      },
    };

    this.enviando.set(true);
    this.usuarioService.criar(corpo).subscribe({
      next: (usuario) => {
        // O id devolvido pela API vira o usuário atual (seção 5).
        this.sessao.definirUsuario(usuario);
        this.avisoService.definir(`Conta criada! Boas-vindas, ${usuario.nome.split(' ')[0]}.`, 'sucesso');
        this.router.navigate(['/pacotes']);
      },
      error: (e) => {
        // 400 (dado inválido) e 409 (e-mail ou CPF repetido) trazem a mensagem pronta da API
        this.erroTopo.set(mensagemErro(e, 'Não foi possível criar a conta. Tente novamente.'));
        this.enviando.set(false);
        window.scrollTo({ top: 0, behavior: 'smooth' });
      },
    });
  }
}
