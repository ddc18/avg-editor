'use client'

import style from './page.module.scss';
import React, { useRef, useState, useEffect, useMemo } from "react";
import Draggable from 'react-draggable';
import type { MyDraggableProps } from '@/types/modalType'
import { useAppSelector } from '@/lib/hooks';

export default function MyDraggable({
  children,
  myClassName,
  draggableFlag,
  data,
  setData,
  myBoxStyle,
  myStyle,
  draggableStop,
  focusEvent
}: Readonly<MyDraggableProps>) {
  const boxNodeRef = useRef(null);
  const [myFlag, setMyFlag] = useState(draggableFlag);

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
  },[gameSize,width,height]);

  useEffect(() => {
    setMyFlag(draggableFlag)
  }, [draggableFlag])

  function onStop (e: any, position: any) {
    console.log('-----stop', e, position);
    if(draggableStop) {
      draggableStop(position);
    } else {
      setData((obj: any) => ({...obj, node: {...obj.node, position: {x: position.lastX, y: position.lastY}}}));
    }
  }

  function onStart(e: any) {
    // console.log('-----onStart');
    if(!myFlag) return false;
    e.stopPropagation();
  }

  const onClick = (e: React.MouseEvent<HTMLSpanElement, MouseEvent>) => {
    focusEvent && focusEvent(e);
  }

  const dragHandlers = { 
    onStart, 
    onStop 
  };

  return(
    // <div className={`${style.draggableOrResizeBox} ${myFlag ? style.current : ''}`}>
      <Draggable handle=".handle" 
        nodeRef={boxNodeRef} 
        scale={scale}
        position={data.node.position} 
        {...dragHandlers}
      >
        <div 
          className={`${myClassName} ${style.myBox}`}
          ref={boxNodeRef}
          style={{width: data.transform.size.width, height: data.transform.size.height, ...myBoxStyle}}
        >
          {/* {children} */}
          <div 
            onClick={onClick}
            className={`${myFlag ? style.handleCurrent : ''} ${style.myHandleBox} handle`}
            style={myStyle}
          >
            {children}
          </div>
        </div>
      </Draggable>
    // </div>
  )
}