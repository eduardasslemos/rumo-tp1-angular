import { Component } from '@angular/core';
import { RouterLink } from '@angular/router';

/** Footer verde-escuro, igual em todas as telas da loja. */
@Component({
  selector: 'app-footer',
  imports: [RouterLink],
  templateUrl: './footer.html',
  styleUrl: './footer.css',
})
export class Footer {}
