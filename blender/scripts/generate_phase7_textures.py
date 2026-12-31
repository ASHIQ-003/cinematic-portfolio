import os
from PIL import Image, ImageDraw, ImageFont

OUT_DIR = os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), "textures")
os.makedirs(OUT_DIR, exist_ok=True)


def get_font(size: int, bold: bool = False):
    candidates = [
        "C:/Windows/Fonts/segoeuib.ttf" if bold else "C:/Windows/Fonts/segoeui.ttf",
        "C:/Windows/Fonts/arialbd.ttf" if bold else "C:/Windows/Fonts/arial.ttf",
        "C:/Windows/Fonts/consolab.ttf" if bold else "C:/Windows/Fonts/consola.ttf",
    ]
    for path in candidates:
        if os.path.exists(path):
            return ImageFont.truetype(path, size)
    return ImageFont.load_default()


def get_mono(size: int, bold: bool = False):
    candidates = [
        "C:/Windows/Fonts/consolab.ttf" if bold else "C:/Windows/Fonts/consola.ttf",
        "C:/Windows/Fonts/arial.ttf",
    ]
    for path in candidates:
        if os.path.exists(path):
            return ImageFont.truetype(path, size)
    return ImageFont.load_default()


def make_parityx_en():
    w, h = 1024, 1320
    img = Image.new("RGB", (w, h), (242, 240, 234))
    d = ImageDraw.Draw(img)

    # Subtle paper border & header band
    d.rectangle([38, 38, w - 38, h - 38], outline=(205, 200, 190), width=3)
    d.rectangle([64, 68, w - 64, 148], fill=(24, 28, 36))
    d.text((92, 90), "PARITYX · SOURCE DOCUMENT (EN)", fill=(245, 247, 250), font=get_font(28, True))
    d.text((w - 250, 96), "REV 2.4 · SEC-A", fill=(255, 85, 56), font=get_mono(22, True))

    d.text((74, 186), "SECTION 3 — OPTIMIZATION & STABILITY CONDITIONS", fill=(22, 26, 34), font=get_font(26, True))
    d.line([(74, 230), (w - 74, 230)], fill=(180, 176, 168), width=2)

    body = [
        "3.1  Consider a convex objective over feasible parameter space X.",
        "     Under bounded step size eta > 0, the surrogate residual satisfies:",
        "",
        "3.2  Theorem (Non-Negative Margin Invariant):",
        "     For every valid sample x in domain D, the verified bound holds:",
    ]
    y = 264
    for line in body:
        d.text((74, y), line, fill=(44, 48, 56), font=get_font(24))
        y += 46

    # Highlighted invariant block (target for macro camera shot)
    d.rectangle([74, 520, w - 74, 650], fill=(230, 234, 240), outline=(42, 54, 72), width=3)
    d.text((104, 538), "EQUATION (3.2) · VERIFIED SOURCE INVARIANT", fill=(70, 82, 102), font=get_mono(20, True))
    d.text((104, 578), "FOR ALL x in D :   f(x)  >=  0", fill=(15, 20, 28), font=get_mono(38, True))

    y = 696
    extra = [
        "3.3  Boundary Case: Equality f(x) = 0 MUST remain permitted",
        "     during gradient projection onto the constraint simplex.",
        "",
        "3.4  Table A — Tolerances (Illustrative Sample)",
    ]
    for line in extra:
        d.text((74, y), line, fill=(44, 48, 56), font=get_font(24))
        y += 46

    # Clean table
    tx, ty, tw = 74, 900, w - 148
    d.rectangle([tx, ty, tx + tw, ty + 230], outline=(160, 158, 152), width=2)
    d.rectangle([tx, ty, tx + tw, ty + 54], fill=(224, 222, 214))
    cols = [("CLAUSE", 24), ("SYMBOL", 240), ("CONSTRAINT", 480), ("STATUS", 730)]
    for label, ox in cols:
        d.text((tx + ox, ty + 14), label, fill=(30, 34, 42), font=get_mono(20, True))
    rows = [
        ("C-01", "eta", "eta > 0", "SOURCE"),
        ("C-02", "f(x)", "f(x) >= 0", "ANCHOR"),
        ("C-03", "norm", "||g|| <= L", "SOURCE"),
    ]
    for ri, row in enumerate(rows):
        ry = ty + 56 + ri * 58
        d.line([(tx, ry), (tx + tw, ry)], fill=(200, 198, 192), width=2)
        for ci, val in enumerate(row):
            d.text((tx + cols[ci][1], ry + 16), val, fill=(40, 44, 52), font=get_mono(22))

    d.text((74, h - 98), "ILLUSTRATIVE BILINGUAL VERIFICATION SAMPLE · PARITYX ENGINE", fill=(115, 118, 124), font=get_mono(18))
    d.text((w - 170, h - 98), "PAGE 1/1", fill=(115, 118, 124), font=get_mono(18))
    img.save(os.path.join(OUT_DIR, "parityx_en.png"))


def make_parityx_target():
    w, h = 1024, 1320
    img = Image.new("RGB", (w, h), (239, 236, 229))
    d = ImageDraw.Draw(img)

    d.rectangle([38, 38, w - 38, h - 38], outline=(205, 196, 188), width=3)
    d.rectangle([64, 68, w - 64, 148], fill=(32, 22, 24))
    d.text((92, 90), "PARITYX · TRANSLATED EDITION (TARGET)", fill=(248, 245, 244), font=get_font(27, True))
    d.text((w - 250, 96), "DRIFT CHECK", fill=(255, 65, 36), font=get_mono(22, True))

    d.text((74, 186), "SECTION 3 — TRANSLATED STABILITY SPECIFICATION", fill=(28, 22, 24), font=get_font(26, True))
    d.line([(74, 230), (w - 74, 230)], fill=(186, 174, 170), width=2)

    body = [
        "3.1  Consider a convex objective over feasible parameter space X.",
        "     Under bounded step size eta > 0, the surrogate residual satisfies:",
        "",
        "3.2  Theorem (Strict Margin — ALTERED IN TRANSLATION):",
        "     Translated output silently tightened >= into strict > :",
    ]
    y = 264
    for line in body:
        d.text((74, y), line, fill=(48, 42, 42), font=get_font(24))
        y += 46

    # Vermilion discrepancy callout box
    d.rectangle([74, 520, w - 74, 650], fill=(255, 232, 226), outline=(255, 59, 29), width=5)
    d.text((104, 538), "EQUATION (3.2) · SEMANTIC DRIFT DETECTED [!]", fill=(210, 38, 16), font=get_mono(20, True))
    d.text((104, 578), "FOR ALL x in D :   f(x)  >   0   [!] ", fill=(195, 26, 12), font=get_mono(38, True))

    y = 696
    extra = [
        "3.3  Risk: Boundary solution f(x) = 0 is INVALIDLY excluded",
        "     due to symbol substitution (>= dropped to >).",
        "",
        "3.4  Alignment Audit Summary (Illustrative)",
    ]
    for line in extra:
        d.text((74, y), line, fill=(48, 42, 42), font=get_font(24))
        y += 46

    tx, ty, tw = 74, 900, w - 148
    d.rectangle([tx, ty, tx + tw, ty + 230], outline=(180, 150, 145), width=2)
    d.rectangle([tx, ty, tx + tw, ty + 54], fill=(232, 214, 210))
    cols = [("CLAUSE", 24), ("SYMBOL", 240), ("TARGET", 480), ("AUDIT", 730)]
    for label, ox in cols:
        d.text((tx + ox, ty + 14), label, fill=(36, 26, 26), font=get_mono(20, True))
    rows = [
        ("C-01", "eta", "eta > 0", "MATCH"),
        ("C-02", "f(x)", "f(x) > 0", "DRIFT [!]"),
        ("C-03", "norm", "||g|| <= L", "MATCH"),
    ]
    for ri, row in enumerate(rows):
        ry = ty + 56 + ri * 58
        if ri == 1:
            d.rectangle([tx + 2, ry + 2, tx + tw - 2, ry + 56], fill=(255, 232, 226))
        d.line([(tx, ry), (tx + tw, ry)], fill=(205, 190, 188), width=2)
        for ci, val in enumerate(row):
            col = (210, 38, 16) if ri == 1 and ci >= 2 else (44, 38, 38)
            d.text((tx + cols[ci][1], ry + 16), val, fill=col, font=get_mono(22, ri == 1 and ci >= 2))

    d.text((74, h - 98), "PARITYX SYMBOLIC INVARIANT DIFF · ILLUSTRATIVE", fill=(140, 100, 96), font=get_mono(18))
    d.text((w - 170, h - 98), "FLAGGED", fill=(210, 38, 16), font=get_mono(18, True))
    img.save(os.path.join(OUT_DIR, "parityx_target.png"))


def make_loantrack_invoice():
    w, h = 1024, 1320
    img = Image.new("RGB", (w, h), (245, 246, 248))
    d = ImageDraw.Draw(img)

    # Outer receipt border & top header
    d.rectangle([34, 34, w - 34, h - 34], outline=(198, 204, 214), width=3)
    d.rectangle([62, 62, w - 62, 186], fill=(16, 22, 34))
    d.text((92, 86), "KAVERI AGRO EQUIPMENTS", fill=(255, 255, 255), font=get_font(34, True))
    d.text((92, 134), "GSTIN: 33AABCU9603R1ZM  ·  TAX INVOICE (DEMO)", fill=(165, 185, 212), font=get_mono(20))
    d.text((w - 280, 96), "INV #LT-4821", fill=(255, 85, 56), font=get_mono(28, True))

    # Meta row with OCR box styling
    d.rectangle([62, 222, w - 62, 356], fill=(235, 239, 245), outline=(56, 130, 206), width=3)
    d.text((88, 244), "BORROWER:  DEMO FARMERS CO-OP UNIT", fill=(22, 28, 38), font=get_mono(22, True))
    d.text((88, 284), "SANCTION:  AGRICULTURAL MACHINERY", fill=(22, 28, 38), font=get_mono(22))
    d.text((88, 320), "SHA256:    9F4C...A821 (UNIQUE)", fill=(26, 128, 86), font=get_mono(20, True))

    # Line items table
    ty = 398
    d.rectangle([62, ty, w - 62, ty + 54], fill=(28, 36, 52))
    d.text((88, ty + 14), "ITEM DESCRIPTION", fill=(255, 255, 255), font=get_mono(20, True))
    d.text((590, ty + 14), "QTY", fill=(255, 255, 255), font=get_mono(20, True))
    d.text((740, ty + 14), "AMOUNT (INR)", fill=(255, 255, 255), font=get_mono(20, True))

    items = [
        ("6FT HEAVY ROTAVATOR UNIT", "01", "3,85,000.00"),
        ("PTO SHAFT & HITCH KIT", "01", "42,500.00"),
        ("FIELD DELIVERY & SETUP", "01", "16,500.00"),
        ("CGST / SGST (ASSESSED)", "—", "41,000.00"),
    ]
    for idx, (desc, qty, amt) in enumerate(items):
        ry = ty + 56 + idx * 78
        d.rectangle([62, ry, w - 62, ry + 76], fill=(252, 252, 254) if idx % 2 == 0 else (240, 242, 246), outline=(215, 220, 228), width=2)
        d.text((88, ry + 24), desc, fill=(28, 32, 42), font=get_font(24, idx == 0))
        d.text((600, ry + 24), qty, fill=(44, 50, 62), font=get_mono(24))
        d.text((740, ry + 24), amt, fill=(20, 26, 36), font=get_mono(24, True))

    # Total callout box (OCR target)
    tot_y = 810
    d.rectangle([470, tot_y, w - 62, tot_y + 110], fill=(255, 236, 230), outline=(255, 59, 29), width=5)
    d.text((498, tot_y + 16), "TOTAL DISBURSED AMOUNT", fill=(180, 42, 20), font=get_mono(20, True))
    d.text((498, tot_y + 48), "INR 4,85,000.00", fill=(20, 22, 28), font=get_mono(36, True))

    # Stamp & Barcode strip
    d.rectangle([62, 810, 410, 920], outline=(24, 134, 88), width=4)
    d.text((92, 832), "LOANTRACK AUDIT", fill=(24, 134, 88), font=get_mono(24, True))
    d.text((92, 870), "PURPOSE MATCHED", fill=(24, 134, 88), font=get_mono(22))

    # Simulated barcode
    bx = 68
    by = 1010
    for i in range(62):
        bw = 4 if (i * 7 + 3) % 3 == 0 else (8 if i % 5 == 0 else 2)
        if i % 2 == 0 or i % 7 == 0:
            d.rectangle([bx, by, bx + bw, by + 110], fill=(24, 28, 36))
        bx += bw + 6
        if bx > w - 80:
            break

    d.text((62, h - 102), "ILLUSTRATIVE INVOICE FOR OCR / EVIDENCE EXTRACTION PIPELINE", fill=(110, 118, 132), font=get_mono(18))
    img.save(os.path.join(OUT_DIR, "loantrack_invoice.png"))


def make_foodbiz_sign():
    w, h = 1024, 384
    img = Image.new("RGB", (w, h), (24, 26, 30))
    d = ImageDraw.Draw(img)
    d.rectangle([16, 16, w - 16, h - 16], outline=(255, 59, 29), width=4)
    d.text((70, 96), "SPICE & GRAIN KITCHEN", fill=(248, 246, 240), font=get_font(64, True))
    d.text((74, 196), "FOODBIZ AI  ·  REGULATORY COMPLIANCE DEMO", fill=(255, 112, 86), font=get_mono(28, True))
    d.text((74, 264), "TURNOVER TIER: STATE / CENTRAL  ·  FSSAI PATHWAY", fill=(176, 184, 196), font=get_mono(22))
    img.save(os.path.join(OUT_DIR, "foodbiz_sign.png"))


def make_organbridge_map():
    w, h = 1024, 1024
    img = Image.new("RGB", (w, h), (20, 24, 31))
    d = ImageDraw.Draw(img)

    # Subtle urban blocks
    for i in range(0, w, 128):
        d.line([(i, 0), (i, h)], fill=(42, 48, 60), width=14)
        d.line([(0, i), (w, i)], fill=(42, 48, 60), width=14)
    for i in range(64, w, 128):
        d.line([(i, 0), (i, h)], fill=(30, 35, 44), width=5)
        d.line([(0, i), (w, i)], fill=(30, 35, 44), width=5)

    # River / canal band
    d.polygon([(0, 620), (340, 510), (700, 440), (1024, 310), (1024, 395), (700, 520), (340, 590), (0, 700)], fill=(18, 42, 62))
    # Bridge highlights
    for bx in [256, 512, 768]:
        d.line([(bx, 340), (bx, 680)], fill=(78, 86, 100), width=20)
    img.save(os.path.join(OUT_DIR, "organbridge_city_map.png"))


if __name__ == "__main__":
    make_parityx_en()
    make_parityx_target()
    make_loantrack_invoice()
    make_foodbiz_sign()
    make_organbridge_map()
    print("Phase 7 textures generated in:", OUT_DIR)
