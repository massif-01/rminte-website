const rm = '<span class="brand-name">RM-01</span>';
const os = '<span class="brand-name">TianshanOS</span>';

export const translations = {
  zh: {
    pageTitle: 'OTA 更新服务',
    lead: '为 ' + rm + ' 本机的 ' + os + ' OTA 页面提供正式固件与 WebUI 更新文件。刷写操作仍在设备自己的管理页面中完成。',
    address: 'OTA 服务地址', copy: '复制地址', copied: '已复制',
    copyFailed: '复制未完成，请手动选择上方地址复制。',
    setup: '连接更新服务',
    step1: '让电脑或平板连接 ' + rm + ' 所在网络。',
    step2: '打开 ' + rm + ' 的 ' + os + ' WebUI，并进入<strong>“OTA 升级”</strong>。',
    step3: '把上面的地址填入<strong>“OTA 服务器”</strong>并保存。',
    step4: '点击<strong>“检查更新”</strong>，确认版本后开始升级。',
    readGuide: '阅读使用指南',
    release: '当前发布', version: '版本', firmware: '固件',
    versionInfo: '查看版本信息', health: '服务接口信息', readNotes: '阅读更新说明',
    notes: '更新说明', notesLoading: '正在加载更新说明…', notesEmpty: '这个版本没有发布说明。',
    notesFailed: '暂时无法加载更新说明。', retry: '重试', viewOnGitHub: '在 GitHub 查看',
    openDay: '技术开放日', gallery: '图册', models: '模型', product: '产品', cases: '案例', guides: '支持', downloads: '下载', about: '我们',
    mainNav: '主导航', menu: '打开菜单', close: '关闭', contact: '联系我们', home: '返回主站'
  },
  en: {
    pageTitle: 'OTA update service',
    lead: 'Provides official firmware and WebUI updates to the ' + os + ' OTA page on your ' + rm + '. Updates are installed from the device’s own management interface.',
    address: 'OTA SERVER ADDRESS', copy: 'Copy address', copied: 'Copied',
    copyFailed: 'Could not copy. Select the address above and copy it manually.',
    setup: 'Connect to the service',
    step1: 'Connect your computer or tablet to the same network as your ' + rm + '.',
    step2: 'Open the ' + os + ' WebUI on your ' + rm + ', then go to <strong>OTA Update</strong>.',
    step3: 'Enter the address above under <strong>OTA Server</strong>, then save it.',
    step4: 'Select <strong>Check for Updates</strong>, confirm the version and start the update.',
    readGuide: 'Read the user guide',
    release: 'Current release', version: 'Version', firmware: 'Firmware',
    versionInfo: 'Version information', health: 'Service API information', readNotes: 'Read release notes',
    notes: 'Release notes', notesLoading: 'Loading release notes…', notesEmpty: 'This release has no notes.',
    notesFailed: 'Release notes could not be loaded.', retry: 'Retry', viewOnGitHub: 'View on GitHub',
    openDay: 'Open Day', gallery: 'Gallery', models: 'Models', product: 'Product', cases: 'Application cases', guides: 'Support', downloads: 'Downloads', about: 'About',
    mainNav: 'Main navigation', menu: 'Open menu', close: 'Close', contact: 'Contact us', home: 'Back to RMinte'
  },
  ja: {
    pageTitle: 'OTA 更新サービス',
    lead: rm + ' の ' + os + ' OTA ページに、公式ファームウェアと WebUI の更新ファイルを提供します。更新は機器の管理画面から実行します。',
    address: 'OTA サーバーのアドレス', copy: 'アドレスをコピー', copied: 'コピーしました',
    copyFailed: 'コピーできませんでした。上のアドレスを選択して手動でコピーしてください。',
    setup: '更新サービスに接続',
    step1: 'PC またはタブレットを ' + rm + ' と同じネットワークに接続します。',
    step2: rm + ' の ' + os + ' WebUI を開き、<strong>「OTA アップデート」</strong>に移動します。',
    step3: '上のアドレスを<strong>「OTA サーバー」</strong>に入力して保存します。',
    step4: '<strong>「アップデートを確認」</strong>を選び、バージョンを確認して更新を開始します。',
    readGuide: 'ユーザーガイドを読む',
    release: '現在のリリース', version: 'バージョン', firmware: 'ファームウェア',
    versionInfo: 'バージョン情報', health: 'サービス API 情報', readNotes: '更新内容を読む',
    notes: '更新内容', notesLoading: '更新内容を読み込み中…', notesEmpty: 'このリリースには更新内容がありません。',
    notesFailed: '更新内容を読み込めませんでした。', retry: '再試行', viewOnGitHub: 'GitHub で見る',
    openDay: 'オープンデー', gallery: 'ギャラリー', models: 'モデル', product: '製品', cases: '活用事例', guides: 'サポート', downloads: 'ダウンロード', about: '私たち',
    mainNav: 'メインナビゲーション', menu: 'メニューを開く', close: '閉じる', contact: 'お問い合わせ', home: 'RMinte に戻る'
  },
  ko: {
    pageTitle: 'OTA 업데이트 서비스',
    lead: rm + '의 ' + os + ' OTA 페이지에 공식 펌웨어와 WebUI 업데이트 파일을 제공합니다. 업데이트는 기기의 관리 화면에서 진행합니다.',
    address: 'OTA 서버 주소', copy: '주소 복사', copied: '복사됨',
    copyFailed: '복사할 수 없습니다. 위 주소를 선택해 직접 복사하세요.',
    setup: '업데이트 서비스 연결',
    step1: '컴퓨터나 태블릿을 ' + rm + '과 같은 네트워크에 연결하세요.',
    step2: rm + '의 ' + os + ' WebUI에서 <strong>‘OTA 업데이트’</strong>를 여세요.',
    step3: '위 주소를 <strong>‘OTA 서버’</strong>에 입력하고 저장하세요.',
    step4: '<strong>‘업데이트 확인’</strong>을 선택하고 버전을 확인한 뒤 업데이트를 시작하세요.',
    readGuide: '사용 가이드 읽기',
    release: '현재 릴리스', version: '버전', firmware: '펌웨어',
    versionInfo: '버전 정보', health: '서비스 API 정보', readNotes: '릴리스 노트 읽기',
    notes: '릴리스 노트', notesLoading: '릴리스 노트를 불러오는 중…', notesEmpty: '이 버전의 릴리스 노트가 없습니다.',
    notesFailed: '릴리스 노트를 불러올 수 없습니다.', retry: '다시 시도', viewOnGitHub: 'GitHub에서 보기',
    openDay: '오픈 데이', gallery: '갤러리', models: '모델', product: '제품', cases: '적용 사례', guides: '지원', downloads: '다운로드', about: '소개',
    mainNav: '주 탐색', menu: '메뉴 열기', close: '닫기', contact: '문의하기', home: 'RMinte로 돌아가기'
  },
  es: {
    pageTitle: 'Servicio de actualizaciones OTA',
    lead: 'Proporciona firmware oficial y archivos de actualización de la interfaz web para la página OTA de ' + os + ' en ' + rm + '. La actualización se instala desde la interfaz de administración del equipo.',
    address: 'Dirección del servidor OTA', copy: 'Copiar dirección', copied: 'Dirección copiada',
    copyFailed: 'No se pudo copiar. Selecciona la dirección de arriba y cópiala manualmente.',
    setup: 'Conectar con el servicio',
    step1: 'Conecta tu ordenador o tableta a la misma red que ' + rm + '.',
    step2: 'Abre la interfaz web de ' + os + ' en ' + rm + ' y entra en <strong>Actualización OTA</strong>.',
    step3: 'Introduce la dirección anterior en <strong>Servidor OTA</strong> y guárdala.',
    step4: 'Selecciona <strong>Buscar actualizaciones</strong>, confirma la versión e inicia la actualización.',
    readGuide: 'Leer la guía de uso',
    release: 'Versión actual', version: 'Versión', firmware: 'Firmware',
    versionInfo: 'Información de versión', health: 'API del servicio', readNotes: 'Leer notas de la versión',
    notes: 'Notas de la versión', notesLoading: 'Cargando notas de la versión…', notesEmpty: 'Esta versión no tiene notas.',
    notesFailed: 'No se pudieron cargar las notas de la versión.', retry: 'Reintentar', viewOnGitHub: 'Ver en GitHub',
    openDay: 'Jornada abierta', gallery: 'Galería', models: 'Modelos', product: 'Producto', cases: 'Casos de aplicación', guides: 'Soporte', downloads: 'Descargas', about: 'Nosotros',
    mainNav: 'Navegación principal', menu: 'Abrir menú', close: 'Cerrar', contact: 'Contáctanos', home: 'Volver a RMinte'
  },
  fr: {
    pageTitle: 'Service de mise à jour OTA',
    lead: 'Fournit les fichiers officiels du micrologiciel et de l’interface Web à la page OTA de ' + os + ' sur ' + rm + '. La mise à jour s’effectue depuis l’interface de gestion de l’appareil.',
    address: 'ADRESSE DU SERVEUR OTA', copy: 'Copier l’adresse', copied: 'Adresse copiée',
    copyFailed: 'La copie a échoué. Sélectionnez l’adresse ci-dessus et copiez-la manuellement.',
    setup: 'Se connecter au service',
    step1: 'Connectez votre ordinateur ou votre tablette au même réseau que ' + rm + '.',
    step2: 'Ouvrez l’interface Web de ' + os + ' sur ' + rm + ', puis accédez à <strong>Mise à jour OTA</strong>.',
    step3: 'Saisissez l’adresse ci-dessus dans <strong>Serveur OTA</strong>, puis enregistrez-la.',
    step4: 'Sélectionnez <strong>Rechercher les mises à jour</strong>, confirmez la version et lancez la mise à jour.',
    readGuide: 'Lire le guide d’utilisation',
    release: 'Version actuelle', version: 'Version', firmware: 'Micrologiciel',
    versionInfo: 'Informations de version', health: 'API du service', readNotes: 'Lire les notes de version',
    notes: 'Notes de version', notesLoading: 'Chargement des notes de version…', notesEmpty: 'Cette version ne comporte aucune note.',
    notesFailed: 'Impossible de charger les notes de version.', retry: 'Réessayer', viewOnGitHub: 'Voir sur GitHub',
    openDay: 'Portes ouvertes', gallery: 'Galerie', models: 'Modèles', product: 'Produit', cases: "Cas d'application", guides: 'Assistance', downloads: 'Téléchargements', about: 'À propos',
    mainNav: 'Navigation principale', menu: 'Ouvrir le menu', close: 'Fermer', contact: 'Nous contacter', home: 'Retour à RMinte'
  }
};

export const localeCodes = { zh: 'zh-CN', en: 'en', ja: 'ja', ko: 'ko', es: 'es-ES', fr: 'fr-FR' };

export const isLanguage = value => Object.hasOwn(translations, value);

export function requestLanguage(request, url) {
  const explicit = url.searchParams.get('lang');
  if (isLanguage(explicit)) return explicit;
  const accepted = request.headers.get('Accept-Language') || '';
  const supported = accepted.split(',')
    .filter(part => !/;\s*q=0(?:\.0+)?\s*$/.test(part))
    .map(part => part.trim().toLowerCase().split(/[-;]/)[0])
    .find(isLanguage);
  return supported || (['CN', 'HK', 'MO', 'TW'].includes(request.cf?.country) ? 'zh' : 'en');
}
