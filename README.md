# Temporary directory sessions

Adds a left-sidebar action that starts a new session in a fresh temporary
directory, then keeps the workspace name meaningful as the conversation
develops.

## Usage

Choose **New session in temp directory** in the left sidebar (above the
workspace list). It directly creates the temporary directory and starts the
session there.

The first run creates `~/.dsh-tmp-session/` when it does not exist. Every run
creates a child directory named `dsh-<YYYY-MM-DD-HH-mm-ss>` (local time) and
starts a new session whose workspace is that directory. Repeating the action
inside the same second reuses the directory that already exists.

Once the model-generated session title exists, the temporary workspace's
display name follows it once. A fallback title is only an excerpt of the first
message and is deliberately ignored, as is a title you set manually.

### Moving the folder to the session title

Two entries drive the same operation:

- Open the temporary workspace directory's own context menu in the sidebar
  (its `…`/right-click menu) and choose **Auto rename**: the full move runs
  immediately. The entry only appears for workspaces under
  `~/.dsh-tmp-session/` while at least one session is open.
- `/migrate-temp-dir [workspaceId]` only **previews** the move. Add `commit`
  (`/migrate-temp-dir [workspaceId] commit`) to perform it; naming a
  `workspaceId` migrates that workspace even when its session is not open
  (cold migration).

The move:

1. renames the directory under `~/.dsh-tmp-session/` to the session title
   (first free `-2`, `-3`, … spelling);
2. registers a workspace at the new path and restores its sidebar position;
3. atomically rewrites the session artifact header `cwd` and publishes the
   artifact under the new project directory;
4. rebinds the live writer, reindexes workspace membership, and records
   `working-directory/change`;
5. verifies, then removes the old workspace record. Any failure rolls the
   directory, artifact, writer, and membership back.

Only workspaces under `~/.dsh-tmp-session/` with exactly one top-level session
are eligible; subagent sessions are excluded from the count. The old path is
left behind as a symlink so historical child-session cwds keep resolving.

## Installation

In the Web GUI, open **Plugins** > **Add plugin** and choose this directory.
Installing the bundle inserts its row and activates it for every session in the
profile. Host changes need a reload: restart `dsh-web.service` (or reload the
profile) and refresh the page.

## Limitations

- Temporary directories are not deleted automatically; remove them when they
  are no longer needed.
- The move rewrites DSH's on-disk session artifact and relies on the current
  JSONL/Zstandard layout plus the persistence writer's runtime shape; preview
  first and expect to re-verify after a DSH upgrade.
- The move needs the directory picker and workspace-creation permissions that
  the sidebar's **Add workspace** flow uses.

## Files

- `package.json` — bundle and client manifest.
- `cordis.patch.yml` — inserts the plugin row.
- `index.js` — Host half: automatic display title and wiring.
- `migrate.js` — Host half: migration planner/executor (the artifact move
  follows the approach of the MIT-licensed `dsh-session-manager`).
- `client.js` — browser half: direct sidebar launcher action, session creation,
  and the workspace browser's Auto rename menu item.
- `icon.svg`, `locale/*.json` — display metadata.
