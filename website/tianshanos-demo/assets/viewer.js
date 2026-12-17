const params = new URLSearchParams(location.search);
const language = (params.get('lang') ?? document.body.dataset.lang)?.startsWith('zh') ? 'zh' : 'en';
const chinese = language === 'zh';
const frame = document.getElementById('demo-preview');
const route = document.body.dataset.route;
const desktop = matchMedia('(width > 600px)');

document.documentElement.lang = chinese ? 'zh-CN' : 'en';
document.getElementById('mobile-message').textContent = chinese
  ? '请用电脑查看完整演示。' : 'Please use a computer to view the full demo.';

function syncFrame() {
  if (!desktop.matches) {
    frame.removeAttribute('src');
    return;
  }
  const source = new URL('interface', location.href);
  source.searchParams.set('lang', language);
  source.hash = location.hash || (route ? '#/' + route : '');
  if (frame.getAttribute('src') !== source.href) frame.src = source.href;
}
desktop.addEventListener('change', syncFrame);
addEventListener('hashchange', syncFrame);
syncFrame();
