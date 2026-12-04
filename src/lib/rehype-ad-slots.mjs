// Inserts reserved ad-slot placeholders into rendered article HTML at fixed paragraph positions
// (after paragraph 3 = native, after paragraph 8 = 300x250, then every 8 paragraphs on long pieces).
// Markup matches components/AdSlot.astro so the reserved height is identical (zero layout shift).
const slot = (type, id) => ({
  type: 'element', tagName: 'aside',
  properties: { className: ['ad-slot', `ad-${type}`], 'data-ad-type': type, 'data-ad-id': id, ariaLabel: 'Advertisement' },
  children: [
    { type: 'element', tagName: 'span', properties: { className: ['ad-label'] }, children: [{ type: 'text', value: 'Advertisement' }] },
    { type: 'element', tagName: 'div', properties: { className: ['ad-box'] }, children: [] },
  ],
});
export default function rehypeAdSlots() {
  return (tree) => {
    const out = []; let p = 0; let n = 0;
    const total = tree.children.filter((c) => c.type === 'element' && c.tagName === 'p').length;
    for (const node of tree.children) {
      out.push(node);
      if (node.type === 'element' && node.tagName === 'p') {
        p++;
        if (p < total && (p === 3 || (p >= 8 && (p - 8) % 8 === 0))) {
          n++; out.push(slot(p === 3 || n % 2 === 1 ? 'native' : '300x250', `in-article-${n}`));
        }
      }
    }
    tree.children = out;
  };
}
