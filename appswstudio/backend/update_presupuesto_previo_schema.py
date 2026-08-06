#!/usr/bin/env python
"""Asegura esquema de presupuestos previos en SQLite."""

import sqlite3
from pathlib import Path

DB_PATH = Path(__file__).resolve().parent / "instance" / "specialwash.db"
ESTADOS_VALIDOS = ("borrador", "enviado", "aceptado", "rechazado", "convertido")


def ensure_presupuesto_previo_schema(db_path: Path = DB_PATH) -> bool:
    """Retorna True si realizo cambios de esquema o datos."""
    if not db_path.exists():
        return False

    conn = sqlite3.connect(db_path)
    changed = False
    try:
        cur = conn.cursor()
        cur.execute("SELECT name FROM sqlite_master WHERE type='table' AND name='presupuestos_previos'")
        exists = cur.fetchone() is not None

        if not exists:
            cur.execute(
                """
                CREATE TABLE presupuestos_previos (
                    id INTEGER PRIMARY KEY AUTOINCREMENT,
                    cliente_nombre VARCHAR(200) NOT NULL,
                    cliente_telefono VARCHAR(30) NULL,
                    cliente_email VARCHAR(120) NULL,
                    vehiculo VARCHAR(220) NULL,
                    matricula VARCHAR(20) NULL,
                    origen VARCHAR(80) NULL,
                    estado VARCHAR(20) NOT NULL DEFAULT 'borrador',
                    importe_estimado VARCHAR(60) NULL,
                    fecha_cita DATETIME NULL,
                    notas TEXT NULL,
                    datos_json TEXT NULL,
                    cliente_id INTEGER NULL,
                    coche_id INTEGER NULL,
                    creado_por_id INTEGER NULL,
                    creado_en DATETIME NULL,
                    actualizado_en DATETIME NULL,
                    FOREIGN KEY(cliente_id) REFERENCES clientes(id),
                    FOREIGN KEY(coche_id) REFERENCES coches(id),
                    FOREIGN KEY(creado_por_id) REFERENCES user(id)
                )
                """
            )
            changed = True
        else:
            cur.execute("PRAGMA table_info('presupuestos_previos')")
            existing = {row[1] for row in cur.fetchall()}
            columns = {
                "cliente_telefono": "VARCHAR(30) NULL",
                "cliente_email": "VARCHAR(120) NULL",
                "vehiculo": "VARCHAR(220) NULL",
                "matricula": "VARCHAR(20) NULL",
                "origen": "VARCHAR(80) NULL",
                "estado": "VARCHAR(20) NOT NULL DEFAULT 'borrador'",
                "importe_estimado": "VARCHAR(60) NULL",
                "fecha_cita": "DATETIME NULL",
                "notas": "TEXT NULL",
                "datos_json": "TEXT NULL",
                "cliente_id": "INTEGER NULL",
                "coche_id": "INTEGER NULL",
                "creado_por_id": "INTEGER NULL",
                "creado_en": "DATETIME NULL",
                "actualizado_en": "DATETIME NULL",
            }
            for name, definition in columns.items():
                if name not in existing:
                    cur.execute(f"ALTER TABLE presupuestos_previos ADD COLUMN {name} {definition}")
                    changed = True

        cur.execute("CREATE INDEX IF NOT EXISTS ix_presupuestos_previos_estado ON presupuestos_previos (estado)")
        cur.execute("CREATE INDEX IF NOT EXISTS ix_presupuestos_previos_cliente_id ON presupuestos_previos (cliente_id)")
        cur.execute("CREATE INDEX IF NOT EXISTS ix_presupuestos_previos_coche_id ON presupuestos_previos (coche_id)")
        cur.execute("CREATE INDEX IF NOT EXISTS ix_presupuestos_previos_creado_en ON presupuestos_previos (creado_en)")

        estados_sql = ", ".join(f"'{estado}'" for estado in ESTADOS_VALIDOS)
        cur.execute(
            f"""
            UPDATE presupuestos_previos
            SET estado = 'borrador'
            WHERE estado IS NULL OR TRIM(LOWER(estado)) NOT IN ({estados_sql})
            """
        )
        if cur.rowcount and cur.rowcount > 0:
            changed = True

        if changed:
            conn.commit()
        return changed
    finally:
        conn.close()


def main():
    if not DB_PATH.exists():
        print(f"No existe la base de datos en: {DB_PATH}")
        return

    if ensure_presupuesto_previo_schema(DB_PATH):
        print("Actualizacion completada. Tabla presupuestos_previos creada/actualizada.")
    else:
        print("Esquema presupuestos_previos al dia, sin cambios.")


if __name__ == "__main__":
    main()
