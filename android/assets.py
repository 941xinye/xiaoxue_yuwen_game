import sys,zipfile,pathlib
out=pathlib.Path(sys.argv[1])
with zipfile.ZipFile(out/'base.apk','a') as pkg:
 pkg.write(out/'classes.dex','classes.dex')
 for p in pathlib.Path('dist').rglob('*'):
  if p.is_file():
   pkg.write(p,'assets/'+p.relative_to('dist').as_posix(),compress_type=zipfile.ZIP_DEFLATED)
