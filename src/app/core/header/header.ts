import { Component, inject, signal } from '@angular/core';
import { RouterLink, RouterLinkActive } from '@angular/router';
import { MatIconModule } from '@angular/material/icon';
import { SessaoService } from '../services/sessao.service';

/**
 * Header da loja. Como a API não tem login, ele aparece sempre na versão "logada".
 * "Sair" é só visual: leva para o início e não troca o usuário atual.
 */
@Component({
  selector: 'app-header',
  imports: [RouterLink, RouterLinkActive, MatIconModule],
  templateUrl: './header.html',
  styleUrl: './header.css',
})
export class Header {
  private sessao = inject(SessaoService);

  qtdCarrinho = this.sessao.qtdCarrinho;
  primeiroNome = this.sessao.primeiroNome;
  menuAberto = signal(false);

  alternarMenu(): void {
    this.menuAberto.update((aberto) => !aberto);
  }

  fecharMenu(): void {
    this.menuAberto.set(false);
  }
}
