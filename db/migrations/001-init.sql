-- gen_random_uuid() is built in since Postgres 13; pgcrypto is kept for its other helpers.
create extension if not exists pgcrypto;
