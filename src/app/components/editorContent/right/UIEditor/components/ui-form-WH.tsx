import { LockOutlined } from '@ant-design/icons';
import style from '../index.module.scss'
import { Flex, Space } from "antd"
import {  memo, useContext,  useRef } from 'react';
import { LanguageContext } from '@/app/context/languageContext';
import AppInputNumber from '@/app/components/appInputNumber';
interface UIFormWidthHeightProps {
    /**结束编辑回调 */
    onUpdate?: Function,
    /**宽度变化 */
    // eslint-disable-next-line no-unused-vars
    onWChange: (w: number) => void,
    /**高度变化 */
    // eslint-disable-next-line no-unused-vars
    onHChange: (h: number) => void,
    /**宽数值 */
    width: number,
    /**高数值 */
    height: number,
    /**显示宽高比例锁定图标 */
    lock?: boolean
}

/**宽高比例的表单 */
const UIFormWidthHeight = (props: UIFormWidthHeightProps) => {
    const { onUpdate, onWChange, onHChange, width, height, lock } = props
    const text = useContext(LanguageContext);
    const hasFocusRef = useRef<boolean>(false)
    function focus() {
        hasFocusRef.current = true
    }
    function blur() {
        hasFocusRef.current = false; onUpdate?.()
    }

    return <Flex className={`${style.formItem}`}>
        <div className={style.tl}>{text.size}</div>
        <Space align='start'>
            <Flex align='center' vertical>
                <AppInputNumber min={0} precision={0} value={width} onFocus={focus} onBlur={blur} onChange={(w) => {
                    if (typeof w !== 'number') return
                    onWChange(w)
                }} suffix='px' />
                {text.width}
            </Flex>
            {!!lock && <LockOutlined style={{ color: '#CCCCCC', margin: '7px 5px' }} />}
            <Flex align='center' vertical>
                <AppInputNumber min={0} precision={0} value={height} onFocus={focus} onBlur={blur} onChange={(h) => {
                    if (typeof h !== 'number') return
                    onHChange(h)
                }} suffix='px' />
                {text.height}
            </Flex>
        </Space>
    </Flex>
}

export default memo(UIFormWidthHeight)