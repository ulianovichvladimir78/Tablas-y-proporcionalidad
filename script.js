(() => {
  'use strict';

  // ========= Utilidades numéricas =========
  // Acepta: 2, 2.5, 2,5, 1/2, 1 1/2, 1-1/2 (común en algunos teclados)
  function parseNumber(input){
    if (input == null) return NaN;
    let s = String(input).trim();
    if (!s) return NaN;

    // Normaliza separadores
    s = s.replace(',', '.').replace('−','-');

    // Quita unidades comunes si el alumno las escribe
    s = s.replace(/\b(kg|kgr|kilogramos?|g|gr|tazas?|cucharadas?)\b/gi, '').trim();

    // "1-1/2" => "1 1/2"
    s = s.replace(/^(\d+)\s*-\s*(\d+)\s*\/\s*(\d+)$/,'$1 $2/$3');

    // Mixto "1 1/2"
    const mixed = s.match(/^(-?\d+)\s+(\d+)\s*\/\s*(\d+)$/);
    if (mixed){
      const whole = Number(mixed[1]);
      const num = Number(mixed[2]);
      const den = Number(mixed[3]);
      if (!Number.isFinite(whole) || !Number.isFinite(num) || !Number.isFinite(den) || den === 0) return NaN;
      return whole + (whole >= 0 ? 1 : -1) * (num/den);
    }

    // Fracción "a/b"
    const frac = s.match(/^(-?\d+)\s*\/\s*(\d+)$/);
    if (frac){
      const num = Number(frac[1]);
      const den = Number(frac[2]);
      if (!Number.isFinite(num) || !Number.isFinite(den) || den === 0) return NaN;
      return num/den;
    }

    // Decimal / entero
    const n = Number(s);
    return Number.isFinite(n) ? n : NaN;
  }

  function approxEqual(a,b,tol=1e-6){
    return Math.abs(a-b) <= tol;
  }

  // ========= Formateo visual (fracciones Unicode) =========
  // Objetivo: si el alumno escribe "3 3/4" o "3  3/4", al acertar se muestre como: **3** ¾
  // (entero en negrita + fracción Unicode cuando aplique).
  const FRACTIONS_UNI = {
    '1/2': '½',
    '1/4': '¼',
    '3/4': '¾'
  };

  function toUnicodeFraction(num, den){
    const key = `${num}/${den}`;
    return FRACTIONS_UNI[key] || key;
  }

  // Devuelve HTML para mostrar mixtos con entero en negrita.
  // Acepta espacios múltiples: "3  3/4".
  function prettyHTMLFromText(text){
    const s = String(text ?? '').trim();
    if (!s) return '';

    // Mixto: entero + fracción
    const mixed = s.match(/^(-?\d+)\s+(\d+)\s*\/\s*(\d+)$/);
    if (mixed){
      const whole = mixed[1];
      const num = mixed[2];
      const den = mixed[3];
      const uni = toUnicodeFraction(num, den);
      return `<strong>${whole}</strong>&nbsp;${uni}`;
    }

    // Fracción simple
    const frac = s.match(/^(-?\d+)\s*\/\s*(\d+)$/);
    if (frac){
      const num = frac[1];
      const den = frac[2];
      return toUnicodeFraction(num, den);
    }

    // Entero / decimal
    return s;
  }

  // Formateo bonito de fracciones típicas (1/8, 1/4, 1/2, 3/4, 1 1/2, etc.)
  const commonDens = [2,3,4,5,6,8,10,12,16];
  function formatSmart(x){
    if (!Number.isFinite(x)) return '';
    const sign = x < 0 ? '-' : '';
    const ax = Math.abs(x);

    // Si es casi entero
    const rInt = Math.round(ax);
    if (Math.abs(ax - rInt) < 1e-8) return sign + String(rInt);

    // Busca fracción común para parte fraccionaria
    const whole = Math.floor(ax);
    const frac = ax - whole;

    let best = null;
    for (const den of commonDens){
      const num = Math.round(frac * den);
      if (num === 0) continue;
      const val = num/den;
      const err = Math.abs(frac - val);
      if (err < 1e-6){
        best = {num, den};
        break;
      }
      if (!best || err < best.err){
        best = {num, den, err};
      }
    }

    // Si no es fracción común, usa decimal con 2
    if (!best || best.err > 5e-3){
      const dec = Math.round(ax*100)/100;
      return sign + (String(dec).replace(/\.00$/,''));
    }

    // Reduce fracción
    let num = best.num, den = best.den;
    const g = gcd(num, den);
    num/=g; den/=g;

    if (whole === 0){
      return sign + `${num}/${den}`;
    }
    return sign + `${whole} ${num}/${den}`;
  }

  function gcd(a,b){
    a = Math.abs(a); b = Math.abs(b);
    while (b){ const t = a % b; a = b; b = t; }
    return a || 1;
  }

  // ========= Problemas (tabla) =========
  // Cada problema define un caso base (personasBase) y cantidadesBase por ingrediente.
  // Unidades se muestran en el encabezado; el alumno captura solo números/fracciones.
  const problems = [
    {
      title: 'Problema 1 de 2',
      subtitle: 'Completa la tabla para preparar un pastel según el número de personas.',
      basePeople: 4,
      rows: [4, 6, 8, 10, 12],
      columns: [
        { key:'papas', label:'Papas', unit:'kg', base: 1 },
        { key:'carne', label:'Carne', unit:'kg', base: 0.5 },
        { key:'cebollas', label:'Cebollas', unit:'kg', base: 1.5 },
        { key:'huevos', label:'Huevos duros', unit:'', base: 2 },
        { key:'queso', label:'Queso rallado', unit:'kg', base: 0.125 },
        { key:'aceite', label:'Cucharadas de aceite', unit:'', base: 4 },
        { key:'mantequilla', label:'Cucharadas de mantequilla', unit:'', base: 4 },
        { key:'leche', label:'Tazas de leche', unit:'', base: 1 }
      ]
    },
    {
      title: 'Problema 2 de 2',
      subtitle: 'Nuevo caso base: completa la tabla y verifica tus resultados.',
      basePeople: 4,
      rows: [4, 6, 8, 10, 12],
      columns: [
        { key:'papas', label:'Papas', unit:'kg', base: 0.75 },     // 3/4
        { key:'carne', label:'Carne', unit:'kg', base: 0.25 },     // 1/4
        { key:'cebollas', label:'Cebollas', unit:'kg', base: 1 },  // 1
        { key:'huevos', label:'Huevos duros', unit:'', base: 1 },
        { key:'queso', label:'Queso rallado', unit:'kg', base: 0.25 },
        { key:'aceite', label:'Cucharadas de aceite', unit:'', base: 3 },
        { key:'mantequilla', label:'Cucharadas de mantequilla', unit:'', base: 2 },
        { key:'leche', label:'Tazas de leche', unit:'', base: 0.5 } // 1/2
      ]
    }
  ];

  // ========= Estado =========
  const els = {
    btnOpen: document.getElementById('btnOpen'),
    btnReset: document.getElementById('btnReset'),
    btnClose: document.getElementById('btnClose'),
    overlay: document.getElementById('excelOverlay'),
    table: document.getElementById('ingredientTable'),
    hint: document.getElementById('hintText'),
    progressText: document.getElementById('progressText'),
    timeText: document.getElementById('timeText'),
    problemTitle: document.getElementById('problemTitle'),
    problemSub: document.getElementById('problemSub'),
    btnNextProblem: document.getElementById('btnNextProblem'),
    completeOverlay: document.getElementById('completeOverlay'),
    btnRestart: document.getElementById('btnRestart')
  };

  let timerId = null;
  let startMs = 0;

  let pIndex = 0;
  let answerMap = new Map(); // key => {expected:number, inputEl:HTMLInputElement, solved:boolean}
  let totalCells = 0;

  function openOverlay(){
    els.overlay.classList.add('show');
    els.overlay.setAttribute('aria-hidden','false');
  }
  function closeOverlay(){
    els.overlay.classList.remove('show');
    els.overlay.setAttribute('aria-hidden','true');
  }

  function startTimer(){
    stopTimer();
    startMs = Date.now();
    timerId = setInterval(() => {
      const t = Date.now() - startMs;
      const sec = Math.floor(t/1000);
      const mm = String(Math.floor(sec/60)).padStart(2,'0');
      const ss = String(sec%60).padStart(2,'0');
      els.timeText.textContent = `${mm}:${ss}`;
    }, 250);
  }
  function stopTimer(){
    if (timerId){ clearInterval(timerId); timerId = null; }
  }

  function resetAll(){
    pIndex = 0;
    els.completeOverlay.classList.remove('show');
    els.completeOverlay.setAttribute('aria-hidden','true');
    els.btnNextProblem.disabled = true;
    buildProblem();
    els.progressText.textContent = `0 / ${totalCells}`;
    els.timeText.textContent = '00:00';
    startTimer();
  }

  function buildProblem(){
    answerMap.clear();
    els.btnNextProblem.disabled = true;

    const p = problems[pIndex];
    els.problemTitle.textContent = p.title;
    els.problemSub.textContent = p.subtitle;

    // Construye tabla
    const thead = document.createElement('thead');
    const trh = document.createElement('tr');

    const th0 = document.createElement('th');
    th0.textContent = 'Cantidad de personas';
    trh.appendChild(th0);

    for (const col of p.columns){
      const th = document.createElement('th');
      th.innerHTML = `${col.label}${col.unit ? `<span class="unit">(${col.unit})</span>` : ''}`;
      trh.appendChild(th);
    }
    thead.appendChild(trh);

    const tbody = document.createElement('tbody');

    totalCells = 0;

    for (const people of p.rows){
      const factor = people / p.basePeople;
      const tr = document.createElement('tr');

      const tdPeople = document.createElement('td');
      tdPeople.className = 'people';
      tdPeople.textContent = String(people);
      tr.appendChild(tdPeople);

      for (const col of p.columns){
        const expected = col.base * factor;
        const td = document.createElement('td');

        const key = `${pIndex}|${people}|${col.key}`;
        if (people === p.basePeople){
          td.className = 'base';
          td.textContent = formatSmart(expected);
        } else {
          totalCells++;
          const input = document.createElement('input');
          input.type = 'text';
          input.inputMode = 'decimal';
          input.autocomplete = 'off';
          input.spellcheck = false;
          input.className = 'cell-input';
          input.setAttribute('data-key', key);
          input.setAttribute('aria-label', `${col.label} para ${people} personas`);

          // Placeholder con pista (opcional)
          input.placeholder = '';

          input.addEventListener('keydown', (ev) => {
            if (ev.key === 'Enter'){
              ev.preventDefault();
              validateCell(key);
              // Avanza al siguiente input no resuelto
              focusNextUnsolved(key);
            }
          });
          input.addEventListener('blur', () => validateCell(key));
          input.addEventListener('input', () => {
            // quitar colores mientras escribe
            input.classList.remove('ok','bad');
          });

          td.appendChild(input);
          answerMap.set(key, { expected, inputEl: input, tdEl: td, solved: false });
        }

        tr.appendChild(td);
      }
      tbody.appendChild(tr);
    }

    // Render
    els.table.innerHTML = '';
    els.table.appendChild(thead);
    els.table.appendChild(tbody);

    // Progreso
    els.progressText.textContent = `0 / ${totalCells}`;

    // Enfoca primer input
    const first = els.table.querySelector('input.cell-input');
    if (first) setTimeout(() => first.focus(), 30);
  }

  function validateCell(key){
    const entry = answerMap.get(key);
    if (!entry) return;

    const input = entry.inputEl;
    const td = entry.tdEl;
    const val = parseNumber(input.value);

    if (!Number.isFinite(val)){
      input.classList.remove('ok');
      if (input.value.trim() !== '') input.classList.add('bad');
      updateProgress();
      return;
    }

    const ok = approxEqual(val, entry.expected, 1e-4);

    input.classList.toggle('ok', ok);
    input.classList.toggle('bad', !ok);

    if (ok && !entry.solved){
      entry.solved = true;
      // Evita que el algoritmo de enfoque intente volver a esta celda.
      input.disabled = true;

      // Mostrar con fracción Unicode y entero en negrita cuando aplique.
      // Se basa en lo que escribió el alumno (por ejemplo "3  3/4") y, si no coincide,
      // usa el valor esperado.
      const raw = input.value;
      const fallback = formatSmart(entry.expected);
      const html = prettyHTMLFromText(raw) || prettyHTMLFromText(fallback);

      const display = document.createElement('div');
      display.className = 'cell-display ok';
      display.innerHTML = html;

      // Reemplaza el input por un display (así podemos poner negrita parcial).
      if (td){
        td.innerHTML = '';
        td.appendChild(display);
      } else {
        // Fallback extremo: deja el input.
        input.value = fallback;
        input.disabled = true;
      }
    }

    updateProgress();
  }

  function updateProgress(){
    let solved = 0;
    for (const v of answerMap.values()){
      if (v.solved) solved++;
    }
    els.progressText.textContent = `${solved} / ${totalCells}`;

    const allDone = solved === totalCells && totalCells > 0;
    els.btnNextProblem.disabled = !allDone;

    if (allDone){
      els.hint.textContent = '¡Tabla completa! Puedes pasar al siguiente problema.';
    } else {
      els.hint.textContent = 'Escribe números (también puedes usar fracciones como 1/2 o 1 1/2).';
    }
  }

  function focusNextUnsolved(currentKey){
    const keys = Array.from(answerMap.keys());
    const idx = keys.indexOf(currentKey);
    if (idx === -1) return;

    // busca hacia adelante
    for (let i = idx+1; i < keys.length; i++){
      const e = answerMap.get(keys[i]);
      if (e && !e.solved && !e.inputEl.disabled){
        e.inputEl.focus();
        return;
      }
    }
    // o desde el inicio
    for (let i = 0; i < keys.length; i++){
      const e = answerMap.get(keys[i]);
      if (e && !e.solved && !e.inputEl.disabled){
        e.inputEl.focus();
        return;
      }
    }
  }

  function nextProblem(){
    // Si ya es el último, completa ODA
    if (pIndex >= problems.length - 1){
      stopTimer();
      closeOverlay();
      els.completeOverlay.classList.add('show');
      els.completeOverlay.setAttribute('aria-hidden','false');
      return;
    }
    pIndex++;
    buildProblem();
  }

  // ========= Eventos UI =========
  els.btnOpen.addEventListener('click', () => {
    openOverlay();
    // Si es primer arranque
    if (!timerId && els.timeText.textContent === '00:00'){
      startTimer();
    }
    // Asegura tabla construida
    if (!els.table.querySelector('tbody')){
      buildProblem();
    }
  });

  els.btnClose.addEventListener('click', closeOverlay);
  els.overlay.addEventListener('click', (ev) => {
    if (ev.target === els.overlay) closeOverlay();
  });

  els.btnReset.addEventListener('click', resetAll);
  els.btnRestart.addEventListener('click', resetAll);

  els.btnNextProblem.addEventListener('click', () => {
    // Solo avanza si está habilitado
    if (!els.btnNextProblem.disabled) nextProblem();
  });

  // Inicializa
  buildProblem();
})();
