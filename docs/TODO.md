# Nexonith Editor — ඉතිරි වැඩ ලිස්ට් එක

**දිනය:** 2026-12-16
**දැනට තත්ත්වය:** Tauri + React starter screen එක විතරයි. Editor features තවම හදලා නැහැ. `npm run build` සාර්ථකයි; Rust/Tauri build එක මේ පරීක්ෂාවේදී run කළේ නැහැ.

## පියවර 1: පදනම

- [x] 1. `Universal Editor` කියන පරණ නම් අයින් කරන්න (`Cargo.toml` හි `universal_editor_lib`, `main.rs`, docs)
- [x] 2. `index.html` title එක "Nexonith Editor" කර favicon එක වෙනස් කරන්න
- [x] 3. Starter screen, logos සහ `greet` command එක අයින් කරන්න
- [x] 4. `csp: null` වෙනුවට ආරක්ෂිත CSP එකක් දමා Tauri permissions බලන්න
- [x] 5. Folder structure, code conventions සහ error handling හදන්න

## පියවර 2: UI

- [x] 6. App shell, sidebar සහ resizable layout
- [x] 7. Document/folder browser
- [x] 8. Editor area, tabs, toolbar සහ save status
- [x] 9. Light/dark theme, empty states, keyboard navigation

## පියවර 3: Simple Notes

- [x] 10. Note create, edit, rename, delete
- [x] 11. Folders, pin, favorite, recent
- [x] 12. Autosave සහ manual Save (⌘S)
- [x] 13. Search, Trash සහ restore

## පියවර 4: Advanced Notes

- [x] 14. Rich-text editor (TipTap) සහ formatting toolbar
- [x] 15. Lists, checklists, links, tables, images
- [x] 16. Markdown support, undo/redo, export

## පියවර 5: Code Editor

- [x] 17. CodeMirror 6, syntax highlighting, line numbers
- [x] 18. Multiple tabs, find/replace, indentation, word wrap
- [x] 19. Unsaved-change warning සහ ලොකු files test කිරීම

## පියවර 6: Database සහ files

- [x] 20. SQLite, schema සහ migrations
- [ ] 21. Open, Save, Save As, file/folder operations (Open, Save, Save As, Show in Finder කළා; මුළු folder එකක් open කිරීම තාම නැහැ)
- [x] 22. Import/export, permissions, file conflicts

## පියවර 7: ස්ථාවරත්වය

- [ ] 23. Crash recovery, backup සහ restore (code ලියා ඇත; Mac එකේ test කළ පසු ✅)
- [ ] 24. Settings සහ keyboard shortcuts (code ලියා ඇත; Mac එකේ test කළ පසු ✅)
- [ ] 25. Accessibility, performance, security, data-integrity tests (`npm test` ඇත; ඉතිරිව ඇත්තේ අතින් කරන test)
  - VoiceOver (⌘F5) සහ keyboard පමණක් භාවිතයෙන් app එක පරීක්ෂා කිරීම
  - ලොකු note / code file එකක type කරන විට හිරවීම් බැලීම
  - දන්නා සීමා: linked file ලියන විදිය atomic නැහැ; UTF-8 BOM නැති වේ; backup encrypt නැහැ; ඉතා දිග note list එක virtualize කර නැහැ

## පියවර 8: Release

- [ ] 26. macOS app සහ DMG build කර install/upgrade test කරන්න
- [x] 27. User guide ලියා License එකක් තෝරන්න (GPL-3.0)
- [ ] 28. Windows/Linux සැලසුම් කරන්න

---

**යෝජිත අනුපිළිවෙළ:** Item 20 (SQLite) පියවර 3ට කලින් කරන්න. නැත්නම් Simple Notes හි save කොටස දෙපාරක් ලියන්න වෙනවා.
