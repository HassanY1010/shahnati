-- Phase 10 Final Ledger Immutability Verification:
-- Prevent INSERT into ledger_postings for any already-committed (posted) journal_entry.
-- Uses FOR UPDATE row lock on journal_entries + age(xmin) <> 0 check so that:
--   1. Postings inserted in the same transaction that creates the journal_entry succeed (age(xmin) = 0).
--   2. Postings inserted in any subsequent transaction (even balanced pairs) are rejected by PostgreSQL.
--   3. Concurrent transactions attempting to append postings to a committing entry serialize on FOR UPDATE and are rejected.

CREATE OR REPLACE FUNCTION prevent_posted_ledger_posting_insert()
RETURNS TRIGGER AS $$
DECLARE
  v_xid_age INT;
BEGIN
  SELECT age(xmin)
  INTO v_xid_age
  FROM "journal_entries"
  WHERE id = NEW.journal_entry_id
  FOR UPDATE;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Parent journal_entry % does not exist.', NEW.journal_entry_id
      USING ERRCODE = 'P0001';
  END IF;

  IF v_xid_age <> 0 THEN
    RAISE EXCEPTION 'Journal entry % is already posted and immutable; cannot insert new ledger postings.', NEW.journal_entry_id
      USING ERRCODE = 'P0001';
  END IF;

  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER trg_ledger_postings_prevent_insert_after_post
  BEFORE INSERT ON "ledger_postings"
  FOR EACH ROW
  EXECUTE FUNCTION prevent_posted_ledger_posting_insert();
