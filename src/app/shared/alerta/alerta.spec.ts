import { Component } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { Alerta } from './alerta';

@Component({
  imports: [Alerta],
  template: `<app-alerta tipo="erro" [fechavel]="true" (fechar)="fechou = true">Vagas insuficientes.</app-alerta>`,
})
class Hospedeiro {
  fechou = false;
}

describe('Alerta', () => {
  it('mostra o texto, usa role="alert" no erro e emite (fechar)', () => {
    const fixture = TestBed.createComponent(Hospedeiro);
    fixture.detectChanges();
    const el: HTMLElement = fixture.nativeElement;

    const caixa = el.querySelector('.alerta')!;
    expect(caixa.classList).toContain('alerta--erro');
    expect(caixa.getAttribute('role')).toBe('alert');
    expect(caixa.textContent).toContain('Vagas insuficientes.');

    el.querySelector<HTMLButtonElement>('.alerta__fechar')!.click();
    expect(fixture.componentInstance.fechou).toBeTrue();
  });
});
