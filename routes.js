// GitHub Pages serves extensionless paths. Local copies still open directly from disk.
const localFiles=location.protocol==='file:'||['localhost','127.0.0.1','[::1]'].includes(location.hostname)
function pageUrl(name){
  const slug=name==='ghostsignal'?'ghost-signal':name
  return localFiles?(slug||'index')+'.html':slug||'./'
}
{
  const slug=document.querySelector('link[rel=canonical]').href.split('/').pop()
  const target=pageUrl(slug)+location.search+location.hash
  if(/\/(session|ghostsignal)(\.html)?$/.test(location.pathname))location.replace(target)
  else if(!localFiles&&location.pathname.endsWith('.html'))history.replaceState(history.state,'',target)
}
