import { Component, inject, OnInit, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { mensagemErro } from '../../../core/services/erro-api';
import { SessaoService } from '../../../core/services/sessao.service';
import { Usuario } from '../../../model';
import { Alerta } from '../../../shared/alerta/alerta';
import { CpfPipe } from '../../../shared/pipes/cpf-pipe';
import { mascaraCep, mascaraTelefone } from '../../../shared/util/mascaras';
import { senhaForte, UFS } from '../../../shared/util/validadores';
import { PedidoService } from '../../pedidos/services/pedido.service';

/**
 * Meu perfil (página 1 do protótipo). Os dados vêm de GET /usuarios/{id}.
 * A API não tem endpoint de edição nem de troca de senha (seção 9), então "Salvar"
 * só valida o formulário e avisa que a alteração é simulada. Nada é gravado.
 */
@Component({
  selector: 'app-perfil',
  imports: [ReactiveFormsModule, RouterLink, Alerta, CpfPipe],
  templateUrl: './perfil.html',
  styleUrl: './perfil.css',
})
export class Perfil implements OnInit {
  private fb = inject(FormBuilder);
  private sessao = inject(SessaoService);
  private pedidoService = inject(PedidoService);

  readonly ufs = UFS;

  usuario = signal<Usuario | null>(null);
  totalPedidos = signal<number | null>(null);
  carregando = signal(true);
  erro = signal<string | null>(null);

  tentouSalvar = signal(false);
  mensagem = signal<{ tipo: 'info' | 'erro'; texto: string } | null>(null);

  form = this.fb.nonNullable.group({
    nome: ['', Validators.required],
    email: ['', [Validators.required, Validators.email]],
    telefone: ['', [Validators.required, Validators.pattern(/^\(\d{2}\) \d{4,5}-\d{4}$/)]], // (00) 0000-0000 ou (00) 00000-0000
    cep: ['', [Validators.required, Validators.pattern(/^\d{5}-\d{3}$/)]], // 00000-000
    estado: ['', Validators.required],
    cidade: ['', Validators.required],
    bairro: ['', Validators.required],
    rua: ['', Validators.required],
    numero: ['', Validators.required],
    complemento: [''],
  });

  /** "Alterar senha": só é conferido se algum dos três campos for preenchido. */
  senhas = this.fb.nonNullable.group({
    atual: [''],
    nova: ['', senhaForte],
    confirmacao: [''],
  });

  ngOnInit(): void {
    this.sessao.carregarUsuario().subscribe({
      next: (usuario) => {
        this.usuario.set(usuario);
        this.preencher(usuario);
        this.carregando.set(false);
        this.carregarTotalPedidos(usuario.id);
      },
      error: (e) => {
        this.erro.set(mensagemErro(e, 'Não foi possível carregar o perfil.'));
        this.carregando.set(false);
      },
    });
  }

  /** "N pedidos" no cartão lateral: tamanho da lista de GET /usuarios/{id}/pedidos. */
  private carregarTotalPedidos(usuarioId: number): void {
    this.pedidoService.listarDoUsuario(usuarioId).subscribe({
      next: (pedidos) => this.totalPedidos.set(pedidos.length),
      error: () => {}, // sem o número, o cartão só mostra "Cliente desde"
    });
  }

  /** Iniciais do avatar: "Mariana Alves" -> "MA". */
  iniciais(): string {
    const partes = (this.usuario()?.nome ?? '').trim().split(' ');
    const primeira = partes[0]?.charAt(0) ?? '';
    const ultima = partes.length > 1 ? partes[partes.length - 1].charAt(0) : '';
    return (primeira + ultima).toUpperCase();
  }

  /** Ano de criado_em ("2026-01-10 09:00:00" -> "2026"). */
  clienteDesde(): string {
    return this.usuario()?.criado_em.slice(0, 4) ?? '';
  }

  /** Coloca os dados da API nos campos. */
  private preencher(u: Usuario): void {
    this.form.reset({
      nome: u.nome,
      email: u.email,
      telefone: mascaraTelefone(u.telefone),
      cep: mascaraCep(u.endereco.cep),
      estado: u.endereco.estado,
      cidade: u.endereco.cidade,
      bairro: u.endereco.bairro,
      rua: u.endereco.rua,
      numero: u.endereco.numero,
      complemento: u.endereco.complemento ?? '',
    });
    this.senhas.reset();
    this.tentouSalvar.set(false);
  }

  mascarar(campo: 'telefone' | 'cep'): void {
    const controle = this.form.controls[campo];
    controle.setValue(campo === 'cep' ? mascaraCep(controle.value) : mascaraTelefone(controle.value));
  }

  invalido(campo: keyof typeof this.form.controls): boolean {
    const controle = this.form.controls[campo];
    return controle.invalid && (controle.touched || this.tentouSalvar());
  }

  /** Erro de um campo do bloco "Alterar senha", ou null. */
  erroSenha(campo: 'atual' | 'nova' | 'confirmacao'): string | null {
    const { atual, nova, confirmacao } = this.senhas.getRawValue();
    const querTrocar = atual !== '' || nova !== '' || confirmacao !== '';
    if (!this.tentouSalvar() || !querTrocar) {
      return null;
    }
    if (campo === 'atual' && atual === '') {
      return 'Informe a senha atual.';
    }
    if (campo === 'nova' && (nova === '' || this.senhas.controls.nova.invalid)) {
      return 'Use de 8 a 72 caracteres, com letras e números.';
    }
    if (campo === 'confirmacao' && confirmacao !== nova) {
      return 'As senhas não são iguais.';
    }
    return null;
  }

  salvar(): void {
    this.tentouSalvar.set(true);
    const senhaComErro = !!(this.erroSenha('atual') || this.erroSenha('nova') || this.erroSenha('confirmacao'));

    if (this.form.invalid || senhaComErro) {
      this.mensagem.set({ tipo: 'erro', texto: 'Corrija os campos destacados para continuar.' });
    } else {
      // Sem endpoint de edição: nada é enviado e a senha digitada é descartada.
      this.mensagem.set({ tipo: 'info', texto: 'Alterações simuladas: a API ainda não permite editar dados.' });
      this.senhas.reset();
      this.tentouSalvar.set(false);
    }
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  /** "Cancelar": volta os campos para os dados que vieram da API. */
  cancelar(): void {
    const usuario = this.usuario();
    if (usuario) {
      this.preencher(usuario);
    }
    this.mensagem.set(null);
  }
}
