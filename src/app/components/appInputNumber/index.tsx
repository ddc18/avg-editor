import { InputNumber as InputNumberAntd, InputNumberProps } from "antd";
import { memo } from "react";

interface AppInputNumberProps extends Omit<InputNumberProps, 'onChange'> {
    // eslint-disable-next-line no-unused-vars
    onChange?: (value: number) => void
}

/**封装数字输入框,默认规定整数转换,滚动更改 */
const AppInputNumber = (props: AppInputNumberProps) => {
    return <InputNumberAntd
        changeOnWheel
        precision={0}
        {...props}
        onChange={(value) => { typeof value === 'number' && props.onChange?.(value) }}
        onBlur={(e) => {
            const value = Math.max(typeof props.min === 'number' ? props.min : 0, 0)
            !e.target.value && props.onChange?.(value)
            props.onBlur?.(e)
        }}
    />
}
export default memo(AppInputNumber)