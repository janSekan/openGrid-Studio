# Local openGrid Studio

Run `./deploy-local.sh` from this checkout to install the committed version in
`~/docker/stacks/opengrid-studio` and start it. The script replaces the stack
compose file and copies the tracked build inputs. Set STACK_DIR to override.
Alternatively run `docker compose up -d --build` directly from this repository.
Use one method at a time. Open http://localhost:8081 and use Configuration → Projects.
Dockge can refresh its list using Scan Stacks Folder.

The server has no login. Keep the loopback binding. Browser drafts are per
origin and part. Save writes a named project to SQLite. New, Open and Import
replace the target part's draft after confirmation. Save as creates a separate
project. JSON files contain editable geometry settings, not application preferences.
Import only trusted files. Clear Saved Config clears browser drafts, not SQLite.

## Backup and restore

Run from the deployed stack directory. Save the backup outside the stack.

    docker compose exec -T studio python -c 'import sqlite3; sqlite3.connect("/data/opengrid.db").backup(sqlite3.connect("/tmp/backup.db"))'
    docker compose cp studio:/tmp/backup.db "$HOME/opengrid-$(date +%Y%m%d-%H%M%S).db"

To restore, back up current data first, then stop the service and replace the
database from a known good backup (set BACKUP to its absolute path).

    docker compose stop studio
    docker compose run --rm -T studio python -c 'import sys,sqlite3; src=sqlite3.connect(":memory:"); src.deserialize(sys.stdin.buffer.read()); assert src.execute("pragma integrity_check").fetchone()==("ok",); src.backup(sqlite3.connect("/data/opengrid.db"))' < "$BACKUP"
    docker compose up -d

Never use down -v unless retiring all project data.

## Updates

Back up first. In the source checkout fetch upstream, merge upstream/main,
review and test before deploying. For a fresh clone of the fork, add upstream
with `git remote add upstream https://github.com/ClassicOldSong/openGrid-Studio.git`.
Use the same stack name and deployment directory to retain the volume.

## Multiconnect Standard

Choose Multiconnect in Part. Start with Calibration plate (112 × 56 × 6.5 mm).
Print flat, engraved side up, at 100%. Slide the intended head in from the open edge.
The numbers are nominal side clearances in mm. Select the smallest clearance
that slides freely on your printer. These straight, round-ended slots have no
locking mechanism. Test the fit before use. They do not prevent sliding out.

Mounting plate centres the slots and increases minimum dimensions as needed.
Length includes the rounded end. Pitch is centre to centre (28 mm for openGrid).
Negative tool exports the matching cutters only, with the narrow face at the
top. Align this face with the mounting face and the open ends with an edge
before subtracting. A slicer may centre imported parts independently.

The profile is an independent Manifold construction for David D's Multiconnect
interface. See the [openGrid assembly guide](https://www.opengrid.world/guides/quickstart/multiconnect/)
and the [community dimension audit](https://github.com/nszceta/opengrid-build123/blob/main/docs/dimension-audit/multiconnect-profile-parts.md).
No original meshes or external generator code are bundled.
Run `node tests/multiconnect.mjs` after installing the frontend dependencies.
