"""Create an offline LAN distribution from an existing npm run build."""
from pathlib import Path
from zipfile import ZipFile, ZIP_DEFLATED

with ZipFile("Zeppelin-LAN.zip", "w", ZIP_DEFLATED) as archive:
    for folder in ("dist", "vendor"):
        for path in sorted(Path(folder).rglob("*")):
            if path.is_file():
                archive.write(path)
    for file in ("data/README.md", "data/population.csv", "src/lakes.js", "src/settlements.js", "public/elevation-credits.txt"):
        archive.write(file)
    for file in ("server.py", "README.md"):
        archive.write(file)
    for dep in ("three", "lucide", "@fontsource/barlow", "@fontsource/barlow-condensed", "@fontsource/ibm-plex-mono"):
        archive.write(Path("node_modules", dep, "LICENSE"), "licenses/" + dep.split("/")[-1] + ".txt")
    archive.writestr("Start Zeppelin.cmd", '@echo off\r\ncd /d "%~dp0"\r\npython server.py\r\npause\r\n')
