(function () {
  const modal = document.querySelector('[data-demo-modal]');
  const openButton = document.querySelector('[data-demo-open]');
  const closeButton = document.querySelector('[data-demo-close]');
  const frame = document.getElementById('ts-demo');
  const content = modal.querySelector('.demo-modal-content');
  const desktop = matchMedia('(width > 600px)');
  const page = document.querySelector('main');
  const header = document.querySelector('.site-shell');

  function syncFrame() {
    if (desktop.matches && modal.classList.contains('is-open')) {
      if (!frame.hasAttribute('src')) frame.src = frame.dataset.src;
    } else {
      frame.removeAttribute('src');
    }
  }

  function setOpen(open) {
    if (modal.classList.contains('is-open') === open) return;
    modal.inert = !open;
    modal.classList.toggle('is-open', open);
    modal.setAttribute('aria-hidden', String(!open));
    document.body.classList.toggle('demo-modal-open', open);
    page.inert = open;
    header.inert = open;
    if (open) {
      content.scrollTop = 0;
      syncFrame();
      closeButton.focus({ preventScroll: true });
    } else {
      syncFrame();
      openButton.focus({ preventScroll: true });
    }
  }

  modal.inert = true;
  openButton.addEventListener('click', () => setOpen(true));
  closeButton.addEventListener('click', () => setOpen(false));
  modal.addEventListener('click', event => {
    if (event.target === modal) setOpen(false);
  });
  document.addEventListener('keydown', event => {
    if (!modal.classList.contains('is-open')) return;
    if (event.key === 'Escape') setOpen(false);
  });
  desktop.addEventListener('change', syncFrame);
  addEventListener('message', event => {
    if (event.origin === location.origin && event.source === frame.contentWindow &&
        event.data?.type === 'tianshanos-demo-close') setOpen(false);
  });
})();
