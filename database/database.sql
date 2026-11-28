-- Справочные таблицы

-- Event type
CREATE TABLE event_types (
    event_type_id INT PRIMARY KEY AUTO_INCREMENT,
    name VARCHAR(50) NOT NULL UNIQUE
);

-- Incident status
CREATE TABLE incident_statuses (
    status_id INT PRIMARY KEY AUTO_INCREMENT,
    name VARCHAR(50) NOT NULL UNIQUE
);

-- Threat levels
CREATE TABLE threat_levels (
    threat_level_id INT PRIMARY KEY AUTO_INCREMENT,
    name VARCHAR(50) NOT NULL UNIQUE
);

-- Access level
CREATE TABLE access_levels (
    access_level_id INT PRIMARY KEY AUTO_INCREMENT,
    name VARCHAR(50) NOT NULL UNIQUE
);

-- Positions
CREATE TABLE positions (
    position_id INT PRIMARY KEY AUTO_INCREMENT,
    name VARCHAR(100) NOT NULL UNIQUE
);

-- Visitor status
CREATE TABLE visitor_statuses (
    visitor_status_id INT PRIMARY KEY AUTO_INCREMENT,
    name VARCHAR(50) NOT NULL UNIQUE
);

-- Ticket status
CREATE TABLE ticket_statuses (
    ticket_status_id INT PRIMARY KEY AUTO_INCREMENT,
    name VARCHAR(50) NOT NULL UNIQUE
);

-- Основные таблицы

-- Venues
CREATE TABLE venues (
    venue_id INT PRIMARY KEY AUTO_INCREMENT,
    name VARCHAR(100) NOT NULL,
    capacity INT NOT NULL,
    area DECIMAL(10, 2) NOT NULL,
    map_x DECIMAL(10,6),
    map_y DECIMAL(10,6),
    is_open TINYINT(1) DEFAULT 0,
    map_zone INT,
    threat_level_id INT NOT NULL,
    FOREIGN KEY (threat_level_id) REFERENCES threat_levels(threat_level_id) ON DELETE RESTRICT
);

-- Visitors
CREATE TABLE visitors (
    visitor_id INT PRIMARY KEY AUTO_INCREMENT,
    surname VARCHAR(50) NOT NULL,
    name VARCHAR(50) NOT NULL,
    patronymic VARCHAR(50),
    phone VARCHAR(20),
    passport_data VARCHAR(100),
    visitor_status_id INT NOT NULL,
    FOREIGN KEY (visitor_status_id) REFERENCES visitor_statuses(visitor_status_id) ON DELETE RESTRICT
);

-- Employee accounts
-- Обновленная таблица сотрудников
CREATE TABLE employee_accounts (
    account_id INT PRIMARY KEY AUTO_INCREMENT,
    access_level_id INT NOT NULL,
    position_id INT NOT NULL,
    surname VARCHAR(50) NOT NULL,
    name VARCHAR(50) NOT NULL,
    patronymic VARCHAR(50),
    login VARCHAR(50) NOT NULL UNIQUE,
    password_hash VARCHAR(255) NOT NULL,
    email VARCHAR(100) NOT NULL UNIQUE,
    is_verified TINYINT DEFAULT 0, -- Добавлено сюда
    FOREIGN KEY (access_level_id) REFERENCES access_levels(access_level_id) ON DELETE RESTRICT,
    FOREIGN KEY (position_id) REFERENCES positions(position_id) ON DELETE RESTRICT
);

-- Pending registrations are not employee accounts until email verification succeeds.
CREATE TABLE pending_registrations (
    registration_id INT PRIMARY KEY AUTO_INCREMENT,
    surname VARCHAR(50) NOT NULL,
    name VARCHAR(50) NOT NULL,
    login VARCHAR(50) NOT NULL UNIQUE,
    password_hash VARCHAR(255) NOT NULL,
    email VARCHAR(100) NOT NULL UNIQUE,
    position_id INT NOT NULL,
    access_level_id INT NOT NULL,
    code VARCHAR(6) NOT NULL,
    expires_at DATETIME NOT NULL,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (position_id) REFERENCES positions(position_id) ON DELETE RESTRICT,
    FOREIGN KEY (access_level_id) REFERENCES access_levels(access_level_id) ON DELETE RESTRICT
);

-- Codes for already registered accounts (login 2FA).
CREATE TABLE email_verification_codes (
    code_id INT PRIMARY KEY AUTO_INCREMENT,
    account_id INT NOT NULL,
    code VARCHAR(6) NOT NULL,
    expires_at DATETIME NOT NULL,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (account_id) REFERENCES employee_accounts(account_id) ON DELETE CASCADE
);

CREATE INDEX idx_verification_account ON email_verification_codes(account_id);

INSERT INTO event_types (name) VALUES
    ('Concert'),
    ('Conference'),
    ('Sport event')
ON DUPLICATE KEY UPDATE name = VALUES(name);

INSERT INTO incident_statuses (name) VALUES
    ('Open'),
    ('In progress'),
    ('Closed')
ON DUPLICATE KEY UPDATE name = VALUES(name);

INSERT INTO threat_levels (name) VALUES
    ('Low'),
    ('Medium'),
    ('High'),
    ('Critical')
ON DUPLICATE KEY UPDATE name = VALUES(name);

INSERT INTO access_levels (name) VALUES
    ('Security Guard'),
    ('Supervisor'),
    ('Administrator')
ON DUPLICATE KEY UPDATE name = VALUES(name);

INSERT INTO positions (name) VALUES
    ('Security Guard'),
    ('Supervisor'),
    ('Administrator')
ON DUPLICATE KEY UPDATE name = VALUES(name);

INSERT INTO visitor_statuses (name) VALUES
    ('Expected'),
    ('Checked in'),
    ('Checked out'),
    ('Banned')
ON DUPLICATE KEY UPDATE name = VALUES(name);

INSERT INTO ticket_statuses (name) VALUES
    ('Valid'),
    ('Used'),
    ('Cancelled')
ON DUPLICATE KEY UPDATE name = VALUES(name);

-- Initial map locations; capacity and area are placeholders to be edited in Data management.
INSERT INTO venues (name, capacity, area, is_open, map_zone, threat_level_id)
SELECT seed.name, 1, 1, 0, seed.map_zone, tl.threat_level_id
FROM (
    SELECT 'Main Hall' AS name, 1 AS map_zone
    UNION ALL SELECT 'Big Plaza', 2
    UNION ALL SELECT 'Conference Room', 3
    UNION ALL SELECT 'Open Area', 5
    UNION ALL SELECT 'VIP Lounge', 8
    UNION ALL SELECT 'Stands', 10
    UNION ALL SELECT 'Loft', 13
) AS seed
JOIN threat_levels tl ON tl.name = 'Low'
WHERE NOT EXISTS (
    SELECT 1
    FROM venues existing
    WHERE existing.name = seed.name OR existing.map_zone = seed.map_zone
);

-- Events
CREATE TABLE events (
    event_id INT PRIMARY KEY AUTO_INCREMENT,
    event_type_id INT NOT NULL,
    title VARCHAR(200) NOT NULL,
    venue_id INT,
    incident_status_id INT NOT NULL,
    responsible_id INT,
    incident_name VARCHAR(200),
    map_x DECIMAL(9,6),
    map_y DECIMAL(9,6),
    start_date DATETIME NOT NULL,
    end_date DATETIME,
    ticket_price DECIMAL(10, 2) NOT NULL CHECK (ticket_price = 0 OR (ticket_price >= 500 AND ticket_price <= 10000)),
    description TEXT,
    is_internal TINYINT DEFAULT 0, 
    FOREIGN KEY (event_type_id) REFERENCES event_types(event_type_id) ON DELETE RESTRICT,
    FOREIGN KEY (venue_id) REFERENCES venues(venue_id) ON DELETE SET NULL,
    FOREIGN KEY (incident_status_id) REFERENCES incident_statuses(status_id) ON DELETE RESTRICT,
    FOREIGN KEY (responsible_id) REFERENCES employee_accounts(account_id) ON DELETE SET NULL
);

-- Incidents for events
CREATE TABLE incidents (
    incident_id INT PRIMARY KEY AUTO_INCREMENT,
    event_id INT NOT NULL,
    name VARCHAR(200) NOT NULL,
    status_id INT NOT NULL,
    reported_by INT,
    venue_id INT,
    description TEXT,
    reported_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (event_id) REFERENCES events(event_id) ON DELETE CASCADE,
    FOREIGN KEY (status_id) REFERENCES incident_statuses(status_id) ON DELETE RESTRICT,
    FOREIGN KEY (reported_by) REFERENCES employee_accounts(account_id) ON DELETE SET NULL,
    FOREIGN KEY (venue_id) REFERENCES venues(venue_id) ON DELETE SET NULL
);

-- Access logs
CREATE TABLE access_logs (
    record_id INT PRIMARY KEY AUTO_INCREMENT,
    venue_id INT NOT NULL,
    visitor_id INT NOT NULL,
    event_id INT NOT NULL,
    employee_id INT,
    entry_time DATETIME NOT NULL,
    exit_time DATETIME,
    FOREIGN KEY (venue_id) REFERENCES venues(venue_id) ON DELETE RESTRICT,
    FOREIGN KEY (visitor_id) REFERENCES visitors(visitor_id) ON DELETE RESTRICT,
    FOREIGN KEY (event_id) REFERENCES events(event_id) ON DELETE RESTRICT,
    FOREIGN KEY (employee_id) REFERENCES employee_accounts(account_id) ON DELETE SET NULL
);

-- Event venues (many-to-many between events and venues)
CREATE TABLE event_venues (
    event_id INT NOT NULL,
    venue_id INT NOT NULL,
    PRIMARY KEY (event_id, venue_id),
    FOREIGN KEY (event_id) REFERENCES events(event_id) ON DELETE CASCADE,
    FOREIGN KEY (venue_id) REFERENCES venues(venue_id) ON DELETE CASCADE
);

-- Guest registrations (tickets)
CREATE TABLE guest_registrations (
    ticket_id INT PRIMARY KEY AUTO_INCREMENT,
    event_id INT NOT NULL,
    visitor_id INT NOT NULL,
    ticket_status_id INT NOT NULL,
    FOREIGN KEY (event_id) REFERENCES events(event_id) ON DELETE CASCADE,
    FOREIGN KEY (visitor_id) REFERENCES visitors(visitor_id) ON DELETE CASCADE,
    FOREIGN KEY (ticket_status_id) REFERENCES ticket_statuses(ticket_status_id) ON DELETE RESTRICT
);

-- Audit logs
CREATE TABLE audit_logs (
    log_id INT PRIMARY KEY AUTO_INCREMENT,
    account_id INT NOT NULL,
    action VARCHAR(255) NOT NULL,
    created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (account_id) REFERENCES employee_accounts(account_id) ON DELETE CASCADE
);

-- Indexes for performance optimization
CREATE INDEX idx_events_date ON events(start_date);
CREATE INDEX idx_access_logs_event ON access_logs(event_id);
CREATE INDEX idx_access_logs_visitor ON access_logs(visitor_id);
CREATE INDEX idx_guest_registrations_event ON guest_registrations(event_id);
CREATE INDEX idx_guest_registrations_visitor ON guest_registrations(visitor_id);
CREATE INDEX idx_audit_logs_account ON audit_logs(account_id);
