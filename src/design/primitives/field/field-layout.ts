/* Mark actual layout, not class-name conventions. Shared by canonical Fields.
 * One observer per type, reference-counted parents, no polling or value reads. */
const parents = new Map<HTMLElement, number>();
let resizeObserver: ResizeObserver | undefined;
let mutationObserver: MutationObserver | undefined;
let frame = 0;
function update(parent: HTMLElement) {
  const style = getComputedStyle(parent);
  const row = ['grid', 'inline-grid'].includes(style.display) ||
    (['flex', 'inline-flex'].includes(style.display) && ['row', 'row-reverse'].includes(style.flexDirection));
  const value = row ? 'row' : 'stack';
  if (parent.dataset.fieldLayout !== value) parent.dataset.fieldLayout = value;
}
function refresh() {
  cancelAnimationFrame(frame);
  frame = requestAnimationFrame(() => parents.forEach((_, parent) => update(parent)));
}
export function registerFieldLayout(parent: HTMLElement) {
  if (!parents.size) {
    resizeObserver = new ResizeObserver(entries => entries.forEach(entry => update(entry.target as HTMLElement)));
    mutationObserver = new MutationObserver(refresh);
    window.addEventListener('resize', refresh);
  }
  const count = parents.get(parent) ?? 0;
  parents.set(parent, count + 1);
  if (!count) {
    resizeObserver?.observe(parent);
    mutationObserver?.observe(parent, {attributes:true, attributeFilter:['class','style']});
  }
  update(parent);
  return () => {
    const remaining = (parents.get(parent) ?? 1) - 1;
    if (remaining) parents.set(parent, remaining);
    else {
      parents.delete(parent);
      resizeObserver?.unobserve(parent);
      delete parent.dataset.fieldLayout;
      // MutationObserver has no per-target unobserve: rebuild remaining targets.
      mutationObserver?.disconnect();
      parents.forEach((_, target) => mutationObserver?.observe(target, {attributes:true, attributeFilter:['class','style']}));
    }
    if (!parents.size) {
      resizeObserver?.disconnect();mutationObserver?.disconnect();
      resizeObserver=undefined;mutationObserver=undefined;
      cancelAnimationFrame(frame);window.removeEventListener('resize', refresh);
    }
  };
}
