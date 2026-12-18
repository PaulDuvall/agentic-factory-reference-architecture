# Site requirements

`site.in` and `pdf.in` name the direct dependencies. `site.txt` and `pdf.txt` pin every package by version and hash, compiled with uv 0.11.32 for Python 3.13 on Linux:

```bash
uv pip compile site-requirements/site.in --generate-hashes --python-version 3.13 --python-platform x86_64-manylinux_2_28 -o site-requirements/site.txt
```

```bash
uv pip compile site-requirements/pdf.in --generate-hashes --python-version 3.13 --python-platform x86_64-manylinux_2_28 -o site-requirements/pdf.txt
```
