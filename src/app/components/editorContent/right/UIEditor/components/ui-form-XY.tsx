import { LanguageContext } from '@/app/context/languageContext';
import style from '../index.module.scss'
import { Flex, Space } from "antd"
import { memo, useContext, useRef } from 'react';
import AppInputNumber from '@/app/components/appInputNumber';
interface UIFormXYProps {
    /**结束编辑回调 */
    onUpdate?: Function,
    /**数值变更 */
    // eslint-disable-next-line no-unused-vars
    onChange: (data: { x: number, y: number }) => void,
    /**X数值 */
    x: number,
    /**Y数值 */
    y: number,
}

/**宽高比例的表单 */
const UIFormXY = (props: UIFormXYProps) => {
    const { onUpdate, onChange, x, y } = props
    const text = useContext(LanguageContext);
    const hasFocusRef = useRef<boolean>(false)
    function focus() {
        hasFocusRef.current = true
    }
    function blur() {
        hasFocusRef.current = false; onUpdate?.()
    }

    return < Flex className={`${style.formItem}`}>
        <div className={style.tl}>{text.location}</div>
        <Space>
            <Flex align='center' vertical>
                <AppInputNumber precision={0} onFocus={focus} value={x} onChange={(x) => typeof x === 'number' && onChange({ x, y })} suffix='px' onBlur={blur} />
                X
            </Flex>
            <Flex align='center' vertical>
                <AppInputNumber precision={0} onFocus={focus} value={y} onChange={(y) => typeof y === 'number' && onChange({ x, y })} suffix='px' onBlur={blur} />
                Y
            </Flex>
        </Space>
    </Flex >
}

export default memo(UIFormXY)

