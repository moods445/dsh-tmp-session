/** Host half of the empty-directory registry. */
import { readFile, readdir, rename, writeFile } from 'node:fs/promises'
import path from 'node:path'

/** Hidden registry file kept directly under the temporary root. */
export const EMPTY_REGISTRY_FILE = '.dsh-empty-dirs.json'

const EMPTY_STATE = { empty: [], watermark: '' }

/** A recorded name must be one direct child segment of the temporary root. */
function isSegment(value) {
  return typeof value === 'string' && value.length > 0
    && value !== '.' && value !== '..'
    && !value.includes('/') && !value.includes('\\') && !value.includes('\0')
}

/** Valid recorded names, de-duplicated, order preserved. */
function validNames(values) {
  const seen = new Set()
  const names = []
  for (const value of Array.isArray(values) ? values : []) {
    if (isSegment(value) && !seen.has(value)) {
      seen.add(value)
      names.push(value)
    }
  }
  return names
}

function validWatermark(value) {
  return isSegment(value) ? value : ''
}

async function readState(base) {
  try {
    const parsed = JSON.parse(await readFile(path.join(base, EMPTY_REGISTRY_FILE), 'utf8'))
    return {
      empty: validNames(parsed?.empty),
      watermark: validWatermark(parsed?.watermark),
    }
  } catch {
    return { ...EMPTY_STATE, empty: [] }
  }
}

async function writeState(base, state) {
  let names = validNames(state?.empty)
  // Keep only names that are still direct child directories of the root.
  try {
    const children = new Set(
      (await readdir(base, { withFileTypes: true }))
        .filter(entry => entry.isDirectory())
        .map(entry => entry.name),
    )
    names = names.filter(name => children.has(name))
  } catch { /* keep the validated names */ }
  const next = { empty: names, watermark: validWatermark(state?.watermark) }
  const file = path.join(base, EMPTY_REGISTRY_FILE)
  const temporary = `${file}.tmp-${process.pid}-${Date.now()}`
  await writeFile(temporary, `${JSON.stringify(next)}\n`, 'utf8')
  await rename(temporary, file)
  return next
}

/**
 * Handle one registry operation for the configured temporary root.
 * `read` returns `{ empty, watermark }`; `write` replaces both fields.
 */
export async function handleEmptyRegistry(baseDirectory, args) {
  const base = await baseDirectory()
  if (args?.op === 'read') return readState(base)
  if (args?.op === 'write') {
    return writeState(base, {
      empty: args.empty,
      watermark: args.watermark,
    })
  }
  throw new Error('tmp-session registry: unknown operation')
}

function argsFromRawInput(raw) {
  const text = String(raw ?? '').trim()
  if (text === 'read' || text.length === 0) return { op: 'read' }
  try {
    const parsed = JSON.parse(decodeURIComponent(text))
    return parsed && typeof parsed === 'object' ? parsed : { op: 'read' }
  } catch {
    return { op: 'read' }
  }
}

/**
 * Expose the registry to the client half of this bundle, through
 * `host.call('tmp-session/empty-registry', args)` when the dynamic host
 * harness is present and through the `/tmp-session-registry` command as a
 * fallback for hosts loaded without it.
 * @param options.baseDirectory Resolves the configured temporary root at call time.
 */
export function registerEmptyRegistry(ctx, options = {}) {
  const handle = args => handleEmptyRegistry(options.baseDirectory, args)
  try {
    if (typeof harness !== 'undefined' && harness && typeof harness.handle === 'function') {
      harness.handle('tmp-session/empty-registry', handle)
    }
  } catch { /* fall back to the command channel below */ }
  if (ctx?.commands?.register) {
    ctx.effect(() => ctx.commands.register({
      name: 'tmp-session-registry',
      description: '内部命令：读写临时根目录下 .dsh-empty-dirs.json 空目录登记',
      input: { hint: 'read|<encoded-args>' },
      handler: async invocation => {
        try {
          const state = await handle(argsFromRawInput(invocation.rawInput))
          return { kind: 'success', text: JSON.stringify(state) }
        } catch (error) {
          return { kind: 'error', text: String(error?.message ?? error) }
        }
      },
    }), 'tmp-session: empty registry command')
  }
}
