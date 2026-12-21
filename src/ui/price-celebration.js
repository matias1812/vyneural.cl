import './price-celebration.css';

// Each price gets one short celebration when it is actually on screen.
export function celebratePrice(element) {
  if (!element || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  if (!('IntersectionObserver' in window)) {
    element.classList.add('price-celebration-visible');
    return;
  }
  const observer = new IntersectionObserver(entries => {
    if (!element.isConnected || entries.some(entry => entry.isIntersecting)) {
      if (element.isConnected) element.classList.add('price-celebration-visible');
      observer.disconnect();
    }
  }, { threshold: 0.5 });
  observer.observe(element);
}
