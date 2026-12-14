import { LanguageContext } from "@/app/context/languageContext";
import { BaseEdge, EdgeLabelRenderer, EdgeProps, getBezierPath } from "@xyflow/react"
import { Tag } from "antd"
import { CSSProperties, memo, useContext, useMemo } from "react"

/**分支逻辑边 */
const BranchEdge = (props: EdgeProps) => {
    const text = useContext(LanguageContext);
    const {
        source,
        sourceHandleId,
        sourceX,
        sourceY,
        targetX,
        targetY,
        sourcePosition,
        targetPosition,
        style = {},

        markerEnd, data } = props

    const [edgePath, labelX, labelY] = useMemo(() => getBezierPath({
        sourceX,
        sourceY,
        sourcePosition,
        targetX,
        targetY,
        targetPosition,
    }), [sourceX,
        sourceY,
        sourcePosition,
        targetX,
        targetY,
        targetPosition,])

    const labelStyle: CSSProperties = useMemo(() => ({
        position: 'absolute',
        transform: `translate(-50%, -50%) translate(${labelX}px,${labelY}px)`,
        fontSize: 12,
        pointerEvents: 'all',
        cursor: 'pointer',
        zIndex: 1003,
    }), [labelX, labelY])

    return <>
        <BaseEdge path={edgePath} markerEnd={markerEnd} style={style} />
        {!!source && !!sourceHandleId && <EdgeLabelRenderer>
            <div
                style={labelStyle}
                className="nodrag nopan"
            >
                <Tag title={(data as any)?.condition || text.not} color="default">{text.condition}</Tag>
            </div>
        </EdgeLabelRenderer>}
    </>
}

export default memo(BranchEdge)