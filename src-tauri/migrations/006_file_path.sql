-- The file on disk a code file was opened from or saved to (NULL for notes that
-- only live in the app). Saving the code file also writes this file.
ALTER TABLE notes ADD COLUMN file_path TEXT;
