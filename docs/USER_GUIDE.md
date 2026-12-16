# Nexonith Editor — User Guide

A free, offline desktop app for notes and code. No account, no cloud.

## Install

Nexonith Editor runs on Macs with Apple Silicon.

1. Open the `.dmg` file and drag **Nexonith Editor** to **Applications**.
2. Open the app from Applications.

The app is not notarized by Apple. On another person's Mac, macOS may block it
the first time. To allow it, try to open it once, then go to **System Settings →
Privacy & Security** and choose **Open Anyway**. Do this only for a copy you got
from a source you trust.

To update, quit the app and drag the new version over the old one. Your notes are
stored separately. Make a backup first.

## Notes

- **New note** (⌘N). Changes are saved as you type.
- The toolbar formats text: bold, italic, headings, lists, checklists, quotes,
  code blocks, links, tables and images. Text in Markdown is converted when pasted.
- **Links:** ⌘+click opens a link.
- **Images:** use **Image** or paste. PNG, JPEG, WebP and GIF, up to 20 MB
  (GIF up to 3 MB). Large pictures are made smaller.
- **Import…** reads Markdown, HTML and text files. **Export** saves a note as
  Markdown, HTML or plain text.

## Organising

- **Pin** keeps a note at the top. **Favorite** adds it to Favorites.
- **Folders:** create one with **+ Folder**. Deleting a folder keeps its notes.
- **Search** (⌘F) looks in titles and text.
- **Move to Trash** removes a note from the lists. In **Trash** you can restore it
  or delete it forever.

## Code

- **New file**, or **Open file…** (⌘O) for a file on your Mac.
- **Open folder…** shows a folder's files. Hidden files, `node_modules`, `target`
  and `dist` are left out.
- ⌘S saves to the linked file. ⇧⌘S saves as a new file. If the file was changed
  by another program, the app asks before overwriting it.
- ⌘F finds and replaces. Files larger than 20 MB and non-text files are not opened.
- The app edits code; it does not run it.

## Settings (⌘,)

Theme, text size, line spacing, note font, indentation, word wrap, the folder
"Save as" starts in, backups, and the full list of keyboard shortcuts.

## Backup and restore

- A backup is made once a day and the last 7 are kept.
- **Back up now…** saves one wherever you choose. Keep a copy on another disk.
- **Restore** only adds what is missing or different. It never overwrites or
  deletes a note.
- Backups include notes and pictures, not the files linked in Code.

## Your data

Notes are stored on your Mac in
`~/Library/Application Support/com.wadiya.nexonith-editor/`.
Neither the database nor backups are encrypted, so do not keep passwords in them.

## Known limitations

- Saving a linked file is not atomic: losing power during the write can damage it.
- A UTF-8 byte-order mark (BOM) is removed when a file is saved.
- Very large note lists or very large documents may feel slow.
- There are no Windows or Linux versions yet.

## License

Free software under the [GNU GPL version 3](../LICENSE), with no warranty.
