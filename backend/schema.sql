-- PostgreSQL reference migration. Not deployed. Execute only in approved private database.
-- Never expose this database directly to the browser. Server authentication and authorization are mandatory.
BEGIN;
CREATE TABLE customers (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
 role text NOT NULL CHECK (role IN ('교사','교육기관 담당자','학부모','기타')),
 name text NOT NULL CHECK (char_length(trim(name)) BETWEEN 1 AND 60),
 email text NOT NULL CHECK (char_length(email) BETWEEN 3 AND 160),
 phone text CHECK (char_length(phone)<=30),
 school text CHECK (char_length(school)<=100),
 created_at timestamptz NOT NULL DEFAULT now(),
 updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX customers_email_idx ON customers(lower(email));
CREATE TABLE inquiries (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
 customer_id uuid NOT NULL REFERENCES customers(id) ON DELETE RESTRICT,
 role text NOT NULL CHECK (role IN ('교사','교육기관 담당자','학부모','기타')),
 name text NOT NULL CHECK (char_length(trim(name)) BETWEEN 1 AND 60),
 email text NOT NULL CHECK (char_length(email) BETWEEN 3 AND 160),
 phone text CHECK (char_length(phone)<=30),
 school text CHECK (char_length(school)<=100),
 grade text CHECK (grade IN ('중학생','고등학생','중학생 · 고등학생')),
 count integer CHECK (count BETWEEN 1 AND 100000),
 message text CHECK (char_length(message)<=1500),
 status text NOT NULL DEFAULT 'new' CHECK (status IN ('new','consulting','confirmed','closed')),
 consent_at timestamptz NOT NULL,
 consent_version text NOT NULL CHECK (char_length(consent_version)>0),
 created_at timestamptz NOT NULL DEFAULT now(),
 updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX inquiries_created_idx ON inquiries(created_at DESC,id);
CREATE INDEX inquiries_customer_idx ON inquiries(customer_id);
CREATE INDEX inquiries_status_idx ON inquiries(status,created_at DESC);
ALTER TABLE customers ENABLE ROW LEVEL SECURITY;
ALTER TABLE inquiries ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON customers,inquiries FROM PUBLIC;
-- No public policies are installed. Only an approved server role may perform operations.
COMMIT;
