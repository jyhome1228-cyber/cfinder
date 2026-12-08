// Dedicated deployments opt in after connecting the publication API.
if(document.querySelector('meta[name="cf-publication"]')?.content==='enabled'){
 const targets={programs:'#programs .cf-program-heading',research:'#research .school-links h3',announcement:'body:has(#research) #page-heading'};
 fetch('/api/content',{cache:'no-store',credentials:'omit',redirect:'error'}).then(r=>r.ok?r.json():null).then(data=>{
  if(!Array.isArray(data?.items))return;
  function apply(){
   for(const item of data.items){
    if(!Object.hasOwn(targets,item.key)||typeof item.text!=='string')continue;
    const target=document.querySelector(targets[item.key]);
    if(!target||document.getElementById('published-'+item.key))continue;
    const p=document.createElement('p');p.id='published-'+item.key;p.textContent=item.text;
    p.style.cssText='white-space:pre-wrap;overflow-wrap:anywhere;line-height:1.75;padding:16px 20px;border-radius:12px;background:#eef3ff;color:#172c51;margin:16px 0';
    target.after(p);
   }
  }
  apply();window.addEventListener('hashchange',apply);
 }).catch(()=>{});
}
