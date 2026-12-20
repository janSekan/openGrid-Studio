import json
import os
import sqlite3
from contextlib import contextmanager
from datetime import datetime, timezone
from pathlib import Path
from typing import Literal

from fastapi import FastAPI, HTTPException, Response
from fastapi.staticfiles import StaticFiles
from pydantic import BaseModel, Field, ConfigDict

app = FastAPI()
db = Path(os.getenv("PROJECT_DB", "data/opengrid.db"))
db.parent.mkdir(exist_ok=True, parents=True)


@contextmanager
def connection():
    con = sqlite3.connect(db)
    con.row_factory = sqlite3.Row
    try:
        with con:
            yield con
    except sqlite3.IntegrityError:
        raise HTTPException(409, "Project name already exists.")
    finally:
        con.close()


with connection() as con:
    con.execute("""CREATE TABLE IF NOT EXISTS projects (
        id INTEGER PRIMARY KEY AUTOINCREMENT, name TEXT UNIQUE COLLATE NOCASE,
        part TEXT, config TEXT, created TEXT, updated TEXT)""")


class Project(BaseModel):
    model_config = ConfigDict(str_strip_whitespace=True)
    name: str = Field(min_length=1, max_length=120)
    part: Literal["opengrid-board", "picarail", "pipeware", "multiconnect"]
    config: dict


@app.get("/api/projects")
def projects():
    with connection() as con:
        return [dict(row) for row in con.execute(
            "SELECT id,name,part,created,updated FROM projects ORDER BY updated DESC")]


@app.get("/api/projects/{key}")
def read(key: int):
    with connection() as con:
        row = con.execute("SELECT * FROM projects WHERE id=?", (key,)).fetchone()
        if not row:
            raise HTTPException(404, "Project missing.")
        return dict(row) | {"config": json.loads(row["config"])}


@app.post("/api/projects", status_code=201)
def create(project: Project):
    now = datetime.now(timezone.utc).isoformat()
    with connection() as con:
        key = con.execute("INSERT INTO projects VALUES(NULL,?,?,?,?,?)",
                          (project.name, project.part, json.dumps(project.config), now, now)).lastrowid
    return read(key)


@app.put("/api/projects/{key}")
def update(key: int, project: Project, revision: str):
    with connection() as con:
        if not con.execute("""UPDATE projects SET name=?,part=?,config=?,updated=?
                              WHERE id=? AND updated=?""",
                           (project.name, project.part, json.dumps(project.config),
                            datetime.now(timezone.utc).isoformat(), key, revision)).rowcount:
            raise HTTPException(409, "Project changed or removed. Reopen or save as a copy.")
    return read(key)


@app.delete("/api/projects/{key}")
def delete(key: int, revision: str):
    with connection() as con:
        if not con.execute("DELETE FROM projects WHERE id=? AND updated=?", (key, revision)).rowcount:
            raise HTTPException(409, "Project changed or removed. Refresh the list.")
    return Response(status_code=204)


app.mount("/", StaticFiles(directory="dist", html=True))
