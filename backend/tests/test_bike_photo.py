"""Bike photo (DECISIONS 156): upload, show, replace, remove; files stay in attachments/ and go into exports."""
from __future__ import annotations

import io
import zipfile

import pytest
from bikelog.api.app import create_app
from bikelog.db import make_session_factory
from bikelog.models import Bike
from bikelog.services.reference import ensure_reference_data
from fastapi.testclient import TestClient

TOKEN = "t"
JPEG = b"\xff\xd8\xff\xe0" + b"\x00" * 64
PNG = b"\x89PNG\r\n\x1a\n" + b"\x00" * 64


@pytest.fixture()
def app(engine, paths):
    factory = make_session_factory(engine)
    with factory() as s:
        ensure_reference_data(s)
        s.commit()
    c = TestClient(create_app(factory, paths, token=TOKEN, testing=True, static_dir=None))
    c.headers["X-BikeLog-Token"] = TOKEN
    bike = c.post("/api/bikes", json={"name": "TIME NXR"}).json()
    return c, factory, bike["id"]


def put(c, bike_id, data, ctype="image/jpeg"):
    return c.put(f"/api/bikes/{bike_id}/photo", content=data, headers={"Content-Type": ctype})


def test_new_bike_has_no_photo(app):
    c, _, bid = app
    assert c.get(f"/api/bikes/{bid}").json()["photo_url"] is None
    assert c.get(f"/api/bikes/{bid}/photo").status_code >= 400


def test_upload_shows_photo_on_bike_lists_and_serves_it(app, paths):
    c, _, bid = app
    r = put(c, bid, JPEG)
    assert r.status_code == 200, r.text
    url = r.json()["photo_url"]
    assert url.startswith(f"/api/bikes/{bid}/photo?v=")
    assert [b["photo_url"] for b in c.get("/api/bikes").json()] == [url]
    got = c.get(url)
    assert got.status_code == 200 and got.content == JPEG and got.headers["content-type"] == "image/jpeg"
    assert len(list((paths.attachments / "bikes").iterdir())) == 1


def test_replace_and_remove_keep_the_old_files(app, paths):
    c, _, bid = app
    first = put(c, bid, JPEG).json()["photo_url"]
    second = put(c, bid, PNG, "image/png").json()["photo_url"]
    assert first != second
    assert c.get(second).content == PNG
    assert c.delete(f"/api/bikes/{bid}/photo").json()["photo_url"] is None
    assert len(list((paths.attachments / "bikes").iterdir())) == 2      # nothing deleted


@pytest.mark.parametrize("data", [b"", b"GIF89a....", b"%PDF-1.7 not an image"])
def test_only_jpeg_png_webp_are_accepted(app, paths, data):
    c, _, bid = app
    r = put(c, bid, data, "application/octet-stream")
    assert r.status_code == 400
    assert c.get(f"/api/bikes/{bid}").json()["photo_url"] is None


def test_unknown_bike_is_refused(app):
    c, _, _ = app
    assert put(c, 9999, JPEG).status_code == 404


def test_a_stored_path_outside_the_photo_folder_is_never_served(app, paths):
    c, factory, bid = app
    (paths.attachments).mkdir(parents=True, exist_ok=True)
    (paths.root / "secret.jpg").write_bytes(JPEG)
    with factory() as s:
        s.get(Bike, bid).photo = "../secret.jpg"
        s.commit()
    assert c.get(f"/api/bikes/{bid}/photo").status_code == 404


def test_full_export_carries_the_photo(app):
    c, _, bid = app
    put(c, bid, JPEG)
    name = c.post("/api/exports").json()["name"]
    with zipfile.ZipFile(io.BytesIO(c.get(f"/api/exports/{name}").content)) as z:
        photos = [n for n in z.namelist() if n.startswith("attachments/bikes/")]
    assert len(photos) == 1
