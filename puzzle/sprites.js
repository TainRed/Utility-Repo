/* Builds the cat sprite sheet in code (4 frames x 4 animations, 16px each)
   and exposes it to CSS as --sheet. To use your own art, delete this file's
   last 3 lines and set --sheet to url(your.png) in style.css.
   Sheet rows: idle, walk, eat, sad. Cat faces right. */
(() => {
  const COLORS = {
    o: '#4a2f27', // outline
    b: '#e8a06a', // body
    l: '#f7dcb4', // belly
    p: '#e57f8a', // nose
    e: '#2b1b17', // eye
    w: '#7ec8f5', // tear
  };
  const TOP = 3; // blank rows above the cat

  const BASE = [
    '................',
    '..........o...o.',
    '.........obo.obo',
    'ooo......obbbbbo',
    'obo......obbbebo',
    'oboooooooobbbbpo',
    'obobbbbbbooooooo',
    'obbbbbbbbbbbo...',
    'ooobbllllllbo...',
    '..obbllllllbo...',
    '...obooooobo....',
    '...obo...obo....',
    '...ooo...ooo....',
  ];

  const blank = '.'.repeat(16);
  const fresh = () => [...Array(TOP).fill(blank), ...BASE].map(r => r.split(''));

  // write a string into the grid at (row, col) - row counts from the cat's top
  const put = (g, r, c, str) => [...str].forEach((ch, i) => { g[TOP + r][c + i] = ch; });

  // shift a block of the grid down by one pixel (head nod)
  const nod = g => {
    const rows = [1, 2, 3, 4, 5, 6].map(r => g[TOP + r].slice(9, 16));
    rows.forEach((_, i) => put(g, 1 + i, 9, '.......'));
    rows.forEach((row, i) => put(g, 2 + i, 9, row.join('')));
  };

  const tailB     = g => { put(g, 3, 0, '...'); put(g, 4, 0, 'ooo'); };
  const tailDown  = g => { put(g, 3, 0, '...'); put(g, 4, 0, '...'); put(g, 5, 0, '..'); put(g, 6, 0, 'oo'); };
  const tear      = g => put(g, 5, 13, 'w');
  const liftFront = g => { put(g, 10, 10, 'o'); put(g, 11, 9, '...'); put(g, 12, 9, '...'); };
  const liftBack  = g => { put(g, 10, 4, 'o');  put(g, 11, 3, '...'); put(g, 12, 3, '...'); };

  const make = (...fx) => { const g = fresh(); fx.forEach(f => f(g)); return g; };

  const FRAMES = {
    idle: [make(), make(), make(tailB), make(tailB)],
    walk: [make(liftFront), make(tailB), make(liftBack), make()],
    eat:  [make(), make(nod), make(tailB), make(tailB, nod)],
    sad:  [make(tailDown, tear, nod), make(tailDown, nod), make(tailDown, tear, nod), make(tailDown, nod)],
  };
  window.CAT_FRAMES = FRAMES;

  const canvas = document.createElement('canvas');
  canvas.width = 64;
  canvas.height = 64;
  const ctx = canvas.getContext('2d');
  Object.values(FRAMES).forEach((frames, row) =>
    frames.forEach((g, col) =>
      g.forEach((line, y) => line.forEach((ch, x) => {
        if (ch === '.') return;
        ctx.fillStyle = COLORS[ch];
        ctx.fillRect(col * 16 + x, row * 16 + y, 1, 1);
      }))));

  document.documentElement.style.setProperty('--sheet', `url(${canvas.toDataURL()})`);
})();
