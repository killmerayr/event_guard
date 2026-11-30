# ER-диаграмма базы данных Event Guard

Диаграмма отражает таблицы и внешние ключи из [database.sql](./database.sql).

```mermaid
erDiagram
    EVENT_TYPES {
        INT event_type_id PK
        VARCHAR name UK
    }

    INCIDENT_STATUSES {
        INT status_id PK
        VARCHAR name UK
    }

    THREAT_LEVELS {
        INT threat_level_id PK
        VARCHAR name UK
    }

    ACCESS_LEVELS {
        INT access_level_id PK
        VARCHAR name UK
    }

    POSITIONS {
        INT position_id PK
        VARCHAR name UK
    }

    VISITOR_STATUSES {
        INT visitor_status_id PK
        VARCHAR name UK
    }

    TICKET_STATUSES {
        INT ticket_status_id PK
        VARCHAR name UK
    }

    VENUES {
        INT venue_id PK
        VARCHAR name
        INT capacity
        DECIMAL area
        DECIMAL map_x
        DECIMAL map_y
        BOOLEAN is_open
        INT map_zone
        INT threat_level_id FK
    }

    VISITORS {
        INT visitor_id PK
        VARCHAR surname
        VARCHAR name
        VARCHAR patronymic
        VARCHAR phone
        VARCHAR passport_data
        INT visitor_status_id FK
    }

    EMPLOYEE_ACCOUNTS {
        INT account_id PK
        INT access_level_id FK
        INT position_id FK
        VARCHAR surname
        VARCHAR name
        VARCHAR login UK
        VARCHAR password_hash
        VARCHAR email UK
        BOOLEAN is_verified
    }

    PENDING_REGISTRATIONS {
        INT registration_id PK
        VARCHAR surname
        VARCHAR name
        VARCHAR login UK
        VARCHAR password_hash
        VARCHAR email UK
        INT position_id FK
        INT access_level_id FK
        VARCHAR code
        DATETIME expires_at
    }

    EMAIL_VERIFICATION_CODES {
        INT code_id PK
        INT account_id FK
        VARCHAR code
        DATETIME expires_at
    }

    EVENTS {
        INT event_id PK
        INT event_type_id FK
        VARCHAR title
        INT venue_id FK
        INT incident_status_id FK
        INT responsible_id FK
        DATETIME start_date
        DATETIME end_date
        DECIMAL ticket_price
        BOOLEAN is_internal
    }

    INCIDENTS {
        INT incident_id PK
        INT event_id FK
        VARCHAR name
        INT status_id FK
        INT reported_by FK
        INT venue_id FK
        TEXT description
        DATETIME reported_at
    }

    ACCESS_LOGS {
        INT record_id PK
        INT venue_id FK
        INT visitor_id FK
        INT event_id FK
        INT employee_id FK
        DATETIME entry_time
        DATETIME exit_time
    }

    EVENT_VENUES {
        INT event_id PK, FK
        INT venue_id PK, FK
    }

    GUEST_REGISTRATIONS {
        INT ticket_id PK
        INT event_id FK
        INT visitor_id FK
        INT ticket_status_id FK
    }

    AUDIT_LOGS {
        INT log_id PK
        INT account_id FK
        VARCHAR action
        DATETIME created_at
    }

    THREAT_LEVELS ||--o{ VENUES : "определяет уровень угрозы"
    VISITOR_STATUSES ||--o{ VISITORS : "задает статус"
    ACCESS_LEVELS ||--o{ EMPLOYEE_ACCOUNTS : "назначает роль"
    POSITIONS ||--o{ EMPLOYEE_ACCOUNTS : "назначает должность"
    ACCESS_LEVELS ||--o{ PENDING_REGISTRATIONS : "назначает роль"
    POSITIONS ||--o{ PENDING_REGISTRATIONS : "назначает должность"
    EMPLOYEE_ACCOUNTS ||--o{ EMAIL_VERIFICATION_CODES : "получает коды"
    EMPLOYEE_ACCOUNTS ||--o{ AUDIT_LOGS : "создает записи"

    EVENT_TYPES ||--o{ EVENTS : "определяет тип"
    INCIDENT_STATUSES ||--o{ EVENTS : "задает статус мероприятия"
    VENUES o|--o{ EVENTS : "основная площадка"
    EMPLOYEE_ACCOUNTS o|--o{ EVENTS : "ответственный"

    EVENTS ||--o{ INCIDENTS : "содержит"
    INCIDENT_STATUSES ||--o{ INCIDENTS : "задает статус инцидента"
    EMPLOYEE_ACCOUNTS o|--o{ INCIDENTS : "зарегистрировал"
    VENUES o|--o{ INCIDENTS : "место инцидента"

    VENUES ||--o{ ACCESS_LOGS : "место прохода"
    VISITORS ||--o{ ACCESS_LOGS : "проход посетителя"
    EVENTS ||--o{ ACCESS_LOGS : "проход на мероприятие"
    EMPLOYEE_ACCOUNTS o|--o{ ACCESS_LOGS : "оформил проход"

    EVENTS ||--o{ EVENT_VENUES : "связь с площадками"
    VENUES ||--o{ EVENT_VENUES : "связь с мероприятиями"

    EVENTS ||--o{ GUEST_REGISTRATIONS : "имеет регистрации"
    VISITORS ||--o{ GUEST_REGISTRATIONS : "регистрируется"
    TICKET_STATUSES ||--o{ GUEST_REGISTRATIONS : "задает статус билета"
```

## Обозначения и примечания

- `PK` — первичный ключ; `FK` — внешний ключ; `UK` — уникальное поле.
- `||` — ровно одна связанная запись; `o|` — ноль или одна; `o{` — ноль или несколько.
- Таблица `EVENT_VENUES` реализует связь «многие ко многим» между мероприятиями и площадками.
- В схеме одновременно есть `events.venue_id` для основной площадки и таблица `event_venues` для связи «многие ко многим». Текущий API мероприятий использует `events.venue_id`.
- `PENDING_REGISTRATIONS` хранит регистрацию до подтверждения email. После подтверждения данные переносятся в `EMPLOYEE_ACCOUNTS`; прямого внешнего ключа между этими таблицами нет.
