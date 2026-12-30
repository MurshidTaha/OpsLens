export function createEmbedder(onProgress) {
  let worker, pending;
  return texts=> {
    if(pending) return Promise.reject(new Error('Model is already processing.'));
    if(!worker){
      worker=new Worker('./embed-worker.mjs',{type:'module'});
      worker.onmessage=({data})=>{
        if(data.type==='progress')onProgress(data.message);
        else if(pending){const p=pending;pending=null;data.type==='result'?p.resolve(data.vectors):p.reject(new Error(data.message));}
      };
      worker.onerror=e=>{pending?.reject(new Error(e.message||'Model failed'));pending=null;worker.terminate();worker=null;};
    }
    return new Promise((resolve,reject)=>{pending={resolve,reject};worker.postMessage({id:1,texts});});
  };
}
