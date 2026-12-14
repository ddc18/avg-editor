import { ControlPosition, NodeResizeControl } from "@xyflow/react"
import { CSSProperties, memo, useMemo } from "react"
import styles from './index.module.scss'
import { vedioBranchEventName } from "@/common/event";
import classNames from "classnames";
import { sendVideoEvent, ViewVideoCoverData } from "../util";

const controlArr: ControlPosition[] = ['left', 'bottom', 'right', 'top', 'bottom-left', 'bottom-right', 'top-left', 'top-right']

interface VedioViewNodeProps {
    data: ViewVideoCoverData;
    type?: string;
    id: string;
    selected?: boolean;
    parentId?: string;
    selectable?: boolean;
}
const VedioCoverNode = (props: VedioViewNodeProps) => {
    const { selected, data: nodeData, selectable } = props
    const coverStyle = useMemo(() => {
        const obj: CSSProperties = {}
        const url = nodeData.coverLn.url || nodeData.coverUn.url || nodeData.coverWn.url
        if (url) {
            obj.background = `url(${url}) no-repeat center center/100% auto`
        }
        return obj
    }, [nodeData.coverLn.url, nodeData.coverUn.url, nodeData.coverWn.url])
    return <>
        <div className={classNames(styles.vedioCoverNode, { [styles.multiSelect]: !!selectable && !!nodeData.multiSelect })} style={coverStyle}>
        </div >
        {!!selectable && !!selected && controlArr.map(item => <NodeResizeControl className={styles.control} minWidth={0} minHeight={0} key={item} position={item} onResizeEnd={(e, size) => {
            sendVideoEvent(vedioBranchEventName.videoNodesDataUpdate, { arr: [{ id: nodeData.id, data: { coverW: size.width, coverH: size.height, coverX: size.x, coverY: size.y } }], needUpdate: true })
        }} />)}
    </>
}
export default memo(VedioCoverNode)