import { CSSProperties, ReactNode, memo, useLayoutEffect, useMemo, useRef } from "react"
import { flushSync } from "react-dom";
import style from './page.module.scss'
import Moveable from "react-moveable"
import classNames from "classnames";
import { useSize } from "ahooks";

interface DragResizeRotateProps {
    data: any;
    // eslint-disable-next-line no-unused-vars
    setDataFn?: (fn: (data: any) => any) => any;
    // eslint-disable-next-line no-unused-vars
    setData?: (data: any) => any;
    /**自定义样式名 */
    myClassName?: string;

    children?: ReactNode;
    /**功能启用 默认关闭 */
    draggableFlag?: boolean;
    /**自定义样式 x,y/宽高/锚点偏移相关不需要传入 */
    myStyle?: CSSProperties;
    /**拖拽 默认开启 */
    draggable?: boolean;
    /**缩放 默认开启 */
    resizable?: boolean;
    /**缩放锁定宽高比 默认开启 */
    isEqualResize?: boolean;
    /**旋转 默认开启 */
    rotatable?: boolean;
}
const DragResizeRotate = (props: DragResizeRotateProps) => {
    const { data, children, setDataFn, setData, myStyle, myClassName, draggableFlag } = props
    const keepRatio = !!props.isEqualResize
    const ref = useRef<HTMLDivElement>(null)
    const ref1 = useRef<Moveable>(null)
    const draggable = props.draggable !== false;
    const resizable = props.resizable !== false;
    const rotatable = props.rotatable !== false;
    const anchorX = useMemo(() => typeof data?.transform?.anchor?.x === 'number' ? data.transform.anchor.x : 0.5, [data?.transform?.anchor?.x])
    const anchorY = useMemo(() => typeof data?.transform?.anchor?.y === 'number' ? data.transform.anchor.y : 0.5, [data?.transform?.anchor?.y])
    const width = useMemo(() => data?.transform?.size?.width || 0, [data?.transform?.size?.width])
    const height = useMemo(() => data?.transform?.size?.height || 0, [data?.transform?.size?.height])


    let x = useMemo(() => data?.node?.position?.x || 0, [data?.node?.position?.x])
    let y = useMemo(() => data?.node?.position?.y || 0, [data?.node?.position?.y])
    const rotate = useMemo(() => data?.node?.rotation?.z || 0, [data?.node?.rotation?.z])
    useLayoutEffect(() => {
        const dom = ref.current
        const translateX = Math.floor(-width * anchorX + x)
        const translateY = Math.floor(-height * anchorY + y)

        if (dom) {
            dom.style.cssText += `width:${width}px;height:${height}px;transform:translate(${translateX}px,${translateY}px)rotate(${rotate}deg)`
            //触发更新
            ref1.current?.updateRect()
        }
    }, [width, height, anchorX, anchorY, x, y, rotate])

    const rotateRef = useRef(0)
    const sizeRef = useRef({ width: 0, height: 0 })
    const posRef = useRef({ x: 0, y: 0 })


    //父级元素尺寸变化不会触发Resize Observer事件,手动触发更新
    const fatherSize = useSize(ref.current?.parentElement)
    useLayoutEffect(() => {
        // console.log('DragResizeRotate 父级尺寸变化',fatherSize)
        draggableFlag && ref1.current?.updateRect()
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [fatherSize])

    return <>
        <div className={classNames(myClassName, style.dragResizeRotateBox)} ref={ref} style={myStyle}>
            {children}
        </div>
        {draggableFlag && <Moveable
            target={ref}
            ref={ref1}
            flushSync={flushSync}
            draggable={draggable}
            resizable={resizable}
            rotatable={rotatable}
            throttleDrag={1}
            edgeDraggable={false}
            startDragRotate={0}
            throttleDragRotate={0}
            useResizeObserver
            useMutationObserver
            keepRatio={keepRatio}
            origin={false}
            throttleRotate={1}
            rotationPosition={"top"}
            onDrag={e => {
                // console.log('DragResizeRotate 拖拽', e)
                e.target.style.transform = e.transform;
                const x = Math.floor(e.beforeTranslate[0] + width * anchorX)
                const y = Math.floor(e.beforeTranslate[1] + height * anchorY)
                posRef.current = { x, y }
            }}
            onResize={e => {
                // console.log('DragResizeRotate 缩放', e)
                const height = e.height
                const width = e.width
                const x = Math.floor(e.drag.beforeTranslate[0] + width * anchorX)
                const y = Math.floor(e.drag.beforeTranslate[1] + height * anchorY)
                e.target.style.width = `${width}px`;
                e.target.style.height = `${height}px`;
                e.target.style.transform = e.drag.transform;
                sizeRef.current = { width, height }
                posRef.current = { x, y }
            }}
            onRotate={e => {
                // console.log('DragResizeRotate 旋转', e)
                e.target.style.transform = e.drag.transform;
                rotateRef.current = e.rotation
            }}
            onResizeEnd={() => {
                // console.log('缩放结束', e)
                setDataFn?.((data) => {
                    return { ...data, node: { ...data?.node, position: { ...data?.node?.position, ...posRef.current } }, transform: { ...data?.transform, size: { ...data?.transform?.size, ...sizeRef.current } } }
                })
                setData?.({ ...data, node: { ...data?.node, position: { ...data?.node?.position, ...posRef.current } }, transform: { ...data?.transform, size: { ...data?.transform?.size, ...sizeRef.current } } })
            }}
            onRotateEnd={() => {
                // console.log('旋转结束', e)
                setDataFn?.((data) => {
                    return { ...data, node: { ...data?.node, rotation: { ...data?.node?.rotation, z: rotateRef.current } } }
                })
                setData?.({ ...data, node: { ...data?.node, rotation: { ...data?.node?.rotation, z: rotateRef.current } } })
            }}
            onDragEnd={() => {
                // console.log('拖拽结束', e)
                setDataFn?.((data) => {
                    return { ...data, node: { ...data?.node, position: { ...data?.node?.position, ...posRef.current } } }
                })
                setData?.({ ...data, node: { ...data?.node, position: { ...data?.node?.position, ...posRef.current } } })
            }}
        />}
    </>
}

export default memo(DragResizeRotate)