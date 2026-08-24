// Palette restreinte et professionnelle (pas de couleurs vives aléatoires).
// Chaque cours se voit attribuer une couleur stable, dérivée de son nom.
const PALETTE = [
  { bar: '#2F8F7A', bg: '#E4F2EE', text: '#1F5F51' }, // vert ardoise (accent)
  { bar: '#3A5A8C', bg: '#E6ECF6', text: '#28406B' }, // bleu encre
  { bar: '#C97A2B', bg: '#FBEEDF', text: '#8C5419' }, // ambre
  { bar: '#8C5FA8', bg: '#F1E9F6', text: '#5F3E75' }, // prune
  { bar: '#B5533C', bg: '#F7E7E3', text: '#7C3A29' }, // brique
  { bar: '#4C8AA0', bg: '#E5F1F4', text: '#33606E' }, // cyan sourd
  { bar: '#6B7F3A', bg: '#EDF1E1', text: '#4A5828' }, // olive
];

function hash(str) {
  let h = 0;
  for (let i = 0; i < str.length; i++) {
    h = (h << 5) - h + str.charCodeAt(i);
    h |= 0;
  }
  return Math.abs(h);
}

export function colorFor(key) {
  if (!key) return PALETTE[0];
  return PALETTE[hash(key) % PALETTE.length];
}
