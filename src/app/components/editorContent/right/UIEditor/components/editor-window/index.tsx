import { CSSProperties, FC, ReactNode, WheelEvent, useCallback, useContext, useEffect, useLayoutEffect, useRef, useState } from "react";
import style from './index.module.scss'
import { FullscreenOutlined, MinusCircleOutlined, PlusCircleOutlined } from "@ant-design/icons";
import { Button, Flex, Tooltip } from "antd";
import { LanguageContext } from "@/app/context/languageContext";
import { useAppSelector } from "@/lib/hooks";
import { useSize } from "ahooks";
import { uiControlEndEventName, uiControlStartEventName } from "@/common/event";
import AppInputNumber from "@/app/components/appInputNumber";
interface EditorWindowProps {
    /**缩放回调 */
    // eslint-disable-next-line no-unused-vars
    onScale?: (scale: number) => void;
    /**内容 */
    children?: ReactNode;
    footer?: ReactNode
}
/**UI编辑可调整大小视窗 */
const EditorWindow: FC<EditorWindowProps> = (props) => {
    const gameSize = useAppSelector(state => state.info.gameSize)
    const text = useContext(LanguageContext);
    const min = 20;
    const max = 200;
    const windowRef = useRef<HTMLDivElement>(null)
    const initDomRef = useRef<HTMLDivElement>(null)
    const scrollContentDomRef = useRef<HTMLDivElement>(null)
    const [scale, setScale] = useState(80)
    const scaleRef = useRef(scale)
    scaleRef.current = scale
    const [isInit, setIsInit] = useState(false)
    const scrollBardataRef = useRef({ width: 0, height: 0 })
    useLayoutEffect(() => {
        if (windowRef.current && initDomRef.current) {
            scrollBardataRef.current = { width: windowRef.current.offsetWidth - initDomRef.current.offsetWidth, height: windowRef.current.offsetHeight - initDomRef.current.offsetHeight }
        }
        setIsInit(true)
    }, [])
    const width = gameSize.width * 3 * scale / 100
    const height = gameSize.height * 3 * scale / 100
    const [isMoving, setIsMoving] = useState(false)
    const scaleMousePosRef = useRef<{ clientX: number; clientY: number } | null>(null)
    const scalePosition = useRef({ x: 0.5, y: 0.5 })
    const windowScroll = useCallback(() => {
        const dom = windowRef.current
        if (!dom) return
        if (!scaleMousePosRef.current || dom.offsetHeight + scrollBardataRef.current.height >= dom.scrollHeight || dom.offsetWidth + scrollBardataRef.current.width >= dom.scrollWidth) {
            dom.scrollLeft = (dom.scrollWidth - dom.offsetWidth) * 0.5
            dom.scrollTop = (dom.scrollHeight - dom.offsetHeight) * 0.5
            scaleMousePosRef.current = null
            return
        }
        const { clientX, clientY } = scaleMousePosRef.current
        const { x, y } = scalePosition.current
        const data = dom.getBoundingClientRect()
        let left = (dom.scrollWidth) * x - clientX + data.x;
        let top = (dom.scrollHeight) * y - clientY + data.y;
        dom.scrollLeft = left
        dom.scrollTop = top
        scaleMousePosRef.current = null
    }, [])

    // eslint-disable-next-line react-hooks/exhaustive-deps
    useLayoutEffect(() => props.onScale?.(scale / 100), [scale])

    function init() {
        scalePosition.current = { x: 0.5, y: 0.5 }
        windowScroll()
        const dom = windowRef.current
        if (dom) {
            let scale = Math.floor(dom.offsetWidth / (gameSize.width + 100) * 100);
            if (dom.offsetHeight < (gameSize.height + 100) * scale / 100) {
                scale = Math.floor(dom.offsetHeight / (gameSize.height + 100) * 100);
            }
            if (scale < min) { scale = min }
            if (scale > max) { scale = max }
            setScale(scale)
        } else {
            setScale(80)
        }
    }

    useEffect(() => {
        const fn = (e: Event) => {
            const event = e as any as WheelEvent
            if (event.ctrlKey) {
                event.preventDefault()
                posRef.current = { top: windowRef.current?.scrollTop || 0, left: windowRef.current?.scrollLeft || 0 }
                scaleMousePosRef.current = { clientX: event.clientX, clientY: event.clientY }
                event.deltaY < 0 && changeScale(true)
                event.deltaY > 0 && changeScale(false)
            }
        }
        document.addEventListener('wheel', fn, { passive: false })
        return () => {
            document.removeEventListener('wheel', fn)
        }
    }, [])

    const movePosRef = useRef({ screenX: 0, screenY: 0, scrollLeft: 0, scrollTop: 0 })
    const moveFn = useCallback((e: MouseEvent) => {
        if (windowRef.current) {
            const data = movePosRef.current
            windowRef.current.scrollLeft = data.scrollLeft - e.screenX + data.screenX
            windowRef.current.scrollTop = data.scrollTop - e.screenY + data.screenY
        }
    }, [])
    useLayoutEffect(() => {
        if (isMoving) {
            const dom = document.createElement('div')
            dom.className = 'page-mask grabbing'
            document.body.appendChild(dom)
            window.addEventListener('mousemove', moveFn)
            window.addEventListener('mouseup', () => {
                setIsMoving(false)
            }, { once: true })
            return () => {
                dom.remove()
                window.removeEventListener('mousemove', moveFn)
            }
        }
    }, [isMoving, moveFn])

    function changeScale(add: boolean) {
        const num = add ? 10 : -10
        if (windowRef.current && scaleMousePosRef.current) {
            const data = windowRef.current.getBoundingClientRect()
            const { clientX, clientY } = scaleMousePosRef.current
            let x = 0.5, y = 0.5
            if (data.x < clientX && data.x + data.width > clientX && data.y < clientY && data.y + data.height > clientY) {
                x = (windowRef.current.scrollLeft + clientX - data.x) / windowRef.current.scrollWidth
                y = (windowRef.current.scrollTop + clientY - data.y) / windowRef.current.scrollHeight
            } else {
                scaleMousePosRef.current = null
            }
            scalePosition.current = { x, y }
        } else {
            scalePosition.current = { x: 0.5, y: 0.5 }
        }
        setScale(val => {
            let nVal = val + num;
            if (nVal < min) { nVal = min }
            if (nVal > max) { nVal = max }
            if (add) {
                nVal = nVal - (nVal % 10)
            } else {
                if (nVal % 10) {
                    nVal = nVal - (nVal % 10) + 10
                }
            }
            return nVal
        })
    }
    const posRef = useRef<{ top: number, left: number }>({ top: 0, left: 0 })
    const controlRef = useRef<boolean>(false)

    //内部有可拖拽元素至scrollBox边缘会触发滚动,通过自定义事件设置控制滚动,在拖拽拉伸时禁止滚动
    useEffect(() => {
        const uiControlStart = () => {
            controlRef.current = true;
            posRef.current = { top: windowRef.current?.scrollTop || 0, left: windowRef.current?.scrollLeft || 0 }
        }
        const uiControlEnd = () => {
            controlRef.current = false
        }
        windowRef.current?.addEventListener(uiControlStartEventName, uiControlStart)
        windowRef.current?.addEventListener(uiControlEndEventName, uiControlEnd)
        return () => {
            windowRef.current?.removeEventListener(uiControlStartEventName, uiControlStart)
            // eslint-disable-next-line react-hooks/exhaustive-deps
            windowRef.current?.removeEventListener(uiControlEndEventName, uiControlEnd)
        }
    }, [])

    const windowSize = useSize(windowRef)

    useEffect(() => {
        windowScroll()
    }, [scale, windowScroll])

    useEffect(() => {
        init()
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [windowSize])


    return (
        <div className={style.editorBlock}>
            <div className={style.editorWindow} ref={windowRef} onScroll={() => {
                if (controlRef.current && windowRef.current) {
                    windowRef.current.scrollTop = posRef.current.top
                    windowRef.current.scrollLeft = posRef.current.left
                }
            }}>
                {isInit ? <div ref={scrollContentDomRef} className={style.scrollContent} style={{ width, height, "--scroll-content-scale": scale / 100 } as CSSProperties} onMouseDown={(e) => {
                    if (e.button === 1 && windowRef.current) {
                        e.stopPropagation()
                        e.preventDefault()
                        setIsMoving(true)
                        const { screenX, screenY } = e
                        const { scrollTop, scrollLeft } = windowRef.current
                        movePosRef.current = { screenX, screenY, scrollTop, scrollLeft }
                    }
                }}>
                    <div className={style.content} >
                        {props.children}
                    </div>
                    <div className={style.mask1} />
                    <div className={style.mask2} />
                    <div className={style.mask3} />
                    <div className={style.mask4} />
                    <div className={style.maskBorder} />
                    <div className={style.contentFooter}>
                        {props.footer}
                    </div>
                </div> : <div ref={initDomRef} style={{ width: '100%', height: '100%' }} />}
            </div>
            <Flex align="center" className={style.scaleControl} onMouseDown={(e) => e.stopPropagation()}>
                <Button type="link" className={style.controlBtn} onClick={() => changeScale(false)}><MinusCircleOutlined style={{ fontSize: 20 }} /></Button>
                <AppInputNumber className={style.controlInput} suffix='%' min={min} max={max} value={scale} onChange={(val) => val && setScale(val)} />
                <Button type="link" className={style.controlBtn} onClick={() => changeScale(true)}><PlusCircleOutlined style={{ fontSize: 20 }} /></Button>
                <Tooltip title={text.uiText4}>
                    <Button type="link" className={style.controlBtn} onClick={init}><FullscreenOutlined style={{ fontSize: 20 }} /></Button>
                </Tooltip>
            </Flex>
        </div>
    )
}

export default EditorWindow;