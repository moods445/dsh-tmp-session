/**
 * Client half of the temporary-directory session bundle.
 *
 * Registers one left-sidebar launcher row that starts a new Session in a fresh
 * timestamped directory under ~/.dsh-tmp-session/, named
 * dsh-<YYYY-MM-DD-HH-mm-ss>. The row keeps its panel-list place; clicking it
 * runs the creation directly instead of opening a separate panel page.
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
        migrate: 'Preview moving this folder to the session title',
        migrateBusy: 'Planning…',
        autoRename: 'Auto rename',
      },
      zh: {
        panel: '临时目录的新会话',
        description: '在 ~/.dsh-tmp-session/ 下创建名为 dsh-<YYYY-MM-DD-HH-mm-ss> 的目录，并在其中开始一个新会话。',
        action: '临时目录的新会话',
        error: '创建临时会话失败。',
        dismiss: '关闭',
        migrate: '预览迁移到会话标题目录',
        migrateBusy: '正在规划…',
        autoRename: '自动重命名',
      },
      ja: {
        panel: '一時ディレクトリの新規セッション',
        description: '~/.dsh-tmp-session/ に dsh-<YYYY-MM-DD-HH-mm-ss> という名前のディレクトリを作成し、そこで新しいセッションを開始します。',
        action: '一時ディレクトリの新規セッション',
        error: '一時セッションを作成できませんでした。',
        dismiss: '閉じる',
        migrate: 'セッションタイトルへ移動するプレビュー',
        migrateBusy: '計画중…',
        autoRename: '自動リネーム',
      },
      es: {
        panel: 'Nueva sesión en directorio temporal',
        description: 'Crea un directorio llamado dsh-<YYYY-MM-DD-HH-mm-ss> en ~/.dsh-tmp-session/ e inicia una nueva sesión allí.',
        action: 'Nueva sesión en directorio temporal',
        error: 'No se pudo crear la sesión temporal.',
        dismiss: 'Cerrar',
        migrate: 'Previsualizar el traslado al título de la sesión',
        migrateBusy: 'Planificando…',
        autoRename: 'Renombrar automáticamente',
      },
      fr: {
        panel: 'Nouvelle session dans un répertoire temporaire',
        description: 'Crée un répertoire nommé dsh-<YYYY-MM-DD-HH-mm-ss> sous ~/.dsh-tmp-session/ et y démarre une nouvelle session.',
        action: 'Nouvelle session dans un répertoire temporaire',
        error: 'Échec de la création de la session temporaire.',
        dismiss: 'Fermer',
        migrate: 'Aperçu du déplacement vers le titre de la session',
        migrateBusy: 'Planification…',
        autoRename: 'Renommer automatiquement',
      },
      de: {
        panel: 'Neue Sitzung im temporären Verzeichnis',
        description: 'Erstellt ein Verzeichnis namens dsh-<YYYY-MM-DD-HH-mm-ss> unter ~/.dsh-tmp-session/ und startet dort eine neue Sitzung.',
        action: 'Neue Sitzung im temporären Verzeichnis',
        error: 'Die temporäre Sitzung konnte nicht erstellt werden.',
        dismiss: 'Schließen',
        migrate: 'Vorschau des Verschiebens zum Sitzungstitel',
        migrateBusy: 'Planung…',
        autoRename: 'Automatisch umbenennen',
      },
      pt: {
        panel: 'Nova sessão em diretório temporário',
        description: 'Cria um diretório chamado dsh-<YYYY-MM-DD-HH-mm-ss> em ~/.dsh-tmp-session/ e inicia uma nova sessão nele.',
        action: 'Nova sessão em diretório temporário',
        error: 'Falha ao criar a sessão temporária.',
        dismiss: 'Fechar',
        migrate: 'Pré-visualizar a mudança para o título da sessão',
        migrateBusy: 'Planejando…',
        autoRename: 'Renomear automaticamente',
      },
      ru: {
        panel: 'Новая сессия во временном каталоге',
        description: 'Создаёт каталог с именем dsh-<YYYY-MM-DD-HH-mm-ss> в ~/.dsh-tmp-session/ и запускает там новую сессию.',
        action: 'Новая сессия во временном каталоге',
        error: 'Не удалось создать временную сессию.',
        dismiss: 'Закрыть',
        migrate: 'Предпросмотр перемещения в каталог по названию сессии',
        migrateBusy: 'Планирование…',
        autoRename: 'Автопереименование',
      },
    };

    const CSS = `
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
      inject: ['slots', 'locale', 'uiWorkspace', 'workspaces', 'remote', 'remote.commands', 'contextMenus', 'sessions'],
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

        let cachedHome
        function isUnderTemporaryRoot(targetPath) {
          if (typeof targetPath !== 'string') return false
          if (cachedHome === undefined || cachedHome === null) return true;
          const base = `${cachedHome}/.dsh-tmp-session`;
          return targetPath === base || targetPath.startsWith(base + '/');
        }
        void Promise.resolve(ctx.uiWorkspace?.listDirectory?.())
          .then(listing => {
            cachedHome = String(listing?.home ?? '').replace(/\/+$/, '') || null;
          })
          .catch(() => { cachedHome = null });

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
