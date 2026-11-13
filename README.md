# Temporary directory sessions

Adds a left-sidebar panel and a **More** menu action that start a new session in a
fresh temporary directory.

## Usage

Open the **New session in temp directory** entry in the left sidebar, or open the
sidebar's **More** menu and choose **New session in temp directory**.

The first run creates `~/.dsh-tmp-session/` when it does not exist. Every run
creates a child directory named `dsh-<YYYY-MM-DD-HH-mm-ss>` (local time) and
starts a new session whose workspace is that directory. Repeating the action
inside the same second reuses the directory that already exists.

## Installation

In the Web GUI, open **Plugins** > **Add plugin** and choose this directory.
Installing the bundle inserts its row and activates it for every session in the
profile.

## Limitations

- Temporary directories are not deleted automatically; remove them when they
  are no longer needed.
- The action needs the directory picker and workspace-creation permissions that
  the sidebar's **Add workspace** flow uses.
- The directory name uses the browser's local time.

## Files

- `package.json` — bundle and client manifest.
- `cordis.patch.yml` — inserts the plugin row.
- `index.js` — empty Host half.
- `client.js` — browser half: sidebar panel, More menu row, and session creation.
- `icon.svg`, `locale/*.json` — display metadata.
