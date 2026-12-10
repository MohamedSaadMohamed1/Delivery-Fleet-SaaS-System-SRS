import os
import sys
import subprocess
import markdown
import re

BRAIN_DIR = r"C:\Users\lenovo\.gemini\antigravity\brain\03557d6a-7966-403c-81fc-dba09af2630b"
PROJECT_DIR = r"C:\Users\lenovo\Documents\asateel-erp"
CHROME_PATH = r"C:\Program Files\Google\Chrome\Application\chrome.exe"

COMMON_CSS = """
@page {
    size: A4 portrait;
    margin: 18mm 15mm 18mm 15mm;
    @bottom-center {
        content: counter(page);
        font-size: 8pt;
        color: #64748b;
    }
}

* {
    box-sizing: border-box;
    -webkit-print-color-adjust: exact !important;
    print-color-adjust: exact !important;
}

body {
    font-size: 9.5pt;
    line-height: 1.6;
    color: #1e293b;
    background-color: #ffffff;
    margin: 0;
    padding: 0;
}

h1 {
    font-size: 22pt;
    font-weight: 800;
    color: #0f172a;
    border-bottom: 3px solid #0284c7;
    padding-bottom: 6pt;
    margin-top: 0;
    margin-bottom: 12pt;
    page-break-after: avoid;
    break-after: avoid;
}

h2 {
    font-size: 15pt;
    font-weight: 700;
    color: #0f172a;
    border-bottom: 1.5px solid #cbd5e1;
    padding-bottom: 4pt;
    margin-top: 20pt;
    margin-bottom: 10pt;
    page-break-after: avoid;
    break-after: avoid;
}

h3 {
    font-size: 12pt;
    font-weight: 700;
    color: #0369a1;
    margin-top: 14pt;
    margin-bottom: 6pt;
    page-break-after: avoid;
    break-after: avoid;
}

h4 {
    font-size: 10pt;
    font-weight: 600;
    color: #334155;
    margin-top: 10pt;
    margin-bottom: 4pt;
}

p, ul, ol {
    margin-top: 4pt;
    margin-bottom: 8pt;
}

li {
    margin-bottom: 3pt;
}

table {
    width: 100%;
    border-collapse: collapse;
    margin: 14pt 0;
    font-size: 8.5pt;
    page-break-inside: avoid;
    break-inside: avoid;
}

th {
    background-color: #0f172a !important;
    color: #ffffff !important;
    font-weight: 700;
    padding: 7pt 9pt;
    border: 1px solid #0f172a;
}

td {
    padding: 6pt 9pt;
    border: 1px solid #cbd5e1;
    vertical-align: top;
}

tr:nth-child(even) {
    background-color: #f8fafc !important;
}

code {
    font-family: 'Consolas', 'Courier New', monospace;
    font-size: 8.5pt;
    background-color: #f1f5f9;
    color: #0f172a;
    padding: 1.5pt 4pt;
    border-radius: 3pt;
    border: 1px solid #e2e8f0;
}

pre {
    background-color: #0f172a !important;
    color: #f8fafc !important;
    padding: 10pt 12pt;
    border-radius: 6pt;
    font-family: 'Consolas', 'Courier New', monospace;
    font-size: 8pt;
    line-height: 1.45;
    white-space: pre-wrap;
    word-break: break-all;
    margin: 10pt 0;
    page-break-inside: avoid;
    break-inside: avoid;
}

pre code {
    background-color: transparent !important;
    color: inherit !important;
    padding: 0 !important;
    border: none !important;
    font-size: inherit !important;
}

/* Styled Spec Blocks */
.spec-card {
    background-color: #f8fafc !important;
    border: 1px solid #cbd5e1;
    border-radius: 6pt;
    padding: 10pt 12pt;
    margin: 12pt 0;
    font-family: 'Consolas', 'Courier New', monospace;
    font-size: 8.2pt;
    line-height: 1.45;
    page-break-inside: avoid;
    break-inside: avoid;
    white-space: pre-wrap;
    word-break: break-word;
    color: #0f172a;
}

.diagram-card {
    background-color: #f8fafc !important;
    border: 1px solid #94a3b8;
    border-radius: 6pt;
    padding: 10pt 12pt;
    margin: 12pt 0;
    font-family: 'Consolas', monospace;
    font-size: 8pt;
    line-height: 1.4;
    page-break-inside: avoid;
    break-inside: avoid;
}

.diagram-badge {
    display: inline-block;
    background-color: #0284c7;
    color: #ffffff;
    font-size: 7.5pt;
    font-weight: 700;
    padding: 2pt 6pt;
    border-radius: 3pt;
    margin-bottom: 6pt;
    text-transform: uppercase;
}

.header-banner {
    background: linear-gradient(135deg, #0f172a 0%, #1e293b 100%) !important;
    color: #ffffff;
    padding: 18pt 20pt;
    border-radius: 8pt;
    margin-bottom: 22pt;
    border-left: 6px solid #0284c7;
    page-break-inside: avoid;
    break-inside: avoid;
}

.header-banner.rtl {
    border-left: none;
    border-right: 6px solid #0284c7;
}

.header-banner h1 {
    color: #ffffff !important;
    border-bottom: none !important;
    margin-bottom: 6pt !important;
    font-size: 20pt !important;
}

.header-banner p {
    color: #94a3b8;
    margin: 2pt 0;
    font-size: 9pt;
}

.meta-tags {
    display: flex;
    flex-wrap: wrap;
    gap: 6pt;
    margin-top: 10pt;
}

.meta-tag {
    background-color: rgba(255, 255, 255, 0.12);
    color: #38bdf8;
    padding: 2pt 8pt;
    border-radius: 4pt;
    font-size: 8pt;
    font-weight: 600;
    border: 1px solid rgba(56, 189, 248, 0.3);
}

hr {
    border: none;
    border-top: 1px solid #cbd5e1;
    margin: 18pt 0;
}
"""

ENGLISH_CSS = """
body {
    font-family: 'Segoe UI', 'Calibri', 'Arial', sans-serif;
    direction: ltr;
    text-align: left;
}
th {
    text-align: left;
}
.spec-card {
    border-left: 5px solid #0284c7;
}
"""

ARABIC_CSS = """
body {
    font-family: 'Segoe UI', 'Tahoma', 'Arial', sans-serif;
    direction: rtl;
    text-align: right;
}
th {
    text-align: right;
}
.spec-card {
    border-right: 5px solid #0284c7;
}
"""

def clean_markdown_and_convert(md_text, is_arabic=False):
    # Process mermaid blocks to styled diagram pre blocks
    def mermaid_replacer(match):
        content = match.group(1).strip()
        badge_text = "مخطط هيكلي ومعماري (Architecture Diagram)" if is_arabic else "System Architecture Diagram"
        return f'<div class="diagram-card"><span class="diagram-badge">{badge_text}</span><pre style="margin:4pt 0; padding:0; background:transparent!important; color:#0f172a!important;"><code>{content}</code></pre></div>'

    processed_md = re.sub(r'```mermaid\s*\n(.*?)\n```', mermaid_replacer, md_text, flags=re.DOTALL)

    # Process spec blocks to styled spec card blocks
    def spec_replacer(match):
        content = match.group(1).strip()
        return f'<div class="spec-card">{content}</div>'

    processed_md = re.sub(r'```spec\s*\n(.*?)\n```', spec_replacer, processed_md, flags=re.DOTALL)

    html_content = markdown.markdown(
        processed_md,
        extensions=['tables', 'fenced_code', 'nl2br']
    )
    return html_content

def build_full_html(html_body, is_arabic=False):
    lang = "ar" if is_arabic else "en"
    dir_attr = "rtl" if is_arabic else "ltr"
    specific_css = ARABIC_CSS if is_arabic else ENGLISH_CSS
    title = "نظام أساطيل - وثيقة مواصفات متطلبات البرمجيات (SRS)" if is_arabic else "Asateel ERP - Software Requirements Specification (SRS)"

    doc = f"""<!DOCTYPE html>
<html lang="{lang}" dir="{dir_attr}">
<head>
<meta charset="utf-8">
<title>{title}</title>
<style>
{COMMON_CSS}
{specific_css}
</style>
</head>
<body>
{html_body}
</body>
</html>
"""
    return doc

def convert_to_pdf(html_path, pdf_path):
    cmd = [
        CHROME_PATH,
        "--headless=new",
        "--disable-gpu",
        "--no-pdf-header-footer",
        f"--print-to-pdf={pdf_path}",
        html_path
    ]
    print(f"Executing: {' '.join(cmd)}")
    result = subprocess.run(cmd, capture_output=True, text=True)
    if os.path.exists(pdf_path) and os.path.getsize(pdf_path) > 0:
        print(f"SUCCESS: Generated {pdf_path} ({os.path.getsize(pdf_path):,} bytes)")
        return True
    else:
        print(f"FAILED to generate {pdf_path}. Stderr: {result.stderr}")
        return False

def main():
    print("=== Asateel ERP SRS PDF Generator ===")
    
    # 1. English Version
    en_md_path = os.path.join(BRAIN_DIR, "asateel_erp_srs.md")
    en_html_path = os.path.join(PROJECT_DIR, "scripts", "asateel_erp_srs_en.html")
    en_pdf_proj = os.path.join(PROJECT_DIR, "asateel_erp_srs_en.pdf")
    en_pdf_brain = os.path.join(BRAIN_DIR, "asateel_erp_srs_en.pdf")

    with open(en_md_path, "r", encoding="utf-8") as f:
        en_md = f.read()

    en_body = clean_markdown_and_convert(en_md, is_arabic=False)
    en_html = build_full_html(en_body, is_arabic=False)

    with open(en_html_path, "w", encoding="utf-8") as f:
        f.write(en_html)

    print(f"Wrote English HTML to {en_html_path}")
    convert_to_pdf(en_html_path, en_pdf_proj)
    if os.path.exists(en_pdf_proj):
        import shutil
        shutil.copy2(en_pdf_proj, en_pdf_brain)
        print(f"Copied English PDF to {en_pdf_brain}")

    # 2. Arabic Version
    ar_md_path = os.path.join(BRAIN_DIR, "asateel_erp_srs_ar.md")
    ar_html_path = os.path.join(PROJECT_DIR, "scripts", "asateel_erp_srs_ar.html")
    ar_pdf_proj = os.path.join(PROJECT_DIR, "asateel_erp_srs_ar.pdf")
    ar_pdf_brain = os.path.join(BRAIN_DIR, "asateel_erp_srs_ar.pdf")

    with open(ar_md_path, "r", encoding="utf-8") as f:
        ar_md = f.read()

    ar_body = clean_markdown_and_convert(ar_md, is_arabic=True)
    ar_html = build_full_html(ar_body, is_arabic=True)

    with open(ar_html_path, "w", encoding="utf-8") as f:
        f.write(ar_html)

    print(f"Wrote Arabic HTML to {ar_html_path}")
    convert_to_pdf(ar_html_path, ar_pdf_proj)
    if os.path.exists(ar_pdf_proj):
        import shutil
        shutil.copy2(ar_pdf_proj, ar_pdf_brain)
        print(f"Copied Arabic PDF to {ar_pdf_brain}")

    print("\n=== PDF Conversion Complete ===")

if __name__ == "__main__":
    main()
