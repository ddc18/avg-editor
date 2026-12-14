import { Handle, Position } from "@xyflow/react"
import { CSSProperties, memo, useMemo } from "react"
import styles from './index.module.scss'
import classNames from "classnames";
import { ViewVideoBgData } from "../util";

interface VedioViewNodeProps {
    data: ViewVideoBgData & { multiSelect: boolean };
    type?: string;
    id: string;
    selected?: boolean;
    selectable?: boolean;
}
const VedioViewNode = (props: VedioViewNodeProps) => {
    const { data: { bgLn, bgUn, bgWn, hasBg, isVertical, multiSelect }, type, selectable } = props
    const bgStyle = useMemo(() => {
        const obj: CSSProperties = {}
        const url = bgWn.url || bgUn.url || bgLn.url
        if (url && hasBg) {
            obj.background = `url(${url}) no-repeat center center/100% auto`
        }
        return obj
    }, [bgLn.url, bgUn.url, bgWn.url, hasBg])
    return <>
        <Handle
            type="source"
            position={Position.Bottom}
            className={styles.viewToLogicHandle}
            isConnectable={false}
            id="viewToLogicSource"
        />
        {<div className={classNames(styles.vedioViewNode, { [styles.multiSelect]: multiSelect })} style={bgStyle}>
            {type === 'vedioView' && selectable && <div className={classNames(styles.moveHandle, { [styles.isVertical]: isVertical })} />}
        </div >}
        <Handle
            type="target"
            position={Position.Top}
            isConnectable={false}
            id="viewTarget-vertical"
        />
        <Handle
            type="source"
            position={Position.Bottom}
            isConnectable={false}
            id="viewSource-vertical"
        />
        <Handle
            type="target"
            position={Position.Left}
            isConnectable={false}
            id="viewTarget-horizontal"
        />
        <Handle
            type="source"
            position={Position.Right}
            isConnectable={false}
            id="viewSource-horizontal"
        />

    </>
}
export default memo(VedioViewNode)