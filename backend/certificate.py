"""Draws the certificate. The signature is private: it is read from SIGNATURE_B64 or backend/private/."""
import base64
import hashlib
import io
import os
from datetime import date
from pathlib import Path

from reportlab.lib.colors import HexColor
from reportlab.lib.pagesizes import A4, landscape
from reportlab.lib.utils import ImageReader
from reportlab.pdfgen import canvas

WINE, CREAM, ROSE = HexColor("#3B0010"), HexColor("#FBF5E9"), HexColor("#BF9491")
SIGNATURE = Path(__file__).parent / "private" / "signature.png"


def signature():
    data = os.getenv("SIGNATURE_B64")
    if data:
        return ImageReader(io.BytesIO(base64.b64decode(data)))
    return ImageReader(str(SIGNATURE)) if SIGNATURE.exists() else None


def draw(name, skill, user_id):
    buf = io.BytesIO()
    width, height = landscape(A4)
    c = canvas.Canvas(buf, pagesize=(width, height))
    c.setTitle(f"NextRole certificate - {skill}")
    c.setFillColor(CREAM)
    c.rect(0, 0, width, height, fill=1, stroke=0)
    c.setStrokeColor(WINE)
    c.setLineWidth(8)
    c.rect(24, 24, width - 48, height - 48)
    c.setStrokeColor(ROSE)
    c.setLineWidth(1.5)
    c.rect(38, 38, width - 76, height - 76)

    def line(text, y, size, font="Times-Roman", colour=WINE):
        while c.stringWidth(text, font, size) > width - 130 and size > 8:
            size -= 1
        c.setFillColor(colour)
        c.setFont(font, size)
        c.drawCentredString(width / 2, y, text)

    # Logo: three rising steps, the climb to the next role
    c.setFillColor(WINE)
    for i in range(3):
        c.roundRect(width / 2 - 25 + i * 18, 500, 14, 16 + i * 13, 3, fill=1, stroke=0)
    line("NextRole", 478, 18, "Helvetica-Bold")
    line("Certificate of Completion", 425, 36, "Times-Bold")
    line("This certificate is proudly presented to", 385, 15)
    line(name, 338, 34, "Times-BoldItalic")
    c.setStrokeColor(ROSE)
    c.line(width / 2 - 200, 326, width / 2 + 200, 326)
    line("in appreciation of their dedication and successful completion of the", 295, 15)
    line(f"{skill} course", 262, 24, "Times-Bold")
    line("on NextRole.", 234, 15)

    image = signature()
    if image:
        c.drawImage(image, width / 2 - 50, 108, 100, 105, preserveAspectRatio=True, mask="auto")
    c.line(width / 2 - 90, 105, width / 2 + 90, 105)
    line("Keerthana", 89, 14, "Helvetica-Bold")
    line("Founder, NextRole", 74, 11, "Helvetica")

    number = hashlib.sha256(f"{user_id}:{skill.lower()}".encode()).hexdigest()[:10].upper()
    c.setFillColor(WINE)
    c.setFont("Helvetica", 9)
    c.drawString(56, 56, f"Issued {date.today():%d %B %Y}")
    c.drawRightString(width - 56, 56, f"Certificate ID NR-{number}")
    c.save()
    return buf.getvalue()
