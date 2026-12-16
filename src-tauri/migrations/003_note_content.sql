-- Rich-text (HTML) version of a note. NULL means a plain-text note: `body`
-- always holds the plain text, which is what search and previews use.
ALTER TABLE notes ADD COLUMN content TEXT;
