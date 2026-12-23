-- Selo Desk. Every row this schema holds is synthetic demo data.
--
-- Three roles, so that no login can both reach the data and ignore the rules on it:
--   the admin   runs this file. Neon gives it BYPASSRLS, so it must not own the functions below.
--   selo_owner  owns every table and function. It cannot log in and cannot bypass row security.
--   selo_api    is what the website logs in as. It may read, and call two functions. Nothing else.
-- db/migrate.js sets the password of selo_api and refuses to finish if either role has extra powers.

DO $$ BEGIN CREATE ROLE selo_owner NOLOGIN; EXCEPTION WHEN duplicate_object THEN NULL; END $$;
DO $$ BEGIN CREATE ROLE selo_api LOGIN; EXCEPTION WHEN duplicate_object THEN NULL; END $$;
GRANT selo_owner TO CURRENT_USER;
CREATE SCHEMA selo AUTHORIZATION selo_owner;
SET LOCAL ROLE selo_owner;

-- ---------- Who is asking ----------
-- The API sets both values with set_config(..., true), so they end with the transaction and a pooled
-- connection never carries one visitor into the next request. Postgres leaves '' behind, hence nullif.
CREATE FUNCTION selo.workspace() RETURNS uuid LANGUAGE sql STABLE
  AS $$ SELECT nullif(current_setting('selo.workspace', true), '')::uuid $$;
CREATE FUNCTION selo.officer() RETURNS text LANGUAGE sql STABLE
  AS $$ SELECT nullif(current_setting('selo.officer', true), '') $$;

-- ---------- Tables ----------
CREATE TABLE selo.workspaces (
  id         uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  note       text NOT NULL DEFAULT 'Synthetic demo data. No real person, deed or notice.',
  visitor    text NOT NULL, -- keyed hash of an address, kept only to limit how many copies one visitor opens
  created_at timestamptz NOT NULL DEFAULT now(),
  expires_at timestamptz NOT NULL DEFAULT now() + interval '24 hours'
);
CREATE INDEX ON selo.workspaces (visitor, created_at);
CREATE INDEX ON selo.workspaces (expires_at);

-- "synthetic" can only be true, so nobody reading a row can take it for a real record.
CREATE TABLE selo.officers (
  workspace_id uuid NOT NULL REFERENCES selo.workspaces ON DELETE CASCADE,
  id           text NOT NULL,
  name         text NOT NULL,
  role         text NOT NULL,
  synthetic    boolean NOT NULL DEFAULT true CHECK (synthetic),
  PRIMARY KEY (workspace_id, id)
);

CREATE TABLE selo.parcels (
  workspace_id uuid NOT NULL REFERENCES selo.workspaces ON DELETE CASCADE,
  taluka       text NOT NULL,
  village      text NOT NULL,
  survey       text NOT NULL,
  ulpin        text,
  name         text NOT NULL,
  owner_name   text NOT NULL,
  synthetic    boolean NOT NULL DEFAULT true CHECK (synthetic),
  PRIMARY KEY (workspace_id, taluka, village, survey)
);

CREATE TABLE selo.notices (
  workspace_id uuid NOT NULL REFERENCES selo.workspaces ON DELETE CASCADE,
  mutation_no  text NOT NULL,
  form         text NOT NULL,
  taluka       text NOT NULL,
  village      text NOT NULL,
  survey       text NOT NULL,
  ulpin        text,
  applicant    text NOT NULL,
  respondent   text NOT NULL,
  nature       text NOT NULL,
  office       text NOT NULL,
  posted_on    date NOT NULL,
  hearing_on   date NOT NULL,
  synthetic    boolean NOT NULL DEFAULT true CHECK (synthetic),
  PRIMARY KEY (workspace_id, mutation_no)
);

-- One row per mutation waiting on the Desk. risk, verdict and findings come from the rules in engine.js.
CREATE TABLE selo.cases (
  workspace_id         uuid NOT NULL REFERENCES selo.workspaces ON DELETE CASCADE,
  mutation_no          text NOT NULL,
  deed_id              text NOT NULL,
  risk                 int  NOT NULL CHECK (risk BETWEEN 0 AND 100),
  verdict              text NOT NULL CHECK (verdict IN ('Hold', 'Review', 'Proceed')),
  findings             jsonb NOT NULL,
  status               text NOT NULL DEFAULT 'Pending',
  held_by              text,
  release_requested_by text,
  released_by          text,
  reason               text NOT NULL DEFAULT '' CHECK (length(reason) <= 200),
  synthetic            boolean NOT NULL DEFAULT true CHECK (synthetic),
  PRIMARY KEY (workspace_id, mutation_no),
  FOREIGN KEY (workspace_id, mutation_no) REFERENCES selo.notices,
  -- An officer of another workspace cannot appear here.
  FOREIGN KEY (workspace_id, held_by) REFERENCES selo.officers,
  FOREIGN KEY (workspace_id, release_requested_by) REFERENCES selo.officers,
  FOREIGN KEY (workspace_id, released_by) REFERENCES selo.officers,
  CONSTRAINT each_state_names_its_officers CHECK (CASE status
    WHEN 'Pending' THEN num_nonnulls(held_by, release_requested_by, released_by) = 0
    WHEN 'Held' THEN held_by IS NOT NULL AND num_nonnulls(release_requested_by, released_by) = 0
    WHEN 'Release requested' THEN num_nonnulls(held_by, release_requested_by) = 2 AND released_by IS NULL
    WHEN 'Released' THEN num_nonnulls(held_by, release_requested_by, released_by) = 3
    ELSE false END),
  -- The rule the whole Desk rests on. It holds even if the function below is wrong.
  CONSTRAINT release_needs_a_second_officer CHECK (released_by <> release_requested_by)
);

CREATE TABLE selo.audit_log (
  id           bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  workspace_id uuid NOT NULL REFERENCES selo.workspaces ON DELETE CASCADE,
  at           timestamptz NOT NULL DEFAULT clock_timestamp(),
  mutation_no  text NOT NULL,
  action       text NOT NULL,
  officer_id   text NOT NULL,
  reason       text NOT NULL
);
CREATE INDEX ON selo.audit_log (workspace_id, id);

-- ---------- Each visitor sees only their own workspace ----------
-- FORCE makes the rules apply to selo_owner too, so the functions below are held to them as well.
ALTER TABLE selo.workspaces ENABLE ROW LEVEL SECURITY;
ALTER TABLE selo.officers   ENABLE ROW LEVEL SECURITY;
ALTER TABLE selo.parcels    ENABLE ROW LEVEL SECURITY;
ALTER TABLE selo.notices    ENABLE ROW LEVEL SECURITY;
ALTER TABLE selo.cases      ENABLE ROW LEVEL SECURITY;
ALTER TABLE selo.audit_log  ENABLE ROW LEVEL SECURITY;
ALTER TABLE selo.workspaces FORCE ROW LEVEL SECURITY;
ALTER TABLE selo.officers   FORCE ROW LEVEL SECURITY;
ALTER TABLE selo.parcels    FORCE ROW LEVEL SECURITY;
ALTER TABLE selo.notices    FORCE ROW LEVEL SECURITY;
ALTER TABLE selo.cases      FORCE ROW LEVEL SECURITY;
ALTER TABLE selo.audit_log  FORCE ROW LEVEL SECURITY;

-- With no workspace set, selo.workspace() is null, nothing equals null, and no row matches.
-- A policy without WITH CHECK uses the same test for new rows, so writes are limited too.
CREATE POLICY own_workspace ON selo.workspaces USING (id = selo.workspace());
CREATE POLICY own_workspace ON selo.officers   USING (workspace_id = selo.workspace());
CREATE POLICY own_workspace ON selo.parcels    USING (workspace_id = selo.workspace());
CREATE POLICY own_workspace ON selo.notices    USING (workspace_id = selo.workspace());
CREATE POLICY own_workspace ON selo.cases      USING (workspace_id = selo.workspace());
CREATE POLICY own_workspace ON selo.audit_log  USING (workspace_id = selo.workspace());

-- start_workspace() has to count workspaces and clear out expired ones. No login has this role.
CREATE POLICY count_all    ON selo.workspaces FOR SELECT TO selo_owner USING (true);
CREATE POLICY clear_expired ON selo.workspaces FOR DELETE TO selo_owner USING (expires_at < now());

-- ---------- Every change is a legal step, and is written down ----------
-- A trigger and not the function, so that no update can skip the log, whoever makes it.
CREATE FUNCTION selo.record_step() RETURNS trigger LANGUAGE plpgsql AS $$
DECLARE
  step text := CASE OLD.status || ' > ' || NEW.status
    WHEN 'Pending > Held' THEN 'hold'
    WHEN 'Held > Release requested' THEN 'request-release'
    WHEN 'Release requested > Released' THEN 'approve-release' END;
BEGIN
  IF step IS NULL THEN
    RAISE EXCEPTION 'A mutation cannot go from % to %.', OLD.status, NEW.status USING ERRCODE = 'SE409';
  END IF;
  INSERT INTO selo.audit_log (workspace_id, mutation_no, action, officer_id, reason)
  VALUES (NEW.workspace_id, NEW.mutation_no, step, selo.officer(), NEW.reason);
  RETURN NULL;
END $$;
CREATE TRIGGER record_step AFTER UPDATE ON selo.cases FOR EACH ROW EXECUTE FUNCTION selo.record_step();

-- selo_api has no right to touch the log at all. This also stops the owner and the admin.
-- A line may go only when its whole workspace has already gone, which happens after it expires.
CREATE FUNCTION selo.keep_log() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
  IF TG_OP = 'DELETE' THEN
    IF NOT EXISTS (SELECT FROM selo.workspaces WHERE id = OLD.workspace_id) THEN RETURN OLD; END IF;
  END IF;
  RAISE EXCEPTION 'The audit log can only be added to.';
END $$;
CREATE TRIGGER keep_log BEFORE UPDATE OR DELETE ON selo.audit_log FOR EACH ROW EXECUTE FUNCTION selo.keep_log();
CREATE TRIGGER keep_log_whole BEFORE TRUNCATE ON selo.audit_log FOR EACH STATEMENT EXECUTE FUNCTION selo.keep_log();

-- ---------- The two things the website may do ----------
-- Errors meant for people use codes that start with SE and end with the HTTP status to answer with.

-- Gives a visitor their own copy of the demo. `seed` is built from data.js and engine.js.
CREATE FUNCTION selo.start_workspace(p_visitor text, seed jsonb) RETURNS uuid
LANGUAGE plpgsql SECURITY DEFINER SET search_path = pg_catalog, pg_temp AS $$
DECLARE ws uuid;
BEGIN
  -- One at a time, or a burst of requests could all count before any of them inserts.
  PERFORM pg_advisory_xact_lock(1187);
  -- There is no nightly job, so each new visitor clears a few old workspaces.
  DELETE FROM selo.workspaces WHERE id IN (SELECT id FROM selo.workspaces WHERE expires_at < now() LIMIT 50);
  IF (SELECT count(*) FROM selo.workspaces WHERE visitor = p_visitor AND created_at > now() - interval '1 hour') >= 60 THEN
    RAISE EXCEPTION 'That is a lot of new demos from one address. Please wait an hour.' USING ERRCODE = 'SE429';
  END IF;
  IF (SELECT count(*) FROM selo.workspaces) >= 3000 THEN
    RAISE EXCEPTION 'Selo has too many demos open right now.' USING ERRCODE = 'SE503';
  END IF;

  ws := gen_random_uuid();
  PERFORM set_config('selo.workspace', ws::text, true); -- the policies apply to these inserts too
  INSERT INTO selo.workspaces (id, visitor) VALUES (ws, p_visitor);
  INSERT INTO selo.officers (workspace_id, id, name, role)
    SELECT ws, r.id, r.name, r.role FROM jsonb_populate_recordset(NULL::selo.officers, seed->'officers') r;
  INSERT INTO selo.parcels (workspace_id, taluka, village, survey, ulpin, name, owner_name)
    SELECT ws, r.taluka, r.village, r.survey, r.ulpin, r.name, r.owner_name
    FROM jsonb_populate_recordset(NULL::selo.parcels, seed->'parcels') r;
  INSERT INTO selo.notices (workspace_id, mutation_no, form, taluka, village, survey, ulpin, applicant, respondent, nature, office, posted_on, hearing_on)
    SELECT ws, r.mutation_no, r.form, r.taluka, r.village, r.survey, r.ulpin, r.applicant, r.respondent, r.nature, r.office, r.posted_on, r.hearing_on
    FROM jsonb_populate_recordset(NULL::selo.notices, seed->'notices') r;
  -- Every case starts Pending, whatever the seed says.
  INSERT INTO selo.cases (workspace_id, mutation_no, deed_id, risk, verdict, findings)
    SELECT ws, r.mutation_no, r.deed_id, r.risk, r.verdict, r.findings
    FROM jsonb_populate_recordset(NULL::selo.cases, seed->'cases') r;
  RETURN ws;
END $$;

-- Moves one mutation one step. The officer comes from the signed session, never from an argument.
CREATE FUNCTION selo.act(p_mutation_no text, p_action text, p_reason text) RETURNS void
LANGUAGE plpgsql SECURITY DEFINER SET search_path = pg_catalog, pg_temp AS $$
DECLARE
  me text := selo.officer();
  c  selo.cases;
BEGIN
  IF NOT EXISTS (SELECT FROM selo.officers WHERE id = me) THEN
    RAISE EXCEPTION 'Sign in as an officer first.' USING ERRCODE = 'SE401';
  END IF;
  -- The lock makes a second officer wait here, then see what the first one did.
  SELECT * INTO c FROM selo.cases WHERE mutation_no = p_mutation_no FOR UPDATE;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'There is no such mutation on this desk.' USING ERRCODE = 'SE404';
  END IF;

  IF p_action = 'hold' AND c.status = 'Pending' THEN
    UPDATE selo.cases SET status = 'Held', held_by = me, reason = p_reason WHERE mutation_no = p_mutation_no;
  ELSIF p_action = 'request-release' AND c.status = 'Held' THEN
    UPDATE selo.cases SET status = 'Release requested', release_requested_by = me, reason = p_reason WHERE mutation_no = p_mutation_no;
  ELSIF p_action = 'approve-release' AND c.status = 'Release requested' THEN
    IF c.release_requested_by = me THEN
      RAISE EXCEPTION 'You asked for this release, so a different officer must approve it.' USING ERRCODE = 'SE409';
    END IF;
    UPDATE selo.cases SET status = 'Released', released_by = me, reason = p_reason WHERE mutation_no = p_mutation_no;
  ELSE
    RAISE EXCEPTION 'That step is not open: this mutation is "%".', c.status USING ERRCODE = 'SE409';
  END IF;
END $$;

-- ---------- What the website may touch ----------
REVOKE ALL ON ALL FUNCTIONS IN SCHEMA selo FROM PUBLIC;
GRANT USAGE ON SCHEMA selo TO selo_api;
GRANT SELECT ON selo.officers, selo.parcels, selo.notices, selo.cases, selo.audit_log TO selo_api;
GRANT SELECT (id, note, created_at, expires_at) ON selo.workspaces TO selo_api;
GRANT EXECUTE ON FUNCTION selo.workspace(), selo.officer(), selo.start_workspace(text, jsonb), selo.act(text, text, text) TO selo_api;

RESET ROLE;
-- Set on the role and not by the driver, because Neon's pooler refuses start-up settings.
ALTER ROLE selo_api SET statement_timeout = '5s';
ALTER ROLE selo_api SET idle_in_transaction_session_timeout = '10s';
