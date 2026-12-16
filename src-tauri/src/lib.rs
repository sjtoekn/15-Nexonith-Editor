use tauri_plugin_sql::{Migration, MigrationKind};

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    let migrations = vec![
        Migration {
            version: 1,
            description: "create_notes",
            sql: include_str!("../migrations/001_notes.sql"),
            kind: MigrationKind::Up,
        },
        Migration {
            version: 2,
            description: "create_folders",
            sql: include_str!("../migrations/002_folders.sql"),
            kind: MigrationKind::Up,
        },
        Migration {
            version: 3,
            description: "add_note_content",
            sql: include_str!("../migrations/003_note_content.sql"),
            kind: MigrationKind::Up,
        },
        Migration {
            version: 4,
            description: "create_images",
            sql: include_str!("../migrations/004_images.sql"),
            kind: MigrationKind::Up,
        },
        Migration {
            version: 5,
            description: "add_code_files",
            sql: include_str!("../migrations/005_code_files.sql"),
            kind: MigrationKind::Up,
        },
        Migration {
            version: 6,
            description: "add_file_path",
            sql: include_str!("../migrations/006_file_path.sql"),
            kind: MigrationKind::Up,
        },
        Migration {
            version: 7,
            description: "add_disk_hash",
            sql: include_str!("../migrations/007_disk_hash.sql"),
            kind: MigrationKind::Up,
        },
    ];

    tauri::Builder::default()
        .plugin(tauri_plugin_opener::init())
        .plugin(tauri_plugin_dialog::init())
        .plugin(tauri_plugin_fs::init())
        // Keeps access to files the user picked after a restart. Must follow the fs plugin.
        .plugin(tauri_plugin_persisted_scope::init())
        .plugin(
            tauri_plugin_sql::Builder::default()
                .add_migrations("sqlite:nexonith.db", migrations)
                .build(),
        )
        .run(tauri::generate_context!())
        .expect("error while running tauri application");
}
