"""Mai, a tricolour sheepdog, built in the same metre scale as the cattle.
Run blender -b --factory-startup --python tools/blender/sheepdog.py
The joints are posed in the meadow by distance travelled, not wall-clock time.
"""
from pathlib import Path
import sys
sys.path.insert(0,str(Path(__file__).resolve().parent))
from sculpt import *

paint('saddle','232530',.87)
paint('soot','353138',.89)
paint('blaze','f9edcf',.89)
paint('brows','ae6336',.79)
paint('muzzle','261f23',.42)
paint('eyeDog','321813',.18)
paint('irisDog','ad6733',.26)
paint('wet','fafffe',.25,0,1,.62)
paint('earPink','9c6655',.83)
paint('tongue','c55a69',.47)
paint('band','168481',.72)
paint('tagDog','e8ac41',.29,.66)
paint('pine','0d4740',.72)
r=random.Random(832)
def profile(sections,m,n=22):
 loft([(y,h,w,z,0) for y,z,w,h in sections],m,n,3,.946,axis='y')
def feather(p,q,d,m='saddle'):
 x,y,z=p;u,v,w=q
 stroke([(x,y,z,d*.51),((2*x+u)/3,(2*y+v)/3,(2*z+w)/3,d),(u,v,w,.00043)],m,6,2,flat=.46)

group('Collie')
profile([(-.357,.44,.042,.072),(-.317,.428,.109,.145),(-.206,.404,.143,.184),
 (-.106,.411,.141,.169),(.046,.429,.115,.127),(.148,.435,.119,.115),
 (.233,.422,.128,.128),(.318,.443,.099,.085),(.349,.427,.042,.048)],'saddle',30)
profile([(-.418,.479,.021,.052),(-.372,.450,.103,.142),(-.295,.441,.143,.187),
 (-.266,.431,.147,.194),(-.203,.399,.126,.18),(-.142,.368,.082,.136)],'blaze',26)
# The ruff, feathering on the elbows and a short wind-swept saddle.
for side in [-1,1]:
 for i in range(50):
  a=r.uniform(-.8,1.22)
  y=r.uniform(-.356,-.255);w=r.uniform(.011,.027)
  x=side*(.128*cos(a)+r.uniform(-.021,.012))
  z=.435+.159*sin(a)
  feather((x,y,z),(x*1.13,y+r.uniform(-.047,.065),z-r.uniform(.083,.135)),w,'blaze')
 for i in range(48):
  y=r.uniform(-.15,.278);z=.422+.083*cos(i*1.32)
  x=side*r.uniform(.075,.119)
  feather((x,y,z),(x*1.11,y+.078,z-r.uniform(.047,.077)),.016,'saddle' if i%9 else 'soot')
group('Ruff',(0,-.236,.501),'Collie')
stroke([(0,-.239,.455,.144),(0,-.299,.56,.144),(0,-.36,.654,.101)],
 'blaze',24,4,(1,0,0))
tire((0,-.335,.582),.127,.018,'band',(.498,0,0),32)
ell((0,-.459,.529),(.027,.012,.034),'tagDog',n=16)
ell((0,-.47,.524),(.011,.004,.013),'pine',n=14)
group('Skull',(0,-.359,.638),'Ruff')
profile([(-.553,.642,.055,.047),(-.502,.665,.103,.084),(-.437,.69,.129,.126),
 (-.38,.694,.136,.127),(-.322,.67,.109,.105),(-.287,.666,.037,.053)],'saddle',28)
# The white blaze tapers up the forehead, above the two cinnamon eyebrows.
stroke([(0,-.513,.648,.037),(0,-.512,.717,.032),(-.006,-.475,.791,.022),
 (-.015,-.421,.818,.013),(-.01,-.39,.82,.003)],'blaze',15,3)
profile([(-.656,.617,.028,.019),(-.623,.618,.057,.036),(-.562,.625,.073,.046),
 (-.502,.635,.072,.059),(-.478,.636,.034,.045)],'blaze',24)
ell((0,-.653,.632),(.045,.027,.026),'muzzle',n=22)
ell((0,-.572,.588),(.064,.083,.017),'muzzle')
group('Jaw',(0,-.52,.609),'Skull')
ell((0,-.559,.578),(.061,.081,.022),'blaze')
ell((0,-.567,.587),(.054,.087,.014),'muzzle')
stroke([(0,-.57,.602,.032),(0,-.636,.586,.038),(0,-.65,.569,.036),(0,-.654,.538,.025),(0,-.651,.532,.008)],
 'tongue',14,3,(0,0,1),.248)
for side,label in [(-1,'L'),(1,'R')]:
 group('Mask'+label,(side*.074,-.504,.699),'Skull')
 ell((side*.019,-.678,.635),(.009,.0038,.0056),'eyeDog')
 ell((side*.074,-.507,.699),(.026,.019,.025),'muzzle',n=18)
 ell((side*.074,-.518,.698),(.02,.016,.019),'irisDog')
 ell((side*.071,-.524,.698),(.014,.014,.017),'eyeDog',n=18)
 ell((side*.065,-.537,.705),(.005,.0038,.005),'wet',n=9)
 ell((side*.085,-.49,.745),(.03,.016,.013),'brows',(0,side*.242,side*.356))
 ell((side*.095,-.478,.642),(.028,.034,.027),'brows')
 for i in range(12):
  x=r.uniform(.104,.126)*side;z=r.uniform(.606,.686);y=r.uniform(-.434,-.366)
  feather((x,y,z),(x*1.26,y+.033,z-.07),.016,'saddle')
 for j in range(6):
  x=side*(.043+.002*j)
  cord([(x,-.598,.606+j*.002),(side*.083,-.587+j*.003,.596+j*.003),
   (side*(.131+.012*sin(j)),-.586+.009*j,.585+.003*j)],.00065,'blaze',4)
 group('Prick'+label,(side*.094,-.381,.772),'Skull')
 # Semi-pricked, one tip folded a little further forward than the other.
 tilt=.048 if side>0 else 0
 stroke([(side*.079,-.38,.736,.053,.044),(side*.099,-.36,.824,.069,.032),
  (side*.114,-.349,.911-tilt,.044,.022),(side*.135,-.389,.926-tilt,.03,.015),
  (side*.14,-.437,.876-tilt,.004,.008)],'saddle',14,3,(0,1,0))
 ell((side*.101,-.391,.823-tilt*.47),(.033,.009,.06-tilt*.4),'earPink',(-.28,side*.195,0))
 for i in range(7):
  x=side*(.122+.03*r.random());y=-.367+r.random()*.036
  feather((x,y,.835),(x*1.13,y+.034,.767),.013,'saddle')

 for fore in [True,False]:
  y=-.216 if fore else .231;x=.085*side
  upper=('Shoulder' if fore else 'Hip')+label
  group(upper,(x,y,.448),'Collie')
  knee=y+(.038 if fore else -.057)
  stroke([(x,y,.48,.063,.099),(x,y,.365,.074,.102),
    (x,knee,.228,.043,.061),(x,knee,.207,.032,.049)],'saddle',14,3)
  group(('Wrist' if fore else 'Heel')+label,(x,knee,.219),upper)
  heel=y+(.006 if fore else .081)
  stroke([(x,knee,.228,.038),(x,heel,.154,.033),(x,heel-.009,.101,.028)],'brows',14,2)
  stroke([(x,heel,.152,.034),(x,heel-.009,.091,.029),(x,heel-.027,.051,.032)],'blaze',14,3)
  ell((x,heel-.039,.033),(.044,.067,.032),'blaze',n=14)
  for offset in [-.023,0,.023]:
   ell((x+offset,heel-.086,.024),(.017,.029,.019),'blaze',n=10)
  for j in range(7):
   z=.201-.01*j
   feather((x+side*.018,knee+.017,z),(x+side*.023,heel+.055,z-.041),.013,'blaze' if z<.16 else 'brows')

group('BrushTail',(0,.281,.458),'Collie')
stroke([(0,.266,.47,.05),(0,.407,.416,.059),(0,.536,.32,.068),(0,.642,.311,.049)],'saddle',18,3)
stroke([(0,.604,.32,.054),(0,.71,.337,.044),(0,.773,.377,.008)],'blaze',16,3)
for i in range(76):
 y=r.uniform(.35,.712);z=.457-.15*math.sin((y-.31)*5.2)
 x=r.uniform(-.037,.037)
 feather((x,y,z),(x*1.25,y+.086,z-r.uniform(.02,.091)),.014,'blaze' if y>.594 else 'saddle')
finish('sheepdog')
