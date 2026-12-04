-- What an instructor teaches. Every existing instructor signed up as a yoga
-- teacher, so the default backfills them to YOGA.
CREATE TYPE "Discipline" AS ENUM ('YOGA', 'PILATES', 'BARRE', 'FITNESS', 'DANCE', 'OTHER');

ALTER TABLE "Instructor" ADD COLUMN "disciplines" "Discipline"[] DEFAULT ARRAY['YOGA']::"Discipline"[];
