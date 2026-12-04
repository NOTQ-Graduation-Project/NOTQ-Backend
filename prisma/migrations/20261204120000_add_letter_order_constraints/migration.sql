-- Keep the existing difficulty_order column and its data while enforcing
-- per-planet letter identity and ordering.
CREATE UNIQUE INDEX "letter_planet_id_character_key"
ON "letter"("planet_id", "character");

CREATE UNIQUE INDEX "letter_planet_id_difficulty_order_key"
ON "letter"("planet_id", "difficulty_order");
