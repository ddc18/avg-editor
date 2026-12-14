import { Form } from "antd";
import { ReactNode, useContext } from "react";
import style from '../index.module.scss'
import { UIBtnType } from "@/types/uiFormType";
import { UIFormImg } from "./ui-form-img";
import UiFormXY from "./ui-form-XY";
import { LanguageContext } from "@/app/context/languageContext";
import UiFormWH from "./ui-form-WH";
import { getInteger } from "@/common";

interface BtnFormItemProps2 {
    onUpdate?: Function,
    /**数据form字段名 */
    name: string,
    /**按钮标题 */
    title?: ReactNode,
    /**档案管理关闭按钮标识 */
    closeFlag?: string;
}
/**UI按钮表单项目 */
export function BtnFormItem(props: BtnFormItemProps2) {
    const text = useContext(LanguageContext);
    const form = Form.useFormInstance<{ [key: string]: UIBtnType }>();
    const { setFieldsValue } = form
    const { title, name, onUpdate, closeFlag } = props;
    const values = Form.useWatch([], form);
    const value = values?.[name];

    console.log('----values', values);
    const handleImageChange = (type: 'n' | 'h' | 'a') => (data: any) => {
        const fieldValues = {
            [`${type}Height`]: data.height,
            [`${type}Width`]: data.width,
            [`${type}Name`]: data.name,
            [`${type}Url`]: data.url,
            [`${type}Id`]: data.id,
            w: data.width,
            h: data.height
        };
    
        setFieldsValue({ [name]: fieldValues });
        onUpdate?.();
    };
    return <>
        <div className={style.formItem}>
            <div className={style.tl}>{title || text.uiFormTitle5}</div>
            {/* 正常态 */}
            <UIFormImg
                closeFlag={closeFlag}
                onUpdate={onUpdate}
                canDel
                onChange={handleImageChange('n')}
                height={value?.nHeight}
                width={value?.nWidth}
                url={value?.nUrl}
                imgName={value?.nName}
                title={text.popupText45}
                btnType={closeFlag === 'record' ? 'n' : ''}
            />
            {/* 悬停态 */}
            <UIFormImg
                closeFlag={closeFlag}
                onUpdate={onUpdate}
                canDel
                onChange={handleImageChange('h')}
                height={value?.hHeight}
                width={value?.hWidth}
                url={value?.hUrl}
                imgName={value?.hName}
                title={text.popupText290}
                btnType={closeFlag === 'record' ? 'h' : ''}
            />
            {/* 点击态 */}
            <UIFormImg
                closeFlag={closeFlag}
                onUpdate={onUpdate}
                canDel
                onChange={handleImageChange('a')}
                height={value?.aHeight}
                width={value?.aWidth}
                url={value?.aUrl}
                imgName={value?.aName}
                title={text.popupText46}
                btnType={closeFlag === 'record' ? 'a' : ''}
            />
        </div>
        <UiFormXY x={value?.x} y={value?.y} onChange={(data) => setFieldsValue({ [name]: data })} onUpdate={onUpdate} />
        <UiFormWH lock onUpdate={onUpdate} width={value?.w} height={value?.h} onHChange={(h) => form.setFieldsValue({ [name]: { h, w: getInteger(form.getFieldValue([name, 'nWidth']) / form.getFieldValue([name, 'nHeight']) * h) } })} onWChange={(w) => form.setFieldsValue({ [name]: { w, h: getInteger(form.getFieldValue([name, 'nHeight']) / form.getFieldValue([name, 'nWidth']) * w) } })} />
    </>
}