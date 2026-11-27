/** Host half of the temporary-directory session bundle. */
import { realpath } from 'node:fs/promises'
import { homedir } from 'node:os'
import path from 'node:path'

import { registerMigrationCommand } from './migrate.js'

export const inject = ['sessionTitle', 'workspaceRegistry', 'commands', 'sessions', 'sessionPersistence', 'agents']

/** Root that owns every temporary-directory Workspace this bundle created. */
const BASE_DIRECTORY = path.join(homedir(), '.dsh-tmp-session')

/** Display titles stay short so sidebar rows do not truncate the layout. */
const MAX_TITLE_LENGTH = 80

/** Default Workspace title: the timestamped directory segment. */
const TIMESTAMP_TITLE = /^dsh-\d{4}-\d{2}-\d{2}-\d{2}-\d{2}-\d{2}$/u

/** Collapse whitespace and strip control characters without changing the words. */
function sanitizeTitle(title) {
  const collapsed = String(title ?? '')
    .replace(/[\0-\x1f\x7f]/gu, ' ')
    .replace(/\s+/gu, ' ')
    .trim()
  if (collapsed.length === 0) return ''
  return Array.from(collapsed).slice(0, MAX_TITLE_LENGTH).join('').trimEnd()
}

/** First free `<title>-<n>` spelling, truncated so the suffix always fits. */
function uniqueTitle(candidate, taken) {
  if (!taken.has(candidate)) return candidate
  const suffixRoom = Math.max(1, MAX_TITLE_LENGTH - 3)
  const base = Array.from(candidate).slice(0, suffixRoom).join('')
  for (let n = 2; n < 1000; n += 1) {
    const next = `${base}-${n}`
    if (!taken.has(next)) return next
  }
  return `${base}-999`
}

function isTemporaryPath(canonical, base) {
  return base !== undefined && base !== null
    && (canonical === base || canonical.startsWith(base + path.sep))
}

export function apply(ctx) {
  let cachedBase
  /** Workspaces this process already handled, so one title never renames twice. */
  const handled = new Set()

  async function baseDirectory() {
    if (cachedBase === undefined) {
      try {
        cachedBase = await realpath(BASE_DIRECTORY)
      } catch {
        cachedBase = null
      }
    }
    return cachedBase
  }

  async function renameToSessionTitle(session, title) {
    const cwd = session.header?.cwd
    if (typeof cwd !== 'string' || cwd.length === 0) return
    let canonical
    try {
      canonical = await realpath(cwd)
    } catch {
      return
    }
    const base = await baseDirectory()
    if (!isTemporaryPath(canonical, base)) return
    const workspace = await ctx.workspaceRegistry.resolveByPath(canonical)
    if (workspace === undefined || handled.has(workspace.id)) return
    const desired = sanitizeTitle(title)
    if (desired.length === 0) {
      handled.add(workspace.id)
      return
    }
    // Only act while the Workspace still shows its generated timestamp name;
    // a user rename (or an earlier success) must not be overwritten again.
    if (!TIMESTAMP_TITLE.test(workspace.title)) {
      handled.add(workspace.id)
      return
    }
    const taken = new Set(
      ctx.workspaceRegistry.list()
        .filter(item => item.id !== workspace.id)
        .map(item => item.title),
    )
    const controller = ctx.get('workspaceController')
    if (controller === undefined) {
      handled.add(workspace.id)
      return
    }
    let lastError
    for (let attempt = 0; attempt < 5; attempt += 1) {
      const candidate = attempt === 0 ? uniqueTitle(desired, taken) : uniqueTitle(`${desired}-${attempt}`, taken)
      try {
        await controller.rename({ workspaceId: workspace.id, title: candidate })
        handled.add(workspace.id)
        return
      } catch (error) {
        lastError = error
        taken.add(candidate)
      }
    }
    handled.add(workspace.id)
    ctx.logger?.warn?.('tmp-session: could not rename temporary workspace:', lastError)
  }

  ctx.effect(() => ctx.on('session/event', (session, event) => {
    if (event?.type !== 'session/title') return
    // A fallback title is only an excerpt of the first message; wait for the
    // model-generated (or user-set) session title instead.
    const kind = event.data?.source?.kind
    if (kind === 'user' || kind === 'fallback') return
    void renameToSessionTitle(session, event.data?.title)
  }), 'tmp-session: automatic display title')

  registerMigrationCommand(ctx)
}
