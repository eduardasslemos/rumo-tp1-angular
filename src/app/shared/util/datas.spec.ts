import { dataLocal, diasAte, hojeIso, hojeLocal } from './datas';

function isoDaqui(dias: number): string {
  const d = hojeLocal();
  d.setDate(d.getDate() + dias);
  const mes = String(d.getMonth() + 1).padStart(2, '0');
  const dia = String(d.getDate()).padStart(2, '0');
  return `${d.getFullYear()}-${mes}-${dia}`;
}

describe('datas', () => {
  it('dataLocal monta a data no fuso do navegador (sem virar o dia anterior)', () => {
    const data = dataLocal('2026-12-14');
    expect(data.getFullYear()).toBe(2026);
    expect(data.getMonth()).toBe(11);
    expect(data.getDate()).toBe(14);
    expect(data.getHours()).toBe(0);
  });

  it('dataLocal ignora a hora de "AAAA-MM-DD HH:MM:SS"', () => {
    expect(dataLocal('2026-06-22 10:15:42').getDate()).toBe(22);
  });

  it('diasAte conta os dias até a data ("em N dias")', () => {
    expect(diasAte(hojeIso())).toBe(0);
    expect(diasAte(isoDaqui(15))).toBe(15);
    expect(diasAte(isoDaqui(-3))).toBe(-3);
  });

});
