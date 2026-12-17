(() => {
    const embedded = parent !== window;
    const disclosure = document.getElementById('demo-disclosure');
    function localizeDisclosure() {
        disclosure.textContent = document.documentElement.lang === 'zh-CN'
            ? '界面演示 · 设备读数和操作均为本地模拟。'
            : 'Interface demo · Device readings and actions are simulated locally.';
    }
    addEventListener('languageChanged', localizeDisclosure);
    localizeDisclosure();

    const retry = document.querySelector('.demo-start-status button');
    const runtime = document.querySelector('script[src$="/runtime.js"]');
    const showRetry = () => { retry.hidden = false; };
    const timeout = setTimeout(showRetry, 20000);
    runtime.addEventListener('error', showRetry);
    addEventListener('appReady', () => clearTimeout(timeout), {once: true});

    const languageMenu = document.getElementById('lang-menu');
    const languageButton = document.querySelector('#lang-switch button');
    const toggleLanguageMenu = window.toggleLanguageMenu;
    const closeLanguageMenu = window.closeLanguageMenu;
    window.toggleLanguageMenu = () => {
        toggleLanguageMenu();
        const open = !languageMenu.matches('.hidden, .closing');
        languageButton.setAttribute('aria-expanded', String(open));
        if (open) languageMenu.querySelector('.active').focus();
    };
    window.closeLanguageMenu = () => {
        if (languageMenu.contains(document.activeElement)) languageButton.focus();
        closeLanguageMenu();
        languageButton.setAttribute('aria-expanded', 'false');
    };
    languageMenu.addEventListener('keydown', event => {
        if (!['ArrowDown', 'ArrowUp'].includes(event.key)) return;
        const options = [...languageMenu.querySelectorAll('button')];
        const current = options.indexOf(document.activeElement);
        const delta = event.key === 'ArrowDown' ? 1 : -1;
        options[(current + delta + options.length) % options.length].focus();
        event.preventDefault();
    });

    document.addEventListener('focusin', event => {
        if (event.target.matches('input[type=password]')) event.target.readOnly = true;
    });

    if (embedded) {
        document.addEventListener('keydown', event => {
            if (event.key === 'Escape' && !event.defaultPrevented &&
                !document.querySelector('.modal:not(.hidden):not(.closing), #lang-menu:not(.hidden):not(.closing)')) {
                parent.postMessage({type: 'tianshanos-demo-close'}, location.origin);
            }
        });
    }
})();
