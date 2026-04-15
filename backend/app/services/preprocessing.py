"""
Enhanced Preprocessing Service
- Smarter clause splitting for regulatory documents (numbered sections, headings, paragraphs)
- Page-aware extraction
- OCR fallback detection
- Clause deduplication
- Metadata extraction (title, section numbers)
"""
import re
from typing import List, Dict
import fitz  # PyMuPDF


# ── PDF Extraction ────────────────────────────────────────────────────────────

def extract_text_from_pdf(file_path: str) -> str:
    """Extract text from PDF with page markers for context."""
    try:
        doc = fitz.open(file_path)
        pages = []
        for i, page in enumerate(doc):
            text = page.get_text("text")
            if text.strip():
                pages.append(text)
        doc.close()
        full_text = "\n\n".join(pages)
        # If very little text extracted, it may be a scanned PDF
        if len(full_text.strip()) < 200:
            raise ValueError(
                "PDF appears to be scanned or image-based. "
                "Please use a text-based PDF. OCR support coming soon."
            )
        return full_text
    except fitz.FileDataError:
        raise ValueError("Could not open PDF. File may be corrupted or password-protected.")
    except Exception as e:
        raise ValueError(f"PDF extraction failed: {e}")


# ── Text Cleaning ─────────────────────────────────────────────────────────────

def clean_text(text: str) -> str:
    """Normalize whitespace and remove junk characters."""
    # Normalize unicode spaces
    text = text.replace("\xa0", " ").replace("\u2019", "'").replace("\u2013", "-")
    # Collapse multiple spaces
    text = re.sub(r"[ \t]{2,}", " ", text)
    # Normalize line breaks
    text = re.sub(r"\n{4,}", "\n\n\n", text)
    # Remove page numbers (standalone numbers on their own line)
    text = re.sub(r"^\s*\d{1,3}\s*$", "", text, flags=re.MULTILINE)
    # Remove headers/footers that repeat (short lines < 4 words repeated)
    text = re.sub(r"(\n[^\n]{1,40}\n)(?=.*\1)", "", text, flags=re.DOTALL)
    return text.strip()


# ── Clause Splitting ──────────────────────────────────────────────────────────

# Patterns that indicate the START of a new section/clause
SECTION_PATTERNS = [
    r"^\s*(\d{1,2}\.\d{0,2}\.?\d{0,2})\s+[A-Z][A-Za-z]",     # 1.1 or 1.1.1 Heading
    r"^\s*(Section|Article|Clause|Part|Chapter)\s+\d",          # Section 1, Article 2
    r"^\s*[A-Z]{2,}[A-Z\s]{3,}$",                               # ALL CAPS HEADING
    r"^\s*[A-Z][a-z]+(?:\s+[A-Z][a-z]+){1,4}:$",               # Title Case Heading:
    r"^\s*\(?\d{1,2}\)\s+[A-Z]",                                # (1) or 1) Heading
    r"^\s*[ivxlIVXL]+\.\s+[A-Z]",                               # i. or iv. Roman numeral
]

COMPILED_PATTERNS = [re.compile(p, re.MULTILINE) for p in SECTION_PATTERNS]


def _is_section_boundary(line: str) -> bool:
    """Return True if this line looks like a section heading."""
    line = line.strip()
    if not line or len(line) > 120:
        return False
    return any(p.match(line) for p in COMPILED_PATTERNS)


def split_into_clauses(text: str, min_length: int = 60) -> List[Dict]:
    """
    Split regulatory document text into clause-level chunks.
    Strategy:
    1. Try numbered section detection (e.g., 1.1, 2.3.1)
    2. Fall back to heading detection
    3. Fall back to paragraph splitting
    Returns list of clause dicts with id, title, text, char_count
    """
    text = clean_text(text)
    clauses = _split_by_sections(text, min_length)

    if len(clauses) < 3:
        clauses = _split_by_paragraphs(text, min_length)

    if len(clauses) < 2:
        clauses = _split_by_sentences(text)

    # Deduplicate and finalize
    clauses = _deduplicate(clauses)
    return clauses


def _split_by_sections(text: str, min_length: int) -> List[Dict]:
    """Split by numbered headings like 1.1, 2.3.1"""
    pattern = re.compile(
        r"(?=^\s*(?:\d{1,2}\.){1,3}\s+[A-Z])",
        re.MULTILINE,
    )
    segments = pattern.split(text)
    return _build_clause_list(segments, min_length)


def _split_by_paragraphs(text: str, min_length: int) -> List[Dict]:
    """Split by double newlines (paragraphs)."""
    segments = re.split(r"\n{2,}", text)
    return _build_clause_list(segments, min_length)


def _split_by_sentences(text: str) -> List[Dict]:
    """Last resort: split by sentence groups of 3."""
    sentences = re.split(r"(?<=[.!?])\s+", text)
    groups = []
    for i in range(0, len(sentences), 3):
        chunk = " ".join(sentences[i:i + 3]).strip()
        if len(chunk) > 40:
            groups.append(chunk)
    return _build_clause_list(groups, 40)


def _build_clause_list(segments: List[str], min_length: int) -> List[Dict]:
    clauses = []
    for i, seg in enumerate(segments):
        seg = seg.strip()
        if len(seg) < min_length:
            continue

        lines = [l.strip() for l in seg.split("\n") if l.strip()]
        if not lines:
            continue

        # Title = first non-empty line (truncated)
        title = lines[0][:120]
        if len(title) < 8 and len(lines) > 1:
            title = lines[1][:120]

        # Clean up title — remove trailing colons
        title = title.rstrip(":").strip()

        clauses.append({
            "id": f"C{len(clauses) + 1:03d}",
            "title": title,
            "text": seg[:1200],        # Cap clause length
            "char_count": len(seg),
        })

    return clauses


def _deduplicate(clauses: List[Dict]) -> List[Dict]:
    """Remove duplicate or near-duplicate clauses."""
    seen = set()
    unique = []
    for c in clauses:
        key = c["text"][:100].lower().strip()
        if key not in seen:
            seen.add(key)
            unique.append(c)
    return unique


# ── Document Metadata ─────────────────────────────────────────────────────────

def extract_document_title(text: str) -> str:
    """Try to extract the document title from the first few lines."""
    lines = [l.strip() for l in text.split("\n") if l.strip()][:10]
    for line in lines:
        if 10 < len(line) < 150 and not line[0].isdigit():
            return line
    return "Unknown Document"
