# Temporary directory sessions

Adds a left-sidebar action that starts a new session in a temporary
directory, then keeps the workspace name meaningful as the conversation
develops.

## Usage

Choose **New session in temp directory** in the left sidebar (above the
workspace list). It directly creates the temporary directory and starts the
session there.

Sessions live under the configured temporary root (default
`~/.dsh-tmp-session/`). The first run creates that root when it does not exist,
adding any missing parent segments one directory at a time. A hidden registry
file, `.dsh-empty-dirs.json`, directly under the root records child names
already known to be empty plus a watermark name (the newest child already
checked through; the registry may list several empty children. Every run
first verifies the recorded children (at most eight listings at once): if one
really is empty, the new session starts directly there — the first to return
empty wins, any other empty ones stay recorded, and recorded children found
non-empty are dropped from the registry. Finding an empty directory is the
fast path throughout: the root listing, the registry load and the probe
setup run concurrently, and a run returns as soon as the first empty check
returns, without waiting for slower in-flight checks, the registry save or
the probe cleanup — those finish in the background. If none of the recorded
children is
really empty, the run does not wait: it creates a fresh timestamped directory
(below) while the eligible children that were not recorded keep being checked
in the background, recording any empties found and advancing the watermark to
the newest checked name when that scan finishes. With nothing recorded, the
run instead checks the first eight eligible direct children concurrently and
starts the new session in whichever empty one returns first; any empty child
will do, it need not be the first in listing order, and the other empties
found in that wave are recorded for later runs. If that wave finds nothing,
it likewise creates a fresh directory without waiting, with the remaining
eligible children checked in the background. Children at or below the
watermark are skipped throughout. It never descends below
those children. "Empty" means no entries at all — files included: the
directory-picker listing reports child *directories* only, so the scan
registers the temporary root as a workspace, lists each child through
`workspaceFiles.list` (which reports files too), and removes that temporary
registration again afterwards (by the background scan when it owns the
probe). When no child directory is empty, it falls back to creating a child
directory named `dsh-<YYYY-MM-DD-HH-mm-ss>` (local time) and starting the
session there. Repeating the action inside the same second reuses the
directory that already exists. The registry is written by the host half
(`host.call('tmp-session/empty-registry', …)`, with the `/tmp-session-registry`
command as fallback), intersected with the root's real child directories, and
updated atomically; if it cannot be read or written, the run simply scans as
before.

Once the model-generated session title exists, the temporary workspace's
display name follows it once. A fallback title is only an excerpt of the first
message and is deliberately ignored, as is a title you set manually.

## Configuration

The root is a plugin setting instead of a hardcoded path.

- The Host half exports a Schemastery `Config` with one optional, volatile
  string field `baseDir` (the row id in `cordis.patch.yml` is `tmp-session`).
  Empty or unset means the default `~/.dsh-tmp-session`. `~` expands to the
  home directory, `~/x` to `<home>/x`, and a relative path is resolved against
  home; trailing slashes are stripped, and the result is `realpath`-canonicalized
  when it exists.
- In the Web GUI, open **Plugins** and select the `@local/dsh-tmp-session`
  bundle row. Its detail page shows the auto-generated form field `baseDir`
  (free text) and a **Temporary directory** section with the current effective
  root, an editable path field plus **Save**, a **Choose directory…** button, a
  **Use default** button that clears the field, a hint line, and messages when
  `baseDir` was saved, the path does not exist, the config form is not present,
  or the form is read-only (`writable === false`).
- **Choose directory…** uses `uiWorkspace.pickDirectory()` when the deployment
  composes a native chooser. The Web client only composes the `browse`
  capability, so a failed native pick is not an error: the section falls back to
  an in-app browser built on `uiWorkspace.listDirectory()` — path crumbs,
  subfolders (hidden ones included, since `~/.dsh-*` roots are hidden), parent /
  home navigation, and **Use this directory**. All writes go through the client
  settings `ConfigForms` service, namespace `tmp-session`; paths are expanded,
  normalized, and validated with `listDirectory()` before being stored.
- The Host code re-reads the setting on every use through the volatile ref, so a
  change applies immediately without restarting the plugin. `/migrate-temp-dir`
  receives its base from the same resolver, so it follows the same setting.
- Settings are saved through the normal settings editor into the profile patch.
  Do not edit `~/.dsh/profiles/web/cordis.patch.yml` by hand.
- The browser half resolves the configured root itself before creating the
  timestamped directory (`~` via `listDirectory().home`) and tolerates
  `directory-picker/exists`. The **Auto rename** menu item treats any workspace
  under the configured root as temporary. If the config form or the home
  directory cannot be read, it falls back to `~/.dsh-tmp-session` or shows an
  error toast instead of crashing.
- Locale metadata and inline client strings describe the same configurable
  root; they no longer claim a fixed `~/.dsh-tmp-session/` path.

## Moving the folder to the session title

Two entries drive the same operation:

- Open the temporary workspace directory's own context menu in the sidebar
  (its `…`/right-click menu) and choose **Auto rename**: the full move runs
  immediately. The entry only appears for workspaces under the configured
  temporary root while at least one session is open.
- `/migrate-temp-dir [workspaceId]` only **previews** the move. Add `commit`
  (`/migrate-temp-dir [workspaceId] commit`) to perform it; naming a
  `workspaceId` migrates that workspace even when its session is not open
  (cold migration).

The move:

1. renames the directory under the configured temporary root to the session
   title (first free `-2`, `-3`, … spelling);
2. registers a workspace at the new path and restores its sidebar position;
3. atomically rewrites the session artifact header `cwd` and publishes the
   artifact under the new project directory;
4. rebinds the live writer, reindexes workspace membership, and records
   `working-directory/change`;
5. verifies, then removes the old workspace record. Any failure rolls the
   directory, artifact, writer, and membership back.

Only workspaces under the configured temporary root with exactly one top-level
session are eligible; subagent sessions are excluded from the count. The old
path is left behind as a symlink so historical child-session cwds keep
resolving.

## Installation

In the Web GUI, open **Plugins** > **Add plugin** and choose this directory.
Installing the bundle inserts its row (with an empty `config: {}`) and activates
it for every session in the profile. Host changes need a reload: restart
`dsh-web.service` (or reload the profile) and refresh the page.

## Limitations

- Detecting files relies on `remote.workspaceFiles`, which lists a directory
  only inside a session's workspace; the scan therefore briefly registers the
  configured temporary root as a workspace. A registration created by the scan
  is deleted again (its blank session archived first) when the scan ends; a
  pre-existing workspace at that path is left untouched. If the probe is
  unavailable, the scan falls back to the directory-picker listing, where
  "empty" again means "no child directories" and a directory holding only
  files looks empty.
- A directory recorded in `.dsh-empty-dirs.json` is verified before reuse
  and dropped from the registry if it is no longer empty; children at or
  below its watermark are not scanned again.
  Delete that file under the temporary root to reset both (the next run then
  rescans every child).
- Temporary directories are not deleted automatically; remove them when they
  are no longer needed.
- The move rewrites DSH's on-disk session artifact and relies on the current
  JSONL/Zstandard layout plus the persistence writer's runtime shape; preview
  first and expect to re-verify after a DSH upgrade.
- The move needs the directory picker and workspace-creation permissions that
  the sidebar's **Add workspace** flow uses.

## Files

- `package.json` — bundle and client manifest; declares the vendored
  `@deepseek-ai/schemastery` and `@deepseek-ai/cosmokit` dependencies.
- `cordis.patch.yml` — inserts the `tmp-session` row with `config: {}`.
- `index.js` — Host half: `Config` (`baseDir`), root resolution, automatic
  display title and wiring.
- `migrate.js` — Host half: migration planner/executor (the artifact move
  follows the approach of the MIT-licensed `dsh-session-manager`).
- `client.js` — browser half: direct sidebar launcher action, session creation,
  the **Temporary directory** settings section, and the workspace browser's
  Auto rename menu item.
- `node_modules/` — vendored `@deepseek-ai/schemastery` and
  `@deepseek-ai/cosmokit` packages.
- `icon.svg`, `locale/*.json` — display metadata.
