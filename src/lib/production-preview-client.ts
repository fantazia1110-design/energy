/** Read-only plan calculation: retry transient gateway/network failures, never writes. */
export async function fetchProductionPreview(payload:Record<string,unknown>,signal:AbortSignal){
 for(let attempt=0;attempt<2;attempt++){
  try{
   const response=await fetch('/api/production-batches/preview',{method:'POST',headers:{'Content-Type':'application/json',Accept:'application/json'},body:JSON.stringify(payload),signal,cache:'no-store'});
   if([502,503,504].includes(response.status)&&attempt===0){await new Promise(resolve=>setTimeout(resolve,700));if(signal.aborted)throw new DOMException('Aborted','AbortError');continue;}
   const text=await response.text();let json;
   try{json=JSON.parse(text);}catch{throw new Error(response.status>=500?'خادم حساب الخطة غير متاح مؤقتًا. أعد المحاولة.':'استجابة غير مكتملة من خادم الخطة. أعد المحاولة.');}
   if(!response.ok)throw new Error(json.error||(response.status===429?'طلبات كثيرة لحساب الخطة؛ انتظر قليلًا ثم أعد المحاولة.':`تعذر حساب الخطة (${response.status})`));
   return json;
  }catch(error){
   if(signal.aborted)throw error;
   if(error instanceof TypeError&&attempt===0){await new Promise(resolve=>setTimeout(resolve,700));continue;}
   throw error instanceof TypeError?new Error('انقطع الاتصال أثناء حساب الخطة. أعد المحاولة.'):error;
  }
 }
 throw new Error('تعذر حساب الخطة. أعد المحاولة.');
}
