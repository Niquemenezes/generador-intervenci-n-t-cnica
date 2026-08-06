"""
Servicio de envío de correos vía SMTP.

Variables de entorno necesarias:
  SMTP_HOST       → Servidor SMTP (ej: smtp.ionos.es)
  SMTP_PORT       → Puerto SMTP (default: 587, STARTTLS)
  SMTP_USER       → Usuario/casilla de autenticación
  SMTP_PASSWORD   → Contraseña de la casilla
  SMTP_FROM       → Dirección remitente (default: SMTP_USER)
  SMTP_FROM_NAME  → Nombre visible del remitente (default: SW Studio)

Si SMTP_HOST, SMTP_USER o SMTP_PASSWORD no están configurados,
el servicio imprime un aviso y retorna False sin lanzar excepción.
"""

import os
import logging
import smtplib
from email.message import EmailMessage

logger = logging.getLogger(__name__)


def enviar_email(destinatario: str, asunto: str, cuerpo_texto: str, adjuntos=None) -> bool:
    """
    Envía un correo en texto plano al destinatario indicado.

    `adjuntos` es una lista opcional de tuplas (nombre_archivo, contenido_bytes, mime_type),
    ej: [("presupuesto-SWS-05.pdf", pdf_bytes, "application/pdf")].

    Retorna True si el envío fue exitoso, False en cualquier otro caso.
    La función nunca lanza excepción para no interrumpir el flujo principal.
    """
    host = os.getenv("SMTP_HOST", "").strip()
    user = os.getenv("SMTP_USER", "").strip()
    password = os.getenv("SMTP_PASSWORD", "").strip()
    port = int(os.getenv("SMTP_PORT", "587").strip() or "587")
    remitente = os.getenv("SMTP_FROM", user).strip()
    remitente_nombre = os.getenv("SMTP_FROM_NAME", "SW Studio").strip()

    if not host or not user or not password:
        logger.info("Email: SMTP_HOST/SMTP_USER/SMTP_PASSWORD no configurados. Se omite envío.")
        return False

    if not destinatario:
        logger.info("Email: destinatario vacío, se omite envío.")
        return False

    msg = EmailMessage()
    msg["Subject"] = asunto
    msg["From"] = f"{remitente_nombre} <{remitente}>"
    msg["To"] = destinatario
    msg.set_content(cuerpo_texto)

    for nombre_archivo, contenido, mime_type in (adjuntos or []):
        maintype, subtype = mime_type.split("/", 1)
        msg.add_attachment(contenido, maintype=maintype, subtype=subtype, filename=nombre_archivo)

    try:
        with smtplib.SMTP(host, port, timeout=10) as server:
            server.starttls()
            server.login(user, password)
            server.send_message(msg)
        logger.info("Email: enviado correctamente a %s", destinatario)
        return True
    except Exception as e:
        logger.warning("Email: error al enviar a %s — %s", destinatario, e)
        return False
