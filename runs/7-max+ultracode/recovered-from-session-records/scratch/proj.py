import numpy as np, sys
def cam(pos, look, fov, zoom=1.012, aspect=16/9):
    pos=np.array(pos,float); look=np.array(look,float)
    f=look-pos; f/=np.linalg.norm(f)
    r=np.cross(f,[0,1,0]); r/=np.linalg.norm(r)
    u=np.cross(r,f)
    t=np.tan(np.radians(fov)/2)
    def P(p):
        d=np.array(p,float)-pos
        z=d@f
        x=(d@r)/z/(t*aspect)*zoom; y=(d@u)/z/t*zoom
        return (round(0.5+0.5*x,3), round(0.5-0.5*y,3), round(z,2))   # screen x (0 left..1 right), y (0 top .. 1 bottom), depth
    return P
if __name__=="__main__":
    pass
