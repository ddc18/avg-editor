import { ControlPosition, NodeResizeControl } from "@xyflow/react"
import { memo } from "react"
import styles from './index.module.scss'
import { ImgSelectProps } from "@/types/modalType";
import classNames from "classnames";
import { vedioBranchEventName } from "@/common/event";
import { sendVideoEvent } from "../util";

const controlArr: ControlPosition[] = ['left', 'bottom', 'right', 'top', 'bottom-left', 'bottom-right', 'top-left', 'top-right']


interface VedioViewNodeProps {
    data: {
        imgn: ImgSelectProps
    };
    type?: string;
    id: string;
    selected?: boolean;
}
const VedioCloseBtnNode = (props: VedioViewNodeProps) => {
    const { selected, data: { imgn } } = props
    return <>
        <div className={classNames(styles.vedioConmonNode, styles.vedioCloseBtnNode, { [styles.selected]: !!selected })}>
        </div >
        {selected && controlArr.map(item => <NodeResizeControl keepAspectRatio className={styles.control} minWidth={0} minHeight={0} key={item} position={item} onResizeEnd={(e, size) => {
            sendVideoEvent(vedioBranchEventName.closeNodesDataUpdate, { x: size.x, y: size.y, scale: Math.round(size.width / imgn.width * 100) })
        }} />)}
    </>
}
export default memo(VedioCloseBtnNode)