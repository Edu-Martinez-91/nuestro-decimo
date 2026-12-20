/* Reglas del Sorteo de Navidad: desglose de un premio, parte de cada jugador,
   gravamen y plazos. Importes de la lista en euros por billete (10 décimos). */
const Premios = (() => {
  const POR_BILLETE = { gordo: 4000000, segundo: 1250000, tercero: 500000, cuarto: 200000, quinto: 60000, aprox1: 20000, aprox2: 12500, aprox3: 9600, centena: 1000, dos: 1000, reintegro: 200, pedrea: 1000 };
  const NOMBRE = { gordo: 'El Gordo', segundo: 'Segundo premio', tercero: 'Tercer premio', cuarto: 'Cuarto premio', quinto: 'Quinto premio', aprox: 'Aproximación', centena: 'Centena', dos: 'Dos últimas cifras', reintegro: 'Reintegro', pedrea: 'Pedrea' };
  const EXENTO = 40000; // euros por décimo libres del gravamen especial
  const GRAVAMEN = 0.2;

  const pad = n => String(n).padStart(5, '0');
  const vecino = (a, b) => (a + 1) % 100000 === b || (b + 1) % 100000 === a;

  // Partes del premio de un número a partir del resumen {n1..n13}. Lo que no cuadra
  // con las reglas se atribuye a la pedrea (1.000 € por billete cada una).
  function desglose(numero, importeBillete, r) {
    const partes = [];
    const add = (k, v) => partes.push({ k, nombre: NOMBRE[k], billete: v });
    if (r) {
      const m = [r.n1, r.n2, r.n3, r.n4, r.n5].map(Number);
      const q = [6, 7, 8, 9, 10, 11, 12, 13].map(i => Number(r['n' + i]));
      const hay = x => Number.isFinite(x) && x > 0 || x === 0 && importeBillete >= POR_BILLETE.quinto;
      if (numero === m[0] && hay(m[0])) add('gordo', POR_BILLETE.gordo);
      if (numero === m[1] && hay(m[1])) add('segundo', POR_BILLETE.segundo);
      if (numero === m[2] && hay(m[2])) add('tercero', POR_BILLETE.tercero);
      if ((numero === m[3] && hay(m[3])) || (numero === m[4] && hay(m[4]))) add('cuarto', POR_BILLETE.cuarto);
      if (q.some(x => hay(x) && x === numero)) add('quinto', POR_BILLETE.quinto);
      [['aprox1', m[0]], ['aprox2', m[1]], ['aprox3', m[2]]].forEach(([k, x]) => { if (hay(x) && vecino(numero, x)) partes.push({ k: 'aprox', nombre: NOMBRE.aprox, billete: POR_BILLETE[k] }); });
      m.forEach(x => { if (hay(x) && x !== numero && Math.floor(x / 100) === Math.floor(numero / 100)) add('centena', POR_BILLETE.centena); });
      m.slice(0, 3).forEach(x => { if (hay(x) && x !== numero && x % 100 === numero % 100) add('dos', POR_BILLETE.dos); });
      if (hay(m[0]) && numero !== m[0] && m[0] % 10 === numero % 10) add('reintegro', POR_BILLETE.reintegro);
    }
    let resto = importeBillete - partes.reduce((s, p) => s + p.billete, 0);
    if (resto > 0 && resto % POR_BILLETE.pedrea === 0 && resto <= 5 * POR_BILLETE.pedrea) { for (; resto > 0; resto -= POR_BILLETE.pedrea) add('pedrea', POR_BILLETE.pedrea); }
    const cuadra = resto === 0;
    return { partes: cuadra ? partes : [], cuadra };
  }

  // Nombre corto del premio para listas: el mayor de sus partes.
  function titulo(numero, importeBillete, r) {
    const d = desglose(numero, importeBillete, r);
    if (!d.cuadra || !d.partes.length) return 'Premio';
    const orden = ['gordo', 'segundo', 'tercero', 'cuarto', 'quinto', 'aprox', 'pedrea', 'centena', 'dos', 'reintegro'];
    const top = d.partes.slice().sort((a, b) => orden.indexOf(a.k) - orden.indexOf(b.k))[0];
    return top.nombre + (d.partes.length > 1 ? ' y más' : '');
  }

  // Euros que corresponden a quien juega `cent` céntimos de un décimo de `precio` céntimos.
  function parte(importeBillete, cent, precio = 2000) {
    const f = cent / precio;
    const bruto = importeBillete / 10 * f;
    const impuesto = Math.max(0, bruto - EXENTO * f) * GRAVAMEN;
    return { bruto, impuesto, neto: bruto - impuesto };
  }

  return { desglose, titulo, parte, pad, EXENTO, GRAVAMEN, POR_BILLETE };
})();
if (typeof module !== 'undefined') module.exports = Premios;
