import { Params } from '../../types/indexedDB'

function onDBEvent(request: any) {
  return new Promise<void>((resolve, reject) => {
    request.onsuccess((res: any) => {
      resolve(res.target.result)
    })

    request.onerror((err: any) => {
      reject(err)
    })
  })
}

function openDB(params: Params = {
  indexedDBName: 'avgIndexDB',
  indexedDBTable: 'sceneAlterRecord',
  keyPath: 'id'
}) {
  return new Promise<void>((resolve, reject) => {
    const DBOpenRequest = window.indexedDB.open(params.indexedDBName);

    try {
      // 连接成功
      onDBEvent(DBOpenRequest).then((db) => {
        resolve(db);
      });
    } catch (err) {
      // 连接失败
      reject(err)
    }

    DBOpenRequest.onupgradeneeded = function(res: any) {
      console.log('IndexedDB 升级成功', res);
      res.target.result.createObjectStore(params.indexedDBTable, { keyPath: params.keyPath });
    };
  })
}

export {
  onDBEvent,
  openDB
}