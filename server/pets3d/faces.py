# The five profile pictures: fluffy animals sitting for a portrait, each in a roll neck with one accessory.
#   python faces.py <dog|cat|rabbit|bear|pig> <out.png> [res] [samples] [density]     then faces_pack.py lays them on their backdrops
import sys; sys.path.insert(0,'.')
from heads import *
from mathutils import Vector
KF=dict(
 dog=dict(n='dog',base='#e2a55f',pale='#fff6e8',ear='flop',eye=(.36,.23,.185),muz=(.235,.175,.13),nose='#2c1d1c',earc='#a9632f',knit='#2f3b52'),
 cat=dict(n='gcat',base='#b9bdc9',pale='#ffffff',ear='cat',inner='#f3b3bf',eye=(.37,.21,.205),muz=(.17,.11,.12),nose='#ee8f9f',iris='#4f9f8c',knit='#17171c'),
 rabbit=dict(n='rabbit',base='#fffaf4',pale='#ffffff',ear='hare',inner='#f6b9c4',eye=(.38,.21,.190),muz=(.17,.12,.12),nose='#ef94a4',iris='#6b3f3a',knit='#c9a9a6'),
 bear=dict(n='bear',base='#a8713f',pale='#f2dbb8',ear='round',inner='#e3ab88',eye=(.36,.23,.160),muz=(.245,.18,.13),nose='#2e1c1a',knit='#efe6d8'),
 pig=dict(n='pig',base='#f7bcc4',pale='#fbd3d8',ear='fold',inner='#ee9aa8',eye=(.38,.24,.170),muz=(.21,.155,.17),nose='#ec8f9f',knit='#5d6b57'))
class Face(Hood):
    def solid(s,p,ids=False):
        c=s.c; E=c['ear']; z=p[:,2]; k=1+.20*st(-z,.05,.75); p=p*np.stack([1+.08*st(-z,.05,.75),k,np.ones(len(p))],1) # a slimmer chin
        if E not in('hare','fold'): return super().solid(p,ids)
        c['ear']='none'; d,part=super().solid(p,True); c['ear']=E
        for sg in(-1,1):
            b=p*V(1,sg,1)
            if E=='hare':
                a=V(-.10,.30,.70); e=V(-.16,.52,1.95); u=np.clip(((b-a)@(e-a))/((e-a)@(e-a)),0,1); w=b-a-u[:,None]*(e-a); r=.115+.115*np.sin(np.pi*np.clip(u*.92+.06,0,1))**.8; f=np.sqrt((w[:,0]*2.0)**2+w[:,1]**2+w[:,2]**2)-r; h=np.sqrt(((w[:,0]-.11)*1.5)**2+w[:,1]**2+w[:,2]**2)-r*.66; f=np.maximum(f,-h)*.6
            else:
                a=V(.10,.56,.50); e=V(.44,.98,.50); u=np.clip(((b-a)@(e-a))/((e-a)@(e-a)),0,1); w=b-a-u[:,None]*(e-a); n=np.cross(e-a,V(0,1,-.5)); n/=np.linalg.norm(n); t=w@n; f=np.sqrt((w**2).sum(1)+2.2*t*t)-(.27*(1-u)**.75+.03); f=f*.55
            m=f<d; part=np.where(m,'ear',part); d=smin(d,f,.07)
        return (d,part) if ids else d
    def sdf(s,p): return np.maximum(s.solid(p),-(p[:,2]+.86))
    def paint(s,p,part):
        c=s.c; x,y,z=p.T; n=c['n']; col=np.tile(W(c['base']),(len(p),1)); T=lambda h:np.tile(W(h),(len(p),1)); mz=(part=='muz')*1.
        if n=='dog':
            col=mix(col,T(c['pale']),np.maximum(st(np.abs(y)-.09-.10*st(z,.1,.7),.05,-.02)*(x>.2)*(z>.0),np.maximum(mz,st(z,-.12,-.62)*st(x,.1,.5)))); col=mix(col,T(c['earc']),(part=='ear')*1.)
        elif n=='gcat':
            s1=st(np.sin(np.abs(y)*30-.6),.1,.7)*st(z,.42,.58)*(x>.0); s2=st(np.sin((z*17+np.abs(y)*5)),.35,.8)*st(np.abs(y),.60,.70)*st(z,.42,.30); col=mix(col,T('#7b808f'),np.clip(s1*(np.abs(y)<.42)+s2,0,1)*.8*(part!='ear')); col=mix(col,T(c['pale']),np.maximum(mz,st(z,-.05,-.22)*st(np.abs(y),.5,.36)*(x>.2)))
        elif n=='bear': col=mix(col,T(c['pale']),mz); col=mix(col,T('#c08a56'),st(z,.1,.9)*.35*(part=='head'))
        elif n=='pig': col=mix(col,T(c['nose']),mz*.55)
        for sg in(-1,1):
            b=p*V(1,sg,1); E=c['ear']
            if E=='round': i=st(np.linalg.norm((b-V(0,.62,.70))[:,1:],axis=1),.19,.15)*(x>.02)*(part=='ear')
            elif E=='cat': r=b-V(-.02,.50,.58); d0=V(0,math.sin(.42),math.cos(.42)); u=r@d0; w=np.linalg.norm((r-u[:,None]*d0)[:,1:],axis=1); i=(w<.31*(1-np.clip(u/.58,0,1))**.8*.62)*(x>.0)*(u>-.02)*(u<.45)*(part=='ear')*1.
            elif E=='hare': a=V(-.10,.30,.70); e=V(-.16,.52,1.95); u=((b-a)@(e-a))/((e-a)@(e-a)); w=b-a-np.clip(u,0,1)[:,None]*(e-a); i=st(np.linalg.norm(w[:,1:],axis=1),.150,.105)*(w[:,0]>.0)*(part=='ear')*st(u,.02,.12)*st(u,.97,.85)
            else: continue
            col=mix(col,T(c['inner']),i)
        ck=0
        for sg in(-1,1): ck=np.maximum(ck,st(np.sqrt(((y-sg*.60)/.15)**2+((z+.04)/.10)**2),1.15,.5)*(x>.2)*(part!='ear'))
        return mix(col,T('#ff8f9d'),ck*(.30 if n!='pig' else .28))
def make(k,path,res=512,samples=64,dens=1.):
    c=dict(KF[k]); n=c['n']; rs=np.random.RandomState(4); sc=reset(); sc.cycles.samples=samples; s=Face(c,'f'); sc.world.node_tree.nodes['Background'].inputs[1].default_value=.55
    for o in list(bpy.data.objects):
        if o.type=='LIGHT': bpy.data.objects.remove(o)
    def area(loc,e,size,col): l=bpy.data.lights.new('l','AREA'); l.energy=e; l.size=size; l.color=col; o=bpy.data.objects.new('l',l); sc.collection.objects.link(o); o.location=loc; o.rotation_euler=(-Vector(loc)).to_track_quat('-Z','Y').to_euler()
    area((3.4,-2.6,3.0),230,2.2,(1,.95,.88)); area((2.4,3.4,.6),55,3,(.90,.94,1)); area((-2.6,1.6,3.2),260,1.4,(1,.95,.9)); area((-2.2,-3.0,1.4),110,1.2,(.95,.96,1)) # key, fill and two from behind for a bright edge
    top=2.35 if n=='rabbit' else 1.45; lo=V(-1.15,-1.45,-1.0);hi=V(1.25,1.45,top); cell=.03; kk=((hi-lo)/cell).astype(int); g=np.stack(np.meshgrid(*[lo[i]+np.arange(kk[i])*cell for i in range(3)],indexing='ij'),-1).reshape(-1,3)
    v,f,_,_=measure.marching_cubes(s.sdf(g).reshape(kk),0,spacing=(cell,)*3); v=v+lo; f=f[:,::-1]; E=[]; er=c['eye'][2]
    for sg in(-1,1): P=s.front(sg*c['eye'][0],c['eye'][1])[0]; E.append((P-V(er*.40,0,0),V(1,sg*.12-.10,.06)))
    def look(p): _,part=s.solid(p,True); return s.paint(p,part),part
    col,part=look(v); addmesh(v,f,mat('skin',rough=.7,attr=True),col*.8)
    p=sample(v,f,int((260000 if n=='rabbit' else 210000)*dens),rs); nr=s.normal(p); col,part=look(p); x,y,z=p.T
    ln=np.select([part=='muz',part=='ear'],[.045,.13 if n=='dog' else .05],.125 if n!='pig' else .055)*(1.15 if n in('gcat','rabbit') else 1)
    nb=np.min([np.linalg.norm(p-e,axis=1) for e,_ in E],0)/er; ln*=st(nb,1.0,2.1)*.75+.25; ln*=st(np.linalg.norm((p-V(1.0,0,.12))/V(1,1.3,1),axis=1),.06,.34)*.75+.25
    if n=='pig': ln*=1-.8*(part=='muz')*(x>.98)
    down=V(0,0,-1.); out=p-V(.55,0,.12); out/=np.linalg.norm(out,axis=1)[:,None]; flow=out*.7+down*.55; flow=np.where((part=='ear')[:,None],V(0,0,.7) if c['ear'] not in('flop','fold') else V(0,0,-1.2),flow); flow-=(flow*nr).sum(1)[:,None]*nr; flow/=np.linalg.norm(flow,axis=1)[:,None]+1e-6
    cl=(noise(p,13,5)[:,None]*np.cross(nr,flow)+noise(p,17,8)[:,None]*flow*.5)*.38
    d1=nr*.85+flow*.75+cl+rs.normal(size=p.shape)*.10; d2=nr*.25+flow*1.1+cl*1.3+rs.normal(size=p.shape)*.16+V(0,0,-.15); ln*=rs.uniform(.7,1.12,len(p)); cc=np.clip(col*rs.normal(1.03,.06,len(p))[:,None],0,1); ok=nb>1.02
    strands(p[ok]-nr[ok]*.005,(d1/np.linalg.norm(d1,axis=1)[:,None])[ok],(d2/np.linalg.norm(d2,axis=1)[:,None])[ok],ln[ok],np.full(ok.sum(),.0052),cc[ok],hairmat(.42),6)
    hi_=mat('hi',V(1,1,1),.3,emit=2.2); dk=mat('dark',hexc('#33201d'),.45)
    for e,gz in E: eyeball(s,e,gz,er,hi_)
    N=s.front(0,.15)[0]
    if n=='pig':
        X=s.front(0,.07)[0]
        for sg in(-1,1): ball(X+V(-.005,sg*.075,.005),(.022,.030,.052),mat('nos',hexc('#a8505f'),.5),None,np.eye(3),20)
        for sg in(-1,1): u=np.linspace(0,1,12); P=s.front(sg*u*.15,-.13-.05*np.sin(u*np.pi*.75)); P[:,0]+=.03; tube(P,.012*(1-.4*u),dk)
    else:
        w=n in('gcat','rabbit'); ball(N+V(.012,0,0),(.05,.058 if w else .088,.042 if w else .060),mat('nose',hexc(c['nose']),.22,.6),None,np.eye(3),24); P=s.front(np.zeros(5),np.linspace(.12,.045,5)); P[:,0]+=.035; tube(P,.011,dk)
        for sg in(-1,1): u=np.linspace(0,1,12); P=s.front(sg*u*.125,.045-.05*np.sin(u*np.pi*.8)); P[:,0]+=.035; tube(P,.011*(1-.4*u),dk)
        if w:
            for sg in(-1,1):
                for j in range(3): b=s.front(sg*.17,.09-j*.035)[0]; u=np.linspace(0,1,8); tube(b+np.stack([u*.06-.1*u*u,sg*u*.45,(.07-.07*j)*u-.05*u*u],1)+V(.03,0,0),.0045*(1-u*.7),mat('wh',V(.8,.8,.82),.4))
    # the roll neck: shoulders and a ribbed collar, one closed shape each
    kn=mat('knit',hexc(c['knit']),.85); kn.node_tree.nodes['Principled BSDF'].inputs['Sheen Weight'].default_value=.35
    m=240; a=np.linspace(0,2*np.pi,m,endpoint=False)
    def lathe(rows,rib):
        q=[]; 
        for z0,rx,ry,am in rows: r=1+am*np.cos(a*rib); q.append(np.stack([np.cos(a)*rx*r-.05,np.sin(a)*ry*r,np.full(m,z0)],1))
        q=np.concatenate(q); addmesh(q,np.array([(i*m+j,i*m+(j+1)%m,(i+1)*m+(j+1)%m,(i+1)*m+j) for i in range(len(rows)-1) for j in range(m)]),kn)
    lathe([(-2.7,.80,1.30,.004),(-2.0,.78,1.26,.004),(-1.6,.72,1.15,.004),(-1.35,.63,.97,.005),(-1.18,.55,.78,.006),(-1.05,.52,.62,.006)],60)
    t=np.linspace(0,np.pi*2,26); lathe([(-.93+.13*np.cos(u),.56+.075*np.sin(u),.62+.075*np.sin(u),.014) for u in t],44); lathe([(-1.10+.10*np.cos(u),.57+.07*np.sin(u),.64+.07*np.sin(u),.014) for u in t],44)
    gold=mat('gold',hexc('#e0b25a'),.18,.3,metal=1); ring=lambda z0,rx,ry,r,mt,k=200:tube(np.stack([np.cos(np.linspace(0,2*np.pi,k))*rx-.05,np.sin(np.linspace(0,2*np.pi,k))*ry,z0-.16*np.cos(np.linspace(0,2*np.pi,k))**3*(np.cos(np.linspace(0,2*np.pi,k))>0)],1),r,mt)
    if k=='cat': # pearls
        pe=mat('pearl',V(.95,.91,.87),.12,.8)
        for i in range(46): w=2*math.pi*i/46; fr=max(0,math.cos(w)); ball(V(math.cos(w)*(.70+.05*fr)-.05,math.sin(w)*.80,-1.17-.16*fr**2),(.046,)*3,pe,None,np.eye(3),14)
    if k=='dog': # a fine chain with a round pendant
        ring(-1.17,.72,.84,.014,gold); ball(V(.70,0,-1.42),(.03,.085,.085),gold,None,np.eye(3),28)
    if k=='bear': # round spectacles
        for sg in(-1,1):
            C=s.front(sg*c['eye'][0],c['eye'][1])[0]+V(.115,0,.0); u=np.linspace(0,2*np.pi,60); tube(C+np.stack([-.10*np.abs(np.cos(u))*(np.cos(u)*1>0),sg*np.cos(u)*.255,np.sin(u)*.255],1),.0135,gold)
            u=np.linspace(0,1,14); tube(np.stack([C[0]-.10-u*.75,sg*(c['eye'][0]+.255+.36*np.sin(u*np.pi*.5)),np.full(14,C[2]+.05)],1),.012,gold)
        u=np.linspace(-1,1,20); C=s.front(0,c['eye'][1])[0]; tube(np.stack([np.full(20,C[0]+.10),u*(c["eye"][0]-.255),c['eye'][1]+.05+.04*(1-u*u)],1),.0135,gold)
    if k=='rabbit': # a satin bow at the ear
        sa=mat('satin',hexc('#1b1b22'),.22,.4); B=V(.28,-.44,.86)
        for sg in(-1,1):
            R=rot(0,0,sg*.18); ball(B+V(0,sg*.17,.02),(.07,.17,.115),sa,None,R,30); ball(B+V(.0,sg*.11,-.15),(.035,.055,.15),sa,None,rot(0,0,sg*.35),24)
        ball(B+V(.03,0,0),(.075,.06,.065),sa,None,np.eye(3),24)
    if k=='pig': # a beret
        be=mat('beret',hexc('#1d2029'),.95); be.node_tree.nodes['Principled BSDF'].inputs['Specular IOR Level'].default_value=.1; R=rot(0,-.06,.26); m2=90; w=np.linspace(0,2*np.pi,m2,endpoint=False); q=[]
        for rr,zz in ((.50,-.10),(.53,-.05),(.60,.02),(.72,.08),(.755,.15),(.73,.22),(.62,.285),(.42,.325),(.2,.34),(.01,.342)): q.append(np.stack([np.cos(w)*rr*.92,np.sin(w)*rr*(1+.02*np.sin(w*3)),np.full(m2,zz)+.02*np.sin(w*2+rr*5)*(rr>.4)],1))
        C=V(-.04,-.13,.80); addmesh(np.concatenate(q)@R.T+C,np.array([(i*m2+j,i*m2+(j+1)%m2,(i+1)*m2+(j+1)%m2,(i+1)*m2+j) for i in range(len(q)-1) for j in range(m2)]),be); tube((np.stack([np.zeros(6),np.linspace(0,.03,6),np.linspace(.33,.45,6)],1))@R.T+C,.022,be)
    aim(sc,2.95 if n!='rabbit' else 4.2,-.17 if n!='rabbit' else .455,0,res,20,5); sc.render.filepath=path; bpy.ops.render.render(write_still=True); print(path,flush=True)
if __name__=='__main__': a=sys.argv; make(a[1],a[2],*(int(x) for x in a[3:5]),*(float(x) for x in a[5:6]))
