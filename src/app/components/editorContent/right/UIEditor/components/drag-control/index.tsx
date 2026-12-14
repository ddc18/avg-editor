import { ResizableBox } from 'react-resizable';
import style from './index.module.scss'
import Draggable from 'react-draggable';
import { ReactElement, useState, cloneElement, isValidElement, useMemo, useEffect, useRef, useLayoutEffect } from 'react';
import classNames from 'classnames';
import { getInteger } from '@/common';
import { uiControlEndEventName, uiControlStartEventName } from '@/common/event';


interface Size {
    width: number,
    height: number
}
interface Position {
    x: number,
    y: number
}
interface PositionSize {
    x: number,
    y: number,
    width: number,
    height: number
}


type IDragControlProps = {
    /**缩放值*/
    scale: number;
    /**项目选中对应值 */
    itemValue: number;
    /**当前选中值 */
    selectValue: number;
    /**内部操作中 */
    innerControl?: boolean;
    /**原始宽高数据,固定缩放计算用 */
    width?: number,
    height?: number,
    /**显示宽高,显示使用 */
    w?: number,
    h?: number
    /**位置数据,显示使用,默认0,0 */
    x?: number,
    y?: number
    /**开启缩放 */
    resizable?: boolean;
    /**拖拽 缩放 完毕后触发回调 */
    // eslint-disable-next-line no-unused-vars
    onChange?: (data: { x: number, y: number, w?: number, h?: number }) => void
    children: ReactElement;
    /**缩放方向控制,不传为全部 */
    resizeHandler?: 'horizontal' | 'vertical';
    /**禁用控制 禁止选中 */
    disabled?: boolean;
    zIndex?: number;
    /**是否等比例缩放 */
    noRatio?: boolean;
}
//有原始宽高时,缩放为固定比例计算缩放
//只传入显示宽高时,缩放为自由缩放
//原始宽高和显示宽高都没有时,宽高由内容撑开,禁用缩放
export const DragControl = (props: IDragControlProps) => {
    const { itemValue, selectValue, w, h, x, y, width: oWidth, height: oHeight, scale, noRatio } = props
    const zIndex = props.zIndex || 0
    /**是否有原始宽高 */
    const hasOriginData = typeof oWidth === 'number' && typeof oHeight === 'number'
    /**是否有显示宽高 */
    const hasViewData = typeof w === 'number' && typeof h === 'number'
    const [viewMsg, setViewMsg] = useState({ x: 0, y: 0 });
    const [showViewMsg, setShowViewMsg] = useState(false);
    const boxNodeRef = useRef(null);
    const [needUpdate, setNeedUpdate] = useState(false)


    const [position, setPosition] = useState<Position>({ x: x ? getNum(x * scale) : 0, y: y ? getNum(y * scale) : 0 });
    function getWidth() {
        if (typeof w === 'number') return getNum(w * scale)
        if (typeof oWidth === 'number') return getNum(oWidth * scale)
        return 0
    }
    function getHeight() {
        if (typeof h === 'number') return getNum(h * scale)
        if (typeof oHeight === 'number') return getNum(oHeight * scale)
        return 0
    }
    const [size, setSize] = useState<Size>({ width: getWidth(), height: getHeight() })
    useLayoutEffect(() => {
        const width = getWidth();
        const height = getHeight();
        if (width !== size.width) { setSize(val => ({ height: val.height, width })) }
        if (height !== size.height) { setSize(val => ({ height, width: val.width })) }
        if (typeof x === 'number' && getInteger(x * scale) !== getInteger(position.x)) { setPosition(({ y }) => ({ y, x: getNum(x * scale) })) }
        if (typeof y === 'number' && getInteger(y * scale) !== getInteger(position.y)) { setPosition(({ x }) => ({ x, y: getNum(y * scale) })) }
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [w, h, oWidth, oHeight, x, y, scale])
    const oldDataRef = useRef<PositionSize>({ ...size, ...position })

    useEffect(() => {
        if (needUpdate) {
            const y = getInteger(position.y / scale)
            const x = getInteger(position.x / scale)
            const w = getInteger(size.width / scale)
            const h = getInteger(size.height / scale)
            if (hasOriginData || hasViewData) {
                (props.x !== x || props.y !== y || props.w !== w || props.h !== h) && props.onChange?.({ x, y, w, h })
            } else {
                (props.x !== x || props.y !== y) && props.onChange?.({ x, y })
            }
            oldDataRef.current = { x, y, width: w, height: h }
            setNeedUpdate(false)
        }
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [size, position, needUpdate])


    /**正在缩放中 */
    const isResizing = useRef(false)

    /**拖拽触发,end为结束 */
    function setPositionData(position: Position, end?: boolean) {
        const x = getNum(position.x)
        const y = getNum(position.y)
        setViewMsg({ x: getInteger(x), y: getInteger(y) })
        setPosition({ x, y })
        // props.onSelect?.(itemValue);
        if (end) {
            //缩放结束时会先触发缩放结束,再触发拖拽结束
            //缩放会触发拖拽,此时disable拖拽组件已经失效,改为缩放时禁止触发拖拽更新
            // setTimeout(() => { props.onSelect?.(itemValue); }, 50)
            setShowViewMsg(false)
            if (isResizing.current) {
                isResizing.current = false
            } else {
                setNeedUpdate(true);
            }
        }
    }

    /**缩放触发,end为结束 */
    function resizeFn(input: { newSize: Size, end?: boolean }) {
        isResizing.current = true
        const { newSize, end } = input
        // console.log(end ? '缩放行为结束' : '缩放触发')
        const oldData = oldDataRef.current!
        // props.onSelect?.(itemValue)

        if (!hasOriginData || noRatio) {
            //自由拉伸
            setSize(val => {
                if (props.resizeHandler === 'horizontal') return { height: val.height, width: newSize.width }
                if (props.resizeHandler === 'vertical') return { height: newSize.height, width: val.width }
                return newSize
            })
        } else {
            //固定比例拉伸,使用原始宽高计算
            let height = 0;
            let width = 0;
            if (newSize.height === size.height) {
                width = Math.round(newSize.width)
                height = Math.round(width / oWidth * oHeight)
            } else {
                height = Math.round(newSize.height)
                width = Math.round(height / oHeight * oWidth)
            }
            setSize({ width, height })
        }

        end && setNeedUpdate(true);
        // position的值不变会触发Draggable组件拖拽,设置变化值
        setPosition({ x: oldData.x + Math.random() * 0.01, y: oldData.y })
    }



    //可拖拽
    const draggable = !props.disabled && (itemValue === selectValue)
    //可缩放
    const resizable = !props.disabled && itemValue === selectValue && !!props.resizable && !props.innerControl
    const ResizeSize: any = (hasOriginData || hasViewData) ? size : undefined;

    const ref = useRef<HTMLDivElement>(null)
    function controlStart() {
        const customEvent = new CustomEvent(uiControlStartEventName, { bubbles: true });
        ref.current?.dispatchEvent(customEvent);
    }
    function controlEnd() {
        const customEvent = new CustomEvent(uiControlEndEventName, { bubbles: true });
        ref.current?.dispatchEvent(customEvent);
    }
    //外部传入chlidren自动设置宽高
    const node = useMemo(() => {
        if (isValidElement(props.children) && (hasViewData || hasOriginData)) {
            const originElement = props.children as ReactElement<HTMLElement>
            const originalStyle = originElement.props.style
            return cloneElement(originElement, { style: { ...originalStyle, width: `${size.width}px`, height: `${size.height}px` } })
        }
        return props.children
    }, [hasOriginData, hasViewData, props.children, size.height, size.width])

    const resizeHandles = useMemo(() => {
        if (props.resizeHandler === 'horizontal') return ['e', 'w']
        if (props.resizeHandler === 'vertical') return ['s', 'n']
        return ['e', 'w', 's', 'n', 'ne', 'nw', 'se', 'sw']
    }, [props.resizeHandler])
    return (
        <div className={style.draggableOuterBox} style={{ zIndex }} ref={ref} onMouseDown={(e) => {
            const target = e.target as HTMLElement
            if (props.disabled) return target.removeAttribute('data-uiSelectId')
            const uiSelectId = target.getAttribute('data-uiSelectId')
            if (!uiSelectId) return target.setAttribute('data-uiSelectId', `${itemValue}`)
            if (props.innerControl) return
            if (uiSelectId && (itemValue === selectValue)) return
            if (selectValue !== itemValue) return target.setAttribute('data-uiSelectId', `${itemValue}`)
        }} >
            <Draggable
                defaultClassName={classNames(style.uiDraggable, { [style.draggable]: draggable }, { [style.innerControl]: props.innerControl })}
                position={position}
                onStart={(_, data) => { if (isResizing.current) { setPosition({ x: oldDataRef.current.x + Math.random() * 0.01, y: oldDataRef.current.y }); return } controlStart(); setPositionData({ x: data.lastX, y: data.lastY }); setShowViewMsg(true) }}
                onDrag={(_, data) => { if (isResizing.current) { setPosition({ x: oldDataRef.current.x + Math.random() * 0.01, y: oldDataRef.current.y }); return } setViewMsg({ x: getInteger(data.lastX / scale), y: getInteger(data.lastY / scale) }) }}
                onStop={(_, data) => { controlEnd(); setPositionData({ x: data.lastX, y: data.lastY }, true) }}
                disabled={!!props.innerControl || !draggable}
                nodeRef={boxNodeRef}
            >
                <div ref={boxNodeRef}>
                    <ResizableBox
                        onResizeStart={(_, data) => {
                            controlStart();
                            oldDataRef.current = { ...position, ...size }
                            resizeFn({ newSize: data.size });
                        }}
                        onResize={(_, data) => resizeFn({ newSize: data.size, })}
                        onResizeStop={(_, data) => { controlEnd(); resizeFn({ newSize: data.size, end: true }) }}
                        resizeHandles={resizeHandles}
                        {...ResizeSize}
                        className={classNames(style.uiResize, { [style.resizable]: resizable })}
                    >
                        {node}
                        {showViewMsg && <div className={style.msgBlock}>
                            <p>X:{viewMsg.x}</p>
                            <p>Y:{viewMsg.y}</p>
                            {resizable && <>
                                <p>W:{getInteger(size.width / scale)}</p>
                                <p>H:{getInteger(size.height / scale)}</p>
                            </>}
                        </div>}
                    </ResizableBox>
                </div>
            </Draggable>

        </div>
    );
}

function getNum(num: number) {
    return num || 0
}