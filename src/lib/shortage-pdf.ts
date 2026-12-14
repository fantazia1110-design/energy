/** Browser-side PDF export: no popups, print frames or server/database writes.
 * Canvas preserves the browser's Arabic shaping and the active program font. */
export async function createShortagePdf({title,subtitle,headings,rows,fontStack}:{title:string;subtitle:string;headings:string[];rows:string[][];fontStack:string}){
 const {jsPDF}=await import('jspdf');
 await Promise.race([document.fonts.ready,new Promise(resolve=>setTimeout(resolve,2000))]);
 const pdf=new jsPDF({orientation:'landscape',unit:'mm',format:'a4',compress:true});
 const width=1500,height=1060,pad=50,widths=[400,150,200,200,200,250];
 const previews:string[]=[];
 let canvas:HTMLCanvasElement,ctx:CanvasRenderingContext2D,y=0,pages=0;
 const setFont=(size:number)=>{ctx.font=`800 ${size}px ${fontStack}`;};
 const drawText=(value:string,x:number,top:number,size:number,color:string)=>{setFont(size);ctx.fillStyle=color;ctx.direction='rtl';ctx.textAlign='right';ctx.textBaseline='top';ctx.fillText(value,x,top);};
 const wrap=(value:string,max:number)=>{const lines:string[]=[];let line='';for(const word of value.split(/\s+/)){const candidate=line?`${line} ${word}`:word;if(ctx.measureText(candidate).width>max&&line){lines.push(line);line=word;}else line=candidate;}lines.push(line);return lines;};
 const addPage=()=>{if(pages)pdf.addPage();const image=canvas.toDataURL('image/png');previews.push(image);pdf.addImage(image,'PNG',0,0,297,210);pages++;};
 const start=()=>{
  canvas=document.createElement('canvas');canvas.width=width;canvas.height=height;const context=canvas.getContext('2d');if(!context)throw new Error('تعذر تجهيز ملف PDF');ctx=context;ctx.fillStyle='white';ctx.fillRect(0,0,width,height);
  drawText(title,width-pad,48,32,'firebrick');drawText(subtitle,width-pad,104,23,'black');
  y=170;let right=width-pad;
  headings.forEach((heading,i)=>{const w=widths[i];ctx.fillStyle='firebrick';ctx.fillRect(right-w,y,w,65);drawText(heading,right-18,y+18,24,'white');right-=w;});y+=65;
 };
 start();
 for(const [index,row] of rows.entries()){
  setFont(24);const wrapped=row.map((cell,i)=>wrap(cell,widths[i]-36));const h=Math.max(72,Math.max(...wrapped.map(lines=>lines.length))*37+26);
  if(y+h>height-65){addPage();start();}
  let right=width-pad;
  wrapped.forEach((lines,i)=>{const w=widths[i];ctx.fillStyle=i===4?'mistyrose':index%2?'whitesmoke':'white';ctx.fillRect(right-w,y,w,h);ctx.strokeStyle='silver';ctx.lineWidth=1;ctx.strokeRect(right-w,y,w,h);lines.forEach((line,n)=>drawText(line,right-18,y+13+n*37,24,i===4?'firebrick':'black'));right-=w;});y+=h;
 }
 if(!rows.length)drawText('لا توجد نواقص في هذه الطلبية',width-pad,y+25,24,'black');
 addPage();pdf.setProperties({title,subject:'بيان نواقص طلبية التصنيع'});return {blob:pdf.output('blob'),previews};
}
