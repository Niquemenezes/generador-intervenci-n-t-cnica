from datetime import datetime, timedelta

from flask import Blueprint, jsonify, request
from flask_jwt_extended import create_access_token, get_jwt, get_jwt_identity
from sqlalchemy import or_

from models import db
from models.cliente import Cliente
from models.coche import Coche
from models.presupuesto_previo import EstadoPresupuestoPrevio, PresupuestoPrevio
from services.email_service import enviar_email
from services.pdf_service import generar_pdf_documento
from utils.auth_utils import role_required

presupuestos_previos_bp = Blueprint("presupuestos_previos", __name__)

ALLOWED_ROLES = ("administrador", "encargado", "calidad")
ESTADOS_VALIDOS = {e.value for e in EstadoPresupuestoPrevio}


def _parse_datetime(raw_value):
    value = str(raw_value or "").strip()
    if not value:
        return None
    if value.endswith("Z"):
        value = value[:-1]
    try:
        return datetime.fromisoformat(value)
    except ValueError:
        return None


def _normalize_estado(value, default=EstadoPresupuestoPrevio.borrador.value):
    estado = str(value or default).strip().lower()
    return estado if estado in ESTADOS_VALIDOS else None


def _apply_payload(item, data, *, creating=False):
    if creating or "cliente_nombre" in data:
        nombre = str(data.get("cliente_nombre") or "").strip()
        if not nombre:
            return "El nombre del cliente es obligatorio"
        item.cliente_nombre = nombre

    text_fields = {
        "cliente_telefono": "cliente_telefono",
        "cliente_email": "cliente_email",
        "vehiculo": "vehiculo",
        "origen": "origen",
        "importe_estimado": "importe_estimado",
        "notas": "notas",
    }
    for source, attr in text_fields.items():
        if source in data:
            setattr(item, attr, str(data.get(source) or "").strip() or None)

    if "matricula" in data:
        item.matricula = str(data.get("matricula") or "").strip().upper() or None

    if "estado" in data:
        estado = _normalize_estado(data.get("estado"))
        if not estado:
            return f"Estado inválido. Opciones: {', '.join(sorted(ESTADOS_VALIDOS))}"
        item.estado = estado

    if "fecha_cita" in data:
        if data.get("fecha_cita"):
            fecha_cita = _parse_datetime(data.get("fecha_cita"))
            if not fecha_cita:
                return "Formato de fecha_cita inválido, usa ISO 8601"
            item.fecha_cita = fecha_cita
        else:
            item.fecha_cita = None

    if "datos" in data:
        item.set_datos(data.get("datos") or {})

    if "cliente_id" in data:
        cliente_id = data.get("cliente_id")
        if cliente_id:
            cliente = Cliente.query.get(cliente_id)
            if not cliente:
                return "Cliente vinculado no encontrado"
            item.cliente_id = int(cliente_id)
        else:
            item.cliente_id = None

    if "coche_id" in data:
        coche_id = data.get("coche_id")
        if coche_id:
            coche = Coche.query.get(coche_id)
            if not coche:
                return "Coche vinculado no encontrado"
            item.coche_id = int(coche_id)
            if item.cliente_id and coche.cliente_id != item.cliente_id:
                return "El coche no pertenece al cliente vinculado"
        else:
            item.coche_id = None

    item.actualizado_en = datetime.utcnow()
    return None


@presupuestos_previos_bp.route("/presupuestos-previos", methods=["GET"])
@role_required(*ALLOWED_ROLES)
def listar_presupuestos_previos():
    q = (request.args.get("q") or "").strip()
    estado = (request.args.get("estado") or "").strip().lower()

    query = PresupuestoPrevio.query
    if estado:
        if estado not in ESTADOS_VALIDOS:
            return jsonify({"msg": f"Estado inválido: {estado}"}), 400
        query = query.filter(PresupuestoPrevio.estado == estado)

    if q:
        like = f"%{q}%"
        query = query.filter(
            or_(
                PresupuestoPrevio.cliente_nombre.ilike(like),
                PresupuestoPrevio.cliente_telefono.ilike(like),
                PresupuestoPrevio.cliente_email.ilike(like),
                PresupuestoPrevio.vehiculo.ilike(like),
                PresupuestoPrevio.matricula.ilike(like),
            )
        )

    items = query.order_by(PresupuestoPrevio.actualizado_en.desc(), PresupuestoPrevio.id.desc()).all()
    return jsonify([item.to_dict() for item in items])


@presupuestos_previos_bp.route("/presupuestos-previos/<int:item_id>", methods=["GET"])
@role_required(*ALLOWED_ROLES)
def obtener_presupuesto_previo(item_id):
    item = PresupuestoPrevio.query.get_or_404(item_id)
    return jsonify(item.to_dict())


@presupuestos_previos_bp.route("/presupuestos-previos", methods=["POST"])
@role_required(*ALLOWED_ROLES)
def crear_presupuesto_previo():
    data = request.get_json() or {}
    item = PresupuestoPrevio(creado_por_id=int(get_jwt_identity()))
    error = _apply_payload(item, data, creating=True)
    if error:
        return jsonify({"msg": error}), 400

    db.session.add(item)
    try:
        db.session.commit()
    except Exception:
        db.session.rollback()
        return jsonify({"msg": "Error al guardar en base de datos"}), 500
    return jsonify(item.to_dict()), 201


@presupuestos_previos_bp.route("/presupuestos-previos/<int:item_id>", methods=["PUT"])
@role_required(*ALLOWED_ROLES)
def actualizar_presupuesto_previo(item_id):
    item = PresupuestoPrevio.query.get_or_404(item_id)
    data = request.get_json() or {}
    error = _apply_payload(item, data)
    if error:
        return jsonify({"msg": error}), 400

    try:
        db.session.commit()
    except Exception:
        db.session.rollback()
        return jsonify({"msg": "Error al guardar en base de datos"}), 500
    return jsonify(item.to_dict())


@presupuestos_previos_bp.route("/presupuestos-previos/<int:item_id>/estado", methods=["PATCH"])
@role_required(*ALLOWED_ROLES)
def cambiar_estado_presupuesto_previo(item_id):
    item = PresupuestoPrevio.query.get_or_404(item_id)
    estado = _normalize_estado((request.get_json() or {}).get("estado"))
    if not estado:
        return jsonify({"msg": f"Estado inválido. Opciones: {', '.join(sorted(ESTADOS_VALIDOS))}"}), 400
    item.estado = estado
    item.actualizado_en = datetime.utcnow()
    db.session.commit()
    return jsonify(item.to_dict())


@presupuestos_previos_bp.route("/presupuestos-previos/<int:item_id>/convertir", methods=["POST"])
@role_required(*ALLOWED_ROLES)
def convertir_presupuesto_previo(item_id):
    item = PresupuestoPrevio.query.get_or_404(item_id)
    data = request.get_json() or {}

    cliente = Cliente.query.get(data.get("cliente_id") or item.cliente_id) if (data.get("cliente_id") or item.cliente_id) else None
    if not cliente and item.cliente_email:
        cliente = Cliente.query.filter(Cliente.email.ilike(item.cliente_email)).first()

    if not cliente:
        cliente = Cliente(
            nombre=item.cliente_nombre,
            telefono=item.cliente_telefono,
            email=item.cliente_email,
            notas=f"Convertido desde presupuesto previo #{item.id}",
        )
        db.session.add(cliente)
        db.session.flush()

    coche = Coche.query.get(data.get("coche_id") or item.coche_id) if (data.get("coche_id") or item.coche_id) else None
    matricula = (data.get("matricula") or item.matricula or "").strip().upper()
    if not coche and matricula:
        coche = Coche.query.filter_by(matricula=matricula).first()
        if coche and coche.cliente_id != cliente.id:
            return jsonify({"msg": "Ya existe un coche con esa matrícula asociado a otro cliente"}), 400

    if not coche and matricula:
        marca, modelo = _split_vehicle(item.vehiculo)
        coche = Coche(
            matricula=matricula,
            marca=marca,
            modelo=modelo,
            cliente_id=cliente.id,
            notas=f"Creado desde presupuesto previo #{item.id}",
        )
        db.session.add(coche)
        db.session.flush()

    if coche and coche.cliente_id != cliente.id:
        return jsonify({"msg": "El coche seleccionado no pertenece al cliente"}), 400

    item.cliente_id = cliente.id
    item.coche_id = coche.id if coche else None
    item.estado = EstadoPresupuestoPrevio.convertido.value
    item.actualizado_en = datetime.utcnow()

    try:
        db.session.commit()
    except Exception:
        db.session.rollback()
        return jsonify({"msg": "Error al convertir el presupuesto"}), 500

    return jsonify({
        "presupuesto": item.to_dict(),
        "cliente": cliente.to_dict(),
        "coche": coche.to_dict() if coche else None,
    })


@presupuestos_previos_bp.route("/presupuestos-previos/<int:item_id>/enviar-email", methods=["POST"])
@role_required(*ALLOWED_ROLES)
def enviar_email_presupuesto_previo(item_id):
    item = PresupuestoPrevio.query.get_or_404(item_id)
    data = request.get_json() or {}

    destinatario = (data.get("to") or item.cliente_email or "").strip()
    if not destinatario:
        return jsonify({"msg": "El presupuesto no tiene email de cliente cargado"}), 400

    proyecto = f"SWS-{item.id:02d}"
    asunto = data.get("asunto") or f"Presupuesto {proyecto} · SW Studio"
    cuerpo = data.get("mensaje") or (
        f"Hola {item.cliente_nombre or ''},\n\n"
        f"Te compartimos el presupuesto {proyecto}"
        f"{f' para {item.vehiculo}' if item.vehiculo else ''}.\n"
        f"{f'Inversión estimada: {item.importe_estimado}' if item.importe_estimado else ''}\n\n"
        "Adjuntamos el documento en PDF. Cualquier duda, quedamos atentos.\n\n"
        "SW Studio"
    ).strip()

    adjuntos = []
    aviso_pdf = None
    try:
        claims = get_jwt()
        token_render = create_access_token(
            identity=str(get_jwt_identity()),
            additional_claims={"rol": claims.get("rol"), "email": claims.get("email")},
            expires_delta=timedelta(minutes=2),
        )
        pdf_bytes = generar_pdf_documento(f"/presupuesto-previo/{item.id}/documento", token_render)
        adjuntos.append((f"presupuesto-{proyecto}.pdf", pdf_bytes, "application/pdf"))
    except Exception as e:
        aviso_pdf = str(e)

    enviado = enviar_email(destinatario, asunto, cuerpo, adjuntos=adjuntos)
    if not enviado:
        return jsonify({"msg": "No se pudo enviar el correo. Revisá la configuración SMTP."}), 502

    if aviso_pdf:
        return jsonify({"msg": f"Correo enviado a {destinatario} (sin PDF adjunto: {aviso_pdf})"})
    return jsonify({"msg": f"Correo enviado a {destinatario} con el PDF adjunto"})


@presupuestos_previos_bp.route("/presupuestos-previos/<int:item_id>", methods=["DELETE"])
@role_required("administrador")
def eliminar_presupuesto_previo(item_id):
    item = PresupuestoPrevio.query.get_or_404(item_id)
    db.session.delete(item)
    db.session.commit()
    return jsonify({"msg": "Presupuesto previo eliminado"})


def _split_vehicle(value):
    text = str(value or "").strip()
    if not text:
        return None, None
    parts = text.split(maxsplit=1)
    if len(parts) == 1:
        return parts[0], None
    return parts[0], parts[1]
