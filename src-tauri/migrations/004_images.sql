-- Images added to notes. A note's HTML only holds the image id; the picture
-- itself is stored here as a data URL so notes stay small and fast to save.
CREATE TABLE images (
    id          TEXT PRIMARY KEY,
    data        TEXT NOT NULL,
    created_at  INTEGER NOT NULL
);
