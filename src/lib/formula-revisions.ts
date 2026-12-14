import type {Formula} from './formula-store';
export interface LocalFormulaRevision {id:string;version:number;savedAt:string;note:string;formula:Formula}
const key=(id:string)=>`bravo_formula_versions_v1:${id}`;
export function readLocalFormulaRevisions(id:string):LocalFormulaRevision[]{
 if(typeof window==='undefined')return [];
 try{const rows=JSON.parse(window.localStorage.getItem(key(id))||'[]');return Array.isArray(rows)?rows:[];}catch{return [];}
}
/** Archive before replacing a formula. A failed storage write aborts the save. */
export function archiveLocalFormulaRevision(formula:Formula){
 const rows=readLocalFormulaRevisions(formula.id);
 const snapshot={id:`${formula.id}-${formula.currentVersion}-${Date.now()}`,version:formula.currentVersion,savedAt:new Date().toISOString(),note:'محفوظة قبل تعديل التركيبة',baseBatchSize:formula.baseBatchSize,ingredientsCount:formula.ingredients.length,formula};
 window.localStorage.setItem(key(formula.id),JSON.stringify([snapshot,...rows.filter(row=>row.version!==formula.currentVersion)]));
}
