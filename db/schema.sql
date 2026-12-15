-- Run once as migration owner. Set the application role password separately.
begin;
create role labs_veloce_app login noinherit nosuperuser nocreatedb nocreaterole nobypassrls;
create schema labs_veloce;
revoke all on schema labs_veloce from public;
grant usage on schema labs_veloce to labs_veloce_app;
create table labs_veloce.workspaces (
 workspace text primary key check(length(workspace)=64),
 version uuid not null,
 state jsonb not null,
 saved_at timestamptz not null default now(),
 expires_at timestamptz not null default now()+interval '30 days'
);
create index on labs_veloce.workspaces(expires_at);

alter table labs_veloce.workspaces enable row level security;
create policy isolate_workspace on labs_veloce.workspaces for all to labs_veloce_app
 using (workspace = nullif(current_setting('labs.owner',true),''))
 with check (workspace = nullif(current_setting('labs.owner',true),''));
grant select,insert,update,delete on labs_veloce.workspaces to labs_veloce_app;
create table labs_veloce.rate_limits (
 bucket text primary key, hits integer not null default 1, created_at timestamptz not null default now()
);
alter table labs_veloce.rate_limits enable row level security;
create policy throttle on labs_veloce.rate_limits for all to labs_veloce_app using(true) with check(true);
grant select,insert,update on labs_veloce.rate_limits to labs_veloce_app;

create table labs_veloce.vehicles (
 workspace text not null references labs_veloce.workspaces(workspace) on delete cascade,
 ordinal integer not null check(ordinal between 1 and 2500),
 payload jsonb not null,
 primary key(workspace,ordinal)
);

alter table labs_veloce.vehicles enable row level security;
create policy isolate_workspace on labs_veloce.vehicles for all to labs_veloce_app
 using (workspace = nullif(current_setting('labs.owner',true),''))
 with check (workspace = nullif(current_setting('labs.owner',true),''));
grant select,insert,update,delete on labs_veloce.vehicles to labs_veloce_app;

create table labs_veloce.options (
 workspace text not null references labs_veloce.workspaces(workspace) on delete cascade,
 ordinal integer not null check(ordinal between 1 and 2500),
 payload jsonb not null,
 primary key(workspace,ordinal)
);

alter table labs_veloce.options enable row level security;
create policy isolate_workspace on labs_veloce.options for all to labs_veloce_app
 using (workspace = nullif(current_setting('labs.owner',true),''))
 with check (workspace = nullif(current_setting('labs.owner',true),''));
grant select,insert,update,delete on labs_veloce.options to labs_veloce_app;

create table labs_veloce.configurations (
 workspace text not null references labs_veloce.workspaces(workspace) on delete cascade,
 ordinal integer not null check(ordinal between 1 and 2500),
 payload jsonb not null,
 primary key(workspace,ordinal)
);

alter table labs_veloce.configurations enable row level security;
create policy isolate_workspace on labs_veloce.configurations for all to labs_veloce_app
 using (workspace = nullif(current_setting('labs.owner',true),''))
 with check (workspace = nullif(current_setting('labs.owner',true),''));
grant select,insert,update,delete on labs_veloce.configurations to labs_veloce_app;

create table labs_veloce.configuration_items (
 workspace text not null references labs_veloce.workspaces(workspace) on delete cascade,
 ordinal integer not null check(ordinal between 1 and 2500),
 payload jsonb not null,
 primary key(workspace,ordinal)
);

alter table labs_veloce.configuration_items enable row level security;
create policy isolate_workspace on labs_veloce.configuration_items for all to labs_veloce_app
 using (workspace = nullif(current_setting('labs.owner',true),''))
 with check (workspace = nullif(current_setting('labs.owner',true),''));
grant select,insert,update,delete on labs_veloce.configuration_items to labs_veloce_app;

create table labs_veloce.quotes (
 workspace text not null references labs_veloce.workspaces(workspace) on delete cascade,
 ordinal integer not null check(ordinal between 1 and 2500),
 payload jsonb not null,
 primary key(workspace,ordinal)
);

alter table labs_veloce.quotes enable row level security;
create policy isolate_workspace on labs_veloce.quotes for all to labs_veloce_app
 using (workspace = nullif(current_setting('labs.owner',true),''))
 with check (workspace = nullif(current_setting('labs.owner',true),''));
grant select,insert,update,delete on labs_veloce.quotes to labs_veloce_app;

create table labs_veloce.trip_plans (
 workspace text not null references labs_veloce.workspaces(workspace) on delete cascade,
 ordinal integer not null check(ordinal between 1 and 2500),
 payload jsonb not null,
 primary key(workspace,ordinal)
);

alter table labs_veloce.trip_plans enable row level security;
create policy isolate_workspace on labs_veloce.trip_plans for all to labs_veloce_app
 using (workspace = nullif(current_setting('labs.owner',true),''))
 with check (workspace = nullif(current_setting('labs.owner',true),''));
grant select,insert,update,delete on labs_veloce.trip_plans to labs_veloce_app;
commit;
