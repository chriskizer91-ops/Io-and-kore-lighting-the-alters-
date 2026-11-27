import sys,glob
from PIL import Image
files=sorted(glob.glob(sys.argv[1]+'/*.png')); out=sys.argv[2]; W=int(sys.argv[3]) if len(sys.argv)>3 else 640
H=W*800//1280; cols=2; rows=(len(files)+1)//2
sh=Image.new('RGB',(W*cols,H*rows))
for k,f in enumerate(files): sh.paste(Image.open(f).resize((W,H)),((k%cols)*W,(k//cols)*H))
sh.save(out)
