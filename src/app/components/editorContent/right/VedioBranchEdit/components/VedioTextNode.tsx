import { NodeResizeControl, ControlPosition } from "@xyflow/react"
import { CSSProperties, memo, useMemo } from "react"
import styles from './index.module.scss'
import classNames from "classnames";
import { vedioBranchEventName } from "@/common/event";
import { sendVideoEvent, ViewVideoTitleData } from "../util";

const controlArr: ControlPosition[] = ['left', 'bottom', 'right', 'top', 'bottom-left', 'bottom-right', 'top-left', 'top-right']
interface VedioTextNodeProps {
    data: ViewVideoTitleData;
    type?: string;
    id: string;
    selected?: boolean;
    parentId?: string
    selectable?: boolean;
}
const VedioTextNode = (props: VedioTextNodeProps) => {
    const { selected, data: nodeData, selectable } = props
    const coverStyle = useMemo(() => {
        const obj: CSSProperties = {
            lineHeight: 1
        }

        if (nodeData) {
            obj.fontFamily = nodeData.fontFamily
            obj.fontSize = nodeData.fontSize
            obj.color = nodeData.color
            nodeData.italic && (obj.fontStyle = 'italic')
            obj.fontWeight = nodeData.bold ? 'bold' : 'normal'
            const transformList: string[] = []
            if (nodeData.textVerticalAlign === 'VerticalTextAlignment.TOP') obj.top = 0
            if (nodeData.textVerticalAlign === 'VerticalTextAlignment.CENTER') {
                obj.top = '50%';
                transformList.push('translateY(-50%)')
            }
            if (nodeData.textVerticalAlign === 'VerticalTextAlignment.BOTTOM') obj.bottom = 0

            if (nodeData.textHorizontalAlign === 'HorizontalTextAlignment.LEFT') obj.left = 0
            if (nodeData.textHorizontalAlign === 'HorizontalTextAlignment.CENTER') {
                obj.left = '50%';
                transformList.push('translateX(-50%)')
            }
            if (nodeData.textHorizontalAlign === 'HorizontalTextAlignment.RIGHT') obj.right = 0
            if (transformList.length) obj.transform = transformList.join(' ')
        }
        return obj
    }, [nodeData])
    return <>
        <div className={classNames(styles.vedioTextNode, { [styles.multiSelect]: nodeData.multiSelect })}>
            <div className={styles.vedioTextNodeContent} style={coverStyle}>{nodeData.title}</div>
        </div >
        {!!selectable && !!selected && controlArr.map(item => <NodeResizeControl className={styles.control} minWidth={0} minHeight={0} key={item} position={item} onResizeEnd={(_, size) => {
            sendVideoEvent(vedioBranchEventName.videoNodesDataUpdate, { arr: [{ id: nodeData.id, data: { textW: size.width, textH: size.height, textX: size.x, textY: size.y } }], needUpdate: true })
        }} />)}
    </>
}
export default memo(VedioTextNode)