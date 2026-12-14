import { ScrollViewData } from "@/types/modalType";
import { CSSProperties, ReactNode, useEffect, useRef } from "react";
interface ScrollPreviewProps {
    /**缩放比例 */
    scale: number;
    /**滚动视窗node数据 */
    node: ScrollViewData
    /**视窗内元素 */
    children?: ReactNode,
    className?: string,
    style?: CSSProperties
}
export default function ScrollPreview(props: ScrollPreviewProps) {
    const { children, scale, node, style, className } = props
    function getSize(num: number = 0) {
        return num * scale
    }
    const horizontal = props.node?.scrollView?.horizontal
    const vertical = props.node?.scrollView?.vertical

    const boxWidth = getSize(node?.transform?.size?.width)
    const boxHeight = getSize(node?.transform?.size?.height)

    const contentWidth = getSize(node?.content_Tf?.size?.width)
    const contentHeight = getSize(node?.content_Tf?.size?.height)

    const contentPosX = getSize(node?.content_pos?.position?.x)
    const contentPosY = getSize(node?.content_pos?.position?.y)

    const boxRef = useRef<HTMLDivElement>(null)

    useEffect(() => {
        const dom = boxRef.current!
        dom.scrollLeft = (contentWidth - boxWidth) / 2 - contentPosX
        dom.scrollTop = (contentHeight - boxHeight) / 2 - contentPosY
    }, [boxHeight, boxWidth, contentHeight, contentPosX, contentPosY, contentWidth])

    useEffect(() => {
        boxRef.current!.addEventListener('wheel', (e) => {
            e.stopPropagation()
        }, { passive: false })
    }, [])
    return <div ref={boxRef} className={className} style={{ ...style, width: boxWidth, height: boxHeight, overflowX: `${horizontal ? 'scroll' : 'hidden'}`, overflowY: `${vertical ? 'scroll' : 'hidden'}`, overscrollBehavior: 'none' }}>
        <div style={{ width: contentWidth, height: contentHeight, minHeight: '100%', minWidth: '100%', overflow: 'hidden', position: 'relative' }}>
            {children}
        </div>
    </div>
}