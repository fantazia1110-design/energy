export const OPERATING_COST_FIELDS = [
 ['laborCost','العمالة'],['electricityCost','الكهرباء'],['waterCost','المياه'],
 ['transportCost','النقل'],['overheadCost','المصاريف غير المباشرة'],['otherCosts','مصاريف أخرى'],
] as const;
export type OperatingCostKey = typeof OPERATING_COST_FIELDS[number][0];
export type OperatingCosts = Record<OperatingCostKey,string>;
export const emptyOperatingCosts = ():OperatingCosts => Object.fromEntries(OPERATING_COST_FIELDS.map(([key])=>[key,'0'])) as OperatingCosts;
