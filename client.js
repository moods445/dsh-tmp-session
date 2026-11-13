/**
 * Client half of the temporary-directory session bundle.
 *
 * Registers one left-sidebar panel and one row in the panel list's More menu.
 * Both start a new Session in a fresh timestamped directory under
 * ~/.dsh-tmp-session/, named dsh-<YYYY-MM-DD-HH-mm-ss>.
 */
window.__ModuleLoader__.load({
  id: '@local/dsh-tmp-session',
  factory(require) {
    const React = require('react');
    const h = React.createElement;

    const NS = 'tmpSession';
    const PANEL_ID = 'tmpSession';

    const STRINGS = {
      en: {
        panel: 'New session in temp directory',
        description: 'Creates a directory named dsh-<YYYY-MM-DD-HH-mm-ss> under ~/.dsh-tmp-session/ and starts a new session there.',
        action: 'New session in temp directory',
        error: 'Failed to create the temporary session.',
        dismiss: 'Dismiss',
      },
      zh: {
        panel: '临时目录的新会话',
        description: '在 ~/.dsh-tmp-session/ 下创建名为 dsh-<YYYY-MM-DD-HH-mm-ss> 的目录，并在其中开始一个新会话。',
        action: '临时目录的新会话',
        error: '创建临时会话失败。',
        dismiss: '关闭',
      },
      ja: {
        panel: '一時ディレクトリの新規セッション',
        description: '~/.dsh-tmp-session/ に dsh-<YYYY-MM-DD-HH-mm-ss> という名前のディレクトリを作成し、そこで新しいセッションを開始します。',
        action: '一時ディレクトリの新規セッション',
        error: '一時セッションを作成できませんでした。',
        dismiss: '閉じる',
      },
      es: {
        panel: 'Nueva sesión en directorio temporal',
        description: 'Crea un directorio llamado dsh-<YYYY-MM-DD-HH-mm-ss> en ~/.dsh-tmp-session/ e inicia una nueva sesión allí.',
        action: 'Nueva sesión en directorio temporal',
        error: 'No se pudo crear la sesión temporal.',
        dismiss: 'Cerrar',
      },
      fr: {
        panel: 'Nouvelle session dans un répertoire temporaire',
        description: 'Crée un répertoire nommé dsh-<YYYY-MM-DD-HH-mm-ss> sous ~/.dsh-tmp-session/ et y démarre une nouvelle session.',
        action: 'Nouvelle session dans un répertoire temporaire',
        error: 'Échec de la création de la session temporaire.',
        dismiss: 'Fermer',
      },
      de: {
        panel: 'Neue Sitzung im temporären Verzeichnis',
        description: 'Erstellt ein Verzeichnis namens dsh-<YYYY-MM-DD-HH-mm-ss> unter ~/.dsh-tmp-session/ und startet dort eine neue Sitzung.',
        action: 'Neue Sitzung im temporären Verzeichnis',
        error: 'Die temporäre Sitzung konnte nicht erstellt werden.',
        dismiss: 'Schließen',
      },
      pt: {
        panel: 'Nova sessão em diretório temporário',
        description: 'Cria um diretório chamado dsh-<YYYY-MM-DD-HH-mm-ss> em ~/.dsh-tmp-session/ e inicia uma nova sessão nele.',
        action: 'Nova sessão em diretório temporário',
        error: 'Falha ao criar a sessão temporária.',
        dismiss: 'Fechar',
      },
      ru: {
        panel: 'Новая сессия во временном каталоге',
        description: 'Создаёт каталог с именем dsh-<YYYY-MM-DD-HH-mm-ss> в ~/.dsh-tmp-session/ и запускает там новую сессию.',
        action: 'Новая сессия во временном каталоге',
        error: 'Не удалось создать временную сессию.',
        dismiss: 'Закрыть',
      },
    };

    const CSS = `
.dsh-ts-page { display: flex; width: 100%; height: 100%; min-width: 0; min-height: 0; overflow: hidden; color: var(--dsw-alias-label-primary); background: var(--dsw-alias-bg-base); font-size: 14px; line-height: 1.6; }
.dsh-ts-scroll { flex: 1; min-height: 0; overflow: auto; scrollbar-gutter: stable; --dsh-scrollbar-width: 9px; --dsh-scrollbar-thumb-border: 2px; }
.dsh-ts-content { max-width: 960px; margin: 0 auto; padding: 0 clamp(24px, 4vw, 48px) 48px; }
.dsh-ts-heading { padding-top: 28px; margin-bottom: 24px; }
.dsh-ts-heading h1 { margin: 0; font-size: 20px; line-height: 28px; font-weight: 500; }
.dsh-ts-desc { margin: 8px 0 0; color: var(--dsw-alias-label-secondary); font-size: 14px; line-height: 22px; }
.dsh-ts-primary { margin-top: 24px; display: inline-flex; align-items: center; justify-content: center; gap: 4px; height: 36px; padding: 0 14px; border: none; border-radius: var(--dsw-radius-md); cursor: pointer; font-size: 14px; line-height: 22px; color: var(--dsw-alias-label-primary-foreground); background: var(--dsw-alias-button-primary-fill); }
.dsh-ts-primary:hover:not(:disabled) { background: var(--dsw-alias-button-primary-hover); }
.dsh-ts-primary:disabled { cursor: not-allowed; opacity: 0.4; }
.dsh-ts-error { margin-top: 16px; padding: 8px 12px; border-radius: var(--dsw-radius-md); color: var(--dsw-alias-state-error-primary); background: var(--dsw-alias-interactive-bg-hover-danger); }
.dsh-ts-menu-wrap { position: relative; }
.dsh-ts-menu-item { display: flex; align-items: center; gap: 6px; width: 100%; min-height: 34px; padding: 6px 8px; border: none; border-radius: var(--dsw-radius-md); background: transparent; cursor: pointer; font-size: 13px; line-height: 20px; color: var(--dsw-alias-label-primary); text-align: left; }
.dsh-ts-menu-item:hover { background: var(--dsw-alias-interactive-bg-hover); }
.dsh-ts-menu-item:focus-visible { background: var(--dsw-alias-interactive-bg-hover); outline: none; }
.dsh-ts-menu-icon { display: inline-flex; flex: none; width: 14px; height: 14px; align-items: center; justify-content: center; color: var(--dsw-alias-menu-icon); }
.dsh-ts-menu-label { flex: 1; min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.dsh-ts-toast { position: fixed; left: 50%; bottom: 24px; transform: translateX(-50%); display: flex; align-items: center; gap: 12px; max-width: min(520px, calc(100vw - 32px)); padding: 10px 14px; border-radius: var(--dsw-radius-md); color: var(--dsw-alias-toast-label); background: var(--dsw-alias-toast-bg); box-shadow: var(--dsw-elevation-prominent); z-index: 1200; }
.dsh-ts-toast-text { font-size: 13px; line-height: 20px; }
.dsh-ts-toast-close { border: none; background: transparent; color: inherit; cursor: pointer; font-size: 16px; line-height: 1; padding: 0; }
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

    function ActionRow({ onDismiss, onNewTempSession, t }) {
      return h('div', { className: 'dsh-ts-menu-wrap' },
        h(Style),
        h('button', {
          type: 'button', role: 'menuitem', className: 'dsh-ts-menu-item',
          onClick: () => { onDismiss(); onNewTempSession(); },
        },
          h('span', { className: 'dsh-ts-menu-icon', 'aria-hidden': true }, h(Icon, { size: 14 })),
          h('span', { className: 'dsh-ts-menu-label' }, t('action'))
        )
      );
    }

    function Panel({ onNewTempSession, t }) {
      const [busy, setBusy] = React.useState(false);
      const [error, setError] = React.useState(null);
      const onClick = async () => {
        setBusy(true);
        setError(null);
        const result = await onNewTempSession();
        setBusy(false);
        if (!result.ok) setError(t('error'));
      };
      return h('div', { className: 'dsh-ts-page' },
        h(Style),
        h('div', { className: 'dsh-ts-scroll' },
          h('div', { className: 'dsh-ts-content' },
            h('div', { className: 'dsh-ts-heading' },
              h('h1', null, t('panel')),
              h('p', { className: 'dsh-ts-desc' }, t('description'))
            ),
            h('button', { type: 'button', className: 'dsh-ts-primary', disabled: busy, onClick }, t('action')),
            error && h('div', { className: 'dsh-ts-error', role: 'alert' }, error)
          )
        )
      );
    }

    function Toast({ useToast, dismiss, t }) {
      const toast = useToast(current => current);
      return h(React.Fragment, null,
        h(Style),
        toast === null ? null : h('div', { className: 'dsh-ts-toast', role: 'status' },
          h('span', { className: 'dsh-ts-toast-text' }, t('error')),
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
        report: () => { publish({ kind: 'failed', seq: ++seq }); },
        dismiss: () => { publish(null); },
      };
    }

    return {
      inject: ['slots', 'locale', 'uiWorkspace', 'workspaces'],
      apply(ctx) {
        ctx.effect(() => ctx.locale.register(NS, STRINGS), 'tmp-session: dictionaries');
        const toast = createToastSource();
        const t = ctx.locale.bind(NS);

        async function runCreate() {
          try {
            const listing = await ctx.uiWorkspace.listDirectory();
            const home = String(listing.home).replace(/\/+$/, '') || '/';
            const base = home + '/.dsh-tmp-session';
            try {
              await ctx.uiWorkspace.createDirectory(home, '.dsh-tmp-session');
            } catch (error) {
              if (!isDirectoryExists(error)) throw error;
            }
            const name = timestampName(new Date());
            let path;
            try {
              path = await ctx.uiWorkspace.createDirectory(base, name);
            } catch (error) {
              if (!isDirectoryExists(error)) throw error;
              path = base + '/' + name;
            }
            const workspace = await ctx.workspaces.create({ path });
            ctx.uiWorkspace.startSession(workspace.workspaceId);
            return { ok: true, path };
          } catch (error) {
            console.error('[tmp-session] failed to create a temporary session:', error);
            return { ok: false };
          }
        }

        ctx.slots.inject('shell.overlay', () => ctx.slots.register({
          name: 'shell.overlay', id: 'tmp-session-toast', locale: NS,
          inject: () => ({ hooks: { toast: toast.hooks.toast }, dismiss: toast.dismiss }),
        }, Toast));

        ctx.slots.inject('main', () => ctx.slots.register({
          name: 'main', key: PANEL_ID, locale: NS,
          inject: () => ({ onNewTempSession: runCreate }),
        }, Panel));

        ctx.slots.inject('sidebar.panellist', () => ctx.slots.register({
          name: 'sidebar.panellist', id: PANEL_ID, order: 20, locale: NS,
          label: () => t('panel'),
        }, Icon));

        ctx.slots.inject('sidebar.panellist.actions', () => ctx.slots.register({
          name: 'sidebar.panellist.actions', id: 'tmp-session-new', order: 100, locale: NS,
          inject: () => ({
            onNewTempSession: () => {
              runCreate().then((result) => { if (!result.ok) toast.report(); });
            },
          }),
        }, ActionRow));
      },
    };
  },
});
