/** Host half of the temporary-directory session bundle. */
import { realpath } from 'node:fs/promises'
import { homedir } from 'node:os'
import path from 'node:path'

import z from '@deepseek-ai/schemastery'
import { isVolatile } from '@deepseek-ai/cosmokit'

import { registerMigrationCommand } from './migrate.js'
import { registerEmptyRegistry } from './registry.js'

export const inject = ['sessionTitle', 'workspaceRegistry', 'commands', 'sessions', 'sessionPersistence', 'agents']

/** Root used while the user has not configured another one. */
export const DEFAULT_DIRECTORY = path.join(homedir(), '.dsh-tmp-session')

/**
 * User settings of this bundle. `baseDir` is volatile so the configuration
 * page edits it in place; an empty value keeps the default directory.
 */
export const Config = z.object({
  baseDir: z.string()
    .description('临时会话的根目录；留空使用 ~/.dsh-tmp-session。支持 ~ 与绝对路径。')
    .default('')
    .volatile(),
})

/** Current plain value behind a possibly volatile config field. */
function plain(value) {
  return isVolatile(value) ? value.get() : value
}

/** Expand `~` and resolve one configured directory into an absolute path. */
export function resolveBaseDirectory(rawValue) {
  const text = String(plain(rawValue) ?? '').trim()
  if (text.length === 0) return DEFAULT_DIRECTORY
  const home = homedir()
  let expanded = text
  if (text === '~') expanded = home
  else if (text.startsWith('~/')) expanded = path.join(home, text.slice(2))
  else if (!path.isAbsolute(text)) expanded = path.join(home, text)
  const resolved = path.resolve(expanded)
  return resolved === path.sep ? resolved : resolved.replace(/[\\/]+$/u, '')
}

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

export function apply(ctx, config = {}) {
  let cachedBase
  let cachedKey
  /** Workspaces this process already handled, so one title never renames twice. */
  const handled = new Set()

  /** Canonical root of the configured directory, re-resolved when the setting changes. */
  async function baseDirectory() {
    const configured = resolveBaseDirectory(config?.baseDir)
    if (cachedKey !== configured) {
      cachedKey = configured
      try {
        cachedBase = await realpath(configured)
      } catch {
        cachedBase = configured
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

  registerMigrationCommand(ctx, { baseDirectory })
  registerEmptyRegistry(ctx, { baseDirectory })
}
