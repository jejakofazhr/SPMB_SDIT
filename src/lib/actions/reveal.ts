export interface RevealOptions {
  delay?: number;
}

export function reveal(node: HTMLElement, options: RevealOptions = {}) {
  if (typeof window === 'undefined' || typeof IntersectionObserver === 'undefined') {
    return {};
  }

  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
    return {};
  }

  // Skip hiding elements already inside the initial viewport to preserve instant first paint.
  const rect = node.getBoundingClientRect();
  if (rect.top < window.innerHeight * 0.94) {
    return {};
  }

  const delayMs = Math.max(0, Math.min(options.delay ?? 0, 240));
  if (delayMs > 0) {
    node.style.setProperty('--reveal-delay', `${delayMs}ms`);
  }
  node.classList.add('reveal-pending');

  const observer = new IntersectionObserver(
    (entries) => {
      for (const entry of entries) {
        if (entry.isIntersecting) {
          node.classList.add('reveal-visible');
          node.classList.remove('reveal-pending');
          observer.unobserve(node);
        }
      }
    },
    { threshold: 0.08, rootMargin: '0px 0px -32px 0px' }
  );

  observer.observe(node);

  return {
    destroy() {
      observer.disconnect();
    }
  };
}
