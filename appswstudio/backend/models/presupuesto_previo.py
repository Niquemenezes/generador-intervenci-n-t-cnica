import enum
import json
from datetime import datetime

from .base import db


class EstadoPresupuestoPrevio(enum.Enum):
    borrador = "borrador"
    enviado = "enviado"
    aceptado = "aceptado"
    rechazado = "rechazado"
    convertido = "convertido"


class PresupuestoPrevio(db.Model):
    __tablename__ = "presupuestos_previos"

    id = db.Column(db.Integer, primary_key=True)

    cliente_nombre = db.Column(db.String(200), nullable=False)
    cliente_telefono = db.Column(db.String(30), nullable=True)
    cliente_email = db.Column(db.String(120), nullable=True)

    vehiculo = db.Column(db.String(220), nullable=True)
    matricula = db.Column(db.String(20), nullable=True)
    origen = db.Column(db.String(80), nullable=True)

    estado = db.Column(db.String(20), default=EstadoPresupuestoPrevio.borrador.value, nullable=False)
    importe_estimado = db.Column(db.String(60), nullable=True)
    fecha_cita = db.Column(db.DateTime, nullable=True)
    notas = db.Column(db.Text, nullable=True)

    datos_json = db.Column(db.Text, nullable=True)

    cliente_id = db.Column(db.Integer, db.ForeignKey("clientes.id"), nullable=True)
    coche_id = db.Column(db.Integer, db.ForeignKey("coches.id"), nullable=True)
    creado_por_id = db.Column(db.Integer, db.ForeignKey("user.id"), nullable=True)

    creado_en = db.Column(db.DateTime, default=datetime.utcnow)
    actualizado_en = db.Column(db.DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)

    cliente = db.relationship("Cliente", foreign_keys=[cliente_id])
    coche = db.relationship("Coche", foreign_keys=[coche_id])
    creado_por = db.relationship("User", foreign_keys=[creado_por_id])

    def datos(self):
        try:
            return json.loads(self.datos_json or "{}")
        except Exception:
            return {}

    def set_datos(self, value):
        if value is None:
            self.datos_json = None
            return
        self.datos_json = json.dumps(value, ensure_ascii=False)

    def to_dict(self):
        estado_raw = self.estado.value if isinstance(self.estado, EstadoPresupuestoPrevio) else str(self.estado or "").strip().lower()
        estado_value = estado_raw if estado_raw in {e.value for e in EstadoPresupuestoPrevio} else EstadoPresupuestoPrevio.borrador.value
        return {
            "id": self.id,
            "cliente_nombre": self.cliente_nombre,
            "cliente_telefono": self.cliente_telefono,
            "cliente_email": self.cliente_email,
            "vehiculo": self.vehiculo,
            "matricula": self.matricula,
            "origen": self.origen,
            "estado": estado_value,
            "importe_estimado": self.importe_estimado,
            "fecha_cita": self.fecha_cita.isoformat() if self.fecha_cita else None,
            "notas": self.notas,
            "datos": self.datos(),
            "cliente_id": self.cliente_id,
            "cliente_nombre_final": self.cliente.nombre if self.cliente else None,
            "coche_id": self.coche_id,
            "coche_matricula_final": self.coche.matricula if self.coche else None,
            "creado_por_id": self.creado_por_id,
            "creado_por_nombre": self.creado_por.nombre if self.creado_por else None,
            "creado_en": self.creado_en.isoformat() if self.creado_en else None,
            "actualizado_en": self.actualizado_en.isoformat() if self.actualizado_en else None,
        }
