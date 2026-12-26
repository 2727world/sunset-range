"""Use the shipped OFL fonts for sign mesh generation. Run in Python with fontTools and brotli."""
from pathlib import Path
from fontTools.ttLib import TTFont
root=Path(__file__).resolve().parents[2]
out=root/'tools'/'blender'/'fonts'
out.mkdir(exist_ok=True)
for face in ['bevan','anton','rye']:
    f=TTFont(root/'public'/'fonts'/(face+'.woff2'))
    f.flavor=None
    f.save(out/(face+'.ttf'))
