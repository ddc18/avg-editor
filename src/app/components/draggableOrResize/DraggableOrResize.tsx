'use client'

import style from './page.module.scss';
import React, { useState, useRef, useEffect, useMemo } from "react";
import Draggable from 'react-draggable';
import { ResizableBox } from 'react-resizable';
import '../../../../node_modules/react-resizable/css/styles.css';
import type { Points, DraggableorResizeProps } from '@/types/modalType'
import { getScale, increaseImageHeight, increaseImageWidth } from '@/common';
import { useAppSelector } from '@/lib/hooks';
// import _ from 'lodash';

export default function DraggableOrResize({
  children,
  draggableFlag,
  data,
  setData,
  myClassName,
  myStyle,
  isEqualResize,
  myBoxStyle,
  focusEvent,
  scale:insertScale
}: Readonly<DraggableorResizeProps>) {
  const boxNodeRef = useRef(null);
  const [myFlag, setMyFlag] = useState(draggableFlag || false);
  // const [dragFlag, setDragFlag] = useState(false);
  // const [resizeFlag, setResizeFlag] = useState(false);
  const points:Points = useMemo(() => {
    if(myFlag) return ['e', 'w', 's', 'n', 'ne', 'nw', 'se', 'sw'];
    else return []
  }, [myFlag]);

  const [width] = useState(640)
  const [height] = useState(360)
  const gameSize = useAppSelector((state)=>state.info.gameSize)
  const scale = useMemo<number>(()=>{
    return typeof insertScale === 'number'?insertScale: getScale(gameSize,{width,height})
  },[gameSize,width,height,insertScale]);
  const [mySize, setMySize] = useState({ width: getWidth(), height: getHeight() });
  const [myPosition, setMyPosition] = useState({ x: data.node.position.x, y: data.node.position.y});
  // const [lockAspectRatio, setLockAspectRatio] = useState(1 / 1);

  function getWidth() {
    return data.transform?.size?.width
  }

  function getHeight() {
    return data.transform?.size?.height
  }

  useEffect(() => {
    const flag = draggableFlag ? true : false;
    setMyFlag(flag);
  }, [draggableFlag]);

  useEffect(() => {
    setMyPosition({ x: data.node.position.x, y: data.node.position.y });
    setMySize({ width: getWidth(), height: getHeight() });
  }, [data]);

  function onResizeStop(event: any, { size }: any) {
    event.stopPropagation();
    console.log('-------onResizeStop.size', size)
    setData((obj: any) => ({
      ...obj,
      transform: {
        ...obj.transform,
        size: {
          // width: myData.transform.size.width,
          width: Number((size.width).toFixed()),
          height: Number((size.height).toFixed())
          // height: myData.transform.size.height
        }
      }
    }))
  }

  // function onResize(event: any, { size, handle }: any) {
  //   event.stopPropagation();
  //   console.log('--------handle', handle);
  //   switch(handle) {
  //     case 'n':
  //       setMyPosition(obj => ({ x: obj.x, y: obj.y + event.movementY }));
  //       break;
  //     case 'nw':
  //       setMyPosition(obj => ({ x: obj.x + event.movementX, y: obj.y + event.movementY }))
  //       break;
  //     case 'w':
  //       setMyPosition(obj => ({ x: obj.x + event.movementX, y: obj.y }))
  //       break;
  //     case 'sw':
  //       setMyPosition(obj => ({ x: obj.x + event.movementX, y: obj.y }))
  //       break;
  //     case 'ne':
  //       setMyPosition(obj => ({ x: obj.x, y: obj.y + event.movementY }))
  //       break;    
  //   }
  //   const deltaWidth = event.movementX;
  //   const deltaHeight = event.movementY;
  //   // 根据鼠标移动的 delta 值调整
  //   setMySize({
  //     width: size.width + deltaWidth,
  //     height: size.height + deltaHeight,
  //   });
  // }
  function onResize(event: any, { size, handle }: any) {
    event.stopPropagation();
    console.log('--------handle', handle);
  
    let deltaWidth = 0;
    let deltaHeight = 0;
  
    switch (handle) {
      case 'n': // 上方向
        setMyPosition(obj => ({ x: obj.x, y: obj.y + event.movementY }));
        deltaHeight = -event.movementY; // 高度减少
        break;
        
      case 'nw': // 左上角
        setMyPosition(obj => ({ x: obj.x + event.movementX, y: obj.y + event.movementY }));
        deltaWidth = -event.movementX;  // 宽度减少
        deltaHeight = -event.movementY; // 高度减少
        break;
        
      case 'w': // 左方向
        setMyPosition(obj => ({ x: obj.x + event.movementX, y: obj.y }));
        deltaWidth = -event.movementX;  // 宽度减少
        break;
        
      case 'sw': // 左下角
        setMyPosition(obj => ({ x: obj.x + event.movementX, y: obj.y }));
        deltaWidth = -event.movementX;  // 宽度减少
        deltaHeight = event.movementY;  // 高度增加
        break;
        
      case 'ne': // 右上角
        setMyPosition(obj => ({ x: obj.x, y: obj.y + event.movementY }));
        deltaWidth = event.movementX;   // 宽度增加
        deltaHeight = -event.movementY; // 高度减少
        break;
        
      default:
        deltaWidth = event.movementX;
        deltaHeight = event.movementY;
        break;
    }
  
    // 根据计算的 deltaWidth 和 deltaHeight 调整尺寸
    const thatWidth = size.width + deltaWidth;
    const thatHeight = size.height + deltaHeight;
    if(isEqualResize) {
      if(handle === 'n' || handle === 's') {
        let newWidth = increaseImageHeight(data.transform?.size?.height, data.transform?.size?.width, thatHeight);
      
        setMySize({ width: +(newWidth.toFixed(0)), height: +thatHeight })
      } else {
        let newHeight = increaseImageWidth(data.transform?.size?.width, data.transform?.size?.height, thatWidth);
      
        setMySize({ width: +thatWidth, height: +(newHeight.toFixed(0)) })
      }
    } else {
      setMySize({
        width: thatWidth,
        height: thatHeight,
      });
    }
  }

  function onResizeStart(e: any) {
    console.log('-----onResizeStart');
    e.stopPropagation();
    // if(!myFlag) return false;
  }

  function onStart(e: any) {
    console.log('-----onStart');
    if(!myFlag) return false;
    e.stopPropagation();
  }

  function onStop (_e: any, position: any) {
    setData((obj: any) => ({...obj, node: {...obj.node, position: {x: position.lastX, y: position.lastY}}}));
    // setData((obj: any) => ({...obj, node: {...obj.node, position: {x: myData.node.position.x, y: myData.node.position.y}}}));
  }

  const onClick = (e: React.MouseEvent<HTMLSpanElement, MouseEvent>) => {
    focusEvent && focusEvent(e);
  }

  const myRotateZ = useMemo(() => {
    let deg = typeof data?.node?.rotation?.z === 'number' ? data.node.rotation.z : 0
    let isNegative = true;
    data?.sprite?.horizontalFlip && (isNegative = !isNegative);
    data?.sprite?.verticalFlip && (isNegative = !isNegative);
    isNegative && (deg = -deg);
    return deg + 'deg'
  }, [data?.node?.rotation?.z, data?.sprite?.horizontalFlip, data?.sprite?.verticalFlip]);

  return(
      <Draggable handle=".handle" 
        nodeRef={boxNodeRef}
        scale={scale}
        position={myPosition}
        onStop={onStop}
        onStart={onStart}
      >
        <div 
          className={`${myClassName} ${style.myBox}`} ref={boxNodeRef} 
          style={{width: mySize.width, height: mySize.height, ...myBoxStyle}}
        >
          <ResizableBox
            onResizeStart={onResizeStart}
            onResize={(_e, data) => onResize(_e, {size: data.size, handle: data.handle}) }
            onResizeStop={onResizeStop}
            width={mySize.width}
            height={mySize.height}
            resizeHandles={points}
          >
            <div 
              onClick={onClick}
              className={`${myFlag ? style.handleCurrent : ''} ${style.handleBox} handle`}
              style={{...myStyle,'--DraggableorResize-rotate': myRotateZ}}
            >
              {children}
            </div>
          </ResizableBox>
        </div>
      </Draggable>
  )
}