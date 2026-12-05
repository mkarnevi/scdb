-- Default cast for recurring series. Picking a series on a segment copies
-- these rows into the segment's cast, where they can be changed as usual.
-- Names follow Prisma's conventions so `prisma db push` sees no drift.
-- Safe to rerun.

CREATE TABLE IF NOT EXISTS public.recurring_sketch_cast (
    id SERIAL NOT NULL,
    recurring_sketch_id INTEGER NOT NULL,
    character_name TEXT,
    character_id INTEGER,
    person_id INTEGER,
    sequence INTEGER NOT NULL,
    role cast_role_type NOT NULL,
    minor_role BOOLEAN NOT NULL DEFAULT false,
    created_by_id TEXT NOT NULL,
    created_at TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    modified_by_id TEXT NOT NULL,
    modified_at TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT recurring_sketch_cast_pkey PRIMARY KEY (id),
    CONSTRAINT recurring_sketch_cast_character_id_fkey FOREIGN KEY (character_id)
        REFERENCES public.character (id) ON DELETE NO ACTION ON UPDATE NO ACTION,
    CONSTRAINT recurring_sketch_cast_created_by_id_fkey FOREIGN KEY (created_by_id)
        REFERENCES public."user" (id) ON DELETE NO ACTION ON UPDATE NO ACTION,
    CONSTRAINT recurring_sketch_cast_modified_by_id_fkey FOREIGN KEY (modified_by_id)
        REFERENCES public."user" (id) ON DELETE NO ACTION ON UPDATE NO ACTION,
    CONSTRAINT recurring_sketch_cast_person_id_fkey FOREIGN KEY (person_id)
        REFERENCES public.person (id) ON DELETE NO ACTION ON UPDATE NO ACTION,
    CONSTRAINT recurring_sketch_cast_recurring_sketch_id_fkey FOREIGN KEY (recurring_sketch_id)
        REFERENCES public.recurring_sketch (id) ON DELETE NO ACTION ON UPDATE NO ACTION
);

CREATE INDEX IF NOT EXISTS recurring_sketch_cast_recurring_sketch_id_idx
    ON public.recurring_sketch_cast (recurring_sketch_id);
CREATE INDEX IF NOT EXISTS recurring_sketch_cast_person_id_idx
    ON public.recurring_sketch_cast (person_id);
CREATE INDEX IF NOT EXISTS recurring_sketch_cast_character_id_idx
    ON public.recurring_sketch_cast (character_id);

-- Keep character_name in step with character_id, as on sketch_cast
DROP TRIGGER IF EXISTS trigger_update_character_name ON public.recurring_sketch_cast;
CREATE TRIGGER trigger_update_character_name BEFORE INSERT
OR
UPDATE ON public.recurring_sketch_cast FOR EACH ROW
EXECUTE FUNCTION update_character_name ();
