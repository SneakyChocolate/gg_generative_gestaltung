const KEY_HELP = 'KeyH';

const GROUPS = [
  ['Fliegen (Standard)', [
    ['Klick', 'Maus fangen (Umschauen)'],
    ['W A S D', 'Bewegen'],
    ['Space / Shift', 'Hoch / runter'],
  ]],
  ['Fisch folgen', [
    ['C', 'Follow-Modus an/aus'],
    ['V', 'First / Third Person'],
    ['N', 'Nächster Fisch'],
    ['Mausrad', 'Zoom (Abstand / Sichtfeld)'],
  ]],
  ['Kamerapfad', [
    ['K', 'Checkpoint setzen'],
    ['L', 'Pfad abspielen / stoppen'],
    ['X', 'Pfad löschen'],
    ['E', 'Pfad exportieren (bei offenem Debug-Panel)'],
  ]],
  ['Darstellung', [
    ['P', 'Postprocessing an/aus'],
    ['M', 'Material: Physical / Matcap'],
    ['G', 'Räuber-Glühen an/aus'],
    ['T', 'Fische Tempo: 100% → 20% → Stopp (Debug-Panel: fish speed, fein)'],
  ]],
  ['Effekte (vorher/nachher)', [
    ['1', 'Tiefenabsorption'],
    ['2', "Snell's Window (Oberfläche)"],
    ['3', 'Banking (Kurvenneigung)'],
    ['4', 'Caustics auf Fischen fein / grob'],
    ['5', 'Strömung (Curl-Noise)'],
    ['6', 'Lichtdurchlässige Blätter (Subsurface)'],
    ['7', 'Caustics auf Fischen an / aus'],
    ['8', 'Fresnel-Rand auf Fischen an / aus'],
  ]],
  ['Overlays', [
    ['H', 'Diese Hilfe'],
    ['O', 'Debug-Panel'],
    ['F', 'Performance-Overlay'],
    ['B', 'Benchmark 10 s'],
  ]],
];

export function createHelp() {
  const root = document.createElement('div');
  root.id = 'help';
  root.hidden = true;
  root.innerHTML = GROUPS.map(([title, rows]) =>
    `<h3>${title}</h3>${rows.map(([key, text]) => `<div><kbd>${key}</kbd>${text}</div>`).join('')}`,
  ).join('');
  document.body.append(root);

  addEventListener('keydown', e => {
    if (!e.repeat && e.code === KEY_HELP) root.hidden = !root.hidden;
  });
}
