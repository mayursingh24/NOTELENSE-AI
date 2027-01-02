"""
NoteLense - AI Notes Analyzer
Backend: Flask + Google Gemini AI + OCR
Developer: Mayur Kumar Singh
"""

import os
import re
import json
import time
import shutil
import unicodedata
from functools import wraps
from urllib.request import Request, urlopen
from urllib.parse import urlparse, unquote, quote

from flask import Flask, render_template, request, jsonify, redirect, url_for, session, flash
from werkzeug.utils import secure_filename
from werkzeug.security import generate_password_hash, check_password_hash
from dotenv import load_dotenv

# ---- Text extraction libraries ----
import PyPDF2
import docx
from pdf2image import convert_from_path
import pytesseract
from PIL import Image, ImageOps, ImageFilter

# ---- Gemini AI ----
from google import genai
from google.genai import types

# ---- Database Engines (MySQL + SQLite Fallback) ----
import sqlite3
from urllib.parse import urlparse, unquote

try:
    import mysql.connector
    from mysql.connector import Error as MySQLError
except ImportError:
    mysql = None
    MySQLError = Exception


# =========================================================
# CONFIG
# =========================================================

load_dotenv()

app = Flask(__name__)
app.secret_key = os.getenv("SECRET_KEY", "notelense-dev-secret-key")

BASE_DIR = os.path.dirname(os.path.abspath(__file__))
UPLOAD_FOLDER = os.path.join(BASE_DIR, "uploads")
app.config["UPLOAD_FOLDER"] = UPLOAD_FOLDER
app.config["MAX_CONTENT_LENGTH"] = 20 * 1024 * 1024  # 20 MB

ALLOWED_EXTENSIONS = {"pdf", "docx", "txt", "png", "jpg", "jpeg"}

DB_ENGINE = "none"  # "mysql" or "sqlite"
SQLITE_DB_PATH = os.path.join(UPLOAD_FOLDER, "notelense.db")

def get_db_config():
    """Extract MySQL config supporting both standard and Railway environment variables."""
    host = os.getenv("MYSQL_HOST") or os.getenv("MYSQLHOST") or "localhost"
    port_str = os.getenv("MYSQL_PORT") or os.getenv("MYSQLPORT") or "3306"
    try:
        port = int(port_str)
    except (ValueError, TypeError):
        port = 3306
    user = os.getenv("MYSQL_USER") or os.getenv("MYSQLUSER") or "root"
    password = os.getenv("MYSQL_PASSWORD") or os.getenv("MYSQLPASSWORD") or ""
    
    # Railway MySQL default database is 'railway'; local default is 'notelense'
    default_db = "railway" if (os.getenv("MYSQLHOST") or os.getenv("MYSQL_URL") or os.getenv("MYSQL_PRIVATE_URL")) else "notelense"
    database = os.getenv("MYSQL_DATABASE") or os.getenv("MYSQLDATABASE") or default_db
    
    timeout_str = os.getenv("MYSQL_CONNECTION_TIMEOUT", "2")
    try:
        timeout = int(timeout_str)
    except (ValueError, TypeError):
        timeout = 2

    # Support all full connection URL variants from Railway, Render, etc.
    db_url = (
        os.getenv("MYSQL_URL")
        or os.getenv("MYSQL_PRIVATE_URL")
        or os.getenv("MYSQL_PUBLIC_URL")
        or os.getenv("DATABASE_URL")
        or os.getenv("DATABASE_PUBLIC_URL")
        or os.getenv("DATABASE_PRIVATE_URL")
    )
    if db_url and ("mysql" in db_url or "://" in db_url):
        try:
            parsed = urlparse(db_url)
            if parsed.hostname:
                host = parsed.hostname
            if parsed.port:
                port = parsed.port
            if parsed.username:
                user = unquote(parsed.username)
            if parsed.password:
                password = unquote(parsed.password)
            dbname = parsed.path.lstrip("/")
            if dbname:
                database = unquote(dbname)
        except Exception:
            pass

    return {
        "host": host,
        "port": port,
        "user": user,
        "password": password,
        "database": database,
        "connection_timeout": timeout,
    }


DB_CONFIG = get_db_config()

db_ready = False

def resolve_executable_path(executable_name, env_var_name, default_locations=None):
    """Resolve an executable path from env vars, PATH, or common install locations."""
    env_value = os.getenv(env_var_name)
    candidates = []

    if env_value:
        candidates.append(env_value)

    if os.name == "nt":
        candidates.extend([executable_name, executable_name + ".exe"])
    else:
        candidates.append(executable_name)

    for default_location in default_locations or []:
        candidates.append(default_location)

    for candidate in candidates:
        if not candidate:
            continue

        if os.path.isfile(candidate):
            return candidate

        if os.path.isdir(candidate):
            for suffix in (executable_name, executable_name + ".exe"):
                exe_path = os.path.join(candidate, suffix)
                if os.path.isfile(exe_path):
                    return exe_path

        resolved = shutil.which(candidate)
        if resolved:
            return resolved

    return None


def resolve_poppler_path():
    """Return a Poppler bin directory, or None if pdftoppm is only on PATH/missing."""
    env_value = os.getenv("POPPLER_PATH")
    executable_name = "pdftoppm.exe" if os.name == "nt" else "pdftoppm"
    candidates = [
        env_value,
        os.path.join(BASE_DIR, "poppler", "Library", "bin"),
        os.path.join(BASE_DIR, "poppler", "bin"),
        os.path.join(BASE_DIR, "poppler"),
        r"C:\poppler\poppler-26.02.0\Library\bin",
        r"C:\poppler\Library\bin",
        r"C:\poppler\bin",
        r"C:\poppler",
    ]

    for candidate in candidates:
        if not candidate:
            continue

        if os.path.isfile(candidate):
            parent_dir = os.path.dirname(candidate)
            if os.path.basename(candidate).lower() in ("pdftoppm", "pdftoppm.exe"):
                return parent_dir

        if os.path.isdir(candidate):
            pdftoppm_path = os.path.join(candidate, executable_name)
            if os.path.isfile(pdftoppm_path):
                return candidate

    return None


TESSERACT_PATH = resolve_executable_path(
    "tesseract",
    "TESSERACT_PATH",
    default_locations=[
        r"C:\Program Files\Tesseract-OCR\tesseract.exe",
        r"C:\Program Files (x86)\Tesseract-OCR\tesseract.exe",
        "/usr/bin/tesseract",
        "/usr/local/bin/tesseract",
    ],
)

if TESSERACT_PATH:
    pytesseract.pytesseract.tesseract_cmd = TESSERACT_PATH
    print(f"Tesseract configured at {TESSERACT_PATH}.")
else:
    print("WARNING: Tesseract was not found. OCR for images/scanned PDFs will be unavailable until Tesseract is installed or TESSERACT_PATH is set.")

POPPLER_PATH = resolve_poppler_path()

# Verify Poppler is accessible
if POPPLER_PATH:
    print(f"Poppler configured at {POPPLER_PATH}.")
elif shutil.which("pdftoppm"):
    print("Poppler found on PATH.")
else:
    print("WARNING: Poppler ('pdftoppm') not found. "
          "Scanned PDF OCR will fail until Poppler is properly installed or POPPLER_PATH is set.")

def resolve_model_name():
    """Return active Gemini model, defaulting to gemini-3.5-flash for high availability."""
    model = (os.getenv("GEMINI_MODEL") or "").strip()
    unsupported_or_overloaded = ("gemini-2.5", "gemini-2.0", "gemini-1.5", "gemini-3.8")
    if not model or any(model.startswith(prefix) for prefix in unsupported_or_overloaded):
        return "gemini-3.5-flash"
    return model


def get_candidate_models(primary_model=None):
    """Return deduplicated prioritized Gemini model IDs for automatic failover."""
    candidates = [
        primary_model or resolve_model_name(),
        "gemini-3.5-flash",
        "gemini-3.6-flash",
        "gemini-flash-lite-latest",
        "gemini-3.5-flash-lite",
        "gemini-flash-latest",
        "gemini-3.1-flash-lite",
    ]
    seen = set()
    ordered = []
    for m in candidates:
        if m and m not in seen:
            seen.add(m)
            ordered.append(m)
    return ordered


def generate_with_gemini_fallback(active_client, contents, use_search=False, config=None, primary_model=None):
    """Try multiple Gemini models in order so transient 503/429 spikes on one model do not fail the request."""
    last_err = None
    for model_name in get_candidate_models(primary_model):
        if use_search:
            try:
                resp = active_client.models.generate_content(
                    model=model_name,
                    contents=contents,
                    config=types.GenerateContentConfig(tools=[{"google_search": {}}]),
                )
                if resp and (resp.text or "").strip():
                    return resp, model_name
            except Exception as search_err:
                last_err = search_err
                print(f"Web-grounded call on {model_name} failed ({search_err}); trying direct generation...")
        try:
            kwargs = {"model": model_name, "contents": contents}
            if config is not None:
                kwargs["config"] = config
            resp = active_client.models.generate_content(**kwargs)
            if resp and (resp.text or "").strip():
                return resp, model_name
        except Exception as model_err:
            last_err = model_err
            print(f"Model {model_name} failed ({model_err}); trying next fallback model...")
    if last_err is not None:
        raise last_err
    raise RuntimeError("All Gemini models returned an empty response.")


GEMINI_API_KEY = os.getenv("GEMINI_API_KEY")
client = genai.Client(api_key=GEMINI_API_KEY) if GEMINI_API_KEY else None
if not GEMINI_API_KEY:
    print("WARNING: GEMINI_API_KEY not found. The app will use the local fallback generator.")
GEMINI_MODEL = resolve_model_name()
os.makedirs(UPLOAD_FOLDER, exist_ok=True)


# =========================================================
# HELPERS
# =========================================================

def allowed_file(filename):
    """Check whether the uploaded file has a supported extension."""
    return "." in filename and filename.rsplit(".", 1)[1].lower() in ALLOWED_EXTENSIONS


def get_db_connection(use_database=True):
    """Create a MySQL connection, dynamically reading config and supporting cloud environments."""
    if mysql is None:
        raise RuntimeError("mysql-connector-python is not installed.")

    config = get_db_config()
    if not use_database:
        config.pop("database", None)

    return mysql.connector.connect(**config)


def get_sqlite_connection():
    """Create a thread-safe connection to the local persistent SQLite database."""
    os.makedirs(os.path.dirname(SQLITE_DB_PATH), exist_ok=True)
    conn = sqlite3.connect(SQLITE_DB_PATH, timeout=15.0)
    conn.row_factory = sqlite3.Row
    return conn


def init_database():
    """Create the NoteLense database and tables. Tries MySQL first, then falls back seamlessly to SQLite."""
    global db_ready, DB_ENGINE

    config = get_db_config()
    db_name = config.get("database", "notelense")
    host = config.get("host", "localhost")

    # Attempt MySQL if credentials/host suggest MySQL is configured
    has_mysql_env = bool(
        os.getenv("MYSQL_HOST")
        or os.getenv("MYSQLHOST")
        or os.getenv("MYSQL_URL")
        or os.getenv("MYSQL_PRIVATE_URL")
        or os.getenv("DATABASE_URL")
    )
    
    if mysql is not None and (has_mysql_env or host != "localhost"):
        is_railway_mysql = bool(os.getenv("RAILWAY_ENVIRONMENT") or "railway.internal" in str(host))
        max_attempts = 5 if is_railway_mysql else 1
        last_mysql_err = None
        for attempt in range(1, max_attempts + 1):
            try:
                conn = get_db_connection(use_database=True)
                cursor = conn.cursor()
                cursor.execute("""
                    CREATE TABLE IF NOT EXISTS users (
                        id INT AUTO_INCREMENT PRIMARY KEY,
                        name VARCHAR(120) NOT NULL,
                        email VARCHAR(255) NOT NULL UNIQUE,
                        password_hash VARCHAR(255) NOT NULL,
                        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
                    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
                """)
                cursor.execute("""
                    CREATE TABLE IF NOT EXISTS analysis_history (
                        id INT AUTO_INCREMENT PRIMARY KEY,
                        user_id INT NOT NULL,
                        filename VARCHAR(255) NOT NULL,
                        file_type VARCHAR(20) NOT NULL,
                        extracted_text LONGTEXT,
                        result LONGTEXT NOT NULL,
                        warning VARCHAR(255),
                        warning_detail TEXT,
                        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
                        FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
                    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
                """)
                conn.commit()
                cursor.close()
                conn.close()
                DB_ENGINE = "mysql"
                db_ready = True
                print(f"[DB] Connected to MySQL database '{db_name}' on {host}. Tables verified.")
                return True
            except Exception as direct_err:
                last_mysql_err = direct_err
                err_str = str(direct_err).lower()
                is_transient = ("2003" in err_str or "can't connect" in err_str or "refused" in err_str or "timed out" in err_str)
                if attempt < max_attempts and is_transient:
                    print(f"[DB] Waiting for Railway MySQL to wake (attempt {attempt}/{max_attempts})...")
                    time.sleep(2.5)
                    continue
                print(f"[DB] Direct MySQL connection to '{db_name}' failed ({direct_err}).")
                break
        if last_mysql_err is not None:
            err_str = str(last_mysql_err).lower()
            
            # If server is unreachable or timed out, don't stall by retrying server-level connect
            can_retry_server = ("1049" in err_str or "unknown database" in err_str) and not ("can't connect" in err_str or "2003" in err_str or "timed out" in err_str)
            if can_retry_server:
                try:
                    server_conn = get_db_connection(use_database=False)
                    server_cursor = server_conn.cursor()
                    server_cursor.execute(
                        f"CREATE DATABASE IF NOT EXISTS `{db_name}` "
                        "CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci"
                    )
                    server_cursor.close()
                    server_conn.close()

                    conn = get_db_connection(use_database=True)
                    cursor = conn.cursor()
                    cursor.execute("""
                        CREATE TABLE IF NOT EXISTS users (
                            id INT AUTO_INCREMENT PRIMARY KEY,
                            name VARCHAR(120) NOT NULL,
                            email VARCHAR(255) NOT NULL UNIQUE,
                            password_hash VARCHAR(255) NOT NULL,
                            created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
                        ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
                    """)
                    cursor.execute("""
                        CREATE TABLE IF NOT EXISTS analysis_history (
                            id INT AUTO_INCREMENT PRIMARY KEY,
                            user_id INT NOT NULL,
                            filename VARCHAR(255) NOT NULL,
                            file_type VARCHAR(20) NOT NULL,
                            extracted_text LONGTEXT,
                            result LONGTEXT NOT NULL,
                            warning VARCHAR(255),
                            warning_detail TEXT,
                            created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
                            FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
                        ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
                    """)
                    conn.commit()
                    cursor.close()
                    conn.close()
                    DB_ENGINE = "mysql"
                    db_ready = True
                    print(f"[DB] Created MySQL database '{db_name}' and verified tables.")
                    return True
                except Exception as srv_err:
                    print(f"[DB] MySQL server-level setup failed ({srv_err}).")

    # Seamless fallback to SQLite: ensures login, signup, profile, and history work 100% of the time!
    try:
        conn = get_sqlite_connection()
        cursor = conn.cursor()
        cursor.execute("""
            CREATE TABLE IF NOT EXISTS users (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                name TEXT NOT NULL,
                email TEXT NOT NULL UNIQUE,
                password_hash TEXT NOT NULL,
                created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
            )
        """)
        cursor.execute("""
            CREATE TABLE IF NOT EXISTS analysis_history (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                user_id INTEGER NOT NULL,
                filename TEXT NOT NULL,
                file_type TEXT NOT NULL,
                extracted_text TEXT,
                result TEXT NOT NULL,
                warning TEXT,
                warning_detail TEXT,
                created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
                FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
            )
        """)
        conn.commit()
        cursor.close()
        conn.close()
        DB_ENGINE = "sqlite"
        db_ready = True
        print(f"[DB] SQLite active at '{SQLITE_DB_PATH}'. User authentication & study history are ready.")
        return True
    except Exception as sqlite_err:
        print(f"[DB] SQLite setup failed ({sqlite_err}).")
        db_ready = False
        return False


def query_one(sql, params=None):
    """Return one row as a dictionary from the active database engine with auto-fallback to SQLite."""
    global db_ready, DB_ENGINE
    if not db_ready:
        init_database()

    if DB_ENGINE == "mysql":
        try:
            conn = get_db_connection()
            cursor = conn.cursor(dictionary=True)
            cursor.execute(sql, params or ())
            row = cursor.fetchone()
            cursor.close()
            conn.close()
            return row
        except Exception as e:
            print(f"[DB] MySQL query_one error ({e}). Seamlessly switching DB_ENGINE to 'sqlite'.")
            DB_ENGINE = "sqlite"

    try:
        conn = get_sqlite_connection()
        cursor = conn.cursor()
        converted_sql = sql.replace("%s", "?")
        cursor.execute(converted_sql, params or ())
        row = cursor.fetchone()
        result = dict(row) if row else None
        cursor.close()
        conn.close()
        return result
    except Exception as sqlite_err:
        print(f"[DB] SQLite query_one error ({sqlite_err}). Initializing SQLite tables...")
        try:
            init_database()
            conn = get_sqlite_connection()
            cursor = conn.cursor()
            converted_sql = sql.replace("%s", "?")
            cursor.execute(converted_sql, params or ())
            row = cursor.fetchone()
            result = dict(row) if row else None
            cursor.close()
            conn.close()
            return result
        except Exception:
            return None


def query_all(sql, params=None):
    """Return all rows as dictionaries from the active database engine with auto-fallback to SQLite."""
    global db_ready, DB_ENGINE
    if not db_ready:
        init_database()

    if DB_ENGINE == "mysql":
        try:
            conn = get_db_connection()
            cursor = conn.cursor(dictionary=True)
            cursor.execute(sql, params or ())
            rows = cursor.fetchall()
            cursor.close()
            conn.close()
            return rows
        except Exception as e:
            print(f"[DB] MySQL query_all error ({e}). Seamlessly switching DB_ENGINE to 'sqlite'.")
            DB_ENGINE = "sqlite"

    try:
        conn = get_sqlite_connection()
        cursor = conn.cursor()
        converted_sql = sql.replace("%s", "?")
        cursor.execute(converted_sql, params or ())
        rows = cursor.fetchall()
        result = [dict(r) for r in rows]
        cursor.close()
        conn.close()
        return result
    except Exception as sqlite_err:
        print(f"[DB] SQLite query_all error ({sqlite_err}). Initializing SQLite tables...")
        try:
            init_database()
            conn = get_sqlite_connection()
            cursor = conn.cursor()
            converted_sql = sql.replace("%s", "?")
            cursor.execute(converted_sql, params or ())
            rows = cursor.fetchall()
            result = [dict(r) for r in rows]
            cursor.close()
            conn.close()
            return result
        except Exception:
            return []


def execute_db(sql, params=None):
    """Execute a write query and return the inserted row id with auto-fallback to SQLite."""
    global db_ready, DB_ENGINE
    if not db_ready:
        init_database()

    if DB_ENGINE == "mysql":
        try:
            conn = get_db_connection()
            cursor = conn.cursor()
            cursor.execute(sql, params or ())
            conn.commit()
            lastrowid = cursor.lastrowid
            cursor.close()
            conn.close()
            return lastrowid
        except Exception as e:
            print(f"[DB] MySQL execute_db error ({e}). Seamlessly switching DB_ENGINE to 'sqlite'.")
            DB_ENGINE = "sqlite"

    try:
        conn = get_sqlite_connection()
        cursor = conn.cursor()
        converted_sql = sql.replace("%s", "?")
        cursor.execute(converted_sql, params or ())
        conn.commit()
        lastrowid = cursor.lastrowid
        cursor.close()
        conn.close()
        return lastrowid
    except Exception as sqlite_err:
        print(f"[DB] SQLite execute_db error ({sqlite_err}). Initializing SQLite tables...")
        init_database()
        conn = get_sqlite_connection()
        cursor = conn.cursor()
        converted_sql = sql.replace("%s", "?")
        cursor.execute(converted_sql, params or ())
        conn.commit()
        lastrowid = cursor.lastrowid
        cursor.close()
        conn.close()
        return lastrowid


def login_required(view):
    """Redirect anonymous users to login for account-only pages."""
    @wraps(view)
    def wrapped_view(*args, **kwargs):
        if not session.get("user_id"):
            if request.path == "/analyze":
                return jsonify({
                    "error": "Please login or signup before analyzing notes."
                }), 401
            flash("Please login to continue.", "error")
            return redirect(url_for("login"))

        if current_user() is None:
            session.clear()
            if request.path == "/analyze":
                return jsonify({
                    "error": "Please login or signup before analyzing notes."
                }), 401
            flash("Please login again to continue.", "error")
            return redirect(url_for("login"))

        return view(*args, **kwargs)

    return wrapped_view


def current_user():
    """Return the logged-in user record, if any."""
    user_id = session.get("user_id")
    if not user_id or not db_ready:
        return None

    try:
        return query_one(
            "SELECT id, name, email, created_at FROM users WHERE id = %s",
            (user_id,),
        )
    except Exception:
        return None


def save_analysis_history(filename, file_type, extracted_text, result, warning=None, warning_detail=None):
    """Persist an analysis result for the logged-in user."""
    user_id = session.get("user_id")
    if not user_id or not db_ready:
        return

    try:
        execute_db(
            """
            INSERT INTO analysis_history
                (user_id, filename, file_type, extracted_text, result, warning, warning_detail)
            VALUES (%s, %s, %s, %s, %s, %s, %s)
            """,
            (user_id, filename, file_type, extracted_text, result, warning, warning_detail),
        )
    except Exception as e:
        print("History save error:", e)


def extract_text_from_pdf(filepath):
    """Extract text from a PDF with clear page markers. Falls back to OCR if no text layer is found."""
    text = ""

    try:
        with open(filepath, "rb") as f:
            reader = PyPDF2.PdfReader(f)
            for idx, page in enumerate(reader.pages):
                page_text = page.extract_text()
                if page_text and page_text.strip():
                    text += f"\n--- [Page {idx + 1}] ---\n" + page_text.strip() + "\n"
    except Exception as e:
        print("PyPDF2 extraction error:", e)
        text = ""

    # If no usable text was found, treat it as a scanned PDF and run OCR
    if not text.strip():
        text = extract_text_from_scanned_pdf(filepath)

    return text


def preprocess_image_for_ocr(image):
    """Upscale, convert to grayscale, boost contrast, and sharpen before Tesseract OCR."""
    try:
        img = ImageOps.exif_transpose(image)
        if img.mode != "L":
            img = img.convert("L")
        width, height = img.size
        if width < 1400:
            scale = 2 if width >= 700 else 3
            img = img.resize((width * scale, height * scale), Image.Resampling.LANCZOS)
        img = ImageOps.autocontrast(img, cutoff=1)
        img = img.filter(ImageFilter.SHARPEN)
        return img
    except Exception:
        return image


def clean_extracted_text(raw_text):
    """Normalize Unicode ligatures, whitespace, and stray OCR punctuation artifacts while keeping page markers."""
    if not raw_text:
        return ""
    raw_text = unicodedata.normalize("NFKC", raw_text).replace("\u00a0", " ")
    cleaned_lines = []
    for line in raw_text.splitlines():
        s = line.strip()
        if not s:
            cleaned_lines.append("")
            continue
        if s.startswith("--- [Page") and s.endswith("---"):
            cleaned_lines.append(s)
            continue
        # Remove isolated stray vertical bars / weird OCR artifacts at line boundaries
        s = re.sub(r'^[\|\[\]~`=_\\]+\s*', '', s)
        s = re.sub(r'\s*[\|~`]+$', '', s)
        s = re.sub(r'\s{2,}', ' ', s)
        if len(s) == 1 and not s.isalnum():
            continue
        cleaned_lines.append(s)
    return "\n".join(cleaned_lines).strip()


def extract_with_gemini_vision(pil_image, page_label=None):
    """Use Gemini Vision to accurately transcribe handwritten notes, diagrams, and formulas."""
    active_client = client
    if active_client is None:
        current_key = os.getenv("GEMINI_API_KEY")
        if current_key:
            active_client = genai.Client(api_key=current_key)
    if active_client is None:
        return ""

    prompt = (
        "Transcribe ALL text, headings, bullet points, equations, and diagram labels from this study page accurately. "
        "Fix obvious handwriting or spelling slips into proper academic English terms while keeping the original meaning. "
        "Return clean plain text/markdown only without extra commentary."
    )
    try:
        resp, _ = generate_with_gemini_fallback(active_client, [prompt, pil_image])
        text = (resp.text or "").strip() if resp else ""
        if text and page_label:
            return f"\n--- [{page_label}] ---\n{text}\n"
        return text
    except Exception as vis_err:
        print(f"Gemini Vision transcription fallback ({vis_err}); using enhanced Tesseract OCR.")
        return ""


def extract_text_from_scanned_pdf(filepath):
    """Convert PDF pages to images and run Gemini Vision / enhanced Tesseract OCR on each page."""
    ocr_text = ""

    if not TESSERACT_PATH and not (client or os.getenv("GEMINI_API_KEY")):
        raise RuntimeError(
            "This PDF appears to be scanned, but Tesseract OCR is not installed. "
            "Install Tesseract or set TESSERACT_PATH to tesseract.exe."
        )

    if not POPPLER_PATH and not shutil.which("pdftoppm"):
        raise RuntimeError(
            "This PDF appears to be scanned, but Poppler is not available. "
            "Install Poppler and set POPPLER_PATH to its bin folder, for example "
            r"C:\poppler\Library\bin."
        )

    convert_kwargs = {"dpi": 240}
    if POPPLER_PATH and os.path.exists(POPPLER_PATH):
        convert_kwargs["poppler_path"] = POPPLER_PATH

    try:
        from pdf2image import pdfinfo_from_path
        info = pdfinfo_from_path(filepath, **convert_kwargs)
        total_pages = int(info.get("Pages", 6))
    except Exception:
        total_pages = 6

    max_pages = min(total_pages, 10)
    for page_num in range(1, max_pages + 1):
        try:
            page_images = convert_from_path(
                filepath,
                first_page=page_num,
                last_page=page_num,
                **convert_kwargs
            )
            for page_img in page_images:
                vision_text = extract_with_gemini_vision(page_img, page_label=f"Page {page_num}")
                if vision_text:
                    ocr_text += vision_text
                elif TESSERACT_PATH:
                    processed_img = preprocess_image_for_ocr(page_img)
                    page_text = pytesseract.image_to_string(processed_img, config="--oem 3 --psm 6")
                    if page_text and page_text.strip():
                        ocr_text += f"\n--- [Page {page_num}] ---\n" + clean_extracted_text(page_text) + "\n"
                del page_img
            del page_images
        except Exception as page_err:
            print(f"OCR warning on page {page_num}: {page_err}")
            break

    return clean_extracted_text(ocr_text)


def extract_text_from_docx(filepath):
    """Extract text from a DOCX file."""
    text = ""
    try:
        doc = docx.Document(filepath)
        for para in doc.paragraphs:
            text += para.text + "\n"
    except Exception as e:
        print("DOCX extraction error:", e)
    return text


def extract_text_from_txt(filepath):
    """Read text from a plain TXT file."""
    text = ""
    try:
        with open(filepath, "r", encoding="utf-8", errors="ignore") as f:
            text = f.read()
    except Exception as e:
        print("TXT extraction error:", e)
    return text


def extract_text_from_image(filepath):
    """Run Gemini Vision first, then enhanced preprocessed Tesseract OCR on an image file (PNG/JPG/JPEG)."""
    image = Image.open(filepath)
    vision_text = extract_with_gemini_vision(image, page_label="Page 1")
    if vision_text:
        return clean_extracted_text(vision_text)

    if not TESSERACT_PATH:
        raise RuntimeError(
            "Tesseract OCR is not installed. Install Tesseract or set TESSERACT_PATH to tesseract.exe."
        )

    processed = preprocess_image_for_ocr(image)
    text = pytesseract.image_to_string(processed, config="--oem 3 --psm 6")
    return clean_extracted_text(f"--- [Page 1] ---\n{text}")


def extract_text(filepath, ext):
    """
    Master extraction function.
    Routes the file to the correct extractor based on its extension
    and returns one combined string: extracted_text.
    """
    extracted_text = ""

    if ext == "pdf":
        extracted_text = extract_text_from_pdf(filepath)
    elif ext == "docx":
        extracted_text = extract_text_from_docx(filepath)
    elif ext == "txt":
        extracted_text = extract_text_from_txt(filepath)
    elif ext in ("png", "jpg", "jpeg"):
        extracted_text = extract_text_from_image(filepath)

    return clean_extracted_text(extracted_text)


def build_gemini_prompt(notes_text, mode="full", level="university"):
    """Builds the comprehensive study-material generation prompt for Gemini based on mode and academic level."""
    
    level_instruction = {
        "eli5": "Explain Like I'm 5 (ELI5): Use vivid everyday analogies (like toy blocks, traffic lights, cooking), zero unnecessary academic jargon, and make concepts intuitively click.",
        "beginner": "Beginner Level: Clear step-by-step conceptual walkthrough with simple terminology, practical real-world examples, and guided explanations.",
        "university": "University Level: Rigorous academic and technical depth, precise terminology, formal definitions, derivations, architectural workflows, and mathematical representations.",
        "aktu": "AKTU Exam Mode: Tailored for university semester examinations. Focus on 2-mark definitions, 7-mark conceptual answers, and 10-mark comprehensive answers with block diagrams and marking scheme tips."
    }.get(level.lower(), "University Level: Rigorous academic depth and structured mastery.")

    if mode == "aktu":
        return f"""You are NoteLense AKTU Exam Specialist and Senior Professor.
Analyze the following student notes and generate a high-yield exam preparation guide strictly tailored to university semester examinations (AKTU / State Tech University).

Academic Level: {level_instruction}

Strictly produce the following sections with proper Markdown headings:

## AKTU Semester Examination Guide

### Section A: 2-Mark Compulsory Questions (Direct Definitions & Formulas)
Provide 5 short questions with crisp 20-30 word answers, keywords underlined/bolded, and exact formulas.

### Section B: 7-Mark Conceptual Questions (Structured Answers)
Provide 3 medium questions with structured answers:
1. Core Definition
2. 3-4 Key Characteristics or Steps
3. Block Diagram representation (in ASCII/text)
4. Practical Engineering Example

### Section C: 10-Mark Comprehensive Questions (In-Depth Technical Mastery)
Provide 2 exhaustive questions with:
1. Theoretical Foundations
2. Architectural Diagram / Flowchart (ASCII/Text)
3. Step-by-Step Algorithm or Working Mechanism
4. Advantages, Limitations, and Real-world Application

### Predicted Exam Topics
List 4 key topics emphasized in these notes with clear study priority tags (do NOT invent numerical percentages or claim unverified past-paper counts):
- [High Emphasis]: Topic name and exam significance strictly grounded in the notes
- [Core Definition]: Topic name and prerequisite formulas or concepts

### Source Citations
List the exact page numbers [Page X] from the notes where each topic is sourced.

---
NOTES CONTENT:
{notes_text[:16000]}
---
"""

    elif mode == "eli5":
        return f"""You are NoteLense ELI5 & Beginner Tutor.
Explain the concepts from the uploaded notes so that even a complete beginner or a 5-year-old can easily understand.

Academic Level: {level_instruction}

Produce the following sections:
1. **The Big Picture Analogy** (A fun, intuitive story or metaphor explaining the main concept)
2. **Core Concepts Made Simple** (Break down each major topic with zero scary jargon)
3. **Real-Life Examples** (Where you see this in daily life)
4. **Common Confusions Cleared** (What people get wrong and why it's actually simple)
5. **Quick 3-Minute Summary** (Key takeaways you will never forget)

---
NOTES CONTENT:
{notes_text[:16000]}
---
"""

    # Default 'full' mode: Comprehensive 13 Exam Study Formats + Citations + AKTU Module
    prompt = f"""You are NoteLense, an advanced academic AI study engine for university and college students.

Analyze the uploaded notes and generate a complete, rigorous, and beautifully structured study guide.
Target Level: {level_instruction}

Produce the following sections in this exact order:

1. **Summary**
   - Provide a comprehensive chapter-wise and topic-wise executive summary. Include source citations like [Page 1], [Page 2] where appropriate.
2. **Important Key Points**
   - High-yield, bulleted takeaways for fast memory indexing.
3. **Short Notes**
   - Concise revision notes capturing critical terminology.
4. **Detailed Explanation**
   - In-depth theoretical walkthrough with mechanisms, examples, and edge cases.
5. **AKTU Exam Mode Questions**
   - **Section A (2-Mark Direct Answers)**: 3 direct definition questions.
   - **Section B (7-Mark Conceptual Questions)**: 2 structured answers with examples.
   - **Section C (10-Mark Comprehensive Answers)**: 1 complete long-form answer with block diagram.
   - **Predicted Exam Topics**: 3 key topics highlighted as high-emphasis exam topics grounded directly in the notes (avoid fabricated percentages).
6. **MCQs with Answers**
   - At least 5 high-yield multiple-choice questions. Format each clearly with Options (A, B, C, D), the **Correct Option**, and a brief **Explanation**.
7. **Viva Questions**
   - At least 5 viva voce defense questions with concise model answers.
8. **Flashcards**
   - At least 6 high-impact active recall cards formatted as:
     `### Card X: [Term]`
     `**Definition:** [Clear Definition]`
     `**Exam Importance:** [Why it matters]`
9. **Quick Revision Sheet**
   - 1-page condensed cheatsheet of key terms and rules.
10. **Study Plan & Spaced Repetition Schedule**
    - Day 1 (Immediate review), Day 3 (Active recall), Day 7 (Mock test).
11. **Important Definitions**
    - Verbatim and formal academic definitions.
12. **Formulas / Concepts**
    - Key equations, time complexities, or concept maps (if applicable).
13. **Frequently Asked Questions**
    - Common student confusions and precise solutions.

Base everything strictly on the notes provided below. If a section does not apply (e.g., no formulas exist), state that cleanly. Always cite page markers like [Page X] when referencing facts.

---
NOTES CONTENT:
{notes_text[:16000]}
---
"""
    return prompt


def _extract_candidate_terms(text, sentences):
    """Extract clean topic terms and definition pairs directly from the notes text."""
    lines = [line.strip() for line in (text or "").split("\n") if line.strip()]
    terms = []
    pairs = []

    for line in lines:
        if line.startswith("--- [Page") and line.endswith("---"):
            continue
        if ":" in line:
            left, right = line.split(":", 1)
            left_clean = left.strip().lstrip("-*•# ").strip()
            right_clean = right.strip()
            if 1 <= len(left_clean.split()) <= 5 and len(right_clean) > 10:
                terms.append(left_clean)
                pairs.append((left_clean, right_clean))
        elif " - " in line:
            left, right = line.split(" - ", 1)
            left_clean = left.strip().lstrip("-*•# ").strip()
            right_clean = right.strip()
            if 1 <= len(left_clean.split()) <= 5 and len(right_clean) > 10:
                terms.append(left_clean)
                pairs.append((left_clean, right_clean))

    # Extract key subject terms from sentences if explicit colons are scarce
    for sent in sentences:
        words = [w.strip(",.;:()[]") for w in sent.split()]
        cap_phrases = []
        current = []
        for idx, w in enumerate(words):
            if w and w[0].isupper() and len(w) > 2 and w.lower() not in ("the", "this", "that", "when", "where", "note", "page"):
                current.append(w)
            else:
                if current:
                    cap_phrases.append(" ".join(current))
                    current = []
        if current:
            cap_phrases.append(" ".join(current))
        for phrase in cap_phrases:
            if phrase not in terms and len(phrase.split()) <= 4:
                terms.append(phrase)
                pairs.append((phrase, sent + "."))

    # Deduplicate while preserving order
    seen = set()
    unique_terms = []
    for t in terms:
        key = t.lower()
        if key not in seen:
            seen.add(key)
            unique_terms.append(t)

    if not unique_terms:
        unique_terms = ["Primary Concept", "Core Principle", "Process Flow"]
    while len(unique_terms) < 3:
        unique_terms.append(f"Section {len(unique_terms) + 1} Topic")

    return unique_terms, pairs


def enrich_topics_from_web(terms, max_topics=3):
    """Analyze candidate terms and fetch verified A-to-Z academic summaries from Wikipedia."""
    enriched = {}
    headers = {"User-Agent": "NoteLenseAcademicStudio/1.0 (https://github.com/mayursingh24/NOTELENSE-AI)"}

    for raw_term in (terms or [])[:max_topics]:
        term = re.sub(r'[^A-Za-z0-9\s\-+]', ' ', str(raw_term)).strip()
        if len(term) < 3 or term.lower() in ("primary concept", "core principle", "process flow", "section 1 topic"):
            continue
        try:
            search_url = f"https://en.wikipedia.org/w/api.php?action=opensearch&search={quote(term)}&limit=1&namespace=0&format=json"
            req = Request(search_url, headers=headers)
            with urlopen(req, timeout=2.5) as resp:
                search_data = json.loads(resp.read().decode("utf-8", errors="ignore"))
            if isinstance(search_data, list) and len(search_data) >= 2 and search_data[1]:
                canonical_title = search_data[1][0]
            else:
                canonical_title = term

            summary_url = f"https://en.wikipedia.org/api/rest_v1/page/summary/{quote(canonical_title.replace(' ', '_'))}"
            req2 = Request(summary_url, headers=headers)
            with urlopen(req2, timeout=2.5) as resp2:
                summary_data = json.loads(resp2.read().decode("utf-8", errors="ignore"))
            extract = (summary_data.get("extract") or "").strip()
            if extract and len(extract) > 40:
                enriched[raw_term] = {
                    "title": canonical_title,
                    "summary": extract,
                    "url": summary_data.get("content_urls", {}).get("desktop", {}).get("page", ""),
                }
        except Exception:
            continue

    return enriched


def build_local_study_material(notes_text, mode="full", level="university"):
    """Analyze notes, enrich with web knowledge, and generate an A-to-Z structured study guide."""
    text = (notes_text or "").strip()
    if not text:
        return "## Summary\nNo readable text was found in the uploaded document."

    text_for_sentences = re.sub(r'---\s*\[Page\s+\d+\]\s*---', ' ', text)
    clean_sentences = [
        s.strip()
        for s in text_for_sentences.replace("\n", " ").split(".")
        if len(s.strip()) > 15
    ]
    terms, pairs = _extract_candidate_terms(text, clean_sentences)
    web_facts = enrich_topics_from_web(terms, max_topics=3)

    t1, t2, t3 = terms[0], terms[1], terms[2]
    w1 = web_facts.get(t1)
    w2 = web_facts.get(t2)
    w3 = web_facts.get(t3)

    name1 = w1["title"] if w1 else t1
    name2 = w2["title"] if w2 else t2
    name3 = w3["title"] if w3 else t3

    d1 = w1["summary"] if w1 else (pairs[0][1] if len(pairs) > 0 else (clean_sentences[0] + "." if clean_sentences else f"{name1} as introduced in the notes."))
    d2 = w2["summary"] if w2 else (pairs[1][1] if len(pairs) > 1 else (clean_sentences[1] + "." if len(clean_sentences) > 1 else f"{name2} as explained in the notes."))
    d3 = w3["summary"] if w3 else (pairs[2][1] if len(pairs) > 2 else (clean_sentences[2] + "." if len(clean_sentences) > 2 else f"{name3} as covered in the document."))

    summary_parts = []
    if clean_sentences:
        summary_parts.append(". ".join(clean_sentences[:3]) + ".")
    if w1:
        summary_parts.append(f"**{name1}:** {w1['summary']}")
    if w2:
        summary_parts.append(f"**{name2}:** {w2['summary']}")
    summary_body = "\n\n".join(summary_parts) if summary_parts else text[:400]

    key_points = [f"- {s}." for s in clean_sentences[:6]] if clean_sentences else []
    if w1:
        key_points.append(f"- **{name1}:** {w1['summary'].split('.')[0]}.")
    if w2:
        key_points.append(f"- **{name2}:** {w2['summary'].split('.')[0]}.")
    if not key_points:
        key_points = ["- Review the core definitions and mechanisms in the uploaded document."]

    if mode == "aktu":
        return f"""## AKTU Semester Examination Guide

### Section A: 2-Mark Compulsory Questions (Direct Definitions & Concepts)
1. **Define {name1}.**
   - **Answer:** {d1.split('.')[0]}. [Page 1]
2. **State the core principle of {name2}.**
   - **Answer:** {d2.split('.')[0]}. [Page 1]
3. **Briefly explain {name3}.**
   - **Answer:** {d3.split('.')[0]}.

### Section B: 7-Mark Conceptual Questions (Detailed Answers & Block Diagram)
1. **Explain {name1} in detail, including its mechanism, key characteristics, and architectural flow.**
   - **Answer:** {d1}
   - **Key Characteristics:**
{chr(10).join("     " + kp for kp in key_points[:3])}
   - **Block Diagram:**
     `[Input / Initial State] --> [{name1} Process] --> [{name2} Interaction] --> [Resulting Output]`

### Section C: 10-Mark Comprehensive Questions (A-to-Z Analysis)
1. **Provide a complete A-to-Z technical explanation of {name1} and its relationship with {name2} and {name3}.**
   - **Theoretical Foundation:** {d1}
   - **Supporting Mechanism ({name2}):** {d2}
   - **Extended Application ({name3}):** {d3}

### Predicted Exam Topics
- **[High Emphasis]**: {name1} — primary subject analyzed from your notes.
- **[Core Definition]**: {name2} — essential supporting concept.
- **[Conceptual Focus]**: {name3} — recommended for diagram-based 7-mark and 10-mark answers.
"""

    s_a1 = d1.split(".")[0].strip() + "."
    s_a2 = d2.split(".")[0].strip() + "."
    s_a3 = d3.split(".")[0].strip() + "."

    return f"""## Summary
{summary_body} [Page 1]

## Important Key Points
{chr(10).join(key_points)}

## Short Notes
- **{name1}:** {s_a1}
- **{name2}:** {s_a2}
- **{name3}:** {s_a3}

## Detailed Explanation
### 1. {name1}
{d1}

### 2. {name2}
{d2}

### 3. {name3}
{d3}

## AKTU Exam Mode Questions
### Section A (2-Mark Direct Answers)
1. **Define {name1}.**  
   **Answer:** {s_a1} [Page 1]
2. **Explain {name2} concisely.**  
   **Answer:** {s_a2} [Page 1]
3. **What is {name3}?**  
   **Answer:** {s_a3}

### Section B (7-Mark Conceptual Questions)
1. **Explain the working principle, key properties, and structure of {name1}.**  
   **Answer:** {d1} Draw a clear block diagram showing inputs, governing laws or steps, and outputs.

### Section C (10-Mark Comprehensive Answers)
1. **Discuss {name1}, {name2}, and {name3} from A to Z with definitions, working mechanisms, and practical applications.**  
   **Answer:** Begin with the formal definition of {name1} ({s_a1}), connect it to {name2} ({d2}), and conclude with {name3} ({d3}) and a labeled block diagram.

### Predicted Exam Topics
- **[High Emphasis]**: {name1} — primary concept in your notes
- **[Core Concept]**: {name2} and {name3}

## MCQs with Answers
1. **Which description accurately defines {name1}?**  
   - A) {s_a1[:120]}  
   - B) It is strictly an unrelated administrative rule outside science and engineering  
   - C) It occurs only when all physical and logical interactions cease permanently  
   - D) It refers exclusively to blank formatting headers in text editors  
   **Correct Option: A**  
   **Explanation:** {d1}

2. **What is true regarding {name2}?**  
   - A) It plays no role in {name1}  
   - B) {s_a2[:120]}  
   - C) It can never be observed or measured in practice  
   - D) It is identical to an empty null placeholder  
   **Correct Option: B**  
   **Explanation:** {d2}

3. **How does {name3} relate to the study unit?**  
   - A) {s_a3[:120]}  
   - B) It has zero connection to the concepts in this document  
   - C) It applies only to manual paper margins  
   - D) None of the concepts above  
   **Correct Option: A**  
   **Explanation:** {d3}

## Viva Questions
1. **Explain {name1} concisely to an examiner.**  
   **Answer:** {s_a1}
2. **How does {name2} work in practice?**  
   **Answer:** {s_a2}

## Flashcards
### Card 1: {name1}
**Definition:** {d1}  
**Exam Importance:** Core definition and foundation for 2-mark and 7-mark answers.

### Card 2: {name2}
**Definition:** {d2}  
**Exam Importance:** Essential supporting concept for conceptual questions and viva defense.

### Card 3: {name3}
**Definition:** {d3}  
**Exam Importance:** Key unit topic referenced in your notes.

## Quick Revision Sheet
- **{name1}:** {s_a1}
- **{name2}:** {s_a2}
- **{name3}:** {s_a3}

## Study Plan
- **Day 1:** Read the Summary, Detailed Explanation, and Flashcards.
- **Day 3:** Practice writing Section A, B, and C answers with block diagrams.
- **Day 7:** Complete the timed MCQ quiz and review flagged topics.

## Important Definitions
- **{name1}:** {s_a1} [Page 1]
- **{name2}:** {s_a2}

## Formulas / Concepts
- Core framework connecting **{name1}**, **{name2}**, and **{name3}** as analyzed from your notes and verified references.

## Frequently Asked Questions
- **Q: How should I structure a full-mark answer on {name1}?**  
  **A:** Start with the direct definition ({s_a1}), add the block diagram, and walk through the detailed explanation step by step.
"""


def generate_interactive_study_data(extracted_text, result_markdown, filename="notes"):
    """Parses Gemini or local markdown output into real structured JSON for Flashcards, Quiz, Exam Mode, and Voice Tutor."""
    page_matches = re.findall(r'\[Page\s+(\d+)\]', extracted_text or "")
    unique_pages = sorted(list(set(int(p) for p in page_matches))) if page_matches else [1]
    total_pages = max(unique_pages) if unique_pages else 1

    clean_sentences = [
        s.strip()
        for s in (extracted_text or "").replace("\n", " ").split(".")
        if len(s.strip()) > 15 and not s.strip().startswith("--- [Page")
    ]
    terms, pairs = _extract_candidate_terms(extracted_text, clean_sentences)
    web_facts = enrich_topics_from_web(terms, max_topics=3)

    chapters = []
    for line in (result_markdown or "").split("\n"):
        if line.startswith("## ") or line.startswith("### "):
            cleaned_title = line.lstrip("#").strip().replace("*", "")
            if len(cleaned_title) > 3 and cleaned_title not in chapters:
                chapters.append(cleaned_title)
    if not chapters:
        chapters = [web_facts[t]["title"] if t in web_facts else t for t in terms[:4]]

    # 1. Flashcards
    flashcards = []
    card_blocks = re.findall(
        r'### Card \d+:\s*(.+?)\n\*\*Definition:\*\*\s*(.+?)(?=\n###|\n##|\Z)',
        result_markdown or "",
        re.DOTALL,
    )
    card_id = 1
    for term, defn in card_blocks:
        clean_def = defn.strip().replace("**Exam Importance:**", "\nExam Focus:")
        flashcards.append({
            "id": card_id,
            "term": term.strip().strip("*"),
            "definition": clean_def,
            "topic": chapters[min(card_id % len(chapters), len(chapters) - 1)],
            "page": unique_pages[min(card_id - 1, len(unique_pages) - 1)],
            "difficulty": "Core" if card_id % 2 == 0 else "Key Term",
        })
        card_id += 1

    if len(flashcards) < 4:
        existing_terms = {c["term"].lower() for c in flashcards}
        for t in terms:
            title = web_facts[t]["title"] if t in web_facts else t
            if title.lower() in existing_terms:
                continue
            defn = web_facts[t]["summary"] if t in web_facts else next((p[1] for p in pairs if p[0] == t), f"Concept covered in {filename}.")
            flashcards.append({
                "id": card_id,
                "term": title,
                "definition": defn,
                "topic": chapters[0] if chapters else "Notes Review",
                "page": unique_pages[min(card_id - 1, len(unique_pages) - 1)],
                "difficulty": "Verified Concept",
            })
            existing_terms.add(title.lower())
            card_id += 1
            if len(flashcards) >= 6:
                break

    # 2. Quiz MCQs
    quiz = []
    mcq_section_match = re.search(
        r'##\s*(?:\d+\.\s*)?\**MCQs with Answers\**(.*?)(?=\n##\s|\Z)',
        result_markdown or "",
        re.DOTALL | re.IGNORECASE,
    )
    if mcq_section_match:
        mcq_block = mcq_section_match.group(1)
        q_chunks = re.split(r'\n(?=\d+\.\s+)', mcq_block.strip())
        q_idx = 1
        for chunk in q_chunks:
            chunk = chunk.strip()
            if not chunk:
                continue
            q_match = re.match(r'^\d+\.\s+\**(.+?)\**\s*\n(.*)', chunk, re.DOTALL)
            if not q_match:
                continue
            q_text = q_match.group(1).strip().strip("*")
            rest = q_match.group(2)
            opt_matches = re.findall(r'(?:^|\n)\s*(?:[-*]\s*)?([A-D])\)\s*(.+)', rest)
            if len(opt_matches) < 2:
                opt_matches = re.findall(r'(?:^|\n)\s*(?:[-*]\s*)?([A-D])\.\s*(.+)', rest)
            ans_match = re.search(r'Correct Option:\s*\*?\*?([A-D])', rest, re.IGNORECASE)
            expl_match = re.search(r'Explanation:\*?\*?\s*(.+)', rest, re.IGNORECASE)

            if opt_matches:
                options = [f"{letter.upper()}) {opt.strip()}" for letter, opt in opt_matches[:4]]
                quiz.append({
                    "id": q_idx,
                    "question": q_text,
                    "options": options,
                    "answer": ans_match.group(1).upper() if ans_match else "A",
                    "explanation": expl_match.group(1).strip() if expl_match else f"Verified from {filename}.",
                    "topic": web_facts[terms[min(q_idx - 1, len(terms) - 1)]]["title"] if terms[min(q_idx - 1, len(terms) - 1)] in web_facts else terms[min(q_idx - 1, len(terms) - 1)],
                })
                q_idx += 1

    if len(quiz) < 2:
        for idx in range(min(3, len(terms))):
            raw_t = terms[idx]
            w = web_facts.get(raw_t)
            title = w["title"] if w else raw_t
            fact = w["summary"] if w else (pairs[idx][1] if idx < len(pairs) else f"{title} as covered in {filename}.")
            short_fact = fact.split(".")[0].strip() + "."
            quiz.append({
                "id": len(quiz) + 1,
                "question": f"Which statement best explains {title}?",
                "options": [
                    f"A) {short_fact[:120]}",
                    f"B) {title} operates without any physical, logical, or mathematical rules",
                    f"C) {title} contradicts every fundamental principle in this subject",
                    "D) None of the statements above",
                ],
                "answer": "A",
                "explanation": fact,
                "topic": title,
            })

    # 3. Section A / B / C Exam Mode
    sec_a_list = []
    sec_a_block = re.search(
        r'###\s*Section A.*?\n(.*?)(?=\n###\s*Section B|\n##\s|\Z)',
        result_markdown or "",
        re.DOTALL | re.IGNORECASE,
    )
    if sec_a_block:
        items = re.findall(
            r'\d+\.\s+\**(.+?)\**\s*\n\s*(?:-\s*)?\**Answer:\**\s*(.+?)(?=\n\d+\.|\Z)',
            sec_a_block.group(1),
            re.DOTALL,
        )
        for q, a in items:
            sec_a_list.append({"q": q.strip().strip("*"), "a": " ".join(a.strip().split())})

    if not sec_a_list:
        for idx in range(min(3, len(terms))):
            w = web_facts.get(terms[idx])
            title = w["title"] if w else terms[idx]
            fact = w["summary"].split(".")[0] + "." if w else (pairs[idx][1] if idx < len(pairs) else f"Core concept under {title}.")
            sec_a_list.append({"q": f"Define {title}.", "a": f"{fact} [Page 1]"})

    sec_b_list = []
    sec_b_block = re.search(
        r'###\s*Section B.*?\n(.*?)(?=\n###\s*Section C|\n##\s|\Z)',
        result_markdown or "",
        re.DOTALL | re.IGNORECASE,
    )
    if sec_b_block:
        b_chunks = re.split(r'\n(?=\d+\.\s+)', sec_b_block.group(1).strip())
        for chunk in b_chunks:
            m = re.match(r'^\d+\.\s+\**(.+?)\**\s*\n(.*)', chunk.strip(), re.DOTALL)
            if m:
                q_title = m.group(1).strip().strip("*")
                body = m.group(2).strip()
                bullets = [line.strip().lstrip("-* ").strip() for line in body.split("\n") if line.strip()]
                w0 = web_facts.get(terms[0])
                sec_b_list.append({
                    "q": q_title,
                    "answer": w0["summary"] if w0 else " ".join(bullets[:2]),
                    "points": bullets[:5] if bullets else ["Structured explanation with block diagram"],
                    "diagram": f"[Input] --> [{w0['title'] if w0 else terms[0]}] --> [Output]",
                })

    if not sec_b_list:
        w0 = web_facts.get(terms[0])
        title0 = w0["title"] if w0 else terms[0]
        sec_b_list.append({
            "q": f"Explain {title0} and its core working mechanism with a block diagram.",
            "answer": w0["summary"] if w0 else " ".join(clean_sentences[:3]),
            "points": [s + "." for s in clean_sentences[:4]] if clean_sentences else [f"Core definition of {title0}", "Mechanism and properties", "Practical application"],
            "diagram": f"[Input] --> [{title0}] --> [Verified Output]",
        })

    sec_c_list = []
    sec_c_block = re.search(
        r'###\s*Section C.*?\n(.*?)(?=\n###\s*Predicted|\n##\s|\Z)',
        result_markdown or "",
        re.DOTALL | re.IGNORECASE,
    )
    if sec_c_block:
        c_chunks = re.split(r'\n(?=\d+\.\s+)', sec_c_block.group(1).strip())
        for chunk in c_chunks:
            m = re.match(r'^\d+\.\s+\**(.+?)\**\s*\n(.*)', chunk.strip(), re.DOTALL)
            if m:
                q_title = m.group(1).strip().strip("*")
                body = m.group(2).strip()
                bullets = [line.strip().lstrip("-* ").strip() for line in body.split("\n") if line.strip()]
                w0 = web_facts.get(terms[0])
                w1 = web_facts.get(terms[1])
                full_ans = " ".join(x for x in [w0["summary"] if w0 else "", w1["summary"] if w1 else ""] if x) or " ".join(bullets)
                sec_c_list.append({
                    "q": q_title,
                    "answer": full_ans,
                    "points": bullets[:6] if bullets else ["Theoretical foundations", "Step-by-step working", "Applications and limitations"],
                    "diagram": f"[Stage 1: {terms[0]}] --> [Stage 2: {terms[1]}] --> [Final State]",
                })

    if not sec_c_list:
        w0 = web_facts.get(terms[0])
        w1 = web_facts.get(terms[1])
        sec_c_list.append({
            "q": f"Provide an A-to-Z explanation of {w0['title'] if w0 else terms[0]} and {w1['title'] if w1 else terms[1]}.",
            "answer": " ".join(x for x in [w0["summary"] if w0 else "", w1["summary"] if w1 else ""] if x) or " ".join(clean_sentences[:4]),
            "points": [s + "." for s in clean_sentences[:4]] if clean_sentences else ["Foundational theory", "Working flow", "Applications"],
            "diagram": f"[{terms[0]}] --> [{terms[1]}] --> [Output]",
        })

    predicted_topics = []
    for idx, t in enumerate(terms[:3]):
        title = web_facts[t]["title"] if t in web_facts else t
        predicted_topics.append({
            "topic": title,
            "probability": "High Emphasis" if idx == 0 else "Core Topic",
            "frequency": f"Analyzed from {filename}" + (" & verified web reference" if t in web_facts else ""),
        })

    aktu_data = {
        "section_a_2m": sec_a_list,
        "section_b_7m": sec_b_list,
        "section_c_10m": sec_c_list,
        "predicted_topics": predicted_topics,
    }

    top_term = flashcards[0]["term"] if flashcards else terms[0]
    summary_line = (web_facts[terms[0]]["summary"].split(".")[0] if terms[0] in web_facts else (clean_sentences[0] if clean_sentences else f"{top_term} covered in {filename}"))
    voice_script = {
        "english": f"Here is a voice summary of {top_term} from {filename}. {summary_line}. For semester answers, state the direct definition first, include a labeled diagram, and review the full explanation in the summary tab.",
        "hinglish": f"Sunho dhyan se. Aaj hum {filename} mein se {top_term} samajh rahe hain. {summary_line}. Exam mein sabse pehle direct definition likhna, phir ek saaf block diagram banana, aur poora detailed explanation zaroor revise karna.",
    }

    return {
        "page_count": total_pages,
        "pages_found": unique_pages,
        "chapters": chapters,
        "flashcards": flashcards,
        "quiz": quiz,
        "aktu": aktu_data,
        "voice_script": voice_script,
        "citations": [f"Page {p}" for p in unique_pages],
    }


def generate_structured_study_kit_with_gemini(active_client, active_model, notes_text, result_markdown, filename="notes", level="university"):
    """Use Gemini Structured JSON Output to build detailed A-to-Z Exam Mode, Quiz, Flashcards, and Voice Scripts."""
    schema = {
        "type": "OBJECT",
        "properties": {
            "flashcards": {
                "type": "ARRAY",
                "items": {
                    "type": "OBJECT",
                    "properties": {
                        "term": {"type": "STRING"},
                        "definition": {"type": "STRING"},
                        "topic": {"type": "STRING"},
                        "page": {"type": "INTEGER"},
                    },
                    "required": ["term", "definition", "topic", "page"],
                },
            },
            "quiz": {
                "type": "ARRAY",
                "items": {
                    "type": "OBJECT",
                    "properties": {
                        "question": {"type": "STRING"},
                        "options": {"type": "ARRAY", "items": {"type": "STRING"}},
                        "answer": {"type": "STRING"},
                        "explanation": {"type": "STRING"},
                        "topic": {"type": "STRING"},
                    },
                    "required": ["question", "options", "answer", "explanation", "topic"],
                },
            },
            "section_a_2m": {
                "type": "ARRAY",
                "items": {
                    "type": "OBJECT",
                    "properties": {
                        "q": {"type": "STRING"},
                        "a": {"type": "STRING"},
                    },
                    "required": ["q", "a"],
                },
            },
            "section_b_7m": {
                "type": "ARRAY",
                "items": {
                    "type": "OBJECT",
                    "properties": {
                        "q": {"type": "STRING"},
                        "answer": {"type": "STRING"},
                        "points": {"type": "ARRAY", "items": {"type": "STRING"}},
                        "diagram": {"type": "STRING"},
                    },
                    "required": ["q", "answer", "points", "diagram"],
                },
            },
            "section_c_10m": {
                "type": "ARRAY",
                "items": {
                    "type": "OBJECT",
                    "properties": {
                        "q": {"type": "STRING"},
                        "answer": {"type": "STRING"},
                        "points": {"type": "ARRAY", "items": {"type": "STRING"}},
                        "diagram": {"type": "STRING"},
                    },
                    "required": ["q", "answer", "points", "diagram"],
                },
            },
            "predicted_topics": {
                "type": "ARRAY",
                "items": {
                    "type": "OBJECT",
                    "properties": {
                        "topic": {"type": "STRING"},
                        "priority": {"type": "STRING"},
                        "reason": {"type": "STRING"},
                    },
                    "required": ["topic", "priority", "reason"],
                },
            },
            "voice_english": {"type": "STRING"},
            "voice_hinglish": {"type": "STRING"},
        },
        "required": [
            "flashcards", "quiz", "section_a_2m", "section_b_7m",
            "section_c_10m", "predicted_topics", "voice_english", "voice_hinglish",
        ],
    }

    prompt = f"""Analyze the uploaded study notes ({filename}, target level: {level}) and the synthesized study guide below.
Produce a complete, accurate, A-to-Z structured study kit:
- flashcards: 6 detailed active-recall cards covering all key concepts and formulas.
- quiz: 5 realistic exam MCQs with 4 plausible options prefixed "A) ", "B) ", "C) ", "D) ", single uppercase answer letter ("A"-"D"), and a clear 2-sentence explanation.
- section_a_2m: 4 direct 2-mark exam questions with crisp, accurate answers and formulas.
- section_b_7m: 3 detailed 7-mark conceptual questions, each with a complete paragraph answer, 4-5 structured points, and a clean ASCII block diagram.
- section_c_10m: 2 comprehensive 10-mark answers covering theory, step-by-step working, applications, and ASCII diagram.
- predicted_topics: 3 core topics emphasized in these notes (use qualitative priority like "High Emphasis" or "Core Concept", no fabricated percentages).
- voice_english & voice_hinglish: 90-word natural spoken revision scripts without markdown symbols.

NOTES:
{notes_text[:8000]}

GUIDE CONTEXT:
{result_markdown[:6000]}
"""
    try:
        resp, _ = generate_with_gemini_fallback(
            active_client,
            prompt,
            config=types.GenerateContentConfig(
                response_mime_type="application/json",
                response_json_schema=schema,
            ),
            primary_model=active_model,
        )
        parsed = json.loads(resp.text)
        base = generate_interactive_study_data(notes_text, result_markdown, filename)

        if parsed.get("flashcards"):
            base["flashcards"] = [
                {
                    "id": i + 1,
                    "term": c["term"],
                    "definition": c["definition"],
                    "topic": c.get("topic", "Study Deck"),
                    "page": c.get("page", 1),
                    "difficulty": "Key Concept",
                }
                for i, c in enumerate(parsed["flashcards"])
            ]
        if parsed.get("quiz"):
            base["quiz"] = [
                {
                    "id": i + 1,
                    "question": q["question"],
                    "options": q["options"][:4],
                    "answer": q["answer"].strip().upper()[:1],
                    "explanation": q["explanation"],
                    "topic": q.get("topic", "Syllabus"),
                }
                for i, q in enumerate(parsed["quiz"])
            ]
        base["aktu"] = {
            "section_a_2m": parsed.get("section_a_2m") or base["aktu"]["section_a_2m"],
            "section_b_7m": parsed.get("section_b_7m") or base["aktu"]["section_b_7m"],
            "section_c_10m": parsed.get("section_c_10m") or base["aktu"]["section_c_10m"],
            "predicted_topics": [
                {
                    "topic": p["topic"],
                    "probability": p["priority"],
                    "frequency": p["reason"],
                }
                for p in parsed.get("predicted_topics", [])
            ] or base["aktu"]["predicted_topics"],
        }
        if parsed.get("voice_english") and parsed.get("voice_hinglish"):
            base["voice_script"] = {
                "english": parsed["voice_english"],
                "hinglish": parsed["voice_hinglish"],
            }
        return base
    except Exception as json_err:
        print(f"Structured JSON kit fallback ({json_err}); using markdown + web-enriched parser.")
        return generate_interactive_study_data(notes_text, result_markdown, filename)


def format_gemini_error(error):
    """Return a helpful browser-facing explanation for common Gemini failures."""
    error_text = str(error)

    if "401" in error_text or "UNAUTHENTICATED" in error_text:
        return (
            "Gemini rejected authentication. If your key starts with AQ., it may "
            "be a new Google AI Studio authorization key; these are valid, but "
            "some projects/keys can return ACCESS_TOKEN_TYPE_UNSUPPORTED. Try "
            "creating a fresh key in a new/imported AI Studio project, make sure "
            "it is restricted to Gemini API only, and keep GEMINI_MODEL set to a "
            "current model such as gemini-3.5-flash."
        )

    if "503" in error_text or "UNAVAILABLE" in error_text or "high demand" in error_text.lower():
        return (
            "Gemini servers are temporarily busy (503 high demand). "
            "A local web-enriched study guide was generated instead — click Analyze again in a few seconds for full AI output."
        )

    if "429" in error_text or "RESOURCE_EXHAUSTED" in error_text:
        return "Gemini quota/rate limit was reached. Wait a bit or check your Google AI Studio quota."

    if "403" in error_text or "PERMISSION_DENIED" in error_text:
        return "Gemini access was denied. Check API key restrictions and make sure Generative Language API access is allowed."

    return error_text


def clear_uploads_folder():
    """Deletes all files inside the uploads folder."""
    deleted = []

    for filename in os.listdir(UPLOAD_FOLDER):
        file_path = os.path.join(UPLOAD_FOLDER, filename)
        try:
            if os.path.isfile(file_path) or os.path.islink(file_path):
                os.unlink(file_path)
                deleted.append(filename)
            elif os.path.isdir(file_path):
                shutil.rmtree(file_path)
                deleted.append(filename)
        except Exception as e:
            print(f"Failed to delete {file_path}: {e}")

    return deleted


init_database()


# =========================================================
# ROUTES
# =========================================================

def get_safe_redirect_target(target_url, default_endpoint="studio"):
    """Allow only internal relative paths for post-auth redirects to prevent open redirects."""
    if not target_url or not isinstance(target_url, str):
        return url_for(default_endpoint)
    cleaned = target_url.strip()
    if cleaned.startswith("/") and not cleaned.startswith("//") and "\\" not in cleaned:
        return cleaned
    return url_for(default_endpoint)


def extract_quiz_letter(value, default="A"):
    """Extract normalized A/B/C/D option letter from answers like 'A', 'b)', or 'Option C'."""
    text = str(value or "").strip().upper()
    m = re.match(r'^(?:OPTION\s+)?([A-D])\b', text)
    if m:
        return m.group(1)
    if text and text[0] in ("A", "B", "C", "D"):
        return text[0]
    return default


@app.route("/")
def home():
    """Serves the main NoteLense frontend page, or redirects logged-in students directly to their Study Studio."""
    user = current_user()
    if user and request.args.get("view") != "landing":
        return redirect(url_for("studio"))
    return render_template("index.html", user=user, db_ready=db_ready)


@app.route("/signup", methods=["GET", "POST"])
def signup():
    """Create a NoteLense account."""
    if session.get("user_id"):
        return redirect(url_for("studio"))

    if request.method == "POST":
        if not db_ready:
            init_database()
        if not db_ready:
            flash("Database service is initializing. Please try again.", "error")
            return render_template("signup.html", user=None, db_ready=db_ready)

        name = request.form.get("name", "").strip()
        email = request.form.get("email", "").strip().lower()
        password = request.form.get("password", "")
        confirm_password = request.form.get("confirm_password", "")

        if not name or not email or not password:
            flash("Name, email, and password are required.", "error")
            return render_template("signup.html", user=None, db_ready=db_ready)

        if password != confirm_password:
            flash("Passwords do not match.", "error")
            return render_template("signup.html", user=None, db_ready=db_ready)

        existing_user = query_one("SELECT id FROM users WHERE email = %s", (email,))
        if existing_user:
            flash("An account with this email already exists.", "error")
            return render_template("signup.html", user=None, db_ready=db_ready)

        password_hash = generate_password_hash(password)
        user_id = execute_db(
            "INSERT INTO users (name, email, password_hash) VALUES (%s, %s, %s)",
            (name, email, password_hash),
        )
        session["user_id"] = user_id
        flash("Account created successfully. Welcome to NoteLense Studio!", "success")
        return redirect(get_safe_redirect_target(request.args.get("next")))

    return render_template("signup.html", user=None, db_ready=db_ready)


@app.route("/login", methods=["GET", "POST"])
def login():
    """Authenticate an existing NoteLense user."""
    if session.get("user_id"):
        return redirect(url_for("studio"))

    if request.method == "POST":
        if not db_ready:
            init_database()
        if not db_ready:
            flash("Database service is initializing. Please try again.", "error")
            return render_template("login.html", user=None, db_ready=db_ready)

        email = request.form.get("email", "").strip().lower()
        password = request.form.get("password", "")
        user = query_one("SELECT * FROM users WHERE email = %s", (email,))

        if not user or not check_password_hash(user["password_hash"], password):
            flash("Invalid email or password.", "error")
            return render_template("login.html", user=None, db_ready=db_ready)

        session["user_id"] = user["id"]
        flash("Logged in successfully. Welcome to your Study Studio!", "success")
        return redirect(get_safe_redirect_target(request.args.get("next")))

    return render_template("login.html", user=None, db_ready=db_ready)


@app.route("/logout")
def logout():
    """End the current user session."""
    session.clear()
    flash("Logged out successfully.", "success")
    return redirect(url_for("home"))


@app.route("/profile")
@login_required
def profile():
    """Show account details and simple usage stats."""
    user = current_user()
    history_count = 0

    if user:
        count_row = query_one(
            "SELECT COUNT(*) AS total FROM analysis_history WHERE user_id = %s",
            (user["id"],),
        )
        history_count = count_row["total"] if count_row else 0

    return render_template(
        "profile.html",
        user=user,
        db_ready=db_ready,
        history_count=history_count,
    )


@app.route("/history")
@login_required
def history():
    """Show saved Gemini analyses for the logged-in user."""
    user = current_user()
    records = []

    if user:
        records = query_all(
            """
            SELECT id, filename, file_type, result, warning, warning_detail, created_at
            FROM analysis_history
            WHERE user_id = %s
            ORDER BY created_at DESC
            """,
            (user["id"],),
        )

    return render_template("history.html", user=user, db_ready=db_ready, records=records)


@app.route("/studio")
@login_required
def studio():
    """Serves the dedicated full-screen NoteLense Academic Study Studio."""
    return render_template("studio.html", user=current_user(), db_ready=db_ready)


@app.route("/analyze", methods=["POST"])
@login_required
def analyze():
    """
    Receives uploaded notes (single or multiple files), validates them,
    extracts text (with OCR for scans/handwritten notes), generates
    the comprehensive study guide via Gemini or fallback, and returns
    structured JSON for Interactive Flashcards, Quiz, AKTU Mode, and Citations.
    """
    # ---- Validate file presence ----
    uploaded_files = request.files.getlist("notes")
    if not uploaded_files or (len(uploaded_files) == 1 and uploaded_files[0].filename == ""):
        return jsonify({"error": "No file selected. Please choose a study document."}), 400

    mode = (request.form.get("mode") or "full").strip().lower()
    level = (request.form.get("level") or "university").strip().lower()

    combined_extracted_text = ""
    processed_filenames = []
    primary_filename = ""
    primary_ext = "pdf"

    for file in uploaded_files:
        if not file or file.filename == "":
            continue
        if not allowed_file(file.filename):
            return jsonify({
                "error": f"File '{file.filename}' has an unsupported type. Allowed: PDF, DOCX, TXT, PNG, JPG/JPEG."
            }), 400

        filename = secure_filename(file.filename)
        ext = filename.rsplit(".", 1)[1].lower()
        filepath = os.path.join(app.config["UPLOAD_FOLDER"], filename)

        try:
            file.save(filepath)
            file_text = extract_text(filepath, ext)
            if file_text and file_text.strip():
                if len(uploaded_files) > 1:
                    combined_extracted_text += f"\n\n===== [DOCUMENT: {filename}] =====\n" + file_text
                else:
                    combined_extracted_text += file_text
                processed_filenames.append(filename)
                if not primary_filename:
                    primary_filename = filename
                    primary_ext = ext
        except Exception as e:
            print(f"Extraction error on {filename}: {e}")
            return jsonify({
                "error": f"Failed to extract text from '{filename}'. Details: {str(e)}"
            }), 500

    if not combined_extracted_text.strip():
        return jsonify({
            "error": "Text extraction ran without errors but returned nothing. "
                     "This usually means the image/scan is too low quality for OCR to read, "
                     "or the document has no visible text on the page."
        }), 400

    # Store in session for quick Q&A in Ask Your PDF and Voice Tutor
    session["last_extracted_text"] = combined_extracted_text[:35000]
    session["last_filename"] = primary_filename or "document.pdf"
    session["last_filenames"] = processed_filenames
    session.modified = True

    # ---- Call Gemini or fall back locally ----
    try:
        active_client = client
        if active_client is None:
            current_key = os.getenv("GEMINI_API_KEY")
            if current_key:
                active_client = genai.Client(api_key=current_key)

        if active_client is None:
            raise RuntimeError("GEMINI_API_KEY is missing.")

        prompt = build_gemini_prompt(combined_extracted_text, mode=mode, level=level)
        active_model = resolve_model_name()

        print(f"Generating web-grounded content starting with model: {active_model} (mode: {mode}, level: {level})")
        response, used_model = generate_with_gemini_fallback(
            active_client,
            prompt,
            use_search=True,
            primary_model=active_model,
        )
        active_model = used_model

        result_text = response.text if response else ""
        if not result_text or not result_text.strip():
            raise ValueError("Gemini returned an empty response.")

        save_analysis_history(primary_filename, primary_ext, combined_extracted_text, result_text)

        # Build structured interactive study kit via Gemini JSON schema (with markdown/web fallback)
        study_kit = generate_structured_study_kit_with_gemini(
            active_client, active_model, combined_extracted_text, result_text, primary_filename, level
        )

        return jsonify({
            "result": result_text,
            "filename": primary_filename,
            "filenames": processed_filenames,
            "mode": mode,
            "level": level,
            "page_count": study_kit["page_count"],
            "chapters": study_kit["chapters"],
            "flashcards": study_kit["flashcards"],
            "quiz": study_kit["quiz"],
            "aktu": study_kit["aktu"],
            "voice_script": study_kit["voice_script"],
            "citations": study_kit["citations"]
        })

    except Exception as e:
        print("Gemini API ERROR:")
        print(type(e).__name__)
        print(str(e))

        fallback_result = build_local_study_material(combined_extracted_text, mode=mode, level=level)
        warning_detail = format_gemini_error(e)
        save_analysis_history(
            primary_filename,
            primary_ext,
            combined_extracted_text,
            fallback_result,
            "Gemini failed. Local fallback generated.",
            warning_detail,
        )

        study_kit = generate_interactive_study_data(combined_extracted_text, fallback_result, primary_filename)

        return jsonify({
            "result": fallback_result,
            "warning": "Gemini failed. Local fallback generated.",
            "warning_detail": warning_detail,
            "filename": primary_filename,
            "filenames": processed_filenames,
            "mode": mode,
            "level": level,
            "page_count": study_kit["page_count"],
            "chapters": study_kit["chapters"],
            "flashcards": study_kit["flashcards"],
            "quiz": study_kit["quiz"],
            "aktu": study_kit["aktu"],
            "voice_script": study_kit["voice_script"],
            "citations": study_kit["citations"]
        })


@app.route("/ask_pdf", methods=["POST"])
@login_required
def ask_pdf():
    """Ask questions from the uploaded document with page citations and level switching."""
    data = request.get_json(silent=True) or request.form
    question = (data.get("question") or "").strip()
    level = (data.get("level") or "university").strip().lower()
    filename = (data.get("filename") or session.get("last_filename") or "document.pdf").strip()

    if not question:
        return jsonify({"error": "Please enter a question to ask your notes."}), 400

    context = (data.get("context") or session.get("last_extracted_text") or "").strip()
    if not context:
        return jsonify({"error": "No notes found in context. Please upload a study document first."}), 400

    level_style = {
        "eli5": "Explain Like I'm 5: Use simple analogies, zero technical jargon, and friendly illustrative metaphors.",
        "beginner": "Beginner Level: Clear step-by-step logic and simple definitions.",
        "university": "University Level: Rigorous academic terminology, theoretical foundations, and formal proofs.",
        "aktu": "AKTU Exam Mode: State exact 2-mark definitions, formula representations, and high-yield exam tips."
    }.get(level, "University Level")

    prompt = f"""You are NoteLense 'Ask Your PDF' Intelligence Engine.
A student is asking a direct question about their uploaded notes: '{filename}'.
Target Tone & Level: {level_style}

STRICT CITATION RULES:
1. Answer accurately using the provided notes below.
2. For every assertion, definition, or formula, cite the exact source page in format `[Page X]` based on the page markers `--- [Page X] ---` present in the notes.
3. If the answer is not explicitly in the notes, say: "This topic is not explicitly mentioned in {filename}" and then provide a brief academic explanation clearly marked as supplementary.
4. Keep the answer beautifully structured with headings or bullet points.

Question: {question}

---
NOTES CONTENT:
{context[:16000]}
---
"""
    try:
        active_client = client
        if active_client is None:
            current_key = os.getenv("GEMINI_API_KEY")
            if current_key:
                active_client = genai.Client(api_key=current_key)

        if active_client:
            resp, _ = generate_with_gemini_fallback(active_client, prompt)
            answer_text = resp.text.strip() if resp else ""
        else:
            raise RuntimeError("Gemini offline")
    except Exception:
        # Heuristic local search
        keywords = [w.lower() for w in question.split() if len(w) > 3]
        matches = []
        for line in context.split("\n"):
            if any(k in line.lower() for k in keywords):
                matches.append(line.strip())
                if len(matches) >= 3:
                    break
        match_body = "\n".join(f"- {m}" for m in matches) if matches else "- Concepts from your uploaded lecture notes."
        answer_text = f"**Answer ({level.title()} Level):**\n\nBased on your notes:\n{match_body}\n\n*[Page 1]* (Directly referenced from notes)"

    import re
    citations = list(set(re.findall(r'\[Page\s+(\d+)\]', answer_text, re.IGNORECASE)))

    return jsonify({
        "answer": answer_text,
        "question": question,
        "citations": [f"Page {c}" for c in citations] if citations else ["Page 1"],
        "level": level
    })


@app.route("/voice_tutor", methods=["POST"])
@login_required
def voice_tutor():
    """Generates audio-friendly conversational explanations in English and Hinglish for Web Speech API."""
    data = request.get_json(silent=True) or request.form
    topic = (data.get("topic") or "Key Concepts").strip()
    language = (data.get("language") or "hinglish").strip().lower()
    filename = (data.get("filename") or session.get("last_filename") or "document.pdf").strip()
    context = (data.get("context") or session.get("last_extracted_text") or "").strip()

    prompt = f"""You are NoteLense AI Voice Tutor.
You are giving a short, clear, engaging verbal explanation to a university student on: "{topic}".
Target Language: {"Conversational Hinglish (Hindi + English mix spoken naturally in Indian colleges)" if language == "hinglish" else "Crisp, encouraging collegiate English"}.

Instructions:
- Speak directly to the student as their personal tutor.
- Keep sentences rhythmically paced for text-to-speech audio narration.
- Avoid markdown symbols (no asterisks, hash signs, or brackets) so it sounds natural when spoken.
- Explain: What is it, why is it important for semester exams, and one memorable analogy.
- Length: Around 80-120 words.

Topic: {topic}
Notes Context:
{context[:10000]}
"""
    try:
        active_client = client
        if active_client is None:
            current_key = os.getenv("GEMINI_API_KEY")
            if current_key:
                active_client = genai.Client(api_key=current_key)

        if active_client:
            resp, _ = generate_with_gemini_fallback(active_client, prompt)
            spoken_script = resp.text.strip() if resp else ""
        else:
            raise RuntimeError("Gemini offline")
    except Exception:
        if language == "hinglish":
            spoken_script = f"Sunho dhyan se. {topic} ke baare mein aapke notes mein bohot clearly explain kiya gaya hai. Iska main idea yeh hai ki system ki integrity aur efficiency maintain rahe. Exam mein Section A aur Section B ke liye iska definition aur diagram zaroor dekh lena. Agar koi doubt hai toh mic dabakar mujhse poocho."
        else:
            spoken_script = f"Listen carefully. Regarding {topic}, your lecture notes highlight this as a foundational pillar. For your upcoming exams, focus on the core definition, the architectural block diagram, and state guarantees. Feel free to ask any follow-up question right now."

    return jsonify({
        "topic": topic,
        "language": language,
        "script": spoken_script,
        "follow_ups": [
            f"Explain {topic} in AKTU 2-mark format",
            f"Give me a real-world example of {topic}",
            f"What are common exam mistakes in {topic}?"
        ]
    })


@app.route("/quiz_submit", methods=["POST"])
@login_required
def quiz_submit():
    """Evaluates submitted quiz answers, identifies weak topics, and returns mistake notebook items."""
    data = request.get_json(silent=True) or {}
    user_answers = data.get("answers", {})  # e.g. {"1": "A", "2": "B"}
    questions = data.get("questions", [])

    score = 0
    total = len(questions)
    mistakes = []
    topic_performance = {}

    for q in questions:
        qid = str(q.get("id"))
        correct = extract_quiz_letter(q.get("answer", "A"), default="A")
        selected = extract_quiz_letter(user_answers.get(qid, ""), default="")
        topic = q.get("topic", "General")

        if topic not in topic_performance:
            topic_performance[topic] = {"correct": 0, "total": 0}
        topic_performance[topic]["total"] += 1

        if selected == correct:
            score += 1
            topic_performance[topic]["correct"] += 1
        else:
            mistakes.append({
                "id": qid,
                "question": q.get("question"),
                "your_answer": selected or "Skipped",
                "correct_answer": correct,
                "explanation": q.get("explanation", ""),
                "topic": topic
            })

    weak_topics = [
        t for t, stats in topic_performance.items()
        if (stats["correct"] / stats["total"]) < 0.6
    ]

    percentage = round((score / total * 100), 1) if total > 0 else 0

    return jsonify({
        "score": score,
        "total": total,
        "percentage": percentage,
        "weak_topics": weak_topics if weak_topics else ["None - Great Mastery!"],
        "mistakes": mistakes
    })

@app.route("/clear", methods=["POST"])
def clear():
    """Deletes all files currently stored in the uploads folder."""
    try:
        deleted_files = clear_uploads_folder()
        return jsonify({
            "message": "Uploads folder cleared successfully.",
            "deleted_files": deleted_files
        })
    except Exception as e:
        print("Clear uploads error:", e)
        return jsonify({"error": "Failed to clear uploaded files."}), 500


@app.route("/healthz")
@app.route("/health")
def healthz():
    """Health check endpoint for Railway, Render, Docker, and monitoring."""
    return jsonify({
        "status": "healthy",
        "service": "NoteLense-AI",
        "database": "ready" if db_ready else "offline"
    }), 200


# =========================================================
# ERROR HANDLERS
# =========================================================

@app.route("/robots.txt")
def robots_txt():
    return app.send_static_file("robots.txt")


@app.route("/sitemap.xml")
def sitemap_xml():
    return app.send_static_file("sitemap.xml")


@app.route("/llms.txt")
def llms_txt():
    return app.send_static_file("llms.txt")


@app.route("/favicon.ico")
def favicon():
    return app.send_static_file("images/favicon.png")


@app.errorhandler(404)
def not_found(e):
    return jsonify({"error": "The requested resource was not found."}), 404


@app.errorhandler(413)
def file_too_large(e):
    return jsonify({"error": "File is too large. Maximum allowed size is 20MB."}), 413


@app.errorhandler(500)
def server_error(e):
    return jsonify({"error": "Internal server error. Please try again later."}), 500


# =========================================================
# RUN APP
# =========================================================

if __name__ == "__main__":
    app.run(
        debug=os.getenv("FLASK_DEBUG", "1") == "1",
        port=int(os.getenv("PORT", "5000")),
        use_reloader=False,
    )
