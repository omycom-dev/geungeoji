# 지도 조각 펼치기: land 가지에 나눠 올린 묶음을 이어 누리집의 land/ 로 만든다. python3 land.py <묶음 폴더> <내보낼 폴더>
#   p-* = 건물·길·물·높이·걷는 길(풀어서 한꺼번에 줄인 것), s-* = 위성사진, sha256.txt = 두 묶음의 지문
import sys,os,glob,io,lzma,zlib,hashlib,tarfile
S,O=sys.argv[1:3]; join=lambda k:b''.join(open(f,'rb').read() for f in sorted(glob.glob(f'{S}/{k}-*')))
if not glob.glob(S+'/p-*'): print('::warning::지도 조각 묶음이 없어 가까운 지도를 빼고 올립니다'); sys.exit(0)
want=open(S+'/sha256.txt').read().split(); raw=lzma.decompress(join('p')); sat=join('s')
for a,b,n in ((raw,want[0],'건물'),(sat,want[1],'사진')): assert hashlib.sha256(a).hexdigest()==b,n+' 묶음의 지문이 다르다'
i=raw.index(b'\n\n'); p=i+2; n=0
for line in raw[:i].decode().split('\n'):
    f,z=line.split(' '); z=int(z); assert '..' not in f and not f.startswith('/'); os.makedirs(os.path.dirname(f'{O}/{f}') or O,exist_ok=True); open(f'{O}/{f}','wb').write(zlib.compress(raw[p:p+z],9)); p+=z; n+=1
assert p==len(raw); tarfile.open(fileobj=io.BytesIO(sat)).extractall(O,filter='data'); print('지도 조각',n,'개와 사진',sum(len(x) for _,_,x in os.walk(O+'/s')),'장')
