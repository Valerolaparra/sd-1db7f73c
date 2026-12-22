'use strict';
// =====================================================================
//  PODERES de cada personaje: especial (tecla H) y super (tecla J).
//  "f" es el luchador que lanza el poder.
//  esc = tamaño con el que se dibuja el objeto (píxeles gordos, como en las recreativas).
// =====================================================================

const PODERES = {
  fernando: {
    // Cinco aceitunas gordas en abanico
    especial(f) {
      const s = f.s;
      [[3.0, -4.0], [3.6, -3.3], [4.2, -2.6], [4.8, -1.9], [5.4, -1.2]].forEach(([vx, vy]) => {
        J.proj.push({ tipo: 'aceituna', duenyo: f, x: f.x + f.mira * 18 * s, y: f.y - 74 * s, vx: f.mira * vx, vy, g: 0.16, r: 8, dmg: 3.5, esc: 2 });
      });
      texto('¡ACEITUNAS!', f.x, f.y - 128 * s, '#bff59a', 2);
      onda(f.x + f.mira * 24, f.y - 74 * s, 40, '#bff59a', 2, 3);
    },
    // Se multiplica: ocho Fernandos salen en estampida
    super(f) {
      for (let i = 0; i < 8; i++) {
        J.clones.push({ p: f.p, duenyo: f, x: f.x - f.mira * 30, y: SUELO, mira: f.mira, vx: f.mira * (5.2 + (i % 3) * 0.6), retraso: i * 6, golpeo: false, tAnim: i * 7, ultimo: i === 7 });
      }
      texto('¡FERNANDO × 9!', f.x, f.y - 140, '#ffe066', 3);
      destello('#ffffff', 10); J.temblor = 10;
      onda(f.x, f.y - 50, 140, '#ffe066', 4, 6);
    },
  },
  valero: {
    // Piezas de ajedrez: lanza tres piezas girando; a veces sale el rey, que hace más daño
    especial(f) {
      const piezas = ['peon', 'torre', 'caballo', 'alfil', 'reina'];
      for (let i = 0; i < 3; i++) {
        const rey = Math.random() < 0.1, pieza = rey ? 'rey' : piezas[Math.floor(Math.random() * piezas.length)];
        J.proj.push({ tipo: 'ajedrez', pieza, negra: i % 2 === 1, duenyo: f, x: f.x + f.mira * 24 * f.s, y: f.y - (60 + i * 10) * f.s, vx: f.mira * (4.4 + i * 0.4), vy: -0.6 + i * 0.3, g: 0.02, r: 14, dmg: rey ? 8 : 3.5, stun: 16, retraso: i * 5 });
        if (rey) { texto('¡EL REY!', f.x, f.y - 120, '#ffe066', 2); destello('#ffe066', 6); }
      }
      texto('¡JAQUE!', f.x, f.y - 136 * f.s, '#ffffff', 3);
      onda(f.x + f.mira * 26, f.y - 66 * f.s, 36, '#ffffff', 2, 3);
    },
    // TNT gigante que cae junto al rival, parpadea y explota
    super(f) {
      const r = rivalDe(f);
      const vx = Math.max(-5.6, Math.min(5.6, (r.x - f.x) / 50));
      J.proj.push({ tipo: 'tnt', duenyo: f, x: f.x + f.mira * 10, y: f.y - 90 * f.s, vx, vy: -7.2, g: 0.27, r: 24, dmg: 26, mecha: -1, esc: 3 });
      texto('¡TNT!', f.x, f.y - 140, '#ff6b6b', 3);
    },
  },
  mila: {
    // Trompetilla: «¿QUÉÉÉ?» en ondas de sonido enormes que empujan y aturden
    especial(f) {
      J.proj.push({ tipo: 'onda', duenyo: f, x: f.x + f.mira * 26 * f.s, y: f.y - 98 * f.s, vx: f.mira * 3.8, vy: 0, g: 0, r: 14, dmg: 6, stun: 26, emp: 6, vida: 48, edad: 0, esc: 1 });
      texto('¿QUÉÉÉ?', f.x, f.y - 136 * f.s, '#ffe066', 3);
    },
    // Cocido de Navidad: una olla gigante cae del cielo sobre el rival y lo llena todo de tocino
    super(f) {
      const r = rivalDe(f);
      J.proj.push({ tipo: 'olla', duenyo: f, x: r.x, y: -60, vx: 0, vy: 2, g: 0.32, r: 30, dmg: 24, esc: 3 });
      texto('¡A LA MESA!', f.x, f.y - 140, '#ffe066', 3);
    },
  },
  tere: {
    // Lata de Fanta gorda: la tira en parábola por encima y cae sobre la cabeza del rival
    especial(f) {
      const r = rivalDe(f);
      const x0 = f.x + f.mira * 10, y0 = f.y - 96 * f.s, g = 0.3, vy0 = -7.5;
      const ty = r.y - r.alto + 8;
      // tiempo hasta caer a la altura de la cabeza del rival (raíz positiva)
      const t = (-vy0 + Math.sqrt(Math.max(0, vy0 * vy0 + 2 * g * (ty - y0)))) / g;
      const vx = Math.max(-6, Math.min(6, (r.x - x0) / Math.max(10, t)));
      J.proj.push({ tipo: 'fanta', duenyo: f, x: x0, y: y0, vx, vy: vy0, g, r: 12, dmg: 9, stun: 22, esc: 3 });
      texto('¡AHÍ VA!', f.x, f.y - 130 * f.s, '#ff9f1c', 2);
    },
    // Zarzuela de marisco: diluvio de gambas, mejillones y almejas gigantes y, al final, una gamba descomunal
    super(f) {
      const r = rivalDe(f);
      for (let i = 0; i < 18; i++) {
        J.proj.push({ tipo: 'marisco', duenyo: f, x: r.x + (Math.random() - 0.5) * 140, y: -20 - i * 16, vx: (Math.random() - 0.5) * 0.8, vy: 2.6, g: 0.06, r: 12, dmg: 2.2, color: i % 3, esc: 3 });
      }
      J.proj.push({ tipo: 'marisco', duenyo: f, x: r.x, y: -340, vx: 0, vy: 3, g: 0.08, r: 30, dmg: 9, color: 0, esc: 6, gorda: true });
      texto('¡ZARZUELA DE MARISCO!', f.x, f.y - 140, '#ff6f91', 2);
      destello('#ff6f91', 8);
    },
  },
  capitan: {
    // Chupitos de cazalla: tres vasitos gordos en parábola; el que los recibe se marea
    especial(f) {
      [[3.6, -3.4], [4.4, -2.6], [5.2, -1.8]].forEach(([vx, vy]) => {
        J.proj.push({ tipo: 'chupito', duenyo: f, x: f.x + f.mira * 16 * f.s, y: f.y - 90 * f.s, vx: f.mira * vx, vy, g: 0.12, r: 10, dmg: 4, stun: 26, marea: 90, esc: 3 });
      });
      texto('¡SALUD!', f.x, f.y - 136 * f.s, '#fff6c0', 3);
    },
    // El calvo: se da la vuelta, se baja el calzón y el rival se queda paralizado
    super(f) {
      f.cambia('calvo');
    },
  },
  // ---------------- Grupo B (poderes provisionales) ----------------
  dani: {
    // Riff de guitarra: cinco notas musicales que van ondulando hacia el rival
    especial(f) {
      for (let i = 0; i < 5; i++) {
        J.proj.push({ tipo: 'nota', duenyo: f, x: f.x + f.mira * 24, y: f.y - 80 * f.s - (i % 2) * 14, vx: f.mira * 4.2, vy: 0, g: 0, r: 10, dmg: 2.4, stun: 14, fase: i * 1.3, retraso: i * 5, esc: 3 });
      }
      texto('¡ROCK!', f.x, f.y - 136 * f.s, '#ff6b2c', 3);
    },
    // Concierto heavy: cae un amplificador gigante a su lado y suelta tres ondas de sonido enormes
    super(f) {
      J.proj.push({ tipo: 'amplificador', duenyo: f, visual: true, x: f.x - f.mira * 30, y: -40, vx: 0, vy: 6, g: 0.4, r: 20, vida: 200, esc: 3 });
      for (let i = 0; i < 3; i++) {
        J.proj.push({ tipo: 'onda', duenyo: f, x: f.x + f.mira * 30, y: f.y - 70 * f.s, vx: f.mira * 5, vy: 0, g: 0, r: 40, r0: 40 + i * 6, dmg: 9, stun: 30, emp: 6, vida: 60, retraso: 14 + i * 12, esc: 1, txt: '¡ROCK!', cols: ['#ffffff', '#ffd166', '#ff6b2c', '#e83a2c', '#8f0b4f'] });
      }
      texto('¡CONCIERTO HEAVY!', f.x, f.y - 140, '#ff6b2c', 2);
      destello('#ff6b2c', 10); J.temblor = 18;
    },
  },
  pascu: {
    // Cerbatana: sopla tres dardos seguidos, rapidísimos
    especial(f) {
      for (let i = 0; i < 3; i++) {
        J.proj.push({ tipo: 'dardo', duenyo: f, x: f.x + f.mira * 40, y: f.y - f.alto + 23 + (i - 1) * 3, vx: f.mira * 8.5, vy: 0, g: 0, r: 9, dmg: 3.5, stun: 14, retraso: i * 6 });
      }
      texto('¡FIUU!', f.x, f.y - 136 * f.s, '#fff6c0', 3);
    },
    // Paella: lanza una paellera gigante girando que cae encima del rival
    super(f) {
      const r = rivalDe(f), x0 = f.x + f.mira * 20, y0 = f.y - 110 * f.s, g = 0.2, vy0 = -5;
      const ty = r.y - r.alto, t = (-vy0 + Math.sqrt(Math.max(0, vy0 * vy0 + 2 * g * (ty - y0)))) / g;
      J.proj.push({ tipo: 'paella', duenyo: f, x: x0, y: y0, vx: (r.x - x0) / Math.max(10, t), vy: vy0, g, r: 44, dmg: 25 });
      texto('¡A COMER PAELLA!', f.x, f.y - 140, '#ffd23f', 3);
      destello('#fff0a0', 8);
    },
  },
  paquita: {
    // Verduras: tomates, zanahorias, berenjenas y lechugas en abanico
    especial(f) {
      [[3.4, -4.2], [4.2, -3.0], [5.0, -1.8], [5.6, -0.6]].forEach(([vx, vy], i) => {
        J.proj.push({ tipo: 'verdura', duenyo: f, color: Math.floor(Math.random() * 4), x: f.x + f.mira * 20, y: f.y - 90 * f.s, vx: f.mira * vx, vy, g: 0.15, r: 13, dmg: 3, stun: 16, retraso: i * 3 });
      });
      texto('¡A COMER VERDURA!', f.x, f.y - 136 * f.s, '#7ccc4a', 2);
    },
    // Coca de chocolate: una coca enorme vuela y se estampa en la cara del rival
    super(f) {
      const r = rivalDe(f), x0 = f.x + f.mira * 20, y0 = f.y - 100 * f.s, g = 0.2, vy0 = -6;
      const ty = r.y - r.alto + 20, t = (-vy0 + Math.sqrt(Math.max(0, vy0 * vy0 + 2 * g * (ty - y0)))) / g;
      J.proj.push({ tipo: 'coca', duenyo: f, x: x0, y: y0, vx: (r.x - x0) / Math.max(10, t), vy: vy0, g, r: 34, dmg: 24, stun: 70, emp: 4 });
      texto('¡COCA DE CHOCOLATE!', f.x, f.y - 140, '#f4d088', 2);
      destello('#f4d088', 8);
    },
  },
  ferran: {
    // Peines: lanza dos que giran; el que los recibe se queda atontado
    especial(f) {
      [[5.6, -1.2], [6.2, -0.4]].forEach(([vx, vy], i) => {
        J.proj.push({ tipo: 'peine', duenyo: f, x: f.x + f.mira * 18, y: f.y - 84 * f.s, vx: f.mira * vx, vy, g: 0.04, r: 10, dmg: 3.5, stun: 16, retraso: i * 8 });
      });
      texto('¡AHÍ VA UNO!', f.x, f.y - 136 * f.s, '#d8e8c8', 2);
    },
    // Pirueta en patines: se calza los patines y va girando contra el rival
    super(f) {
      f.golpePat = false;
      f.cambia('patines');
      texto('¡A PATINAR!', f.x, f.y - 140, '#ffa0d0', 3);
      destello('#ffa0d0', 8);
    },
  },
  // ---------------- Grupo C ----------------
  victor: {
    // Patines: lanza sus dos patines girando a toda velocidad
    especial(f) {
      [[6.5, -1.6], [7.2, -0.6]].forEach(([vx, vy], i) => {
        J.proj.push({ tipo: 'patin', duenyo: f, x: f.x + f.mira * 20, y: f.y - 70 * f.s, vx: f.mira * vx, vy, g: 0.06, r: 13, dmg: 4.5, stun: 18, retraso: i * 7 });
      });
      texto('¡AHÍ VAN!', f.x, f.y - 136 * f.s, '#ffa0d0', 3);
    },
    // Backflip mortal: se agacha, da un mortal hacia atrás enorme y cae encima del rival
    super(f) { f.cambia('backflip'); texto('¡BACKFLIP MORTAL!', f.x, f.y - 140, '#ffffff', 3); destello('#ffa0d0', 8); },
  },
  joan: {
    // Música: notas de colores que van bailando hacia el rival
    especial(f) {
      for (let i = 0; i < 4; i++) {
        J.proj.push({ tipo: 'notac', color: i % 3, duenyo: f, x: f.x + f.mira * 22, y: f.y - 70 * f.s - (i % 2) * 12, vx: f.mira * 4.4, vy: 0, g: 0, r: 11, dmg: 2.8, stun: 14, fase: i * 1.4, retraso: i * 5 });
      }
      texto('¡DO, RE, MI!', f.x, f.y - 136 * f.s, '#9ac4ff', 3);
    },
    // Superguerrero: se carga de energía dorada y embiste
    super(f) { f.golpeG = false; f.cambia('guerrero'); },
  },
  teresa: {
    // Pirueta: da una vuelta bailando y suelta estrellas
    especial(f) {
      for (let i = 0; i < 3; i++) {
        J.proj.push({ tipo: 'estrella', color: i, duenyo: f, x: f.x + f.mira * 22, y: f.y - 80 * f.s, vx: f.mira * (4 + i * 0.6), vy: 0, g: 0, r: 12, dmg: 3.2, stun: 16, fase: i * 2, retraso: 8 + i * 4 });
      }
      texto('¡PIRUETA!', f.x, f.y - 136 * f.s, '#ffa8d4', 3);
    },
    // Rondada flick flack asesina: rondada y tres flick flacks seguidos hacia el rival
    super(f) { f.cambia('flickflack'); texto('¡RONDADA FLICK FLACK!', f.x, f.y - 140, '#ff5aa8', 2); destello('#ff5aa8', 8); },
  },
  nico: {
    // Pico volador: lanza su pico de construcción dando vueltas
    especial(f) {
      J.proj.push({ tipo: 'pico', duenyo: f, x: f.x + f.mira * 20, y: f.y - 80 * f.s, vx: f.mira * 6, vy: -1.5, g: 0.06, r: 16, dmg: 8, stun: 20 });
      texto('¡PICO!', f.x, f.y - 136 * f.s, '#8ab8ff', 3);
    },
    // Acrobacias: tres volteretas seguidas encima del rival
    super(f) { f.cambia('acro'); texto('¡ACROBACIAS!', f.x, f.y - 140, '#8ab8ff', 3); destello('#8ab8ff', 8); },
  },
  // ---------------- Grupo D ----------------
  alba: {
    // Canta: le salen notas musicales de la boca que van bailando hacia el rival
    especial(f) {
      for (let i = 0; i < 5; i++) {
        J.proj.push({ tipo: 'notac', color: i % 3, duenyo: f, x: f.x + f.mira * 14, y: f.y - f.alto + 30 - (i % 2) * 8, vx: f.mira * 4.2, vy: 0, g: 0, r: 11, dmg: 2.4, stun: 14, fase: i * 1.2, retraso: i * 5 });
      }
      texto(pick(['¡LA, LA, LAAA!', '¡TRA LA LAAA!', '¡LALALÁ!']), f.x, f.y - 136 * f.s, '#ffe03a', 2);
    },
    // Fórmula 1: un coche de carreras sale de detrás y atropella al rival
    super(f) { f.coche = null; f.cambia('f1'); texto('¡FÓRMULA 1!', f.x, f.y - 140, '#ff5a4a', 3); destello('#ff5a4a', 8); },
  },
  mar: {
    // Rotuladores: lanza tres rotuladores de colores
    especial(f) {
      for (let i = 0; i < 3; i++) {
        J.proj.push({ tipo: 'rotulador', color: i, duenyo: f, x: f.x + f.mira * 24, y: f.y - (70 + i * 8) * f.s, vx: f.mira * (6.5 - i * 0.4), vy: -0.3 + i * 0.2, g: 0.02, r: 10, dmg: 3.2, stun: 14, retraso: i * 6 });
      }
      texto('¡ROTULADORES!', f.x, f.y - 136 * f.s, '#6aa0ff', 2);
    },
    // Gondolero: lanza un gondolero de Venecia, con su remo y su sombrero, que cae girando sobre el rival
    super(f) {
      const r = rivalDe(f), x0 = f.x + f.mira * 20, y0 = f.y - 110 * f.s, g = 0.2, vy0 = -6;
      const ty = r.y - r.alto, t = (-vy0 + Math.sqrt(Math.max(0, vy0 * vy0 + 2 * g * (ty - y0)))) / g;
      J.proj.push({ tipo: 'gondolero', duenyo: f, x: x0, y: y0, vx: (r.x - x0) / Math.max(10, t), vy: vy0, g, r: 34, dmg: 25 });
      texto('¡O SOLE MÍO!', f.x, f.y - 140, '#6ab8f0', 3);
      destello('#a8e0ff', 8);
    },
  },
  marco: {
    // Bolas de fuego: dos bolas seguidas
    especial(f) {
      for (let i = 0; i < 2; i++) {
        J.proj.push({ tipo: 'fuego', duenyo: f, x: f.x + f.mira * 26, y: f.y - 70 * f.s, vx: f.mira * 5.5, vy: 0, g: 0, r: 13, dmg: 5, stun: 18, retraso: i * 12 });
      }
      texto('¡BOLA DE FUEGO!', f.x, f.y - 136 * f.s, '#ff9a00', 2);
    },
    // Volteretas laterales: cuatro ruedas seguidas hacia el rival
    super(f) { f.cambia('laterales'); texto('¡VOLTERETAS!', f.x, f.y - 140, '#ffb03a', 3); destello('#ffb03a', 8); },
  },
};
