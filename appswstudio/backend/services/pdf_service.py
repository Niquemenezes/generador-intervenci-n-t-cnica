"""
Generación de PDF a partir de las páginas de documentos del frontend
(presupuesto previo, dossier, orden de servicio), usando un navegador
headless (Playwright) que renderiza la misma vista que ve el usuario.

Variables de entorno necesarias:
  FRONTEND_INTERNAL_URL → URL desde la que el backend puede alcanzar
                           al frontend (default: http://localhost:3000)
"""

import logging
import os

from playwright.sync_api import sync_playwright

logger = logging.getLogger(__name__)


def generar_pdf_documento(path: str, token: str) -> bytes:
    """
    Abre `path` (ej: /presupuesto-previo/5/documento) en un navegador headless
    autenticado con `token`, y devuelve el PDF resultante como bytes.

    Lanza excepción si algo falla — el llamador decide cómo degradar.
    """
    frontend_url = os.getenv("FRONTEND_INTERNAL_URL", "http://localhost:3000").rstrip("/")

    with sync_playwright() as p:
        browser = p.chromium.launch()
        try:
            page = browser.new_page()
            # Cualquier página del mismo origen sirve para poder escribir en localStorage.
            page.goto(f"{frontend_url}/login", wait_until="domcontentloaded")
            page.evaluate("(t) => localStorage.setItem('token', t)", token)

            page.goto(f"{frontend_url}{path}", wait_until="networkidle")
            page.wait_for_selector("#printArea", timeout=15000)

            page.emulate_media(media="print")
            pdf_bytes = page.pdf(
                format="A4",
                print_background=True,
                margin={"top": "0", "bottom": "0", "left": "0", "right": "0"},
            )
            return pdf_bytes
        finally:
            browser.close()
