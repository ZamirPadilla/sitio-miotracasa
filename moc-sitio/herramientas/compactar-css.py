import re,sys
src=open(sys.argv[1]).read()
src=re.sub(r'/\*.*?\*/','',src,flags=re.S)
# proteger strings
strs=[]
def keep(m): strs.append(m.group(0)); return f'\x00{len(strs)-1}\x00'
s=re.sub(r'"(?:\\.|[^"\\])*"|\'(?:\\.|[^\'\\])*\'',keep,src)
s=re.sub(r'/\*.*?\*/','',s,flags=re.S)
s=re.sub(r'\s+',' ',s)
s=re.sub(r'\s*([{};,>])\s*',r'\1',s)       # alrededor de llaves, ; , >
s=re.sub(r':\s+',':',s)                      # después de dos puntos
s=s.replace(';}','}')
s=re.sub(r'\s*!important','!important',s)
s=re.sub(r'\x00(\d+)\x00',lambda m:strs[int(m.group(1))],s).strip()
open(sys.argv[2],'w').write(s+'\n')
print(len(src),'->',len(s))
