import { BaseEdge, EdgeProps, getSmoothStepPath } from "@xyflow/react"
import { CSSProperties, memo, useMemo } from "react"
const ViewEdge = (props: EdgeProps) => {
    // const text = useContext(LanguageContext);
    const {
        sourceX,
        sourceY,
        targetX,
        targetY,
        sourcePosition,
        targetPosition,
        style = {},
        markerEnd, } = props

    const [edgePath] = useMemo(() => {
        const data = getSmoothStepPath({
            sourceX,
            sourceY,
            sourcePosition,
            targetX,
            targetY,
            targetPosition,
        })
        
        return data
    }, [sourceX,
        sourceY,
        sourcePosition,
        targetX,
        targetY,
        targetPosition,])

    const style1: CSSProperties = useMemo(() => ({
        strokeWidth: 5,
        zIndex: 1,
        stroke: '#555'
    }), [])
    return <>
        <BaseEdge path={edgePath} markerEnd={markerEnd} style={{ ...style1, ...style }} />
    </>
}

export default memo(ViewEdge)