#!/usr/bin/env python3
"""Give the bundled catalog note types TusAnkim's own names, fields, templates and styling.

The package was authored on a third-party cloze note type and carried that brand's name, logo,
links, resource fields and stylesheet. This script rewrites assets/catalog/bka-tus-complete.apkg
in place so that nothing of it ships:

- the cloze note type is renamed and gets the template and stylesheet written below;
- its eight resource fields, empty in every note, are removed (Text and Extra keep ordinals 0, 1);
- the basic note type loses its import-collision name;
- the logo file leaves the media map and the archive.

Re-runnable: on a package that is already in the target state nothing is written.

Invariants (checked, the script exits non-zero otherwise):
- Note type ids, note ids, GUIDs, tags, sort fields, checksums and modification times, every card
  row, decks, presets and collection configuration are unchanged.
- A note's Text and Extra are byte-identical; only eight empty trailing fields are dropped.
- No note refers to the removed media file.
- The database file is rebuilt (VACUUM) so the replaced note types do not linger in free pages;
  the raw bytes of the collection are searched for the removed marks.
- PRAGMA integrity_check passes.
- Zip entry order, permissions and metadata are preserved for every remaining entry.

Afterwards run: npm run build:catalog-manifest && npm run pack:catalog
and regenerate the website data (cd website && npm run data:build).
"""
import hashlib
import json
import os
import shutil
import sqlite3
import sys
import tempfile
import time
import zipfile

PACKAGE_PATH = "assets/catalog/bka-tus-complete.apkg"

CLOZE_ID = "1566160514431"
BASIC_ID = "1603828285717"
CLOZE_NAME = "TusAnkim Boşluk Doldurma"
BASIC_NAME = "TusAnkim Temel (cevap yazmalı)"
KEPT_CLOZE_FIELDS = ["Text", "Extra"]
LEGACY_CLOZE_FIELD_COUNT = 10
RETIRED_MEDIA = "_AnKingRound.png"
# Fixed, so that a re-run reproduces the same note type rows.
NOTE_TYPE_MOD = 1796083200  # 2026-12-01 00:00:00 UTC

# Written for TusAnkim. Front: the sentence with its gap. Back: the sentence, then, only when the
# note has one, a rule and the extra explanation.
CLOZE_FRONT = '<div class="tk-metin">{{cloze:Text}}</div>\n'
CLOZE_BACK = (
    '<div class="tk-metin">{{cloze:Text}}</div>\n'
    "{{#Extra}}\n"
    '<hr class="tk-cizgi">\n'
    '<div class="tk-ek">{{Extra}}</div>\n'
    "{{/Extra}}\n"
)
CLOZE_CSS = """/* TusAnkim boşluk doldurma kartı */
.card {
  font-family: Arial, Helvetica, sans-serif;
  font-size: 28px;
  line-height: 1.3;
  text-align: center;
  color: #1f2a37;
  background-color: #ffffff;
}

.tk-metin {
  margin: 15px 4px 0;
}

.cloze {
  font-weight: bold;
  color: #1d5fa6;
}

.tk-cizgi {
  height: 1px;
  border: 0;
  margin: 1em 4px;
  background-color: currentColor;
  opacity: 0.2;
}

.tk-ek {
  margin: 0 4px;
  font-size: 0.85em;
  font-style: italic;
  opacity: 0.8;
}

.card img {
  max-width: 100%;
  height: auto;
}

.card.nightMode,
.card.night_mode {
  color: #f1f3f5;
  background-color: #1f2428;
}

.nightMode .cloze,
.night_mode .cloze {
  color: #5aa9f0;
}
"""

BRAND_MARKS = ("anking", "pathoma", "sketchy", "physeo", "first aid", "boards and beyond", "wikipedia")


def fail(message: str) -> None:
    sys.exit(f"HATA: {message}")


def table_digest(db: sqlite3.Connection, sql: str) -> str:
    digest = hashlib.sha256()
    for row in db.execute(sql):
        digest.update(repr(row).encode("utf-8"))
    return digest.hexdigest()


def raw_residue(collection: bytes) -> list:
    """Removed marks still present anywhere in the database file, free pages included."""
    lowered = collection.lower()
    return [mark for mark in (b"anking", b"-26ee6") if mark in lowered]


def target_models(models: dict) -> dict:
    """The models JSON in the target state; everything not named here is carried over as is."""
    result = json.loads(json.dumps(models))
    cloze = result[CLOZE_ID]
    names = [field["name"] for field in cloze["flds"]]
    if names[: len(KEPT_CLOZE_FIELDS)] != KEPT_CLOZE_FIELDS:
        fail(f"boşluk doldurma not türünün ilk alanları beklenen değil: {names}")
    if len(names) not in (len(KEPT_CLOZE_FIELDS), LEGACY_CLOZE_FIELD_COUNT):
        fail(f"boşluk doldurma not türünde beklenmeyen alan sayısı: {names}")
    if cloze.get("type") != 1 or len(cloze["tmpls"]) != 1 or cloze.get("sortf") != 0:
        fail("boşluk doldurma not türünün yapısı beklenen değil")
    cloze["name"] = CLOZE_NAME
    cloze["flds"] = cloze["flds"][: len(KEPT_CLOZE_FIELDS)]
    for ordinal, field in enumerate(cloze["flds"]):
        if field.get("ord") != ordinal:
            fail("alan sıra numaraları beklenen değil")
    cloze["tmpls"][0]["qfmt"] = CLOZE_FRONT
    cloze["tmpls"][0]["afmt"] = CLOZE_BACK
    cloze["css"] = CLOZE_CSS
    cloze["mod"] = NOTE_TYPE_MOD

    basic = result[BASIC_ID]
    if "{{type:" not in basic["tmpls"][0]["qfmt"]:
        fail("temel not türü cevap yazdırmıyor; adı buna göre seçilmişti")
    if basic["name"] != BASIC_NAME:
        basic["name"] = BASIC_NAME
        basic["mod"] = NOTE_TYPE_MOD
    return result


def main() -> None:
    with zipfile.ZipFile(PACKAGE_PATH) as archive:
        entries = archive.infolist()
        payload = {info.filename: archive.read(info.filename) for info in entries}
    media_map = json.loads(payload["media"].decode("utf-8"))

    work = tempfile.mkdtemp()
    try:
        db_path = os.path.join(work, "collection.anki21")
        with open(db_path, "wb") as handle:
            handle.write(payload["collection.anki21"])
        db = sqlite3.connect(db_path)
        db.create_collation("unicase", lambda a, b: (a.lower() > b.lower()) - (a.lower() < b.lower()))

        models = json.loads(db.execute("SELECT models FROM col").fetchone()[0])
        if set(models) != {CLOZE_ID, BASIC_ID}:
            fail(f"pakette beklenmeyen not türleri var: {sorted(models)}")
        wanted = target_models(models)
        retired_entries = [key for key, name in media_map.items() if name == RETIRED_MEDIA]
        legacy_notes = db.execute(
            "SELECT COUNT(*) FROM notes WHERE mid = ? AND length(flds) - length(replace(flds, char(31), '')) != ?",
            (int(CLOZE_ID), len(KEPT_CLOZE_FIELDS) - 1),
        ).fetchone()[0]

        residue = raw_residue(payload["collection.anki21"])
        if wanted == models and not retired_entries and legacy_notes == 0 and not residue:
            db.close()
            print("Paket zaten hedef durumda; hiçbir şey yazılmadı.")
            return

        referencing = db.execute(
            "SELECT COUNT(*) FROM notes WHERE instr(flds, ?) > 0", (RETIRED_MEDIA,)
        ).fetchone()[0]
        if referencing:
            fail(f"{referencing} not {RETIRED_MEDIA} dosyasına başvuruyor")

        note_identity = "SELECT id, guid, mid, mod, usn, tags, sfld, csum, flags, data FROM notes ORDER BY id"
        other_tables = {
            "cards": "SELECT * FROM cards ORDER BY id",
            "revlog": "SELECT * FROM revlog ORDER BY id",
            "graves": "SELECT * FROM graves ORDER BY oid, type",
            "col": "SELECT id, crt, mod, scm, ver, dty, usn, ls, conf, decks, dconf, tags FROM col",
            "basic notes": f"SELECT * FROM notes WHERE mid != {int(CLOZE_ID)} ORDER BY id",
        }
        before = {name: table_digest(db, sql) for name, sql in other_tables.items()}
        before_identity = table_digest(db, note_identity)
        before_fields = {
            note_id: flds.split("\x1f")
            for note_id, flds in db.execute("SELECT id, flds FROM notes WHERE mid = ?", (int(CLOZE_ID),))
        }

        trimmed = 0
        for note_id, fields in before_fields.items():
            if len(fields) == len(KEPT_CLOZE_FIELDS):
                continue
            if len(fields) != LEGACY_CLOZE_FIELD_COUNT:
                fail(f"not {note_id}: beklenmeyen alan sayısı {len(fields)}")
            if any(value != "" for value in fields[len(KEPT_CLOZE_FIELDS):]):
                fail(f"not {note_id}: kaldırılacak alanlardan biri boş değil")
            db.execute(
                "UPDATE notes SET flds = ? WHERE id = ?",
                ("\x1f".join(fields[: len(KEPT_CLOZE_FIELDS)]), note_id),
            )
            trimmed += 1
        db.execute("UPDATE col SET models = ?", (json.dumps(wanted, ensure_ascii=False, separators=(",", ":")),))
        db.commit()
        # A replaced row stays readable in the file's free pages until the file is rebuilt.
        db.execute("VACUUM")

        # Only the intended rows changed.
        for name, sql in other_tables.items():
            if table_digest(db, sql) != before[name]:
                fail(f"{name} değişti")
        if table_digest(db, note_identity) != before_identity:
            fail("notların kimlik, etiket, sıralama alanı ya da sağlama değerleri değişti")
        for note_id, flds in db.execute("SELECT id, flds FROM notes WHERE mid = ?", (int(CLOZE_ID),)):
            if flds.split("\x1f") != before_fields[note_id][: len(KEPT_CLOZE_FIELDS)]:
                fail(f"not {note_id}: Text ya da Extra değişti")
        stored = json.loads(db.execute("SELECT models FROM col").fetchone()[0])
        for model_id, model in stored.items():
            for key, value in models[model_id].items():
                if key in ("name", "mod", "css", "flds", "tmpls"):
                    continue
                if model.get(key) != value:
                    fail(f"not türü {model_id}: {key} değişti")
        if stored[BASIC_ID]["flds"] != models[BASIC_ID]["flds"] or stored[BASIC_ID]["tmpls"] != models[BASIC_ID]["tmpls"] \
                or stored[BASIC_ID]["css"] != models[BASIC_ID]["css"]:
            fail("temel not türünün alanları, şablonu ya da stili değişti")
        lowered = json.dumps(stored, ensure_ascii=False).lower()
        for mark in BRAND_MARKS + ("http://", "https://", "<script", "-26ee6"):
            if mark in lowered:
                fail(f"not türlerinde hâlâ '{mark}' geçiyor")
        integrity = db.execute("PRAGMA integrity_check").fetchone()[0]
        if integrity != "ok":
            fail(f"SQLite bütünlük denetimi başarısız: {integrity}")
        db.close()

        with open(db_path, "rb") as handle:
            payload["collection.anki21"] = handle.read()
        residue = raw_residue(payload["collection.anki21"])
        if residue:
            fail(f"koleksiyon dosyasında hâlâ {residue} geçiyor")
        for key in retired_entries:
            del media_map[key]
        if RETIRED_MEDIA in media_map.values():
            fail("medya listesinde logo kaldı")
        payload["media"] = json.dumps(media_map, ensure_ascii=False, separators=(",", ":")).encode("utf-8")
        missing = [key for key in media_map if key not in payload]
        if missing:
            fail(f"medya listesindeki girdiler arşivde yok: {missing}")

        now = time.localtime()[:6]
        kept = [info for info in entries if info.filename not in retired_entries]
        temporary = PACKAGE_PATH + ".tmp"
        with zipfile.ZipFile(temporary, "w") as archive:
            for info in kept:
                clone = zipfile.ZipInfo(info.filename, date_time=info.date_time)
                clone.compress_type = info.compress_type
                clone.external_attr = info.external_attr
                if info.filename in ("collection.anki21", "media"):
                    clone.date_time = now
                archive.writestr(clone, payload[info.filename])
        with zipfile.ZipFile(temporary) as archive:
            if archive.testzip() is not None:
                fail("yazılan arşiv bozuk")
            if len(archive.infolist()) != len(media_map) + 2:
                fail("arşivdeki girdi sayısı medya listesiyle uyuşmuyor")
        os.replace(temporary, PACKAGE_PATH)

        print(f"Not türleri: '{models[CLOZE_ID]['name']}' → '{CLOZE_NAME}', '{models[BASIC_ID]['name']}' → '{BASIC_NAME}'")
        print(f"Alanlar: {[f['name'] for f in models[CLOZE_ID]['flds']]} → {KEPT_CLOZE_FIELDS}")
        print(f"{trimmed} notun boş sekiz alanı kaldırıldı; {len(retired_entries)} medya dosyası çıkarıldı "
              f"({len(media_map)} medya kaldı).")
        print(f"Paket yazıldı: {PACKAGE_PATH} ({os.path.getsize(PACKAGE_PATH)} bayt)")
    finally:
        shutil.rmtree(work, ignore_errors=True)


if __name__ == "__main__":
    main()
