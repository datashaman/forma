if(location.protocol!=='file:'&&'serviceWorker' in navigator){
  const panel=document.querySelector('#offline')
  const status=panel.querySelector('span'),install=panel.querySelector('button')
  panel.hidden=false
  addEventListener('beforeinstallprompt',event=>{
    event.preventDefault()
    install.hidden=false
    install.onclick=()=>{
      install.hidden=true
      event.prompt()
    }
  })
  navigator.serviceWorker.register('sw.js').then(registration=>{
    const worker=registration.installing
    worker?.addEventListener('statechange',()=>{
      if(worker.state==='redundant'&&!registration.active)status.textContent='Offline download failed. Reload to retry.'
    })
    return navigator.serviceWorker.ready
  }).then(()=>{
    status.textContent='All scenes available offline'
  }).catch(()=>{
    status.textContent='Offline storage unavailable'
  })
}
