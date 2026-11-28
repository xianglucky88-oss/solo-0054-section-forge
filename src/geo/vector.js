export const add = (a,b) => a.map((v,i) => v+b[i]);
export const sub = (a,b) => a.map((v,i) => v-b[i]);
export const mul = (a,s) => a.map(v => v*s);
export const dot = (a,b) => a.reduce((sum,v,i) => sum+v*b[i],0);
export const cross = ([a,b,c],[x,y,z]) => [b*z-c*y,c*x-a*z,a*y-b*x];
export const length = a => Math.hypot(...a);
export const unit = a => mul(a,1/length(a));
export const lerp = (a,b,t) => a.map((v,i) => v+(b[i]-v)*t);
