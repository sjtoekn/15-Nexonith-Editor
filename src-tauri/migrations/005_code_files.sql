-- A note is either rich text ('note') or a code file ('code'). Code files keep
-- their text in `body` and the syntax-highlighting language in `language`.
ALTER TABLE notes ADD COLUMN kind TEXT NOT NULL DEFAULT 'note';
ALTER TABLE notes ADD COLUMN language TEXT NOT NULL DEFAULT 'plain';
