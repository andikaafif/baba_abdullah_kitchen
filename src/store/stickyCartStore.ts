import { create } from 'zustand';

/** The bits of a product the sticky bar needs to render itself. */
export interface StickyProduct {
  id: string;
  name: string;
  /** Already formatted, because the card owns the selected variant. */
  price: string;
  strikethrough?: string;
  image: string;
}

interface StickyCartStore {
  /** Registered by cards that can actually be added right now. */
  products: Record<string, StickyProduct>;
  /** Which registered product the bar is showing, set by the scroll observer. */
  activeId: string | null;
  register: (product: StickyProduct) => void;
  unregister: (id: string) => void;
  setActive: (id: string | null) => void;
}

/**
 * Bridge between a MenuCard (which owns the variant selection) and the page
 * level sticky bar. Not persisted: it only describes what is on screen.
 */
export const useStickyCartStore = create<StickyCartStore>()((set) => ({
  products: {},
  activeId: null,
  register: (product) =>
    set((s) => ({ products: { ...s.products, [product.id]: product } })),
  unregister: (id) =>
    set((s) => {
      if (!s.products[id]) return s;
      const next = { ...s.products };
      delete next[id];
      return { products: next, activeId: s.activeId === id ? null : s.activeId };
    }),
  setActive: (id) => set((s) => (s.activeId === id ? s : { activeId: id })),
}));

/** Cards listen for this so the bar's button adds the card's current selection. */
export const STICKY_ADD_EVENT = 'bak:sticky-add';

export function requestStickyAdd(id: string) {
  window.dispatchEvent(new CustomEvent(STICKY_ADD_EVENT, { detail: { id } }));
}
