'use client';
import {useLayoutEffect,useRef} from 'react';

/** Move the entire toolbar below the identity when it cannot fit, never one orphan action. */
export function useHeaderActionsLayout() {
 const ref=useRef<HTMLDivElement>(null);
 useLayoutEffect(()=>{
  const header=ref.current;if(!header)return;
  let frame=0;
  const measure=()=>{
   const identity=header.querySelector<HTMLElement>(':scope > .page-header-identity');
   const actions=header.querySelector<HTMLElement>(':scope > .page-header-actions');
   if(!identity||!actions)return;
   const style=getComputedStyle(header),gap=parseFloat(style.columnGap)||16;
   const width=header.clientWidth-parseFloat(style.paddingInlineStart)-parseFloat(style.paddingInlineEnd);
   const controls=Array.from(actions.children).flatMap(child=>getComputedStyle(child).display==='contents'?Array.from(child.children):[child]).filter(child=>getComputedStyle(child).display!=='none');
   const controlGap=parseFloat(getComputedStyle(actions).columnGap)||10;
   const needed=controls.reduce((sum,child)=>sum+(child.classList.contains('page-header-search')?180:child.getBoundingClientRect().width),0)+Math.max(0,controls.length-1)*controlGap;
   header.dataset.headerActionsWrap=needed+identity.getBoundingClientRect().width+gap>width?'true':'false';
  };
  const schedule=()=>{cancelAnimationFrame(frame);frame=requestAnimationFrame(measure);};
  const resize=new ResizeObserver(schedule);resize.observe(header);
  const mutation=new MutationObserver(schedule);mutation.observe(header,{childList:true,subtree:true,characterData:true});
  schedule();return()=>{cancelAnimationFrame(frame);resize.disconnect();mutation.disconnect();};
 },[]);
 return ref;
}
