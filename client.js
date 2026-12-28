/**
 * Client half of the temporary-directory session bundle.
 *
 * Registers one left-sidebar launcher row that starts a new Session under the
 * configured temporary root (default ~/.dsh-tmp-session/): any empty
 * child directory is reused directly when one exists;
 * otherwise a fresh timestamped directory named dsh-<YYYY-MM-DD-HH-mm-ss> is
 * created. The row keeps its panel-list place; clicking it runs the creation
 * directly instead of opening a separate panel page.
 *
 * The root itself is a plugin setting: the auto-generated configuration form
 * carries the text field, and the "Choose directory" section below writes a
 * picked directory back into the same setting.
 */
window.__ModuleLoader__.load({
  id: '@local/dsh-tmp-session',
  factory(require) {
    const React = require('react');
    const h = React.createElement;

    const NS = 'tmpSession';
    const PANEL_ID = 'tmpSession';
    /** Settings namespace of this bundle: the patch row id in cordis.patch.yml. */
    const CONFIG_NAMESPACE = 'tmp-session';
    const DEFAULT_FOLDER = '.dsh-tmp-session';

    const STRINGS = {
      en: {
        panel: 'New session in temp directory',
        description: 'Reuses an empty directory under the temporary root when one exists; otherwise creates a timestamped directory (dsh-<YYYY-MM-DD-HH-mm-ss>) and starts a new session there.',
        action: 'New session in temp directory',
        error: 'Failed to create the temporary session.',
        dismiss: 'Dismiss',
        migrate: 'Preview moving this folder to the session title',
        migrateBusy: 'Planning…',
        autoRename: 'Auto rename',
        settingsTitle: 'Temporary directory',
        settingsHint: 'Sessions start in a timestamped folder under this root. Leave the field empty to use the default ~/.dsh-tmp-session.',
        currentPath: 'Current root',
        defaultPath: 'Default (~/.dsh-tmp-session)',
        choose: 'Choose directory…',
        chooseBusy: 'Choosing…',
        reset: 'Use default',
        saved: 'Temporary directory updated.',
        saveFailed: 'Could not save the directory.',
        unavailable: 'The configuration form is not available here.',
        readOnly: 'This configuration is read-only.',
        pathLabel: 'Directory path',
        pathPlaceholder: 'Empty = default (~/.dsh-tmp-session)',
        save: 'Save',
        saving: 'Saving…',
        browseTitle: 'Choose a directory',
        browseHome: 'Home',
        browseUp: 'Parent folder',
        browseUse: 'Use this directory',
        cancel: 'Cancel',
        browseLoading: 'Loading…',
        browseEmpty: 'No subdirectories here.',
        browseFailed: 'Cannot open this directory.',
        invalidPath: 'That path does not exist or is not a directory.',
      },
      zh: {
        panel: '临时目录的新会话',
        description: '优先复用临时根目录下的一个空目录；没有空目录时，在其中创建名为 dsh-<YYYY-MM-DD-HH-mm-ss> 的目录，并在其中开始一个新会话。',
        action: '临时目录的新会话',
        error: '创建临时会话失败。',
        dismiss: '关闭',
        migrate: '预览迁移到会话标题目录',
        migrateBusy: '正在规划…',
        autoRename: '自动重命名',
        settingsTitle: '临时目录',
        settingsHint: '会话在该根目录下的时间戳文件夹中开始。留空则使用默认的 ~/.dsh-tmp-session。',
        currentPath: '当前根目录',
        defaultPath: '默认（~/.dsh-tmp-session）',
        choose: '选择目录…',
        chooseBusy: '正在选择…',
        reset: '恢复默认',
        saved: '临时目录已更新。',
        saveFailed: '无法保存目录。',
        unavailable: '此处不可用配置表单。',
        readOnly: '该配置为只读。',
        pathLabel: '目录路径',
        pathPlaceholder: '留空则使用默认值（~/.dsh-tmp-session）',
        save: '保存',
        saving: '保存中…',
        browseTitle: '选择目录…',
        browseHome: '主目录',
        browseUp: '上级目录',
        browseUse: '使用此目录',
        cancel: '取消',
        browseLoading: '加载中…',
        browseEmpty: '此处没有子目录。',
        browseFailed: '无法打开此目录。',
        invalidPath: '该路径不存在或不是目录。',
      },
      ja: {
        panel: '一時ディレクトリの新規セッション',
        description: '一時ルートに空ディレクトリがあればそれを再利用し、なければ dsh-<YYYY-MM-DD-HH-mm-ss> という名前のディレクトリを作成して、そこで新しいセッションを開始します。',
        action: '一時ディレクトリの新規セッション',
        error: '一時セッションを作成できませんでした。',
        dismiss: '閉じる',
        migrate: 'セッションタイトルへ移動するプレビュー',
        migrateBusy: '計画中…',
        autoRename: '自動リネーム',
        settingsTitle: '一時ディレクトリ',
        settingsHint: 'セッションはこのルート直下のタイムスタンプフォルダーで開始します。空欄なら既定の ~/.dsh-tmp-session を使用します。',
        currentPath: '現在のルート',
        defaultPath: '既定（~/.dsh-tmp-session）',
        choose: 'ディレクトリを選択…',
        chooseBusy: '選択中…',
        reset: '既定に戻す',
        saved: '一時ディレクトリを更新しました。',
        saveFailed: 'ディレクトリを保存できませんでした。',
        unavailable: 'ここでは設定フォームを利用できません。',
        readOnly: 'この設定は読み取り専用です。',
        pathLabel: 'ディレクトリのパス',
        pathPlaceholder: '空欄の場合は既定値（~/.dsh-tmp-session）',
        save: '保存',
        saving: '保存中…',
        browseTitle: 'ディレクトリを選択…',
        browseHome: 'ホーム',
        browseUp: '親フォルダー',
        browseUse: 'このディレクトリを使用',
        cancel: 'キャンセル',
        browseLoading: '読み込み中…',
        browseEmpty: 'ここにサブディレクトリはありません。',
        browseFailed: 'このディレクトリを開けません。',
        invalidPath: 'そのパスは存在しないか、ディレクトリではありません。',
      },
      es: {
        panel: 'Nueva sesión en directorio temporal',
        description: 'Reutiliza un directorio vacío bajo la raíz temporal si existe; en caso contrario, crea un directorio con marca de tiempo (dsh-<YYYY-MM-DD-HH-mm-ss>) e inicia una nueva sesión allí.',
        action: 'Nueva sesión en directorio temporal',
        error: 'No se pudo crear la sesión temporal.',
        dismiss: 'Cerrar',
        migrate: 'Previsualizar el traslado al título de la sesión',
        migrateBusy: 'Planificando…',
        autoRename: 'Renombrar automáticamente',
        settingsTitle: 'Directorio temporal',
        settingsHint: 'Las sesiones empiezan en una carpeta con marca de tiempo bajo esta raíz. Déjalo vacío para usar ~/.dsh-tmp-session.',
        currentPath: 'Raíz actual',
        defaultPath: 'Predeterminada (~/.dsh-tmp-session)',
        choose: 'Elegir directorio…',
        chooseBusy: 'Eligiendo…',
        reset: 'Usar predeterminada',
        saved: 'Directorio temporal actualizado.',
        saveFailed: 'No se pudo guardar el directorio.',
        unavailable: 'El formulario de configuración no está disponible aquí.',
        readOnly: 'Esta configuración es de solo lectura.',
        pathLabel: 'Ruta del directorio',
        pathPlaceholder: 'Vacío = predeterminado (~/.dsh-tmp-session)',
        save: 'Guardar',
        saving: 'Guardando…',
        browseTitle: 'Elegir directorio…',
        browseHome: 'Inicio',
        browseUp: 'Carpeta superior',
        browseUse: 'Usar este directorio',
        cancel: 'Cancelar',
        browseLoading: 'Cargando…',
        browseEmpty: 'Aquí no hay subdirectorios.',
        browseFailed: 'No se puede abrir este directorio.',
        invalidPath: 'Esa ruta no existe o no es un directorio.',
      },
      fr: {
        panel: 'Nouvelle session dans un répertoire temporaire',
        description: 'Réutilise un répertoire vide sous la racine temporaire s’il en existe un ; sinon, crée un répertoire horodaté (dsh-<YYYY-MM-DD-HH-mm-ss>) et y démarre une nouvelle session.',
        action: 'Nouvelle session dans un répertoire temporaire',
        error: 'Échec de la création de la session temporaire.',
        dismiss: 'Fermer',
        migrate: 'Aperçu du déplacement vers le titre de la session',
        migrateBusy: 'Planification…',
        autoRename: 'Renommer automatiquement',
        settingsTitle: 'Répertoire temporaire',
        settingsHint: 'Les sessions démarrent dans un dossier horodaté sous cette racine. Laissez vide pour utiliser ~/.dsh-tmp-session.',
        currentPath: 'Racine actuelle',
        defaultPath: 'Par défaut (~/.dsh-tmp-session)',
        choose: 'Choisir un répertoire…',
        chooseBusy: 'Sélection…',
        reset: 'Utiliser la valeur par défaut',
        saved: 'Répertoire temporaire mis à jour.',
        saveFailed: "Impossible d'enregistrer le répertoire.",
        unavailable: 'Le formulaire de configuration est indisponible ici.',
        readOnly: 'Cette configuration est en lecture seule.',
        pathLabel: 'Chemin du répertoire',
        pathPlaceholder: 'Vide = par défaut (~/.dsh-tmp-session)',
        save: 'Enregistrer',
        saving: 'Enregistrement…',
        browseTitle: 'Choisir un répertoire…',
        browseHome: 'Accueil',
        browseUp: 'Dossier parent',
        browseUse: 'Utiliser ce répertoire',
        cancel: 'Annuler',
        browseLoading: 'Chargement…',
        browseEmpty: 'Aucun sous-répertoire ici.',
        browseFailed: 'Impossible d’ouvrir ce répertoire.',
        invalidPath: 'Ce chemin n’existe pas ou n’est pas un répertoire.',
      },
      de: {
        panel: 'Neue Sitzung im temporären Verzeichnis',
        description: 'Verwendet ein leeres Verzeichnis unter dem temporären Stammverzeichnis, falls eines vorhanden ist; andernfalls erstellt es ein zeitgestempeltes Verzeichnis (dsh-<YYYY-MM-DD-HH-mm-ss>) und startet dort eine neue Sitzung.',
        action: 'Neue Sitzung im temporären Verzeichnis',
        error: 'Die temporäre Sitzung konnte nicht erstellt werden.',
        dismiss: 'Schließen',
        migrate: 'Vorschau des Verschiebens zum Sitzungstitel',
        migrateBusy: 'Planung…',
        autoRename: 'Automatisch umbenennen',
        settingsTitle: 'Temporäres Verzeichnis',
        settingsHint: 'Sitzungen starten in einem zeitgestempelten Ordner unter diesem Stammverzeichnis. Leer lassen für ~/.dsh-tmp-session.',
        currentPath: 'Aktuelles Stammverzeichnis',
        defaultPath: 'Standard (~/.dsh-tmp-session)',
        choose: 'Verzeichnis wählen…',
        chooseBusy: 'Auswahl…',
        reset: 'Standard verwenden',
        saved: 'Temporäres Verzeichnis aktualisiert.',
        saveFailed: 'Das Verzeichnis konnte nicht gespeichert werden.',
        unavailable: 'Das Konfigurationsformular ist hier nicht verfügbar.',
        readOnly: 'Diese Konfiguration ist schreibgeschützt.',
        pathLabel: 'Verzeichnispfad',
        pathPlaceholder: 'Leer = Standard (~/.dsh-tmp-session)',
        save: 'Speichern',
        saving: 'Wird gespeichert…',
        browseTitle: 'Verzeichnis wählen…',
        browseHome: 'Home',
        browseUp: 'Übergeordnetes Verzeichnis',
        browseUse: 'Dieses Verzeichnis verwenden',
        cancel: 'Abbrechen',
        browseLoading: 'Wird geladen…',
        browseEmpty: 'Keine Unterverzeichnisse vorhanden.',
        browseFailed: 'Dieses Verzeichnis kann nicht geöffnet werden.',
        invalidPath: 'Dieser Pfad existiert nicht oder ist kein Verzeichnis.',
      },
      pt: {
        panel: 'Nova sessão em diretório temporário',
        description: 'Reutiliza um diretório vazio sob a raiz temporária quando houver um; caso contrário, cria um diretório com carimbo de data (dsh-<YYYY-MM-DD-HH-mm-ss>) e inicia uma nova sessão nele.',
        action: 'Nova sessão em diretório temporário',
        error: 'Falha ao criar a sessão temporária.',
        dismiss: 'Fechar',
        migrate: 'Pré-visualizar a mudança para o título da sessão',
        migrateBusy: 'A planear…',
        autoRename: 'Renomear automaticamente',
        settingsTitle: 'Diretório temporário',
        settingsHint: 'As sessões começam numa pasta com carimbo de data sob esta raiz. Deixe vazio para usar ~/.dsh-tmp-session.',
        currentPath: 'Raiz atual',
        defaultPath: 'Padrão (~/.dsh-tmp-session)',
        choose: 'Escolher diretório…',
        chooseBusy: 'A escolher…',
        reset: 'Usar padrão',
        saved: 'Diretório temporário atualizado.',
        saveFailed: 'Não foi possível guardar o diretório.',
        unavailable: 'O formulário de configuração não está disponível aqui.',
        readOnly: 'Esta configuração é só de leitura.',
        pathLabel: 'Caminho do diretório',
        pathPlaceholder: 'Vazio = padrão (~/.dsh-tmp-session)',
        save: 'Salvar',
        saving: 'Salvando…',
        browseTitle: 'Escolher diretório…',
        browseHome: 'Início',
        browseUp: 'Pasta superior',
        browseUse: 'Usar este diretório',
        cancel: 'Cancelar',
        browseLoading: 'Carregando…',
        browseEmpty: 'Não há subdiretórios aqui.',
        browseFailed: 'Não é possível abrir este diretório.',
        invalidPath: 'Esse caminho não existe ou não é um diretório.',
      },
      ru: {
        panel: 'Новая сессия во временном каталоге',
        description: 'Повторно использует пустой каталог во временном корне, если такой есть; в противном случае создаёт каталог с меткой времени (dsh-<YYYY-MM-DD-HH-mm-ss>) и открывает там новую сессию.',
        action: 'Новая сессия во временном каталоге',
        error: 'Не удалось создать временную сессию.',
        dismiss: 'Закрыть',
        migrate: 'Предпросмотр перемещения к заголовку сессии',
        migrateBusy: 'Планирование…',
        autoRename: 'Автопереименование',
        settingsTitle: 'Временный каталог',
        settingsHint: 'Сессии начинаются в папке с меткой времени внутри этого корня. Оставьте пустым для ~/.dsh-tmp-session.',
        currentPath: 'Текущий корень',
        defaultPath: 'По умолчанию (~/.dsh-tmp-session)',
        choose: 'Выбрать каталог…',
        chooseBusy: 'Выбор…',
        reset: 'Вернуть по умолчанию',
        saved: 'Временный каталог обновлён.',
        saveFailed: 'Не удалось сохранить каталог.',
        unavailable: 'Форма настроек здесь недоступна.',
        readOnly: 'Эта настройка доступна только для чтения.',
        pathLabel: 'Путь к каталогу',
        pathPlaceholder: 'Пусто — по умолчанию (~/.dsh-tmp-session)',
        save: 'Сохранить',
        saving: 'Сохранение…',
        browseTitle: 'Выбрать каталог…',
        browseHome: 'Домашний каталог',
        browseUp: 'Родительский каталог',
        browseUse: 'Использовать этот каталог',
        cancel: 'Отмена',
        browseLoading: 'Загрузка…',
        browseEmpty: 'Здесь нет подкаталогов.',
        browseFailed: 'Не удалось открыть этот каталог.',
        invalidPath: 'Этот путь не существует или не является каталогом.',
      },
    };

    const CSS = `
.dsh-ts-toast { position: fixed; left: 50%; bottom: 24px; transform: translateX(-50%); display: flex; align-items: center; gap: 12px; max-width: min(520px, calc(100vw - 32px)); padding: 10px 14px; border-radius: var(--dsw-radius-md); color: var(--dsw-alias-toast-label); background: var(--dsw-alias-toast-bg); box-shadow: var(--dsw-elevation-prominent); z-index: 1200; }
.dsh-ts-toast-text { font-size: 13px; line-height: 20px; }
.dsh-ts-toast-close { border: none; background: transparent; color: inherit; cursor: pointer; font-size: 16px; line-height: 1; padding: 0; }
.dsh-ts-config { display: flex; flex-direction: column; gap: 8px; }
.dsh-ts-config-path { font-size: 12px; line-height: 18px; opacity: 0.8; word-break: break-all; }
.dsh-ts-config-note { font-size: 12px; line-height: 18px; opacity: 0.7; }
.dsh-ts-config-row { display: flex; flex-wrap: wrap; align-items: center; gap: 8px; }
.dsh-ts-config-button { font: inherit; font-size: 13px; line-height: 20px; padding: 4px 12px; border-radius: var(--dsw-radius-sm, 6px); border: 1px solid var(--dsw-alias-border-secondary, rgba(128, 128, 128, 0.4)); background: transparent; color: inherit; cursor: pointer; }
.dsh-ts-config-button:disabled { opacity: 0.5; cursor: default; }
.dsh-ts-config-input { font: inherit; font-size: 13px; line-height: 20px; flex: 1 1 220px; min-width: 0; padding: 4px 8px; border-radius: var(--dsw-radius-sm, 6px); border: 1px solid var(--dsw-alias-border-secondary, rgba(128, 128, 128, 0.4)); background: transparent; color: inherit; }
.dsh-ts-config-input::placeholder { color: var(--dsw-alias-label-dimmed, inherit); opacity: 0.7; }
.dsh-ts-browse { display: flex; flex-direction: column; gap: 6px; padding: 8px; border-radius: var(--dsw-radius-sm, 6px); border: 1px solid var(--dsw-alias-border-secondary, rgba(128, 128, 128, 0.4)); }
.dsh-ts-browse-head { display: flex; flex-direction: column; gap: 2px; }
.dsh-ts-browse-title { font-size: 12px; line-height: 18px; font-weight: 500; }
.dsh-ts-browse-path { font-size: 12px; line-height: 18px; opacity: 0.7; word-break: break-all; }
.dsh-ts-browse-list { display: flex; flex-direction: column; gap: 2px; max-height: 220px; overflow-y: auto; }
.dsh-ts-browse-item { font: inherit; font-size: 13px; line-height: 20px; text-align: left; padding: 3px 8px; border: none; border-radius: var(--dsw-radius-sm, 6px); background: transparent; color: inherit; cursor: pointer; }
.dsh-ts-browse-item:hover:not(:disabled) { background: var(--dsw-alias-fill-secondary, rgba(128, 128, 128, 0.12)); }
.dsh-ts-browse-item:disabled { opacity: 0.5; cursor: default; }
`;

    function pad2(value) {
      return String(value).padStart(2, '0');
    }

    function timestampName(date) {
      return 'dsh-' + date.getFullYear()
        + '-' + pad2(date.getMonth() + 1)
        + '-' + pad2(date.getDate())
        + '-' + pad2(date.getHours())
        + '-' + pad2(date.getMinutes())
        + '-' + pad2(date.getSeconds());
    }

    function isDirectoryExists(error) {
      const code = error && error.rpcError ? error.rpcError.code : error ? error.code : undefined;
      return code === 'directory-picker/exists';
    }

    function trimSlash(value) {
      return String(value ?? '').replace(/\/+$/, '');
    }

    function joinPath(parent, child) {
      const left = trimSlash(parent);
      const right = String(child ?? '').replace(/^\/+/, '');
      if (left === '') return '/' + right;
      return left + '/' + right;
    }

    /** Collapse duplicate slashes and drop the trailing one, keeping the root. */
    function normalizePath(value) {
      const collapsed = String(value ?? '').replace(/\/{2,}/gu, '/');
      if (collapsed === '') return '';
      const trimmed = collapsed.length > 1 ? collapsed.replace(/\/+$/u, '') : collapsed;
      return trimmed === '' ? '/' : trimmed;
    }

    /** Expand `~` against the known home directory; unknown home keeps the raw text. */
    function expandHome(text, home) {
      if (text === '~') return home === null ? null : home;
      if (text.startsWith('~/')) return home === null ? null : joinPath(home, text.slice(2));
      return text;
    }

    function Icon({ size }) {
      return h('svg', {
        viewBox: '0 0 24 24', width: size, height: size, fill: 'none',
        stroke: 'currentColor', strokeWidth: 1.6, strokeLinecap: 'round', strokeLinejoin: 'round',
        'aria-hidden': true,
      },
        h('path', { d: 'M3.5 7.5A2 2 0 0 1 5.5 5.5h4l2 2h7a2 2 0 0 1 2 2v7a2 2 0 0 1-2 2h-13a2 2 0 0 1-2-2v-9z' }),
        h('path', { d: 'M12 10.5v5M9.5 13h5' })
      );
    }

    function Style() {
      return h('style', null, CSS);
    }

    function Toast({ useToast, dismiss, t }) {
      const toast = useToast(current => current);
      return h(React.Fragment, null,
        h(Style),
        toast === null ? null : h('div', { className: 'dsh-ts-toast', role: 'status' },
          h('span', { className: 'dsh-ts-toast-text' }, toast.text ?? t('error')),
          h('button', { type: 'button', className: 'dsh-ts-toast-close', onClick: dismiss, 'aria-label': t('dismiss') }, '×')
        )
      );
    }

    function createToastSource() {
      let state = null;
      let seq = 0;
      const listeners = new Set();
      const publish = (next) => {
        state = next;
        for (const listener of listeners) listener();
      };
      return {
        hooks: {
          toast: {
            getSnapshot: () => state,
            subscribe(listener) {
              listeners.add(listener);
              return () => { listeners.delete(listener); };
            },
          },
        },
        report: () => { publish({ text: null, seq: ++seq }); },
        show: (text) => { publish({ text: String(text ?? ''), seq: ++seq }); },
        dismiss: () => { publish(null); },
      };
    }

    return {
      inject: ['slots', 'locale', 'uiWorkspace', 'workspaces', 'remote', 'remote.commands', 'remote.workspaceFiles', 'contextMenus', 'sessions'],
      apply(ctx) {
        ctx.effect(() => ctx.locale.register(NS, STRINGS), 'tmp-session: dictionaries');
        const toast = createToastSource();
        const t = ctx.locale.bind(NS);

        /* ---------------------------------------------------------------- *
         * Configured temporary root.
         * ---------------------------------------------------------------- */

        /** The settings controller for this bundle, or undefined when unavailable. */
        function configForm() {
          try {
            const forms = ctx.get('configForms');
            if (forms === undefined || forms === null || typeof forms.get !== 'function') return undefined;
            return forms.get(CONFIG_NAMESPACE);
          } catch (error) {
            console.error('[tmp-session] configuration form unavailable:', error);
            return undefined;
          }
        }

        /** Raw configured text ('' means "use the default directory"). */
        function configuredText() {
          const form = configForm();
          if (form === undefined) return '';
          try {
            const value = form.getSnapshot()?.value;
            return typeof value?.baseDir === 'string' ? value.baseDir : '';
          } catch (error) {
            console.error('[tmp-session] could not read the configured directory:', error);
            return '';
          }
        }

        let cachedHome;
        async function homeDirectory() {
          if (cachedHome !== undefined) return cachedHome;
          try {
            const listing = await ctx.uiWorkspace.listDirectory();
            cachedHome = trimSlash(String(listing?.home ?? '')) || '/';
          } catch {
            cachedHome = null;
          }
          return cachedHome;
        }

        /** Resolve the configured text into the absolute directory sessions use. */
        async function resolvedDirectory() {
          const raw = configuredText().trim();
          if (raw === '') {
            const home = await homeDirectory();
            return { raw, base: home === null ? null : normalizePath(joinPath(home, DEFAULT_FOLDER)) };
          }
          const home = await homeDirectory();
          const expanded = expandHome(raw, home);
          if (expanded === null) return { raw, base: null };
          const absolute = expanded.startsWith('/') ? expanded : joinPath('/', expanded);
          return { raw, base: normalizePath(absolute) };
        }

        /** Last resolved root, kept current for the synchronous context-menu filter. */
        let currentBase = null;
        let baseKnown = false;
        async function refreshBase() {
          const { base } = await resolvedDirectory();
          currentBase = base;
          baseKnown = true;
        }
        void refreshBase();

        ctx.inject(['configForms'], (child) => {
          child.effect(() => {
            let form;
            try {
              form = child.configForms.get(CONFIG_NAMESPACE);
            } catch (error) {
              console.error('[tmp-session] configuration form unavailable:', error);
              return undefined;
            }
            if (form === undefined || typeof form.subscribe !== 'function') return undefined;
            void refreshBase();
            return form.subscribe(() => { void refreshBase(); });
          }, 'tmp-session: configured directory subscription');
        });

        /** Create every missing segment of `base` so the timestamp folder can live there. */
        async function ensureBaseDirectory(base) {
          if (typeof base !== 'string' || base.length === 0) return base;
          try {
            await ctx.uiWorkspace.listDirectory(base);
            return base;
          } catch { /* missing, create below */ }
          const home = await homeDirectory();
          const underHome = home !== null && home !== '/' && (base === home || base.startsWith(home + '/'));
          let current = underHome ? home : '/';
          const relative = underHome
            ? base.slice(home.length).replace(/^\/+/u, '')
            : base.replace(/^\/+/u, '');
          for (const segment of relative.split('/').filter(Boolean)) {
            try {
              await ctx.uiWorkspace.createDirectory(current, segment);
            } catch (error) {
              if (!isDirectoryExists(error)) throw error;
            }
            current = current === '/' ? '/' + segment : current + '/' + segment;
          }
          return current;
        }

        function workspaceFilesRemote() {
          try {
            const remote = typeof ctx.get === 'function' ? ctx.get('remote.workspaceFiles') : undefined;
            if (remote && typeof remote.list === 'function') return remote;
          } catch { /* fall through to the ctx.remote face */ }
          const face = ctx.remote && ctx.remote.workspaceFiles;
          return face && typeof face.list === 'function' ? face : null;
        }

        // Hidden registry (<root>/.dsh-empty-dirs.json, kept in the root so
        // recording a directory never makes that directory itself non-empty):
        // `empty` lists child names recorded empty (verified again before
        // reuse), `watermark` is the newest child name already checked
        // through. The client half cannot write files, so both go through
        // the host half: host.call when available, else the
        // /tmp-session-registry command through a carrier session.
        const emptyRegistryState = { loaded: false, empty: [], watermark: '' };
        let backgroundEmptyScan = null;

        function childNameOf(entryPath) {
          const parts = String(entryPath).split(/[\\/]/u).filter(part => part.length > 0);
          return parts.length > 0 ? parts[parts.length - 1] : '';
        }

        function recordEmptyName(name) {
          if (name && !emptyRegistryState.empty.includes(name)) emptyRegistryState.empty.push(name);
          if (name) emptyRegistryState.loaded = true;
        }

        async function registryRequest(args, carrierSessionId) {
          let hostError;
          try {
            if (typeof host !== 'undefined' && host && typeof host.call === 'function') {
              return await host.call('tmp-session/empty-registry', args);
            }
          } catch (error) { hostError = error; }
          if (carrierSessionId) {
            const result = await ctx.remote.commands.execute(
              carrierSessionId,
              `/tmp-session-registry ${encodeURIComponent(JSON.stringify(args))}`,
              [],
            );
            if (!result?.ok) throw new Error(result?.error?.message ?? 'empty registry command failed');
            return JSON.parse(result.value?.result?.text ?? '{}');
          }
          throw hostError ?? new Error('empty registry unavailable');
        }

        async function loadEmptyRegistry(carrierSessionId) {
          if (emptyRegistryState.loaded) return;
          try {
            const state = await registryRequest({ op: 'read' }, carrierSessionId);
            emptyRegistryState.empty = Array.isArray(state?.empty)
              ? state.empty.filter(name => typeof name === 'string')
              : [];
            emptyRegistryState.watermark = typeof state?.watermark === 'string' ? state.watermark : '';
            emptyRegistryState.loaded = true;
          } catch { /* registry unavailable: scan without it and retry next run */ }
        }

        async function saveEmptyRegistry(carrierSessionId) {
          if (!emptyRegistryState.loaded) return;
          try {
            await registryRequest(
              { op: 'write', empty: [...emptyRegistryState.empty], watermark: emptyRegistryState.watermark },
              carrierSessionId,
            );
          } catch { /* best effort: the in-memory state still applies this run */ }
        }

        async function cleanupProbe(probe) {
          if (!probe || !probe.cleanup) return;
          try { await ctx.uiWorkspace.archiveSession(probe.sessionId); } catch { /* best effort */ }
          try { await ctx.workspaces.delete(probe.baseWorkspaceId); } catch { /* best effort */ }
        }

        // Continue checking the remaining eligible children after the
        // caller has already moved on: empties found along the way are
        // recorded, and when the scan finishes the watermark advances to
        // the newest checked name so older children are not rescanned.
        function startBackgroundEmptyScan(probe, entries, alreadyChecked) {
          if (backgroundEmptyScan) {
            void cleanupProbe(probe);
            return;
          }
          async function checkChild(entry) {
            if (probe) {
              try {
                const result = await probe.remote.list(probe.sessionId, entry.path);
                if (result && result.ok) return result.value.entries.length === 0 && !result.value.truncated;
              } catch { /* fall through to the picker listing for this child */ }
            }
            try {
              const child = await ctx.uiWorkspace.listDirectory(entry.path);
              return child.entries.length === 0;
            } catch {
              return false;
            }
          }
          backgroundEmptyScan = (async () => {
            try {
              const checkedNames = alreadyChecked.map(entry => childNameOf(entry.path));
              let nextIndex = 0;
              const workers = Array.from(
                { length: Math.min(8, entries.length) },
                async () => {
                  while (nextIndex < entries.length) {
                    const entry = entries[nextIndex++];
                    if (await checkChild(entry)) recordEmptyName(childNameOf(entry.path));
                    else checkedNames.push(childNameOf(entry.path));
                  }
                },
              );
              await Promise.all(workers);
              const newestChecked = checkedNames
                .filter(name => name > emptyRegistryState.watermark)
                .sort()
                .pop();
              if (newestChecked) emptyRegistryState.watermark = newestChecked;
              await saveEmptyRegistry(probe?.sessionId);
            } catch { /* the background scan is best effort */ }
            finally {
              await cleanupProbe(probe);
              backgroundEmptyScan = null;
            }
          })();
        }

        async function findEmptyChildDirectory(base) {
          // The picker listing reports child directories in name order and
          // never lists files, so it cannot tell an empty directory from
          // one holding only files. workspaceFiles.list reports files too,
          // but only inside a Session's workspace, so the scan registers
          // the temporary root as a workspace and lists each child through
          // that workspace's blank session. A registration this scan
          // created (and its blank session) is removed again afterwards;
          // a pre-existing workspace is left untouched. When the probe is
          // unavailable, fall back to the picker listing (directories
          // only). Only the direct children of the root are candidates:
          // listing a child only tests whether it is empty, it never
          // recurses below it. Children at or below the registry watermark
          // have already been checked through and are skipped. A child
          // recorded empty is verified first: if it really is empty it is
          // reused directly, and if none of the recorded children is
          // really empty this returns null at once (the caller creates a
          // fresh directory) while the background scan continues. With no
          // recorded child, the first eight eligible children are checked
          // concurrently instead, with the same background fallback.
          // Listing the root, loading the registry and setting up the
          // probe are independent, so start all three at once: finding an
          // empty directory must not pay their round trips one after
          // another. The probe is only cleaned up (in the background when
          // it turns out not to be needed) once it is ready.
          const probePromise = (async () => {
            const remote = workspaceFilesRemote();
            if (!remote) return null;
            try {
              const knownIds = new Set(
                ctx.workspaces.list.getSnapshot().items.map(item => item.workspaceId),
              );
              const baseWorkspace = await ctx.workspaces.create({ path: base });
              const sessionId = await ctx.uiWorkspace.connectWorkspace(baseWorkspace.workspaceId);
              return { remote, sessionId, cleanup: !knownIds.has(baseWorkspace.workspaceId), baseWorkspaceId: baseWorkspace.workspaceId };
            } catch {
              return null;
            }
          })();
          const [listing] = await Promise.all([
            ctx.uiWorkspace.listDirectory(base),
            loadEmptyRegistry(currentSessionId()),
          ]);
          if (listing.entries.length === 0) {
            void probePromise.then(readyProbe => cleanupProbe(readyProbe));
            return null;
          }

          const entriesByName = new Map(
            listing.entries.map(entry => [childNameOf(entry.path), entry]),
          );
          const recordedEntries = emptyRegistryState.empty
            .map(name => entriesByName.get(name))
            .filter(entry => entry !== undefined);
          const eligible = listing.entries.filter(
            entry => childNameOf(entry.path) > emptyRegistryState.watermark,
          );
          if (recordedEntries.length === 0 && eligible.length === 0) {
            void probePromise.then(readyProbe => cleanupProbe(readyProbe));
            return null;
          }
          let probe = await probePromise;

          try {
            async function checkChild(entry) {
              if (probe) {
                try {
                  const result = await probe.remote.list(probe.sessionId, entry.path);
                  if (result && result.ok) return result.value.entries.length === 0 && !result.value.truncated;
                } catch { /* fall through to the picker listing for this child */ }
              }
              try {
                const child = await ctx.uiWorkspace.listDirectory(entry.path);
                return child.entries.length === 0;
              } catch {
                // A child that cannot be listed counts as not empty.
                return false;
              }
            }
            // Check entries with at most eight listings in flight, stopping
            // once an empty one is found. `firstFound` resolves the moment
            // the first empty check returns — slow in-flight checks must
            // not delay answering with it — while `settled` resolves when
            // every started check has finished, for the bookkeeping that
            // records extra empties and drops falsified ones afterwards.
            // `empties` is in completion order; `verdicts` records every
            // check that actually ran.
            function checkUntilFirstEmpty(entries) {
              const empties = [];
              const verdicts = new Map();
              let nextIndex = 0;
              let found = false;
              let resolveFirst;
              const firstFound = new Promise(resolve => { resolveFirst = resolve; });
              const settled = Promise.all(Array.from(
                { length: Math.min(8, entries.length) },
                async () => {
                  while (!found && nextIndex < entries.length) {
                    const entry = entries[nextIndex++];
                    const empty = await checkChild(entry);
                    verdicts.set(entry.path, empty);
                    if (empty) {
                      empties.push(entry);
                      if (!found) resolveFirst(entry);
                      found = true;
                    }
                  }
                },
              )).then(() => {
                if (!found) resolveFirst(null);
                return { empties, verdicts };
              });
              return { firstFound, settled, empties, verdicts };
            }

            // Recorded empties first: verify them for real. A recorded
            // child that is really empty is reused directly; recorded
            // children found non-empty are dropped from the registry,
            // unchecked or extra-empty ones stay recorded. If none is
            // really empty, return at once (the caller creates a fresh
            // directory) and let the background scan cover the eligible
            // children that were not recorded.
            if (recordedEntries.length > 0) {
              const check = checkUntilFirstEmpty(recordedEntries);
              const chosen = await check.firstFound;
              if (chosen) {
                const chosenName = childNameOf(chosen.path);
                const recordedNames = new Set(recordedEntries.map(entry => childNameOf(entry.path)));
                // Drop the winner (and anything already known falsified)
                // from the in-memory registry right away; the settled
                // bookkeeping below refinishes the job in the background.
                // Names a still-running background scan recorded in the
                // meantime are not recordedEntries, so they survive.
                emptyRegistryState.empty = emptyRegistryState.empty.filter(
                  name => !recordedNames.has(name)
                    || (check.verdicts.get(entriesByName.get(name)?.path) !== false && name !== chosenName),
                );
                const handedOffProbe = probe;
                probe = null;
                void (async () => {
                  const { verdicts } = await check.settled;
                  emptyRegistryState.empty = emptyRegistryState.empty.filter(
                    name => !recordedNames.has(name)
                      || (verdicts.get(entriesByName.get(name)?.path) !== false && name !== chosenName),
                  );
                  await saveEmptyRegistry(handedOffProbe?.sessionId ?? currentSessionId());
                  await cleanupProbe(handedOffProbe);
                })();
                return chosen.path;
              }
              const { verdicts } = await check.settled;
              emptyRegistryState.empty = emptyRegistryState.empty.filter(
                name => entriesByName.has(name) && !recordedEntries.some(entry => childNameOf(entry.path) === name),
              );
              const recordedPaths = new Set(recordedEntries.map(entry => entry.path));
              const falsified = recordedEntries.filter(entry => verdicts.get(entry.path) === false);
              startBackgroundEmptyScan(
                probe,
                eligible.filter(entry => !recordedPaths.has(entry.path)),
                falsified,
              );
              probe = null;
              return null;
            }

            // First wave: check up to eight eligible children concurrently;
            // any other empties in the wave are recorded.
            const wave = eligible.slice(0, 8);
            const waveCheck = checkUntilFirstEmpty(wave);
            const firstWaveEmpty = await waveCheck.firstFound;
            if (firstWaveEmpty) {
              const handedOffProbe = probe;
              probe = null;
              void (async () => {
                const { empties } = await waveCheck.settled;
                for (const entry of empties) {
                  if (entry !== firstWaveEmpty) recordEmptyName(childNameOf(entry.path));
                }
                await saveEmptyRegistry(handedOffProbe?.sessionId ?? currentSessionId());
                await cleanupProbe(handedOffProbe);
              })();
              return firstWaveEmpty.path;
            }
            // Nothing empty in the first wave: hand the probe to the
            // background scan of the remaining children and return at
            // once so the caller can create a fresh directory; the probe
            // is cleaned up by the background scan, not by finally.
            startBackgroundEmptyScan(probe, eligible.slice(8), wave);
            probe = null;
            return null;
          } finally {
            if (probe && probe.cleanup) {
              try { await ctx.uiWorkspace.archiveSession(probe.sessionId); } catch { /* best effort */ }
              try { await ctx.workspaces.delete(probe.baseWorkspaceId); } catch { /* best effort */ }
            }
          }
        }

        let pendingCreate = null;

        async function runCreate() {
          // Two rapid invocations must not both pick the same empty
          // directory before either session exists; share one attempt.
          if (pendingCreate) return pendingCreate;
          pendingCreate = (async () => {
            try {
              const { base } = await resolvedDirectory();
              if (base === null) throw new Error('temporary directory is unknown');
              const root = await ensureBaseDirectory(base);
              let path = null;
              try {
                path = await findEmptyChildDirectory(root);
              } catch {
                // No confirmed empty directory; fall through to creating one.
              }
              if (!path) {
                const name = timestampName(new Date());
                try {
                  path = await ctx.uiWorkspace.createDirectory(root, name);
                } catch (error) {
                  if (!isDirectoryExists(error)) throw error;
                  path = joinPath(root, name);
                }
              }
              const workspace = await ctx.workspaces.create({ path });
              ctx.uiWorkspace.startSession(workspace.workspaceId);
              return { ok: true, path };
            } catch (error) {
              console.error('[tmp-session] failed to create a temporary session:', error);
              return { ok: false };
            }
          })();
          try {
            return await pendingCreate;
          } finally {
            pendingCreate = null;
          }
        }

        function isUnderTemporaryRoot(targetPath) {
          if (typeof targetPath !== 'string') return false;
          if (!baseKnown || currentBase === null) return true;
          const base = trimSlash(currentBase);
          const candidate = trimSlash(targetPath);
          return candidate === base || candidate.startsWith(base + '/');
        }

        function currentSessionId() {
          const snapshot = ctx.sessions?.list?.getSnapshot?.();
          if (snapshot === undefined) return undefined;
          return Object.values(snapshot.byId)
            .find(session => (session.retainedBy?.mainView ?? 0) > 0)?.id;
        }

        /** The target Workspace's own Session first, then the open view, then any row. */
        function carrierCandidates(workspaceId) {
          const ids = [];
          const push = id => { if (typeof id === 'string' && id.length > 0 && !ids.includes(id)) ids.push(id); };
          try {
            const workspace = ctx.workspaces?.list?.getSnapshot?.()?.items
              ?.find(item => item.workspaceId === workspaceId);
            for (const id of workspace?.sessionIds ?? []) push(id);
          } catch { /* optional */ }
          push(currentSessionId());
          try {
            const snapshot = ctx.sessions?.list?.getSnapshot?.();
            for (const id of Object.keys(snapshot?.byId ?? {})) push(id);
          } catch { /* optional */ }
          return ids;
        }

        async function requestMigration(sessionId, workspaceId, commit) {
          const suffix = `${workspaceId !== undefined && workspaceId !== null ? ` ${workspaceId}` : ''}${commit ? ' commit' : ''}`;
          const result = await ctx.remote.commands.execute(sessionId, `/migrate-temp-dir${suffix}`, []);
          if (!result?.ok) throw new Error(result?.error?.message ?? 'command failed');
          return result.value?.result?.text ?? '';
        }

        async function runMigration(sessionId, workspaceId, commit) {
          toast.show('[调试] 正在执行自动重命名…');
          const candidates = sessionId === undefined ? carrierCandidates(workspaceId) : [sessionId];
          let lastError;
          for (const carrier of candidates) {
            try {
              toast.show(await requestMigration(carrier, workspaceId, commit));
              return;
            } catch (cause) {
              lastError = cause;
            }
          }
          console.error('[tmp-session] migration failed:', lastError);
          toast.show(t('error'));
        }

        ctx.slots.inject('shell.overlay', () => ctx.slots.register({
          name: 'shell.overlay', id: 'tmp-session-toast', locale: NS,
          inject: () => ({ hooks: { toast: toast.hooks.toast }, dismiss: toast.dismiss }),
        }, Toast));

        /* ---------------------------------------------------------------- *
         * Configuration section with the directory picker.
         * ---------------------------------------------------------------- */

        function isOurSubject(subject) {
          const name = subject?.pkg?.name;
          if (typeof name === 'string') return name === '@local/dsh-tmp-session';
          return false;
        }

        function SettingsSection({ subject, t: translate }) {
          const tr = typeof translate === 'function' ? translate : (key => key);
          const form = React.useMemo(() => configForm(), []);
          const snapshot = React.useSyncExternalStore(
            React.useCallback(listener => {
              if (form === undefined) return () => {};
              return form.subscribe(listener);
            }, [form]),
            React.useCallback(() => (form === undefined ? undefined : form.getSnapshot()), [form]),
            () => undefined,
          );
          const [busy, setBusy] = React.useState(false);
          const [message, setMessage] = React.useState(null);
          const [draft, setDraft] = React.useState(null);
          const [browse, setBrowse] = React.useState(null);

          if (!isOurSubject(subject)) return null;

          const value = snapshot?.value ?? {};
          const raw = typeof value.baseDir === 'string' ? value.baseDir.trim() : '';
          const writable = snapshot === undefined ? undefined : snapshot.writable;
          const unavailable = form === undefined || snapshot === undefined || snapshot.status === 'unavailable';
          const readOnly = writable === false;
          const disabled = busy || unavailable || readOnly;
          const editing = draft === null ? raw : draft;

          /** Persist `next` as the temporary root ('' restores the default). */
          async function writeBase(next) {
            const text = String(next ?? '').trim();
            setBusy(true);
            setMessage(null);
            try {
              const target = form ?? configForm();
              if (target === undefined) { setMessage(tr('unavailable')); return false; }
              if (text === '') {
                let cleared = false;
                try { cleared = await target.unset('baseDir'); } catch { cleared = false; }
                if (!cleared) {
                  try { await target.set('baseDir', ''); } catch { /* already at the default */ }
                }
                setDraft(null);
                setMessage(tr('saved'));
                void refreshBase();
                return true;
              }
              const home = await homeDirectory();
              const expanded = expandHome(text, home);
              if (expanded === null || !expanded.startsWith('/')) { setMessage(tr('invalidPath')); return false; }
              const normalized = normalizePath(expanded);
              try {
                await ctx.uiWorkspace.listDirectory(normalized);
              } catch {
                setMessage(tr('invalidPath'));
                return false;
              }
              const saved = await target.set('baseDir', normalized);
              if (!saved) { setMessage(tr('saveFailed')); return false; }
              setDraft(null);
              setMessage(tr('saved'));
              void refreshBase();
              return true;
            } catch (error) {
              console.error('[tmp-session] could not save the temporary root:', error);
              setMessage(tr('saveFailed'));
              return false;
            } finally {
              setBusy(false);
            }
          }

          /** List one level with the host's browse primitives (the Web client's capability). */
          async function loadBrowse(path) {
            setMessage(null);
            setBrowse(current => ({
              listing: current?.listing ?? null,
              path: typeof path === 'string' ? path : current?.path ?? null,
              loading: true,
              error: null,
            }));
            try {
              const listing = await ctx.uiWorkspace.listDirectory(typeof path === 'string' ? path : undefined);
              const listed = typeof listing?.path === 'string' ? listing.path : null;
              setBrowse({ listing, path: listed, loading: false, error: null });
            } catch (error) {
              console.warn('[tmp-session] directory listing failed:', error?.message ?? error);
              setBrowse(current => ({
                listing: null,
                path: current?.path ?? null,
                loading: false,
                error: tr('browseFailed'),
              }));
            }
          }

          /**
           * Open a picker: the Host-native chooser when the deployment composes
           * one, else the in-app browser over the same listing primitives. A
           * native picker that is missing (the Web client serves `browse`) is
           * not a failure, so it falls through instead of reporting an error.
           */
          async function pick() {
            if (browse !== null) { setBrowse(null); return; }
            setMessage(null);
            try {
              const picked = await ctx.uiWorkspace.pickDirectory();
              if (picked === null || picked === undefined || picked === '') return;
              await writeBase(picked);
            } catch (error) {
              console.warn('[tmp-session] native directory picker unavailable:', error?.message ?? error);
              await loadBrowse(raw === '' ? undefined : raw);
            }
          }

          async function reset() {
            await writeBase('');
          }

          const listing = browse?.listing;
          const entries = Array.isArray(listing?.entries) ? listing.entries : [];
          const crumbs = Array.isArray(listing?.crumbs) ? listing.crumbs : [];
          const parentPath = crumbs.length >= 2 ? crumbs[crumbs.length - 2].path : null;
          const browsePath = browse?.path ?? null;

          return h('div', { className: 'dsh-ts-config' },
            h(Style),
            h('div', { className: 'dsh-ts-config-path' },
              `${tr('currentPath')}: ${raw === '' ? tr('defaultPath') : raw}`),
            h('div', { className: 'dsh-ts-config-row' },
              h('input', {
                type: 'text',
                className: 'dsh-ts-config-input',
                value: editing,
                placeholder: tr('pathPlaceholder'),
                disabled,
                spellCheck: false,
                'aria-label': tr('pathLabel'),
                onChange: event => setDraft(event.target.value),
                onKeyDown: event => {
                  if (event.key !== 'Enter') return;
                  event.preventDefault();
                  void writeBase(editing);
                },
              }),
              h('button', {
                type: 'button', className: 'dsh-ts-config-button',
                disabled: disabled || (draft !== null && draft === raw),
                onClick: () => { void writeBase(editing); },
              }, busy ? tr('saving') : tr('save'))
            ),
            h('div', { className: 'dsh-ts-config-row' },
              h('button', {
                type: 'button', className: 'dsh-ts-config-button',
                disabled: disabled || (browse === null && busy),
                onClick: () => { void pick(); },
              }, busy && browse === null ? tr('chooseBusy') : tr('choose')),
              h('button', {
                type: 'button', className: 'dsh-ts-config-button',
                disabled: disabled || raw === '',
                onClick: () => { void reset(); },
              }, tr('reset'))
            ),
            browse === null ? null : h('div', {
              className: 'dsh-ts-browse', role: 'group', 'aria-label': tr('browseTitle'),
            },
              h('div', { className: 'dsh-ts-browse-head' },
                h('span', { className: 'dsh-ts-browse-title' }, tr('browseTitle')),
                h('span', { className: 'dsh-ts-browse-path' }, browsePath === null ? tr('browseHome') : browsePath)
              ),
              h('div', { className: 'dsh-ts-browse-list' },
                browse.loading
                  ? h('div', { className: 'dsh-ts-config-note' }, tr('browseLoading'))
                  : browse.error !== null
                    ? h('div', { className: 'dsh-ts-config-note' }, browse.error)
                    : entries.length === 0
                      ? h('div', { className: 'dsh-ts-config-note' }, tr('browseEmpty'))
                      : entries.map(entry => h('button', {
                          key: entry.path, type: 'button', className: 'dsh-ts-browse-item',
                          title: entry.path, disabled,
                          onClick: () => { void loadBrowse(entry.path); },
                        }, entry.name))
              ),
              h('div', { className: 'dsh-ts-config-row' },
                h('button', {
                  type: 'button', className: 'dsh-ts-config-button',
                  disabled: disabled || browse.loading || parentPath === null,
                  onClick: () => { if (parentPath !== null) void loadBrowse(parentPath); },
                }, tr('browseUp')),
                h('button', {
                  type: 'button', className: 'dsh-ts-config-button',
                  disabled: disabled || browse.loading,
                  onClick: () => { void loadBrowse(undefined); },
                }, tr('browseHome')),
                h('button', {
                  type: 'button', className: 'dsh-ts-config-button',
                  disabled: disabled || browse.loading || browsePath === null,
                  onClick: () => {
                    void writeBase(browsePath).then(saved => { if (saved) setBrowse(null); });
                  },
                }, tr('browseUse')),
                h('button', {
                  type: 'button', className: 'dsh-ts-config-button',
                  disabled: busy,
                  onClick: () => setBrowse(null),
                }, tr('cancel'))
              )
            ),
            h('div', { className: 'dsh-ts-config-note' }, tr('settingsHint')),
            unavailable ? h('div', { className: 'dsh-ts-config-note' }, tr('unavailable')) : null,
            readOnly ? h('div', { className: 'dsh-ts-config-note' }, tr('readOnly')) : null,
            message === null ? null : h('div', { className: 'dsh-ts-config-note' }, message)
          );
        }

        ctx.slots.inject('plugins.detail.section', () => ctx.slots.register({
          name: 'plugins.detail.section', id: 'tmp-session-directory', order: 60, locale: NS,
        }, SettingsSection));

        // The launcher keeps its panel-list place, but it is an action rather
        // than a page: selecting this id starts the temporary session directly.
        // Every other panel id keeps the host layout behavior unchanged.
        ctx.effect(() => {
          const layout = ctx.get('layout');
          if (layout === undefined || typeof layout.selectPanel !== 'function') return undefined;
          const selectPanel = layout.selectPanel.bind(layout);
          layout.selectPanel = (panelId) => {
            if (panelId !== PANEL_ID) { selectPanel(panelId); return; }
            void runCreate().then((result) => { if (!result.ok) toast.report(); });
          };
          return () => { delete layout.selectPanel; };
        }, 'tmp-session: direct launcher action');

        ctx.effect(() => ctx.contextMenus.register({
          id: 'tmpSession.autoRename', target: 'workspace', order: 500,
          observe: () => [ctx.workspaces.list],
          resolve: (target) => {
            try {
              const sessionId = currentSessionId();
              if (sessionId === undefined) return [];
              if (!isUnderTemporaryRoot(target.path)) return [];
              return [{
                id: 'autoRename',
                label: t('autoRename'),
                run: () => { void runMigration(undefined, target.workspaceId, true) },
              }];
            } catch (error) {
              console.error('[tmp-session] workspace menu preparation failed:', error);
              return [];
            }
          },
        }), 'tmp-session: workspace auto rename menu action');

        ctx.slots.inject('sidebar.panellist', () => ctx.slots.register({
          name: 'sidebar.panellist', id: PANEL_ID, order: 20, locale: NS,
          label: () => t('panel'),
        }, Icon));
      },
    };
  },
});
