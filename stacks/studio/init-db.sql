-- Initial database bootstrap.
-- Postgres runs this once on first container start (when the data volume is empty).
-- Creates the two logical databases + their users, plus pgvector for payload.

CREATE DATABASE payload;
CREATE DATABASE postiz;

-- Users + grants (passwords are set via env-substituted ALTER USER in a sidecar
-- or by running `psql ... -c "ALTER USER ..."` before first service start;
-- this file just establishes the roles).
CREATE USER payload;
CREATE USER postiz;

GRANT ALL PRIVILEGES ON DATABASE payload TO payload;
GRANT ALL PRIVILEGES ON DATABASE postiz TO postiz;

-- pgvector extension on the payload database (for future embeddings storage
-- per ADR 0001 + the rabbit-hole pattern we adapt).
\c payload
CREATE EXTENSION IF NOT EXISTS vector;
