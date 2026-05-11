create table users (
  id text primary key,
  swiss_id_sub text unique,
  role text not null check (role in ('patient','doctor','nurse','imaging','laboratory','admin')),
  display_name text not null,
  email text,
  created_at timestamptz not null default now()
);

create table patients (
  id text primary key,
  first_name text not null,
  last_name text not null,
  birth_date date,
  address text,
  phone text,
  email text,
  insurance text,
  allergies jsonb not null default '[]',
  treatments jsonb not null default '[]',
  history jsonb not null default '[]',
  primary_doctor text,
  emergency_contact text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table encounters (
  id text primary key,
  patient_id text not null references patients(id),
  type text not null,
  notes text,
  diagnosis text,
  prescriptions jsonb not null default '[]',
  created_by text references users(id),
  created_at timestamptz not null default now()
);

create table nursing_reports (
  id text primary key,
  patient_id text not null references patients(id),
  care_type text,
  observations text,
  wound_care text,
  created_by text references users(id),
  created_at timestamptz not null default now()
);

create table documents (
  id text primary key,
  patient_id text not null references patients(id),
  title text not null,
  category text not null,
  document_date date,
  content_type text not null,
  original_name text not null,
  object_key text not null,
  size_bytes bigint not null,
  encrypted boolean not null default true,
  indexed boolean not null default false,
  created_by text references users(id),
  created_at timestamptz not null default now()
);

create table appointments (
  id text primary key,
  patient_id text not null references patients(id),
  mode text not null check (mode in ('domicile','ambulatoire','teleassistance')),
  specialty text not null,
  starts_at timestamptz,
  status text not null,
  created_by text references users(id),
  created_at timestamptz not null default now()
);

create table consents (
  id text primary key,
  patient_id text not null references patients(id),
  scope text not null,
  granted_to_role text not null,
  status text not null check (status in ('granted','revoked','expired')),
  created_at timestamptz not null default now()
);

create table audit_logs (
  id text primary key,
  actor text,
  action text not null,
  entity_type text not null,
  entity_id text not null,
  metadata jsonb not null default '{}',
  created_at timestamptz not null default now()
);

create index idx_patients_name on patients(last_name, first_name);
create index idx_documents_patient on documents(patient_id);
create index idx_encounters_patient on encounters(patient_id);
create index idx_audit_entity on audit_logs(entity_type, entity_id);
