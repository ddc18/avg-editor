import style from './page.module.scss';
import { Input } from 'antd';
import React, { useContext, useState } from 'react';
import { LanguageContext } from '../../../context/languageContext';

function SelectHandleObj(props: any) {
  const { arr, selectObj, selectItem } = props;
  const text = useContext(LanguageContext);
  const [list, setList] = useState(arr);
  console.log('-----重复----SelectHandleObj')
  const searchChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const { value } = e.target;

    if(!value) {
      setList(arr);
      return false;
    }
    const newArr = arr.filter((item: any) => {
      let name = item.name || item.tab?.name
      if (typeof name === 'string'){
        return name.indexOf(value) > -1;
      } 
      return false
    });

    setList(newArr);
  }
  return (
    <div className={style.selectHandleObjBox}>
      <div className={style.searchBox}>
        <Input onChange={searchChange} maxLength={20} className={style.searchInput} placeholder={text.popupText166}></Input>
      </div>
      
      <ul className={style.itemList}>
        { list.map((item: any) => (
          <li 
            onClick={() => {selectObj(item)}}
            key={item.key} 
            className={`${style.item} ellipsis ${item.key === selectItem?.key ? style.itemActive : ''}`}
          > 
            { item.name || item.tab?.name || item.label }
          </li>
        )) }
      </ul>
    </div>
  )
}

export default React.memo(SelectHandleObj);