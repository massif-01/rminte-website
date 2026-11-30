(() => {
  const button = document.querySelector('[data-service-menu]');
  const menu = document.getElementById(button.getAttribute('aria-controls'));
  const close = menu.querySelector('.menu-close');
  const mobile = matchMedia('(max-width: 1120px)');

  button.addEventListener('click', () => {
    menu.showModal();
    button.setAttribute('aria-expanded', 'true');
    menu.scrollTop = 0;
    close.focus({ preventScroll: true });
    requestAnimationFrame(() => {
      if (menu.open) menu.classList.add('active');
    });
  });
  close.addEventListener('click', () => menu.close());
  menu.querySelector('.mobile-links').addEventListener('click', event => {
    if (event.target.closest('a')) menu.close();
  });
  menu.addEventListener('close', () => {
    menu.classList.remove('active');
    button.setAttribute('aria-expanded', 'false');
    if (mobile.matches) button.focus({ preventScroll: true });
  });
  mobile.addEventListener('change', () => {
    if (!mobile.matches && menu.open) menu.close();
  });
})();
