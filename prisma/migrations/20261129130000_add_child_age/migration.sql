CREATE TYPE "ChildAge" AS ENUM ('THREE', 'FOUR', 'FIVE');

ALTER TABLE "child_profile" ADD COLUMN "age" "ChildAge";
