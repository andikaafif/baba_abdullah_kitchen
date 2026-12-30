/**
 * "Fly to cart" feedback: a copy of the product photo arcs from the card to
 * the cart icon. Elements opt in by carrying `data-cart-anchor`, so the same
 * call works for the desktop app bar, the mobile bottom bar and the menu FAB.
 */

const DURATION = 700;

/** Material's emphasized-decelerate curve, so the motion matches the theme. */
const EASING = 'cubic-bezier(0.2, 0, 0, 1)';

function reduceMotion(): boolean {
  return window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false;
}

/** The first visible cart icon on screen. Fixed elements win over scrolled ones. */
function findCartAnchor(): HTMLElement | null {
  const anchors = Array.from(document.querySelectorAll<HTMLElement>('[data-cart-anchor]'));
  return anchors.find((el) => el.offsetParent !== null) ?? null;
}

export function flyToCart(imageSrc: string, fromEl: HTMLElement | null): void {
  if (!imageSrc || !fromEl || reduceMotion()) return;
  const anchor = findCartAnchor();
  if (!anchor) return;

  const from = fromEl.getBoundingClientRect();
  const to = anchor.getBoundingClientRect();

  const flyer = document.createElement('img');
  flyer.src = imageSrc;
  flyer.alt = '';
  flyer.setAttribute('aria-hidden', 'true');
  Object.assign(flyer.style, {
    position: 'fixed',
    left: `${from.left}px`,
    top: `${from.top}px`,
    width: `${from.width}px`,
    height: `${from.height}px`,
    objectFit: 'cover',
    borderRadius: '12px',
    pointerEvents: 'none',
    zIndex: '2000',
    willChange: 'transform, opacity',
  } as CSSStyleDeclaration);
  document.body.appendChild(flyer);

  // Land on the cart icon's centre, shrinking to its size along the way.
  const scale = Math.max(0.12, to.width / Math.max(from.width, 1));
  const dx = to.left + to.width / 2 - (from.left + from.width / 2);
  const dy = to.top + to.height / 2 - (from.top + from.height / 2);

  const animation = flyer.animate(
    [
      { transform: 'translate(0, 0) scale(1)', opacity: 1, offset: 0 },
      // Mid-flight arc so the path reads as a toss, not a straight slide.
      {
        transform: `translate(${dx * 0.5}px, ${dy * 0.5 - from.height * 0.35}px) scale(${(1 + scale) / 2})`,
        opacity: 1,
        offset: 0.55,
      },
      { transform: `translate(${dx}px, ${dy}px) scale(${scale})`, opacity: 0, offset: 1 },
    ],
    { duration: DURATION, easing: EASING, fill: 'forwards' }
  );

  const cleanup = () => flyer.remove();
  animation.onfinish = cleanup;
  // Never leave a stray node if the animation is cancelled or interrupted.
  animation.oncancel = cleanup;
  window.setTimeout(cleanup, DURATION + 200);
}
