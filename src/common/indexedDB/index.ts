import { openDB, onDBEvent } from './tools';

openDB({
  indexedDBName: 'avgIndexDB',
  indexedDBTable: 'sceneAlterRecord',
  keyPath: 'id'
}).then((res: any) => {
  const db = res.target.result;
  const store = db.transaction(['sceneAlterRecord'], 'readwrite').objectStore('sceneAlterRecord');

  const addRequest = store.add({
    id: new Date().getTime(),
    name: '王二',
    age: 12,
    email: 'XXXX@xxx.com',
  });

  /*
  *添加失败
  */
  onDBEvent(addRequest).catch((err: any) => {
    console.log('数据添加失败', err);
  })
}).catch((err: any) => {
  console.error(err)
})