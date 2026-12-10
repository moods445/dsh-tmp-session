/**
 * Temporary Workspace migration: plan, dry-run, and (opt-in) execute.
 *
 * The planner mirrors DSH's own persistence layout so a dry run reports the
 * exact artifact paths a real move would use. The executor follows the same
 * discipline as the MIT-licensed `dsh-session-manager` cross-workspace move
 * (atomic artifact publication, live-writer rebinding, registry reindex,
 * compensating rollback); see https://github.com/hkkz9522/dsh-session-manager.
 */
import {
  access,
  appendFile,
  constants as fsConstants,
  mkdir,
  readFile,
  readdir,
  rename,
  realpath,
  rm,
  stat,
  symlink,
  writeFile,
} from 'node:fs/promises'
import { randomBytes } from 'node:crypto'
import { homedir } from 'node:os'
import path from 'node:path'
import { zstdCompressSync, zstdDecompressSync } from 'node:zlib'

/** Root used while the user has not configured another one. */
export const DEFAULT_DIRECTORY = path.join(homedir(), '.dsh-tmp-session')

const MAX_FOLDER_LENGTH = 100
const MAX_FOLDER_BYTES = 120
const ZSTD_MAGIC = 0xfd2fb528
const TIMESTAMP_TITLE = /^dsh-\d{4}-\d{2}-\d{2}-\d{2}-\d{2}-\d{2}$/u

/** Durable Session artifact root (`$DSH_HOME/sessions`). */
export function sessionsRoot() {
  return path.join(process.env.DSH_HOME ?? path.join(homedir(), '.dsh'), 'sessions')
}

// ── Naming helpers ─────────────────────────────────────────────────────────

/** Filesystem-safe folder name: replace reserved characters, trim dots/spaces. */
export function sanitizeFolderName(title) {
  const replaced = String(title ?? '')
    .replace(/[\\/:*?"<>|\0-\x1f\x7f]+/gu, '-')
    .replace(/\s+/gu, ' ')
    .trim()
    .replace(/^[. ]+|[. ]+$/gu, '')
    .slice(0, MAX_FOLDER_LENGTH)
    .trim()
  if (replaced.length === 0 || replaced === '.' || replaced === '..') return ''
  return Array.from(replaced).slice(0, MAX_FOLDER_LENGTH).join('')
}

function byteLength(value) {
  return Buffer.byteLength(value, 'utf8')
}

/** Truncate by code points until the UTF-8 spelling fits the byte budget. */
function fitBytes(value, maxBytes) {
  let out = ''
  for (const char of String(value)) {
    if (byteLength(out + char) > maxBytes) break
    out += char
  }
  return out.trim()
}

async function pathExists(candidate) {
  return stat(candidate).then(() => true, () => false)
}

/** First free `<name>-<n>` folder spelling that is short enough on disk. */
export async function uniqueFolderName(base, desired) {
  const fits = async candidate => byteLength(candidate) <= MAX_FOLDER_BYTES && !(await pathExists(candidate))
  const trimmed = fitBytes(desired, MAX_FOLDER_BYTES)
  if (trimmed !== '' && await fits(path.join(base, trimmed))) return trimmed
  const suffixRoom = Math.max(1, MAX_FOLDER_LENGTH - 3)
  const stem = fitBytes(desired || 'workspace', MAX_FOLDER_BYTES - suffixRoom).slice(0, suffixRoom).trim() || 'workspace'
  for (let n = 2; n < 1000; n += 1) {
    const candidate = `${stem}-${n}`
    if (await fits(path.join(base, candidate))) return candidate
  }
  return `${stem}-999`
}

// ── DSH path contracts ─────────────────────────────────────────────────────

/** DSH `projectKey`: separators collapse to `-`, other unsafe characters become `~XXXX`. */
export function projectKey(cwd) {
  let readable = ''
  let separatorRun = false
  for (let i = 0; i < cwd.length; i += 1) {
    const code = cwd.charCodeAt(i)
    const ch = String.fromCharCode(code)
    if (ch === '/' || ch === '\\' || ch === ':') {
      if (!separatorRun) readable += '-'
      separatorRun = true
    } else if (ch !== '~' && /^[A-Za-z0-9._-]$/u.test(ch)) {
      readable += ch
      separatorRun = false
    } else {
      readable += `~${code.toString(16).toUpperCase().padStart(4, '0')}`
      separatorRun = false
    }
  }
  const slug = readable.replace(/^-+/u, '') || 'root'
  return `--${slug.slice(0, 251)}--`
}

/** DSH `encodeSegment`: safe characters stay, everything else becomes `~XXXX`. */
export function encodeSegment(raw) {
  let out = ''
  for (let i = 0; i < raw.length; i += 1) {
    const code = raw.charCodeAt(i)
    const ch = String.fromCharCode(code)
    out += ch !== '~' && /^[A-Za-z0-9._-]$/u.test(ch)
      ? ch
      : `~${code.toString(16).toUpperCase().padStart(4, '0')}`
  }
  return out
}

async function existingArtifact(sessionDir) {
  let entries
  try {
    entries = await readdir(sessionDir)
  } catch {
    return undefined
  }
  const artifacts = entries
    .filter(name => /^session(?:\.v\d+)?\.jsonl(?:\.zstd)?$/u.test(name))
    .sort((a, b) => {
      const version = name => Number(name.match(/\.v(\d+)\./u)?.[1] ?? 0)
      return version(b) - version(a)
    })
  return artifacts[0]
}

// ── Artifact reading and rewriting ──────────────────────────────────────────

/** Locate the first complete Zstandard frame in a concatenated-frame artifact. */
function firstZstdFrame(buffer) {
  let offset = 0
  if (buffer.length < 4 || buffer.readUInt32LE(offset) !== ZSTD_MAGIC) {
    throw new Error('会话工件缺少可识别的 Zstandard 帧')
  }
  offset += 4
  const descriptor = buffer.readUInt8(offset++)
  if ((descriptor & 0x18) !== 0) throw new Error('会话工件的 Zstandard 帧头含保留位')
  const contentSizeFlag = descriptor >>> 6
  const singleSegment = (descriptor & 0x20) !== 0
  const checksum = (descriptor & 0x04) !== 0
  const dictionaryBytes = (descriptor & 0x03) === 3 ? 4 : descriptor & 0x03
  const contentSizeBytes = contentSizeFlag === 0 ? (singleSegment ? 1 : 0) : 1 << contentSizeFlag
  offset += (singleSegment ? 0 : 1) + dictionaryBytes + contentSizeBytes
  for (;;) {
    if (buffer.length - offset < 3) throw new Error('会话工件的 Zstandard 块不完整')
    const blockHeader = buffer.readUIntLE(offset, 3)
    offset += 3
    const lastBlock = (blockHeader & 1) !== 0
    const blockType = (blockHeader >>> 1) & 0x03
    const blockSize = blockHeader >>> 3
    if (blockType === 0x03) throw new Error('会话工件含保留块类型')
    offset += blockType === 0x01 ? 1 : blockSize
    if (lastBlock) break
  }
  if (checksum) offset += 4
  return { start: 0, end: offset }
}

/** Decode an entire concatenated-frame (or plain JSONL) session artifact. */
function decodeArtifact(buffer) {
  if (buffer.length >= 4 && buffer.readUInt32LE(0) === ZSTD_MAGIC) {
    return zstdDecompressSync(buffer).toString('utf8')
  }
  return buffer.toString('utf8')
}

function artifactText(buffer) {
  return decodeArtifact(buffer)
}

/**
 * Rewrite the immutable header line's `cwd` while leaving every later frame
 * byte-identical. Only the first frame is inflated; the remaining frames are
 * concatenated unchanged. Also reports whether the log already carries a
 * `working-directory/change` event and the highest logical `seq`.
 */
function rewriteArtifactHeader(buffer, nextCwd) {
  const compressed = buffer.length >= 4 && buffer.readUInt32LE(0) === ZSTD_MAGIC
  const decoded = decodeArtifact(buffer)
  const newlineAt = decoded.indexOf('\n')
  if (newlineAt === -1) throw new Error('会话工件缺少头部行')
  const header = JSON.parse(decoded.slice(0, newlineAt))
  if (typeof header !== 'object' || header === null) throw new Error('会话工件头部不是对象')

  let maxSeq = -1
  let hasWorkingDirectoryChange = false
  const body = decoded.slice(newlineAt + 1)
  for (const row of body.split('\n')) {
    if (row.trim() === '') continue
    let event
    try { event = JSON.parse(row) } catch { continue }
    if (typeof event?.seq === 'number' && event.seq > maxSeq) maxSeq = event.seq
    if (event?.type === 'working-directory/change') hasWorkingDirectoryChange = true
  }

  const rewritten = `${JSON.stringify({ ...header, cwd: nextCwd })}\n`
  const first = compressed
    ? zstdCompressSync(Buffer.from(`${rewritten}${body}`, 'utf8'))
    : Buffer.from(`${rewritten}${body}`, 'utf8')
  const bytes = compressed ? Buffer.concat([first, buffer.subarray(firstZstdFrame(buffer).end)]) : first
  return { bytes, header: { ...header, cwd: nextCwd }, hasWorkingDirectoryChange, maxSeq }
}

/** Append one durable `working-directory/change` frame for a cold Session. */
function appendWorkingDirectoryFrame(bytes, nextCwd, seq) {
  const row = JSON.stringify({
    type: 'working-directory/change',
    seq,
    time: Date.now(),
    data: { cwd: nextCwd },
  })
  return Buffer.concat([bytes, zstdCompressSync(Buffer.from(`${row}\n`, 'utf8'))])
}

/** Read the latest title fact from one stored artifact (cold Sessions). */
async function readStoredTitle(artifactPath) {
  if (typeof artifactPath !== 'string') return undefined
  let text
  try {
    text = artifactText(await readFile(artifactPath))
  } catch {
    return undefined
  }
  let latest
  for (const row of text.split('\n')) {
    if (row.trim() === '') continue
    let event
    try { event = JSON.parse(row) } catch { continue }
    if (event?.type === 'session/title') latest = event
  }
  if (latest === undefined) return undefined
  return {
    title: latest.data?.title ?? latest.title,
    sourceKind: latest.data?.source?.kind ?? latest.source?.kind,
  }
}

function namedTitle(source) {
  return source !== undefined
    && (source.source?.kind === 'provider' || source.source?.kind === 'user')
    && typeof (source.title ?? source.data?.title) === 'string'
    ? String(source.title ?? source.data?.title)
    : ''
}

// ── Planning ────────────────────────────────────────────────────────────────

function isChildSession(header) {
  return header.origin === 'subagent'
    || header.parentSession !== undefined
    || (typeof header.delegationDepth === 'number' && header.delegationDepth > 0)
}

function line(ok, text) {
  return `${ok ? '✓' : '✗'} ${text}`
}

/** Every stored top-level Session whose cwd resolves to one directory. */
async function topLevelMembers(ctx, canonical) {
  const snapshots = await ctx.sessionPersistence.list()
  const members = []
  for (const snapshot of snapshots) {
    const header = snapshot?.header ?? snapshot
    if (header.cwd === undefined) continue
    let memberPath
    try {
      memberPath = await realpath(header.cwd)
    } catch {
      memberPath = path.resolve(header.cwd)
    }
    if (memberPath !== canonical) continue
    if (isChildSession(header)) continue
    members.push(header)
  }
  return members
}

/**
 * Build the migration plan without touching anything.
 * Targets either the invoking Session (`sessionId`) or an explicit Workspace
 * (`workspaceId`, which also works when that Session is not open).
 * @returns human-readable report lines plus structured detail for execution.
 */
export async function planMigration(ctx, sessionId, workspaceId = undefined, baseDir = DEFAULT_DIRECTORY) {
  const lines = []
  const detail = { sessionId, workspaceId }
  const fail = (reason, extra = {}) => ({ ok: false, reason, lines, ...extra })

  const configured = typeof baseDir === 'string' && baseDir.length > 0 ? baseDir : DEFAULT_DIRECTORY
  const base = await realpath(configured).catch(() => configured)
  let live
  let canonical
  let workspace

  if (workspaceId !== undefined) {
    workspace = ctx.workspaceRegistry.get(workspaceId)
    if (workspace === undefined) return fail(`找不到工作区记录：${workspaceId}`)
    try {
      canonical = await realpath(workspace.path)
    } catch {
      return fail(`工作区目录不存在：${workspace.path}`)
    }
    if (canonical !== base && !canonical.startsWith(base + path.sep)) {
      return fail(`工作区不在 ${base} 下，已跳过。`)
    }
  } else {
    live = ctx.sessions?.get?.(sessionId)
    if (live === undefined) return fail('会话当前不在线，无法规划迁移。')
    const cwd = live.header?.cwd
    if (typeof cwd !== 'string' || cwd.length === 0) return fail('会话缺少工作目录（cwd），无法规划迁移。')
    try {
      canonical = await realpath(cwd)
    } catch {
      return fail(`工作目录不存在：${cwd}`)
    }
    if (canonical !== base && !canonical.startsWith(base + path.sep)) {
      return fail(`工作区不在 ${base} 下，已跳过。`)
    }
    workspace = await ctx.workspaceRegistry.resolveByPath(canonical)
    if (workspace === undefined) return fail('找不到该目录对应的工作区记录。')
  }

  Object.assign(detail, { canonical, workspaceId: workspace.id, workspaceTitle: workspace.title })
  lines.push(`工作区：${workspace.title}`)
  lines.push(`当前目录：${canonical}`)

  const members = await topLevelMembers(ctx, canonical)
  lines.push(`顶层会话数：${members.length}（子代理会话已排除）`)
  detail.members = members.map(header => header.id)
  if (members.length !== 1) {
    return fail(`仅支持恰好一个顶层会话的工作区，当前为 ${members.length} 个。`)
  }
  if (workspaceId === undefined && members[0].id !== sessionId) {
    return fail('该工作区存在其他顶层会话，已跳过。')
  }
  sessionId = members[0].id
  detail.sessionId = sessionId
  live = live ?? ctx.sessions?.get?.(sessionId)
  detail.cold = live === undefined
  lines.push(`会话：${sessionId}${detail.cold ? '（未打开，冷迁移）' : ''}`)

  const artifactDir = path.join(sessionsRoot(), projectKey(canonical), encodeSegment(sessionId))
  const artifact = await existingArtifact(artifactDir)
  detail.oldArtifactDir = artifactDir
  detail.oldArtifact = artifact === undefined ? undefined : path.join(artifactDir, artifact)
  lines.push(`会话工件：${detail.oldArtifact ?? '未找到'}`)

  // The session's own title wins; a fallback title is only a message excerpt
  // and never names a folder. A non-timestamp workspace name is the user's own
  // choice and stands in when no provider/user title exists yet.
  let displayTitle = namedTitle(live !== undefined ? ctx.sessionTitle?.get?.(live) : undefined)
  if (displayTitle === '') displayTitle = namedTitle(await readStoredTitle(detail.oldArtifact))
  if (displayTitle === '') {
    displayTitle = TIMESTAMP_TITLE.test(workspace.title) ? '' : workspace.title
  }
  if (displayTitle.trim() === '') {
    return fail('会话标题尚未生成（当前只有消息摘录），请等待模型标题或手动命名后再迁移。')
  }
  detail.title = displayTitle
  const folder = await uniqueFolderName(base, sanitizeFolderName(displayTitle))
  const newDirectory = path.join(base, folder)
  detail.folder = folder
  detail.newDirectory = newDirectory
  lines.push(`目标目录：${newDirectory}`)

  const newArtifactDir = path.join(sessionsRoot(), projectKey(newDirectory), encodeSegment(sessionId))
  detail.newArtifactDir = newArtifactDir
  detail.newArtifact = path.join(newArtifactDir, artifact ?? 'session.v4.jsonl.zstd')
  lines.push(`迁移后位置：${detail.newArtifact}`)

  let writable = true
  try {
    await access(base, fsConstants.W_OK)
  } catch {
    writable = false
  }
  const targetFree = !(await pathExists(newDirectory))
  lines.push(line(writable, '临时根目录可写'))
  lines.push(line(targetFree, '目标目录未被占用'))
  lines.push(line(artifact !== undefined, '能找到当前会话工件'))

  const agent = live !== undefined ? ctx.agents?.get?.(sessionId) : undefined
  lines.push(line(agent?.status !== 'running', `会话活动状态：${agent?.status ?? (detail.cold ? '未打开' : '未知')}`))

  if (!writable || !targetFree || artifact === undefined || agent?.status === 'running') {
    return fail('前置检查未通过。', { detail })
  }
  lines.push('')
  lines.push('计划步骤：')
  lines.push('1. 保存并原子重命名目录。')
  lines.push('2. 以新目录创建工作区记录并恢复侧栏位置。')
  lines.push('3. 原子重写会话工件头 cwd 并发布到新项目目录。')
  lines.push(detail.cold
    ? '4. 重索引工作区归属；日志已有目录变更时追加一条 working-directory/change。'
    : '4. 重绑活跃 writer、重索引工作区归属并记录 working-directory/change。')
  lines.push('5. 校验恢复路径；任一步失败则整体回滚。')
  return { ok: true, lines, detail }
}

// ── Execution ───────────────────────────────────────────────────────────────

function inactiveEffect(error) {
  return error?.code === 'INACTIVE_EFFECT'
    || String(error?.message ?? error).toLowerCase().includes('inactive')
    || String(error?.message ?? error).toLowerCase().includes('fiber')
}

/**
 * Perform the migration described by {@link planMigration}.
 * Every mutation is compensated on failure; the original artifact stays
 * available under a hidden sibling name until the new copy is verified.
 */
export async function executeMigration(ctx, detail) {
  const {
    sessionId, canonical, workspaceId, newDirectory, newArtifact, oldArtifact, newArtifactDir,
  } = detail
  const live = detail.cold ? undefined : ctx.sessions.get(sessionId)
  const agent = live !== undefined ? ctx.agents?.get?.(sessionId) : undefined
  const persistence = ctx.sessionPersistence
  const registry = ctx.workspaceRegistry

  if (live !== undefined) {
    await ctx.sessions.flush?.(live)
    const terminals = ctx.get?.('terminals')
    if (terminals !== undefined && agent !== undefined) {
      for (const terminal of terminals.list(agent)) {
        try { await terminals.kill(agent, terminal.id, 'workspace migration') } catch { /* best-effort */ }
      }
    }
  }

  const raw = await readFile(oldArtifact)
  const rewritten = rewriteArtifactHeader(raw, newDirectory)
  let published = rewritten.bytes
  if (detail.cold && rewritten.hasWorkingDirectoryChange) {
    published = appendWorkingDirectoryFrame(published, newDirectory, rewritten.maxSeq + 1)
  }
  const parsedHeader = rewritten.header

  const coordinator = persistence?.coordinator
  const states = coordinator?.states
  const state = live !== undefined ? states?.get?.(sessionId) : undefined
  const oldStateMeta = state?.meta
  const writer = live !== undefined ? persistence?.tracker?.writers?.get?.(sessionId) : undefined
  const oldWriterHeader = writer?.header
  const oldIndexedHeader = registry.headers?.get?.(sessionId)
  const oldIndexedPath = registry.sessionPaths?.get?.(sessionId)
  const oldInvalidPath = registry.invalidSessionPaths?.get?.(sessionId)

  const hiddenOld = `${oldArtifact}.${randomBytes(6).toString('hex')}.bak`
  const temporaryNew = `${newArtifact}.${randomBytes(6).toString('hex')}.tmp`
  let directoryMoved = false
  let newWorkspaceCreated = false
  let oldHiddenDone = false
  let newPublished = false

  const restoreArtifact = async () => {
    if (newPublished) await rm(newArtifact, { force: true }).catch(() => {})
    if (oldHiddenDone) await rename(hiddenOld, oldArtifact).catch(() => {})
  }

  const oldNeighbor = (() => {
    const ids = registry.list().map(entity => entity.id)
    const at = ids.indexOf(workspaceId)
    return at >= 0 ? ids[at + 1] : undefined
  })()

  try {
    await rename(canonical, newDirectory)
    directoryMoved = true
    // Keep historical child-session cwds resolvable without rewriting them.
    await symlink(path.basename(newDirectory), canonical).catch(() => {})

    const newWorkspace = await registry.create(newDirectory, detail.title ?? detail.workspaceTitle ?? path.basename(newDirectory))
    newWorkspaceCreated = true
    detail.newWorkspaceId = newWorkspace.id
    if (oldNeighbor !== undefined && oldNeighbor !== newWorkspace.id) {
      await registry.insertBefore(newWorkspace.id, oldNeighbor)
    }

    const serialize = typeof coordinator?.serialize === 'function'
      ? operation => coordinator.serialize(sessionId, operation)
      : operation => operation()
    await serialize(async () => {
      await mkdir(newArtifactDir, { recursive: true })
      await writeFile(temporaryNew, published)
      await rename(oldArtifact, hiddenOld)
      oldHiddenDone = true
      await rename(temporaryNew, newArtifact)
      newPublished = true

      if (state !== undefined) {
        state.meta = { ...state.meta, ...parsedHeader, cwd: newDirectory }
        state.materialized = true
      }
      coordinator?.preparations?.invalidate?.(sessionId)
      if (writer !== undefined) {
        if (typeof writer.header !== 'object' || writer.header === null) {
          throw new Error('当前持久化后端不支持安全重绑活跃 writer，无法迁移运行中的会话')
        }
        writer.header = Object.freeze({ ...parsedHeader })
      }
      if (live !== undefined) live.header = Object.freeze({ ...parsedHeader })
      registry.headers?.set?.(sessionId, { ...parsedHeader })
      registry.sessionPaths?.set?.(sessionId, newDirectory)
      registry.invalidSessionPaths?.delete?.(sessionId)

      await registry.enqueueOperation(async () => {
        const old = registry.list().find(entity => entity.id === workspaceId)
        if (old !== undefined) await old.detachSession(sessionId)
        await newWorkspace.attachSession(sessionId)
      })
    })

    if (live !== undefined) {
      const workingDirectory = ctx.get?.('workingDirectory')
      if (workingDirectory?.set !== undefined && agent !== undefined) {
        try {
          await workingDirectory.set(agent, newDirectory)
        } catch (error) {
          if (!inactiveEffect(error)) throw error
          live.append('working-directory/change', { cwd: newDirectory })
        }
      } else {
        live.append('working-directory/change', { cwd: newDirectory })
      }
    }

    await registry.delete?.(workspaceId)
    await rm(hiddenOld, { force: true }).catch(() => {})
    return {
      ok: true,
      lines: [
        `已迁移到：${newDirectory}`,
        `会话工件：${newArtifact}`,
        `工作区记录：${newWorkspace.id}（原 ${workspaceId} 已删除）`,
        `旧目录保留为符号链接：${canonical} → ${path.basename(newDirectory)}`,
      ],
    }
  } catch (error) {
    // Compensating rollback: artifact, writer, registry indexes, membership, directory.
    const rollbackErrors = []
    if (live !== undefined) {
      try {
        live.header = Object.freeze({ ...live.header, cwd: canonical })
      } catch { rollbackErrors.push(error) }
    }
    if (writer !== undefined && oldWriterHeader !== undefined) {
      try { writer.header = oldWriterHeader } catch { rollbackErrors.push(error) }
    }
    if (state !== undefined && oldStateMeta !== undefined) {
      try { state.meta = oldStateMeta } catch { rollbackErrors.push(error) }
    }
    if (oldIndexedHeader === undefined) registry.headers?.delete?.(sessionId)
    else { try { registry.headers?.set?.(sessionId, oldIndexedHeader) } catch { rollbackErrors.push(error) } }
    if (oldIndexedPath === undefined) registry.sessionPaths?.delete?.(sessionId)
    else { try { registry.sessionPaths?.set?.(sessionId, oldIndexedPath) } catch { rollbackErrors.push(error) } }
    if (oldInvalidPath === undefined) registry.invalidSessionPaths?.delete?.(sessionId)
    else { try { registry.invalidSessionPaths?.set?.(sessionId, oldInvalidPath) } catch { rollbackErrors.push(error) } }
    if (newWorkspaceCreated && detail.newWorkspaceId !== undefined) {
      const replacement = registry.list().find(entity => entity.id === detail.newWorkspaceId)
      const original = registry.list().find(entity => entity.id === workspaceId)
      try {
        await registry.enqueueOperation(async () => {
          if (replacement !== undefined) await replacement.detachSession(sessionId)
          if (original !== undefined) await original.attachSession(sessionId)
        })
      } catch { rollbackErrors.push(error) }
      try { await registry.delete?.(detail.newWorkspaceId) } catch { rollbackErrors.push(error) }
    }
    try { await restoreArtifact() } catch { rollbackErrors.push(error) }
    if (directoryMoved) {
      try {
        await rm(canonical, { force: true })
        await rename(newDirectory, canonical)
      } catch { rollbackErrors.push(error) }
    }
    const reason = rollbackErrors.length > 0
      ? `${String(error?.message ?? error)}（回滚未完全成功，请检查 ${canonical}）`
      : String(error?.message ?? error)
    return { ok: false, reason, lines: [`迁移失败：${reason}`] }
  }
}

// ── Command ─────────────────────────────────────────────────────────────────

const WORKSPACE_ID = /[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}/iu

function wantsCommit(rawInput) {
  return /(?:^|\s)(?:commit|--commit|真实|执行)(?:\s|$)/u.test(String(rawInput ?? '').trim())
}

function wantedWorkspace(rawInput) {
  return String(rawInput ?? '').match(WORKSPACE_ID)?.[0]
}

/** Temporary diagnostic trace so menu clicks can be audited from the shell. */
function debugLog(entry) {
  void appendFile('/tmp/tmp-session-command.log', `${new Date().toISOString()} ${JSON.stringify(entry)}\n`).catch(() => {})
}

/**
 * Register the manual migration command; planning is always safe.
 * @param options.baseDirectory Resolves the configured temporary root at call time.
 */
export function registerMigrationCommand(ctx, options = {}) {
  ctx.effect(() => ctx.commands.register({
    name: 'migrate-temp-dir',
    description: '把临时工作区迁移到以会话标题命名的文件夹（默认只预演，加 commit 真正执行）',
    input: { hint: '<workspaceId> [commit]' },
    handler: async invocation => {
      const raw = String(invocation.rawInput ?? '')
      const commit = wantsCommit(raw)
      const workspaceId = wantedWorkspace(raw)
      debugLog({ event: 'invoke', agent: invocation.agent.id, raw, commit, workspaceId })
      const baseDir = await Promise.resolve(options.baseDirectory?.()).catch(() => undefined)
      const plan = await planMigration(ctx, invocation.agent.id, workspaceId, baseDir)
      if (!plan.ok) {
        debugLog({ event: 'plan-failed', reason: plan.reason })
        return { kind: 'error', text: `无法迁移：${plan.reason}\n\n${plan.lines.join('\n')}` }
      }
      if (!commit) {
        debugLog({ event: 'planned', newDirectory: plan.detail.newDirectory, cold: plan.detail.cold })
        return { kind: 'success', text: `临时工作区迁移预演\n\n${plan.lines.join('\n')}` }
      }
      const result = await executeMigration(ctx, plan.detail)
      debugLog({ event: result.ok ? 'migrated' : 'execute-failed', reason: result.reason, lines: result.lines })
      return result.ok
        ? { kind: 'success', text: `临时工作区迁移完成\n\n${result.lines.join('\n')}` }
        : { kind: 'error', text: result.lines.join('\n') }
    },
  }), 'tmp-session: migration command')
}
