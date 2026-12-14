import style from './page.module.scss';
import React, { CSSProperties, useContext, useMemo, useState } from 'react';
import { Checkbox } from 'antd';
import type { CheckboxProps } from 'antd';
import { LanguageContext } from '@/app/context/languageContext';
import Preview from '@/app/components/editorContent/right/preview/Preview';
import type { PreviewComponentProps } from '@/types/modalType';
import { useAppSelector } from '@/lib/hooks';

function PreviewComponents(props: PreviewComponentProps) {
  const [width] = useState(640)
  const [height] = useState(360)
  const gameSize = useAppSelector((state)=>state.info.gameSize)
  const scale = useMemo<number>(()=>{
    let isHorizontalMode = true
    if(gameSize.width>=gameSize.height){
      isHorizontalMode = width/gameSize.width*gameSize.height <= height
    }else{
      isHorizontalMode = height/gameSize.height*gameSize.width > width
    }
    return isHorizontalMode ? width/gameSize.width : height/gameSize.height
  },[gameSize,width,height])
  const { children, parentLayerOptions, textStyleOptions, previewList, thatMyKey, focusEvent } = props;
  const text = useContext(LanguageContext);
  const [isHidden, setIsHidden] = useState(false);

  const onChange: CheckboxProps['onChange'] = (e) => {
    console.log(`checked = ${e.target.checked}`);
    setIsHidden(e.target.checked);
  };
  const onClick = (e: React.MouseEvent<HTMLSpanElement, MouseEvent>) => {
    if(focusEvent) {
      focusEvent(e)
    }
  }
  // console.log('-----PreviewComponents.children: ', children)
  return (
    <div className={style.previewContainer} style={{width,height}}>
      <div className={`${style.previewBox}`} onMouseDown={onClick} style={{'--previewBox-scale':scale}as CSSProperties}>
        {
          !isHidden
          ? <Preview parentLayerOptions={parentLayerOptions} textStyleOptions={textStyleOptions} list={previewList} thatMyKey={thatMyKey}>
            { children }
          </Preview>
          : children
        }
      </div>
      <div className={style.controlPreview}>
        <Checkbox className={style.myCheckbox} onChange={onChange}></Checkbox>
        { text.message32 }
      </div>
    </div>
  )
}

export default React.memo(PreviewComponents);