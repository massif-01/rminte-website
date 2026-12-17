const video = document.querySelector('.cs-matrix video');
const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
let visible = false;

function syncPlayback() {
  if (visible && !document.hidden && !reducedMotion.matches) {
    // Scrolling away during startup cancels the pending play request.
    video.play().catch(error => {
      if (error.name !== 'AbortError') throw error;
    });
  } else {
    video.pause();
  }
}

if (!navigator.connection?.saveData) {
  video.addEventListener('playing', () => video.classList.add('is-playing'));
  reducedMotion.addEventListener('change', () => {
    if (reducedMotion.matches) video.classList.remove('is-playing');
    syncPlayback();
  });
  document.addEventListener('visibilitychange', syncPlayback);
  window.addEventListener('load', () => {
    new IntersectionObserver(entries => {
      visible = entries.at(-1).isIntersecting;
      syncPlayback();
    }).observe(video);
  });
}
