import { InputNumber, InputNumberProps } from "antd"

interface TimeInputNumerProps extends Pick<InputNumberProps, 'style' | 'className' | 'disabled' | 'value' | 'min' | 'max' | 'onBlur'> {
    // eslint-disable-next-line no-unused-vars
    onChange?: (duration: number) => void
}

//时间数字输入框 传入value为ms 返回ms
function TimeInputNumer(props: TimeInputNumerProps) {
    function getValue(duration: number) {
        return String(duration).split('.').map((numStr, i) => i === 1 ? numStr.slice(0, 3) : numStr).map((numStr, i) => i === 0 ? Number(numStr) * 1000 : Number(numStr + Array(3 - numStr.length >= 0 ? 3 - numStr.length : 0).fill('0').join(''))).reduce((total, num) => total + num)
    }
    return <InputNumber
        min={0}
        {...props}
        changeOnWheel
        precision={3}
        suffix='s'
        step="0.1"
        onChange={(duration) => {
            if (typeof duration !== 'number') return
            const numStr = String(duration).split('.')
            if (!numStr[1] || numStr[1].length <= 3) {
                return props.onChange?.(getValue(duration))
            }
        }}
        onBlur={(e)=>{
            const {target:{value}} = e
            !value && props.onChange?.(Math.max(0, typeof props.min === 'number' ? props.min : 0))
            props.onBlur?.(e)
        }}
    />
}
export default TimeInputNumer