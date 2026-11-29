-- Enforce at PostgreSQL level that Demo Carrier accounts can never have connection_status = 'CONNECTED'
CREATE OR REPLACE FUNCTION prevent_demo_connected_status()
RETURNS TRIGGER AS $$
BEGIN
  IF NEW.connection_status = 'CONNECTED' THEN
    IF EXISTS (SELECT 1 FROM carriers WHERE id = NEW.carrier_id AND is_demo = true) THEN
      RAISE EXCEPTION 'Demo carrier accounts cannot transition to CONNECTED status';
    END IF;
  END IF;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS trg_prevent_demo_connected_status ON carrier_accounts;
CREATE TRIGGER trg_prevent_demo_connected_status
BEFORE INSERT OR UPDATE ON carrier_accounts
FOR EACH ROW
EXECUTE FUNCTION prevent_demo_connected_status();
