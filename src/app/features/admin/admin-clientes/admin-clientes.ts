import { DatePipe } from '@angular/common';
import { Component, computed, inject, OnInit, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { mensagemErro } from '../../../core/services/erro-api';
import { Usuario } from '../../../model';
import { Alerta } from '../../../shared/alerta/alerta';
import { CpfPipe } from '../../../shared/pipes/cpf-pipe';
import { DataHoraPipe } from '../../../shared/pipes/data-hora-pipe';
import { UsuarioService } from '../../usuarios/services/usuario.service';

/**
 * Admin · Clientes (sem layout no protótipo): GET /usuarios em tabela, com busca por nome ou e-mail.
 * Clicar num cliente abre Admin · Cliente (/admin/clientes/{id}).
 */
@Component({
  selector: 'app-admin-clientes',
  imports: [FormsModule, RouterLink, DatePipe, DataHoraPipe, CpfPipe, Alerta],
  templateUrl: './admin-clientes.html',
  styleUrl: '../admin.css',
})
export class AdminClientes implements OnInit {
  private router = inject(Router);
  private usuarioService = inject(UsuarioService);

  clientes = signal<Usuario[]>([]);
  carregando = signal(true);
  erro = signal<string | null>(null);
  busca = signal('');

  filtrados = computed(() => {
    const termo = this.busca().trim().toLowerCase();
    return this.clientes().filter(
      (c) => c.nome.toLowerCase().includes(termo) || c.email.toLowerCase().includes(termo),
    );
  });

  ngOnInit(): void {
    this.usuarioService.listar().subscribe({
      next: (clientes) => {
        this.clientes.set(clientes);
        this.carregando.set(false);
      },
      error: (e) => {
        this.erro.set(mensagemErro(e, 'Não foi possível carregar os clientes.'));
        this.carregando.set(false);
      },
    });
  }

  abrir(cliente: Usuario): void {
    this.router.navigate(['/admin/clientes', cliente.id]);
  }
}
