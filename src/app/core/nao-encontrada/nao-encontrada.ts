import { Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import { EstadoVazio } from '../../shared/estado-vazio/estado-vazio';

/** Rota que não existe ("**"): avisa em vez de redirecionar em silêncio. */
@Component({
  selector: 'app-nao-encontrada',
  imports: [RouterLink, EstadoVazio],
  template: `
    <div class="container pagina">
      <app-estado-vazio titulo="Página não encontrada" texto="O endereço digitado não existe ou mudou de lugar.">
        <a class="btn btn--escuro" routerLink="/pacotes">Voltar aos pacotes</a>
      </app-estado-vazio>
    </div>
  `,
})
export class NaoEncontrada {}
