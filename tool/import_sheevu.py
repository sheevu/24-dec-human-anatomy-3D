"""Run once against upstream 59384e8. Requires Python 3 + numpy, and the two downloaded atlas files."""
import json,struct,numpy as np,sys,hashlib
from pathlib import Path
def load(f):
 b=Path(f).read_bytes()
 end=20+struct.unpack('<I',b[12:16])[0]
 return json.loads(b[20:end]),bytearray(b[end+8:])
def save(path,j,data):
 j['buffers'][0]['byteLength']=len(data)
 h=json.dumps(j,separators=(',',':')).encode()
 h+=b' '*(-len(h)%4)
 Path(path).write_bytes(struct.pack('<4sIII4s',b'glTF',2,len(h)+len(data)+28,len(h),b'JSON')+h+struct.pack('<I4s',len(data),b'BIN\0')+data)
a,b=load(sys.argv[1])
manifest=json.load(open(sys.argv[2]))
assert hashlib.sha256(Path(sys.argv[1]).read_bytes()).hexdigest()==manifest['systems']['viscera']['sha256']
names={m['sourceName']:m for m in manifest['parts'] if m['system']=='viscera'}
for s in ['digestive','respiratory','urogenital']:
 path='assets/models/systems/'+s+'.glb'
 j,data=load(path)
 def copy_accessor(idx):
  acc=a['accessors'][idx].copy()
  v=a['bufferViews'][acc['bufferView']].copy()
  off=v['byteOffset']
  v['byteOffset']=len(data)
  data.extend(b[off:off+v['byteLength']])
  acc['bufferView']=len(j['bufferViews'])
  j['bufferViews'].append(v)
  j['accessors'].append(acc)
  return len(j['accessors'])-1
 for n in j['nodes']:
  m=names.get(n['name'])
  if not m:continue
  p=j['meshes'][n['mesh']]['primitives'][0]
  q=a['meshes'][next(t['mesh'] for t in a['nodes'] if t['name']==m['id'])]['primitives'][0]
  old=j['accessors'][p['indices']]['count']//3
  new=a['accessors'][q['indices']]['count']//3
  if new<=old:continue
  acc=j['accessors'][p['attributes']['POSITION']]
  mat=np.array(n['matrix']).reshape(4,4).T
  center=mat[:3,:3]@((np.array(acc['min'])+acc['max'])/2)+mat[:3,3]
  size=np.abs(mat[:3,:3])@(np.array(acc['max'])-acc['min'])
  scale=.3534
  offset=np.array([0,.8573,.01225])
  assert np.max(np.abs(center-offset-scale*np.array(m['center'])))<.0005
  assert np.max(np.abs(size-scale*np.array(m['size'])))<.001
  p['attributes']={k:copy_accessor(v) for k,v in q['attributes'].items()}
  p['indices']=copy_accessor(q['indices'])
  n['matrix']=[scale,0,0,0,0,scale,0,0,0,0,scale,0,*offset,1]
  n.setdefault('extras',{})['atlasId']=m['id']
  print(n['name'],old,new)
 save(path,j,data)
