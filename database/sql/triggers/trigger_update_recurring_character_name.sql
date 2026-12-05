-- recurring_sketch_cast has character_name and character_id like sketch_cast;
-- keep the name in sync with the id the same way
DROP TRIGGER IF EXISTS trigger_update_character_name ON public.recurring_sketch_cast;
CREATE TRIGGER trigger_update_character_name BEFORE INSERT
OR
UPDATE ON public.recurring_sketch_cast FOR EACH ROW
EXECUTE FUNCTION update_character_name ();
