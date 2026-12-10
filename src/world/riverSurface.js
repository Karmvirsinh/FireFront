// Points are ordered from source to outlet. Search only nearby segments on
// their monotone longitudinal axis, then interpolate width and water level.
export function riverSample(river, x, z, withDirection = false) {
  const coordinate = river.axis === 'x' ? x : z;
  const start = river.points[0][river.axis];
  const n = Math.floor((coordinate - start) * river.direction);
  let offset;
  let distance = Infinity, radius = 0, level = 0, directionX = 0, directionZ = 0;
  for (let i=Math.max(0,Math.min(river.points.length-2,n-7));
    i<=Math.min(river.points.length-2,Math.max(0,n+7)); i++) {
    const a = river.points[i], b = river.points[i+1];
    const dx = b.x-a.x, dz = b.z-a.z;
    const t = Math.max(0,Math.min(1,((x-a.x)*dx+(z-a.z)*dz)/(dx*dx+dz*dz)));
    const d = Math.hypot(x-a.x-t*dx,z-a.z-t*dz);
    if (d >= distance) continue;
    distance = d;
    radius = a.radius+(b.radius-a.radius)*t;
    level = a.level+(b.level-a.level)*t;
    if(a.section||b.section){
      const side=dx*(z-a.z)-dz*(x-a.x)>=0?0:1;
      const left=a.section??[a.radius,a.radius,a.radius*.23,1,1,.23,.23];
      const right=b.section??[b.radius,b.radius,b.radius*.23,1,1,.23,.23];
      const value=i=>left[i]+(right[i]-left[i])*t;
      radius=value(side);
      const edge=d-radius;
      offset=edge<=0 ? -value(2)*Math.pow(Math.max(0,1-d/radius),value(3+side)) : edge*value(5+side);
    }else offset=undefined;
    if(withDirection){
      // Interpolate vertex tangents over adjacent stations so the flow
      // follows a bend without snapping at segment boundaries.
      const earlier=river.points[Math.max(0,i-1)];
      const later=river.points[Math.min(river.points.length-1,i+2)];
      const ax=b.x-earlier.x, az=b.z-earlier.z;
      const bx=later.x-a.x, bz=later.z-a.z;
      const an=Math.hypot(ax,az)||1, bn=Math.hypot(bx,bz)||1;
      directionX=ax/an*(1-t)+bx/bn*t;
      directionZ=az/an*(1-t)+bz/bn*t;
    }
  }
  const sample={edge:distance-radius,level};
  if(offset!==undefined)sample.offset=offset;
  if(withDirection)Object.assign(sample,{directionX,directionZ});
  return sample;
}
