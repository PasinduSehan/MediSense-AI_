from sqlalchemy import create_engine, inspect, text
from sqlalchemy.orm import sessionmaker, DeclarativeBase
from app.config import settings

# SQLite fallback for local dev without PostgreSQL
_db_url = settings.database_url
if _db_url.startswith("postgresql") and "localhost" in _db_url:
    try:
        engine = create_engine(_db_url, pool_pre_ping=True)
        engine.connect()
    except Exception:
        _db_url = "sqlite:///./medisense.db"

if _db_url.startswith("sqlite"):
    engine = create_engine(_db_url, connect_args={"check_same_thread": False})
else:
    engine = create_engine(_db_url, pool_pre_ping=True)

SessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)


class Base(DeclarativeBase):
    pass


def get_db():
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()


def upgrade_schema(engine):
    inspector = inspect(engine)
    existing_tables = set(inspector.get_table_names())

    # Ensure any entirely new tables are created first
    missing_tables = [table for table in Base.metadata.sorted_tables if table.name not in existing_tables]
    if missing_tables:
        Base.metadata.create_all(bind=engine, tables=missing_tables)
        existing_tables.update(table.name for table in missing_tables)

    # Add any missing columns to existing tables
    for table in Base.metadata.sorted_tables:
        if table.name not in existing_tables:
            continue
        actual_columns = {col["name"] for col in inspector.get_columns(table.name)}
        for column in table.columns:
            if column.name in actual_columns:
                continue

            column_type = column.type.compile(engine.dialect)
            default_clause = ""
            if column.default is not None and hasattr(column.default, "arg"):
                default_value = column.default.arg
                if isinstance(default_value, str):
                    default_clause = f" DEFAULT '{default_value}'"
                elif isinstance(default_value, bool):
                    default_clause = f" DEFAULT {int(default_value)}"
                elif isinstance(default_value, (int, float)):
                    default_clause = f" DEFAULT {default_value}"

            nullable_clause = "" if column.nullable else " NULL"
            sql = f'ALTER TABLE "{table.name}" ADD COLUMN "{column.name}" {column_type}{default_clause}{nullable_clause}'
            try:
                with engine.begin() as conn:
                    conn.execute(text(sql))
            except Exception:
                # Best effort only: do not prevent startup for old schema adjustments.
                pass
