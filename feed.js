const SLA_FEED='https://qatar-south-wo-sla.zaid718461.chatgpt.site';
function reportRows(rows){
 return rows.map(row=>{
  const target=row.fields['WO target completion'];
  if(target===undefined || String(target??'').trim() || row.groups.includes(5))return row;
  return {...row,groups:[...row.groups,5]};
 });
}
async function downloadWorkbook(event){
 if(event)event.preventDefault();
 try{
  const response=await fetch(SLA_FEED+'/report.xlsx',{cache:'no-store'});
  if(!response.ok)throw Error();
  const link=document.createElement('a');link.href=URL.createObjectURL(await response.blob());
  link.download='Latest.xlsx';link.click();setTimeout(()=>URL.revokeObjectURL(link.href),60000);
 }catch{alert('The Excel download is unavailable. Please retry.')}
}
document.querySelectorAll('a[download]').forEach(a=>a.addEventListener('click',downloadWorkbook));
