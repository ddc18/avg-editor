import style from '../index.module.scss'
import { Button, ColorPicker, Flex, Select, Space } from "antd"
import { ReactNode, memo } from 'react';
import { useAppSelector } from '@/lib/hooks';
import { RootState } from '@/lib/store';

interface UIFormFontData { bold: boolean, italic: boolean, fontSize: number, fontFamily: string, color: string }
/**UI编辑 文字表单 */
export function UIFormFont(props: {
    /**结束编辑回调 */
    onUpdate?: Function,
    /**更改 */
    // eslint-disable-next-line no-unused-vars
    onChange?: (data: UIFormFontData) => void,
    /**是否加粗 */
    bold: boolean,
    /**是否斜体 */
    italic: boolean,
    /**字体大小 */
    fontSize: number,
    /**字体名 */
    fontFamily: string,
    /**字体颜色 */
    color: string,
    /**表单标题 */
    title?: ReactNode
}) {
    const { title, bold, italic, fontSize, fontFamily, color, onUpdate } = props;
    /**字体大小选项 */
    const fontSizeOptions = [12, 14, 16, 18, 22, 24, 30, 36, 48, 60, 72, 96,].map(value => ({ value, label: value + 'px' }))
    /**字体名选项 */
    const fontFamilyList = useAppSelector((state: RootState) => state.home.fontFamilyList);
    const fontOptions = fontFamilyList.map(item => ({ value: item.name.split('.')[0], label: item.name.split('.')[0] }));

    const onChange = (data: Partial<UIFormFontData>) => {
        props.onChange?.({ bold, italic, fontSize, fontFamily, color, ...data })
    }
    return <Space direction="vertical" className={`${style.formItem}`}>
        <Flex align='center'>
            <div className={style.tl}>{title}</div>
            <Space>
                <Select
                    value={fontFamily}
                    onChange={(fontFamily) => { onChange({ fontFamily }); onUpdate?.(); }}
                    style={{ width: 160 }}
                    options={fontOptions}
                />
                <Select
                    value={fontSize}
                    onChange={(fontSize) => { onChange({ fontSize }); onUpdate?.(); }}
                    style={{ width: 80 }}
                    options={fontSizeOptions}
                />
            </Space>
        </Flex>
        <Space align='center' >
            <div className={style.tl} />
            <Space.Compact block>
                <Button type={bold ? "primary" : "default"} onClick={() => { onChange({ bold: !bold }); onUpdate?.(); }} style={{ fontWeight: "bold" }}>B</Button>
                <Button type={italic ? "primary" : "default"} onClick={() => { onChange({ italic: !italic }); onUpdate?.(); }}>/</Button>
            </Space.Compact>
            <ColorPicker value={color} onChange={(e) => onChange({ color: e.toRgbString() })} onOpenChange={(open) => { !open && onUpdate?.() }} />
        </Space>
    </Space>
}
export default memo(UIFormFont)