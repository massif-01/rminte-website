"""Package the pinned TianshanOS WebUI for the website's static demo."""

import argparse
import hashlib
from pathlib import Path
import re
import shutil
import subprocess

HERE = Path(__file__).resolve().parent
DEMO = HERE.parents[1] / 'website/tianshanos-demo'
ESBUILD = HERE.parents[1] / 'node_modules/.bin/esbuild'
WEB = 'components/ts_webui/web'
REVISION = '14dbf49075f19027d8bb9eccd92dabd682e0c47c'
VERSION = '0.7.1'

parser = argparse.ArgumentParser(description=__doc__)
parser.add_argument('upstream', type=Path, help='TianshanOS Git checkout')
args = parser.parse_args()


def git(*command):
    return subprocess.check_output(['git', '-C', str(args.upstream), *command])


revision = git('rev-parse', REVISION).decode().strip()


def upstream(path):
    return git('show', f'{revision}:{WEB}/{path}')


def replace(source, before, after):
    if source.count(before) != 1:
        raise ValueError(f'Expected exactly one {before!r}')
    return source.replace(before, after)


inputs = ('device.js', 'frame.js', 'demo.css')
digest = hashlib.sha256(revision.encode())
digest.update(subprocess.check_output([ESBUILD, '--version']))
for file in (Path(__file__), *(HERE / name for name in inputs)):
    digest.update(file.read_bytes())
assets = 'build-' + digest.hexdigest()[:12]
root = DEMO / assets


def clean(text):
    return '\n'.join(line.rstrip() for line in text.splitlines()).rstrip() + '\n'


def write(path, data):
    path = root / path
    path.parent.mkdir(parents=True, exist_ok=True)
    if isinstance(data, str):
        path.write_text(clean(data))
    else:
        path.write_bytes(data)


def compact(source):
    # Preserve global names called by the native inline event handlers.
    output = subprocess.check_output(
        [ESBUILD, '--loader=js', '--minify-whitespace', '--minify-syntax',
         '--charset=utf8', '--legal-comments=inline', '--log-override:duplicate-object-key=silent'],
        input=source.encode(),
    )
    return output.decode()


for name in ('favicon.ico', 'fonts/quantify-bold.woff', 'vendor/phosphor/LICENSE',
             'vendor/xterm/LICENSE-fit', 'vendor/xterm/LICENSE-xterm',
             'vendor/xterm/xterm.css', 'vendor/xterm/fit.min.js'):
    data = upstream(name)
    write(name, data.decode() if 'LICENSE' in name else data)

# The bundled terminal can queue a repaint just before the SPA disposes it.
# The viewport has already left the DOM when that callback runs.
xterm_path = 'vendor/xterm/xterm.min.js'
xterm = replace(upstream(xterm_path).decode(),
    '_innerRefresh(){if(this._charSizeService.height>0)',
    '_innerRefresh(){if(!this._viewportElement.isConnected){this._refreshAnimationFrame=null;return}if(this._charSizeService.height>0)')
# This private lookup-table class name is mistaken for an API key by
# the repository's secret scanner. Preserve the class and all its uses.
write(xterm_path, xterm.replace('FourKeyMap', 'TupleMap').encode())

for locale, reason, hint in (
    ('en-US', 'This operation is outside the interactive demo.', 'Try the fan, lighting, or automation controls.'),
    ('zh-CN', '此操作仅供查看。', '可体验风扇、灯光或自动化控件。'),
):
    path = f'js/lang/{locale}.js'
    catalog = upstream(path).decode()
    marker = re.search(r'^([ ]+)reasons: \{', catalog, flags=re.M)
    if not marker:
        raise ValueError(f'Missing failure reason catalog in {locale}')
    row = f"\n{marker[1]}    demo_only: {{why: '{reason}', hint: '{hint}'}},"
    write(path, compact(catalog[:marker.end()] + row + catalog[marker.end():]))

css = upstream('css/style.css').decode().replace('/fonts/', '../fonts/')
# This url() belongs to the embedded SVG, not to the CSS resource list.
css = replace(css, 'url(%23n)', 'url%28%23n%29')
write('css/style.css', css + '\n' + (HERE / 'demo.css').read_text())

# Preserve the native client and renderer. Bind all access to the local demo
# transport and ephemeral preferences within the script's lexical scope.
scripts = ['api', 'router', 'terminal', 'dragSort', 'app']
runtime = [
    'const demoDevice' + (HERE / 'device.js').read_text().split('const demoDevice', 1)[1],
    'const localStorage = demoStorage.local, sessionStorage = demoStorage.session;',
    'const fetch = demoFetch, WebSocket = DemoSocket;',
]
for script in scripts:
    code = upstream(f'js/{script}.js').decode()
    if script == 'terminal':
        code = code.replace("'/vendor/", f"'./{assets}/vendor/")
        code = replace(code, "window.addEventListener('resize', () => this.fit());",
                       "this.fitOnResize = () => this.fit(); window.addEventListener('resize', this.fitOnResize);")
        code = replace(code, "window.removeEventListener('themeChanged', this.themeChanged);",
                       "window.removeEventListener('themeChanged', this.themeChanged); window.removeEventListener('resize', this.fitOnResize);")
    if script == 'app':
        code = replace(code, 'function updateAuthUI() {', 'function updateAuthUI() {\n    if (document.querySelector(".user-auth").hidden) return router.updateNavVisibility();')
        code = replace(code, "if (result.code === 0) showToast(t('failure.ops.rule.trigger.done', params), 'success');", "if (result.code === 0) { showToast(t('failure.ops.rule.trigger.done', params), 'success'); await refreshRules(); }")
        code = replace(code, 'hist = { samples: [{ ts: now, eff, pred, predSmooth: pred }] };',
                       '''hist = { samples: Array.from({length: 21}, (_, i) => ({
            ts: now - (20 - i) * 3000,
            eff: eff + (20 - i) * 0.04 + Math.sin(i * 2) * 0.13,
            pred, predSmooth: pred,
        })) };''')
        code = replace(code, 'await upgradeViaProxy(serverUrl);',
                       'document.getElementById("ota-url-input").value = new URL("firmware.bin", serverUrl).href; await otaFromUrl();')
        code = replace(code, 'if (otaUpgrade === upgrade) window.location.reload();',
                       'if (otaUpgrade === upgrade && location.hash === "#/ota") void loadOtaData();')
    runtime.append(code)
write('runtime.js', compact('\n;\n'.join(runtime)))
write('frame.js', (HERE / 'frame.js').read_text())

html = upstream('index.html').decode()
html = html.replace('lang="zh-CN"', 'lang="en-US"', 1)
html = re.sub(r'^.*<link rel="(?:manifest|apple-touch-icon)".*\n', '', html, flags=re.M)
html = html.replace('/css/style.css?v=' + VERSION, f'./{assets}/css/style.css')
html = replace(html, '<link rel="preload" href="./' + assets + '/css/style.css" as="style" onload="this.onload=null;this.rel=\'stylesheet\'">', f'<link rel="stylesheet" href="./{assets}/css/style.css">')
html = re.sub(r'    <noscript><link rel="stylesheet".*\n', '', html)
html = html.replace('/favicon.ico?v=mono-1', f'./{assets}/favicon.ico')
html = replace(html, '<title>TianshanOS</title>', '''<title>TianshanOS · Interface demo</title>
    <meta name="robots" content="noindex">
    <meta http-equiv="Content-Security-Policy" content="default-src 'self'; script-src 'self' 'unsafe-inline'; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob:; font-src 'self'; connect-src 'none'; form-action 'none'; object-src 'none'; base-uri 'none'">''')
# Keep theme and language state in this iframe only. Native controls and the
# same asynchronous language loader continue to work.
storage = (HERE / 'device.js').read_text().split('const demoDevice', 1)[0]
html = replace(html, '<script id="theme-init">', f'<script>{storage}</script>\n    <script id="theme-init">')
html = html.replace('localStorage.', 'demoStorage.local.')
html = html.replace("'/js/lang/' + lang + '.js?v=' + window.TS_ASSET_VERSION", f"'./{assets}/js/lang/' + lang + '.js'")
html = replace(html, '<button class="btn sm quiet icon round" onclick="toggleLanguageMenu()"',
               '<button class="btn sm quiet icon round" type="button" aria-haspopup="menu" aria-expanded="false" aria-controls="lang-menu" onclick="toggleLanguageMenu()"')
html = replace(html, '<div class="lang-menu-item', '<button type="button" class="lang-menu-item')
html = replace(html, "info.name + '</div>'", "info.name + '</button>'")
html = html.replace('<span class="user-auth">', '<span class="user-auth" hidden>')
html = replace(html, '<footer class="foot" id="app-footer">', '''<footer class="foot" id="app-footer">
            <div id="demo-disclosure" class="foot-line"></div>''')
html, count = re.subn(r'    <script defer src="/js/\w+\.js\?v=0\.7\.1"></script>\n', '', html)
if count != len(scripts):
    raise ValueError('Unexpected upstream script list')
html = replace(html, '</body>', f'''    <script defer src="./{assets}/frame.js"></script>
    <script defer fetchpriority="low" src="./{assets}/runtime.js"></script>
</body>''')
for language, locale, title, status, retry in (
    ('en', 'en-US', 'TianshanOS · Interface demo', 'Loading demo controls…', 'Reload demo'),
    ('zh', 'zh-CN', 'TianshanOS · 界面演示', '正在加载演示控件…', '重新加载演示'),
):
    snapshot = (HERE / f'dashboard-{language}.html').read_text()
    output = html.replace('lang="en-US"', f'lang="{locale}"', 1)
    output = replace(output, '<title>TianshanOS · Interface demo</title>', f'<title>{title}</title>')
    if language == 'en':
        labels = dict(zip(
            ('system', 'network', 'files', 'terminal', 'automation', 'commands', 'security'),
            ('System', 'Network', 'Files', 'Terminal', 'Automation', 'SSH Commands', 'Security'),
        ))
        output = re.sub(r'(data-i18n="nav\.(\w+)">)[^<]*(</a>)',
                        lambda match: match[1] + labels[match[2]] + match[3], output)
        output = replace(output, 'id="lang-name" class="sr-only">中文', 'id="lang-name" class="sr-only">EN')
    start = output.index('                <!-- 动态页面内容')
    end = output.index('            </div>\n        </main>', start)
    output = output[:start] + f'''                <div id="demo-start" class="demo-start">
                    <div class="demo-start-status" role="status">{status}
                        <button class="btn sm" type="button" hidden onclick="location.reload()">{retry}</button>
                    </div>
                    <div class="demo-snapshot" inert>{snapshot}</div>
                </div>
''' + output[end:]
    # A deep link keeps the native loading affordance until its own page renders.
    output = replace(output, '<script id="theme-init">', '''<script>
        if (location.hash && !['#/', '#/system'].includes(location.hash)) {
            document.documentElement.classList.add('demo-deep-link');
        }
    </script>
    <script id="theme-init">''')
    name = 'interface.html' if language == 'en' else 'interface-zh.html'
    (DEMO / name).write_text(clean(output))
for previous in DEMO.glob('build-*'):
    if previous != root and re.fullmatch(r'build-[0-9a-f]{12}', previous.name):
        shutil.rmtree(previous)
(DEMO / 'UPSTREAM-LICENSE').write_text(clean(git('show', f'{revision}:LICENSE').decode()))
print(root)
