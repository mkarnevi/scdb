-- Transcript: free text per segment, usually a corrected Whisper draft.
-- Searched by the Segments list, ignoring line breaks.
ALTER TABLE public.sketch ADD COLUMN IF NOT EXISTS transcript TEXT;
