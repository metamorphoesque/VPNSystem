-- Create database user
CREATE USER vpn_admin WITH PASSWORD 'vpnpass';

-- Create database
CREATE DATABASE vpn_system OWNER vpn_admin;

\connect vpn_system;

-- Create tables
CREATE TABLE servers (
    server_id SERIAL PRIMARY KEY,
    ip_address VARCHAR(45),
    location VARCHAR(50),
    country_code CHAR(2),
    latitude NUMERIC,
    longitude NUMERIC,
    max_connections INT
);

CREATE TABLE users (
    user_id SERIAL PRIMARY KEY,
    email TEXT UNIQUE NOT NULL,
    password_hash TEXT NOT NULL,
    is_active BOOLEAN DEFAULT TRUE
);

CREATE TABLE connections (
    connection_id SERIAL PRIMARY KEY,
    user_id INT REFERENCES users(user_id),
    server_id INT REFERENCES servers(server_id),
    assigned_ip VARCHAR(45),
    protocol VARCHAR(20),
    start_time TIMESTAMP,
    end_time TIMESTAMP
);

CREATE TABLE connection_logs (
    log_id SERIAL PRIMARY KEY,
    connection_id INT REFERENCES connections(connection_id),
    timestamp TIMESTAMP,
    data_transferred BIGINT,
    event_type VARCHAR(50)
);
