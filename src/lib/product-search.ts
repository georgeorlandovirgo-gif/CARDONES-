import type {Product} from './catalog';
const normalize=(s:string)=>s.toLowerCase().normalize('NFKD').replace(/[\u0300-\u036f]/g,'').replace(/[^a-z0-9]+/g,' ').trim();
export function searchProducts(products:Product[],query:string):Product[]{
 const words=normalize(query).split(' ').filter(Boolean);
 if(!words.length)return products;
 return products.map((p,index)=>{
  const name=normalize(p.name), hay=normalize([p.name,p.subtitle,p.description,...p.category,...p.benefits].join(' '));
  return {p,index,match:words.every(w=>hay.includes(w)),score:words.reduce((n,w)=>n+(name.includes(w)?3:0),0)};
 }).filter(x=>x.match).sort((a,b)=>b.score-a.score||a.index-b.index).map(x=>x.p);
}
