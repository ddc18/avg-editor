import style from './page.module.scss';
import React, { useContext } from 'react';
import { LanguageContext } from '../../../context/languageContext';

function HandleObjName({ name }: { name: string }) {
  const text = useContext(LanguageContext);
  console.log('-----重复----HandleObjName')
  return (
    <>
      <div className={style.title}>
        <span className='redSpan'>*</span>
        { text.popupText165 }：
        <span className='blueSpan'>{ name }</span>
      </div>
    </>
  )
}

export default React.memo(HandleObjName);