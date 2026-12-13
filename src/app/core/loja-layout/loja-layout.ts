import { Component, inject, OnInit } from '@angular/core';
import { RouterOutlet } from '@angular/router';
import { CarrinhoService } from '../../features/carrinho/services/carrinho.service';
import { Footer } from '../footer/footer';
import { Header } from '../header/header';
import { SessaoService } from '../services/sessao.service';

/** Layout da loja: header + página + footer. O painel admin usa outro layout. */
@Component({
  selector: 'app-loja-layout',
  imports: [RouterOutlet, Header, Footer],
  template: `
    <a class="pular" href="#conteudo">Pular para o conteúdo</a>
    <app-header />
    <main id="conteudo" tabindex="-1">
      <router-outlet />
    </main>
    <app-footer />
  `,
  styles: `
    :host { display: flex; flex-direction: column; min-height: 100vh; }
    main { flex: 1; outline: none; }
    .pular {
      position: absolute; left: -999px; top: 8px; z-index: 50;
      background: #fff; padding: 10px 16px; border-radius: 10px;
    }
    .pular:focus { left: 8px; }
  `,
})
export class LojaLayout implements OnInit {
  private sessao = inject(SessaoService);
  private carrinho = inject(CarrinhoService);

  ngOnInit(): void {
    // Ao abrir a loja: confere o usuário atual e depois o carrinho guardado (número "Carrinho · N").
    // Erros aqui são ignorados: cada tela mostra a própria mensagem se a API estiver desligada.
    this.sessao.carregarUsuario().subscribe({
      next: () => this.carregarCarrinho(),
      error: () => {}, // nada a fazer aqui
    });
  }

  private carregarCarrinho(): void {
    this.carrinho.carregarAtual().subscribe({
      error: () => {}, // a tela do carrinho mostra o erro, se houver
    });
  }
}
