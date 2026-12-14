import style from './page.module.scss';
import { message } from 'antd';
import React, { useContext, useMemo, useEffect, useCallback, useState } from 'react';
import { LanguageContext } from '@/app/context/languageContext';
import { ViewComponentProps } from '@/types/modalType';
import { resourceDefaultData } from '@/common/defaultData';
import { getResourcebyIds } from '@/common';
import Draggable from 'react-draggable';


function ViewComponent({
  children,
  item,
  canMove,
  movePos,
  onPosChange,
  itemStyle,
  onGetImgs,
}: ViewComponentProps) {
  console.log('-----item', item);
  const text = useContext(LanguageContext);
  const [myImageRes, setMyImageRes] = useState([{ ...resourceDefaultData }]);

  const initImage = useCallback(async (ids: string[]) => {
    try {
      let imageRes = await getResourcebyIds(ids)

        let data = Object.values(imageRes);
        console.log('---data', data);
        setMyImageRes(data);
        onGetImgs?.(data);
    } catch (error) {
      message.error(text.message3);
      return false;
    }
  }, [text.message3]);

  const thatItemCssStyle = useMemo(() => {
    if(!item?.key) return {};

    switch (item?.myType) {
      case 'ui_createEditBoxGroup':
        return {};
      case 'sysdialog_On':
        return {};
      default:
        return {
          marginTop: `${-(item?.transform?.anchor?.y * item?.transform?.size?.height) / 2}px`,
          marginLeft: `${-(item?.transform?.anchor?.x * item?.transform?.size?.width) / 2}px`,
          width: +((item?.transform?.size?.width / 2).toFixed(0)) || 0,
          height: +((item?.transform?.size?.height / 2).toFixed(0)) || 0,
          transform: `translate(${item?.node?.position?.x}px, ${item?.node?.position?.y}px)`,
        }
    }
  }, [item]);

  useEffect(() => {
    let imageIds = [];
    // ['Layer', 'Image', 'RichText', 'Button', 'ui_createEditBoxGroup', 'sysdialog_On', 'ui_createExitButton', 'playVideo'];
    switch (item?.myType) {
      case 'Image':
        imageIds.push(item?.sprite?.res_id?.replace('$', ''));
        break;
      case 'Button':
        imageIds.push(item?.button?.nRes_id?.replace('$', ''));
        break;
      case 'ui_createEditBoxGroup':
        imageIds.push(item?.confirmButton?.button.nRes_id?.replace('$', ''));
        break;
      case 'sysdialog_On':
        imageIds.push(item?.bg?.sprite?.res_id?.replace('$', ''));
        imageIds.push(item?.roleNameBG?.sprite?.res_id?.replace('$', ''));
        imageIds.push(item?.roleAvatar?.sprite?.res_id?.replace('$', ''));
        break;
      case 'ui_createExitButton':
        imageIds.push(item?.button?.nRes_id?.replace('$', ''));
        break;
    }
    imageIds.length > 0 && initImage(imageIds);
    setMyImageRes([]);
  }, [initImage, item])

  const renderContent = () => {
    switch (item?.myType) {
      case 'ui_createEditBoxGroup':
        return <div className={style.viewItem}
          style={{}}
        >
        </div>;
      case 'sysdialog_On':
        <div className={style.viewItem}
          style={{}}
        >
        </div>
        break;
      default:
        {
          const node = <div className={style.viewItem}
            style={{
              ...thatItemCssStyle,
              backgroundImage: `url(${myImageRes?.[0]?.url})`,
              backgroundSize: `cover`,
              ...itemStyle
            }}
          >
          </div>
          if (canMove) {
            return <Draggable position={movePos} onStop={(_,data)=>onPosChange?.({x:data.lastX,y:data.lastY})}>{node}</Draggable>
          }
          return node;
        }
    }
  };


  return (
    <div className={style.view}>
      { renderContent() }
      {children}
    </div>
  )
}

export default React.memo(ViewComponent);