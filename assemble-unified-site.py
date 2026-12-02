#!/usr/bin/env python3
"""Package and verify the exact unified family site without changing any media.

prepare: run after the final browser bundles are built, against local dist.
assemble: combine verified existing sites plus the small reading overlay.
No command downloads content, executes fetched code, or updates a remote repo.
"""
import argparse
import hashlib
import json
from pathlib import Path, PurePosixPath
import shutil
import stat
from zipfile import ZIP_DEFLATED, ZipFile


ABC_REF = "e59ef7320af23012564d1c827dde680802782ddb"
ABC_MANIFEST_SHA256 = "a9b74497c211c50507b9d7bedf8f5900f2b3f2319536836f2fcfd612f70eabc1"
ABC_BUILDER_SHA256 = "2b889a86a2a727daf54dd6b3555392f1eaa1f619bf89db62b4813b2dd59f42ea"
LITTLEJOY_ARCHIVE_SHA256 = "fba81489c51fb225e1563e235eaf33c72c5a6bf104ab5fdc9d56caf68b02363c"
ROOT_ICONS = {"assets/icon.svg", "assets/icon-180.png", "assets/icon-192.png", "assets/icon-512.png"}


def require(condition, message):
    if not condition:
        raise RuntimeError(message)


def safe_relative(name):
    require(isinstance(name, str) and name and "\\" not in name, "Invalid relative path")
    require(not name.startswith("/") and all(part not in ("", ".", "..") for part in name.split("/")), f"Unsafe path: {name}")
    require(":" not in name.split("/")[0] and not PurePosixPath(name).is_absolute(), f"Unsafe path: {name}")
    return name


def source_path(base, name):
    name = safe_relative(name)
    candidate = base / name
    require(candidate.resolve().is_relative_to(base.resolve()), f"Path escapes source: {name}")
    require(not any(part.is_symlink() for part in [candidate, *candidate.parents] if part != base.parent), f"Symlink source is not allowed: {name}")
    return candidate


def digest(path):
    with path.open("rb") as stream:
        return hashlib.file_digest(stream, "sha256").hexdigest()


def inventory(base):
    require(base.is_dir() and not base.is_symlink(), f"Missing/unsafe site directory: {base}")
    result = {}
    for path in sorted(base.rglob("*")):
        require(not path.is_symlink(), f"Symlink is not allowed: {path}")
        if path.is_file():
            name = safe_relative(path.relative_to(base).as_posix())
            result[name] = {"bytes": path.stat().st_size, "sha256": digest(path)}
    return result


def verify_abc(base):
    manifest_path = source_path(base, "deployment-files.json")
    require(digest(manifest_path) == ABC_MANIFEST_SHA256, "ABC baseline manifest differs from the pinned publication")
    expected = json.loads(manifest_path.read_text())
    require(len(expected) == 1203 and "deployment-files.json" not in expected, "Unexpected ABC baseline manifest")
    expected["deployment-files.json"] = ABC_MANIFEST_SHA256
    actual = inventory(base)
    require(set(actual) == set(expected), "ABC baseline file set differs from its approved manifest")
    for name, checksum in expected.items():
        require(actual[name]["sha256"] == checksum, f"ABC baseline checksum differs: {name}")
    require(sum(name.endswith(".mp3") for name in actual) == 701, "ABC baseline must retain all 701 MP3 files")
    return actual


def counts(rows):
    names = list(rows)
    return {
        "files": len(names),
        "bytes": sum(rows[name]["bytes"] for name in names),
        "rootMp3": sum(name.endswith(".mp3") and not name.startswith("reading/") for name in names),
        "readingMp3": sum(name.endswith(".mp3") and name.startswith("reading/") for name in names),
        "mp4": sum(name.endswith(".mp4") for name in names),
    }


def prepare(args):
    site, abc = args.site.resolve(), args.reading_base.resolve()
    actual, old = inventory(site), verify_abc(abc)
    require(counts(actual)["rootMp3"] == 1036 and counts(actual)["readingMp3"] == 781 and counts(actual)["mp4"] == 3,
            "The complete approved 1036 + 781 recordings and 3 movies must be present")
    shared = {}
    for row in json.loads(args.shared_map.read_text()):
        name, target = safe_relative(row["reading"]), safe_relative(row["shared"])
        require(name not in shared, f"Duplicate shared mapping: {name}")
        require(actual.get("reading/" + name) == {"bytes": row["bytes"], "sha256": row["sha256"]}, f"Changed reading shared asset: {name}")
        require(actual.get(target) == {"bytes": row["bytes"], "sha256": row["sha256"]}, f"Changed root shared asset: {target}")
        shared[name] = target
    require(len(shared) == 975, "Expected all 975 verified shared assets")

    args.output.mkdir(parents=True, exist_ok=True)
    archive_path = args.output / "reading-overlay-v1.zip"
    rows, overlay_count = [], 0
    with ZipFile(archive_path, "w", ZIP_DEFLATED, compresslevel=6) as archive:
        for name, metadata in actual.items():
            row = {"path": name, **metadata}
            if not name.startswith("reading/"):
                row.update(source="root", sourcePath=name)
            else:
                relative = name[len("reading/"):]
                # Always package current reading code, catalogues and icons,
                # even when they match the original publication today.
                if relative.startswith("assets/") and old.get(relative) == metadata:
                    row.update(source="reading", sourcePath=relative)
                elif relative.startswith("assets/") and relative in shared:
                    row.update(source="root", sourcePath=shared[relative])
                else:
                    row.update(source="overlay", sourcePath=name)
                    archive.write(source_path(site, name), name)
                    overlay_count += 1
            rows.append(row)
    root_members = sorted(name for name in actual if "/" not in name or name in ROOT_ICONS)
    require(ROOT_ICONS.issubset(root_members), "All four current root icons are required")
    root_archive = args.output / "root-code-v1.zip"
    with ZipFile(root_archive, "w", ZIP_DEFLATED, compresslevel=6) as archive:
        for name in root_members:
            archive.write(source_path(site, name), name)
    manifest = {
        "format": "littlejoy-unified-site-v1",
        "readingBaseline": {"repository": "maoshio/abc-reading-family", "ref": ABC_REF,
                            "deploymentManifestSha256": ABC_MANIFEST_SHA256, "buildScriptSha256": ABC_BUILDER_SHA256,
                            "mp3": 701},
        "rootArchive": {"url": "https://github.com/maoshio/littlejoy-family/releases/download/v1.0.0/littlejoy-site-v1.0.0.zip",
                        "sha256": LITTLEJOY_ARCHIVE_SHA256},
        "rootCode": {"file": root_archive.name, "bytes": root_archive.stat().st_size,
                     "sha256": digest(root_archive), "files": len(root_members)},
        "overlay": {"file": archive_path.name, "bytes": archive_path.stat().st_size,
                    "sha256": digest(archive_path), "files": overlay_count},
        "counts": counts(actual),
        "files": rows,
    }
    manifest_path = args.output / "unified-site-manifest.json"
    manifest_path.write_text(json.dumps(manifest, ensure_ascii=False, indent=2) + "\n")
    print(json.dumps({"manifest": str(manifest_path), "rootCode": manifest["rootCode"],
                      "overlay": manifest["overlay"], "counts": manifest["counts"]}, ensure_ascii=False, indent=2))


def assemble(args):
    manifest = json.loads(args.manifest.read_text())
    require(manifest.get("format") == "littlejoy-unified-site-v1", "Unknown publication manifest format")
    require(manifest["rootArchive"]["sha256"] == LITTLEJOY_ARCHIVE_SHA256, "Unexpected root media package")
    baseline = manifest["readingBaseline"]
    require(baseline["ref"] == ABC_REF and baseline["deploymentManifestSha256"] == ABC_MANIFEST_SHA256
            and baseline["buildScriptSha256"] == ABC_BUILDER_SHA256, "Unexpected ABC baseline")
    verify_abc(args.reading_base.resolve())
    require(args.overlay.stat().st_size == manifest["overlay"]["bytes"]
            and digest(args.overlay) == manifest["overlay"]["sha256"], "Reading overlay checksum differs")
    output = args.output.resolve()
    sources = {"root": args.root_site.resolve(), "reading": args.reading_base.resolve()}
    require(all(output != base and not base.is_relative_to(output) and not output.is_relative_to(base) for base in sources.values()),
            "Output must be separate from input sites")
    require(not output.exists() or (output.is_dir() and not any(output.iterdir())), "Output must be new or empty")
    expected = {}
    for row in manifest["files"]:
        name = safe_relative(row["path"])
        require(name not in expected, f"Duplicate output file: {name}")
        require(row["source"] in {"root", "reading", "overlay"}, f"Unknown source for {name}")
        safe_relative(row["sourcePath"])
        expected[name] = row
    require(counts(expected) == manifest["counts"], "Manifest counts differ")
    require(manifest["counts"]["rootMp3"] == 1036 and manifest["counts"]["readingMp3"] == 781 and manifest["counts"]["mp4"] == 3,
            "Manifest omits part of the complete content")
    output.mkdir(parents=True, exist_ok=True)
    with ZipFile(args.overlay) as archive:
        members = archive.infolist()
        require(len(members) == len({member.filename for member in members}), "Duplicate overlay ZIP member")
        required_overlay = {row["sourcePath"] for row in expected.values() if row["source"] == "overlay"}
        require({member.filename for member in members} == required_overlay, "Overlay file set differs")
        for member in members:
            safe_relative(member.filename)
            require(not member.is_dir() and stat.S_IFMT(member.external_attr >> 16) in (0, stat.S_IFREG), "Unsafe overlay member")
        for name, row in expected.items():
            destination = output / name
            destination.parent.mkdir(parents=True, exist_ok=True)
            if row["source"] == "overlay":
                with archive.open(row["sourcePath"]) as source, destination.open("wb") as target:
                    shutil.copyfileobj(source, target)
            else:
                source = source_path(sources[row["source"]], row["sourcePath"])
                require(source.is_file(), f"Required source missing: {name}")
                shutil.copyfile(source, destination)
            require(destination.stat().st_size == row["bytes"] and digest(destination) == row["sha256"], f"Final file differs: {name}")
    actual = inventory(output)
    require(set(actual) == set(expected), "Unexpected or missing final site files")
    require(all(actual[name] == {"bytes": row["bytes"], "sha256": row["sha256"]} for name, row in expected.items()),
            "Final full-site verification failed")
    print(json.dumps({"verified": True, "manifestSha256": digest(args.manifest), **counts(actual)}, indent=2))


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    commands = parser.add_subparsers(dest="command", required=True)
    pack = commands.add_parser("prepare")
    pack.add_argument("--site", required=True, type=Path)
    pack.add_argument("--reading-base", required=True, type=Path)
    pack.add_argument("--shared-map", required=True, type=Path)
    pack.add_argument("--output", required=True, type=Path)
    build = commands.add_parser("assemble")
    build.add_argument("--root-site", required=True, type=Path)
    build.add_argument("--reading-base", required=True, type=Path)
    build.add_argument("--manifest", required=True, type=Path)
    build.add_argument("--overlay", required=True, type=Path)
    build.add_argument("--output", required=True, type=Path)
    args = parser.parse_args()
    (prepare if args.command == "prepare" else assemble)(args)


if __name__ == "__main__":
    main()
