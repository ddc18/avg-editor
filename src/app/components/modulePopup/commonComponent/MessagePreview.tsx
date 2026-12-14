import style from './page.module.scss';
import React, {  } from 'react';
import { Flex } from 'antd';
import { CreateMessageData, ImgSelectProps } from '@/types/modalType';

export default function MessagePreview({
  data, 
  myImageItem,
  customStyleMap,
  children
}: {
  data: CreateMessageData;
  myImageItem: {
    pic: ImgSelectProps;
    role: ImgSelectProps
  };
  customStyleMap: any;
  children?: React.ReactNode
}) {
  const positionClassName = data.mode === 'ChatMessageAlignType.Right' 
                              ? style.rightItem
                              : data.mode === 'ChatMessageAlignType.Middle'
                                ? style.middleItem
                                : style.leftItem;
    const borderColor = data.mode === 'ChatMessageAlignType.Right' 
                        ? `transparent transparent transparent ${data.bgColor || '#ffffff'}`
                        : `transparent ${data.bgColor || '#ffffff'} transparent transparent` 

  return (
    <Flex
      className={`${style.messageItem} ${positionClassName}`}
      style={{ flexDirection: data.mode === 'ChatMessageAlignType.Right' ? 'row-reverse' : 'row' }}
      key={data.key}
    >
      {
        data.hasRoleAvatar && data.mode !== 'ChatMessageAlignType.Middle'
        && <div 
            className={`${style.messageAvatar}`}
            style={{
              backgroundImage: `url(${myImageItem.role?.url})`,
            }}
          ></div>
      }
      <div 
        className={`${style.messageRight}`} 
        style={{maxWidth: `calc(100% - ${data.hasRoleAvatar ? 95 : 20}px)`}}
      >
        {
          data.hasRoleName && data.mode !== 'ChatMessageAlignType.Middle'
          && <div className={style.messageRoleName} style={data.roleNameStyle ? customStyleMap[data.roleNameStyle]:{}}>{ data.roleName }</div>
        }
        {
          data.type === 'ChatMessageType.Text'
          ? <div className={style.messageText} style={{backgroundColor: data.bgColor || '#ffffff', opacity: data.bgOpacity / 100 }}>
            <div className={`${style.decoration}`} style={{borderColor}}></div>
            {children}
          </div>
        : <div 
            className={style.messageImg}
            style={{
              width: myImageItem.pic?.width * (data.picScale * 0.01),
              height: myImageItem.pic?.height * (data.picScale * 0.01),
              backgroundImage: `url(${myImageItem.pic?.url})`,
            }}
          ></div>
        }
      </div>
    </Flex>
  )
}