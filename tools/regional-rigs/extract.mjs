import { mkdir } from 'node:fs/promises';
import { execFileSync } from 'node:child_process';
const input='src/client/assets/heroes/regions';
const output=input+'-rigs';
await mkdir(output,{recursive:true});
// Shared-canvas masks traced on the approved PNG-equivalent originals.
const rigs={
 'frostborn-spearman': {
   weapon:[[0,0],[74,0],[74,123],[57,125],[56,224],[60,224],[60,265],[56,265],[56,445],[63,446],[63,486],[33,488],[34,441],[33,268],[27,265],[27,225],[31,224],[29,126],[0,122]],
   grip:[[30,224],[57,224],[62,234],[56,263],[30,267],[26,257],[26,234]], wrap:[-2,1], zones:[]
 },
 'hedge-wizard': {
   weapon:[[9,23],[68,23],[73,65],[57,108],[58,150],[51,169],[51,195],[61,201],[57,233],[51,241],[52,275],[60,320],[54,357],[45,383],[54,406],[55,469],[30,470],[28,409],[30,385],[33,359],[37,327],[26,270],[24,236],[20,230],[22,195],[26,196],[28,161],[18,145],[24,111],[10,91],[7,64]],
   grip:[[25,197],[50,196],[61,205],[56,226],[51,239],[26,240],[21,231],[20,212]], wrap:[1,0], zones:[[155,196],[241,390]]
 },
 'rime-witch': {
   weapon:[[24,11],[47,4],[66,53],[67,88],[77,39],[94,42],[92,81],[83,116],[72,142],[69,164],[73,191],[79,191],[83,219],[77,220],[87,309],[97,348],[107,495],[85,495],[75,363],[70,323],[58,221],[51,215],[51,195],[54,194],[46,160],[48,135],[36,125],[7,84],[4,69],[28,67],[21,53]],
   grip:[[54,193],[73,191],[82,199],[80,215],[72,222],[55,221],[51,210],[51,201]], wrap:[1,1], zones:[[136,194],[220,477]]
 }
};
const contains=(p,x,y)=>p.some((_,i)=>{
 const [x1,y1]=p[i], [x2,y2]=p[(i+1)%p.length]; return (y1>y)!==(y2>y)&&x<(x2-x1)*(y-y1)/(y2-y1)+x1;
}) && p.reduce((n,[x1,y1],i)=>{const [x2,y2]=p[(i+1)%p.length];return n+Number((y1>y)!==(y2>y)&&x<(x2-x1)*(y-y1)/(y2-y1)+x1);},0)%2===1;
for(const [id,{weapon,grip,zones,wrap}] of Object.entries(rigs)){
 const file=input+'/'+id+'.webp';
 const [width,height]=execFileSync('ffprobe',['-v','error','-show_entries','stream=width,height','-of','csv=p=0',file]).toString().trim().split(',').map(Number);
 const data=execFileSync('ffmpeg',['-v','error','-i',file,'-frames:v','1','-f','rawvideo','-pix_fmt','rgba','pipe:1'],{maxBuffer:8_000_000});
 const body=Buffer.from(data), arm=Buffer.alloc(data.length), hand=Buffer.alloc(data.length);
 const pixel=(x,y)=>4*(y*width+x);
 for(let y=0;y<height;y++)for(let x=0;x<width;x++){
  const at=pixel(x,y); if(data[at+3]===0)continue;
  const masked=contains(weapon,x+.5,y+.5); const inGrip=contains(grip,x+.5,y+.5);
  if(inGrip){data.copy(hand,at,at,at+4);body[at+3]=0; continue;}
  if(!masked)continue;
  data.copy(arm,at,at,at+4); body[at+3]=0;
  if(!zones.some(([a,b])=>y>=a&&y<b))continue;
  let end=x;
  while(end<width-1&&contains(weapon,end+.5,y+.5))end++;
  const reSample=Math.min(width-1,end+2+((x+y)%2)*wrap[0]);
  const sample=pixel(reSample,Math.min(height-1,y+wrap[1]));
  if(data[sample+3]>220) data.copy(body,at,sample,sample+4);
 }
 for(const [name,buffer] of Object.entries({body,weapon:arm,grip:hand})) {
   execFileSync('ffmpeg',['-y','-v','error','-f','rawvideo','-pixel_format','rgba','-video_size',width+'x'+height,'-i','pipe:0','-frames:v','1','-c:v','libwebp','-quality','92',output+'/'+id+'-'+name+'.webp'],{input:buffer});
 }
 console.log(id,width,height);
}
