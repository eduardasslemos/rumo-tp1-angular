import { Component } from '@angular/core';
import { RouterOutlet } from '@angular/router';

/** Raiz do app: as rotas escolhem o layout (loja ou painel admin). */
@Component({
  selector: 'app-root',
  imports: [RouterOutlet],
  template: '<router-outlet />',
})
export class App {}
