import { CSSProperties, memo, useContext, useMemo } from "react"

import styles from './index.module.scss'
import classNames from "classnames";
import { LanguageContext } from "@/app/context/languageContext";
import { ScrollBoxData } from "@/types/vedioBranchType";
import { ControlPosition, NodeResizeControl } from "@xyflow/react";
import { sendVideoEvent } from "../util";
import { vedioBranchEventName } from "@/common/event";

interface WindowNodeProps {
    type?: string;
    id: string;
    style?: CSSProperties;
    data: { hidden: boolean, background: string, scrollBox: ScrollBoxData }
}

const controlArr: ControlPosition[] = ['left', 'bottom', 'right', 'top']

const WindowNode = (props: WindowNodeProps) => {
    const text = useContext(LanguageContext);
    const { id, data: { hidden, background, scrollBox } } = props
    const styleObj = useMemo(() => {
        const data: CSSProperties = {}
        if (id === 'window') {
            data.background = 'rgba(255, 36, 83,0.2)'
            data.color = 'rgba(255, 36, 83,0.2)'
        }
        if (id === 'scrollContent' && !hidden) {
            data.background = 'rgba( 40,140,255,0.2)'
            data.color = 'rgba( 40,140,255,1)'
        }
        if (id === 'scrollContent' && hidden) {
            data.opacity = 1;
            data.boxShadow = '1px 0 5px 1px rgba(0, 0, 0, 0.9)';

        }
        if (id === 'scrollBox') {
            data.background = 'rgba(255, 255, 255,0.4)'
            data.color = 'rgba(0,0,0,0.2)'
        }
        return data
    }, [id, hidden])

    const scrollBoxStyle = useMemo<CSSProperties>(() => {
        if (!scrollBox || !scrollBox?.bg?.id) {
            return {}
        }
        let obj: CSSProperties = {
            position: 'absolute',
            background: `url(${scrollBox.bg.url}) no-repeat center`,
            width: scrollBox.width,
            height: scrollBox.height
        }
        if (scrollBox.scrollType != 1) {
            obj = {
                ...obj,
                left: 0,
                top: '50%',
                transform: 'translateY(-50%)',
            }
        }
        if (scrollBox.scrollType == 1) {
            obj = {
                ...obj,
                left: '50%',
                top: 0,
                transform: 'translateX(-50%)',
            }
        }
        return obj
    }, [scrollBox])

    const enable = (position: ControlPosition) => {
        position;
        return false
        // if (id === 'scrollBox') {
        //     return true
        // }
        // if (id === 'scrollContent') {
        //     if (position === 'bottom' && scrollBox.scrollType == 1) {
        //         return true
        //     }
        //     if (position === 'right' && scrollBox.scrollType != 1) {
        //         return true
        //     }
        // }
        // return false
    }
    return <>
        <div className={classNames(styles.windowNode, { [styles.scrollContent]: id === 'scrollContent' })} style={{ ...styleObj }}>
            {hidden && id === 'scrollContent' && <>
                {scrollBox?.bg?.id && <div style={scrollBoxStyle} />}
                <div style={{ position: 'absolute', left: 0, top: 0, background, width: '100%', height: '100%' }} />
            </>}
            {!hidden && <>
                {id === 'window' && <div className={styles.text} style={{ transform: 'translateY(-100%)' }}>{text.videoBranch_gameWindow}</div>}
                {id === 'scrollBox' && <div className={styles.text}>{text.scrollBox}</div>}
                {id === 'scrollContent' && <div className={styles.text} style={{ transform: 'translateY(100%)' }}>{text.videoBranch_scrollViewContent}</div>}
            </>}
        </div>
        {!hidden && controlArr.map(item => <NodeResizeControl className={classNames(styles.windowResizeControl, styles[item], styles[id], { [styles.enable]: enable(item) })} minWidth={0} minHeight={0} key={item} position={item} 
        onResize={(e,size)=>{
            sendVideoEvent(vedioBranchEventName.windowResize, { width: size.width, height: size.height })
        }} 
        onResizeEnd={(e, size) => {
            console.log(e, size)
        }} />)}
    </>
}

export default memo(WindowNode)
