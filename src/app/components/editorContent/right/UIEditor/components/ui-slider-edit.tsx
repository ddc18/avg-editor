import { useContext } from "react";
import style from '../index.module.scss'
import { Flex, Form } from "antd";
import Image from "next/image";
import UiFormXY from "./ui-form-XY";
import { UIFormImg } from "./ui-form-img";
import { UISliderType } from "@/types/uiFormType";
import { LanguageContext } from "@/app/context/languageContext";
import { getInteger } from "@/common";

interface UISliderViewProps {
    scale: number;
    /**设置条背景图连接 */
    sliderBackUrl: string,
    /**设置条前景图连接 */
    sliderFrontUrl: string,
    /**正常态图片连接 */
    nBtnUrl: string,
    w: number,
    h: number,
}
/**UI设置条显示 */
export function UISliderView(props: UISliderViewProps) {
    const { sliderBackUrl, sliderFrontUrl, nBtnUrl, w, h, scale } = props;
    return <div draggable={false} className={style.UISlider}>
        {sliderBackUrl ? <Image width={getInteger(w * scale)} height={getInteger(h * scale)} draggable={false} src={sliderBackUrl} className={style.sliderBack} alt='' /> : <div style={{ width: getInteger(w * scale), height: getInteger(h * scale), }} className={style.UIholder} />}
        <div draggable={false} className={style.sliderFrontBox}>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            {sliderFrontUrl && <img draggable={false} className={style.sliderFront} src={sliderFrontUrl} alt='' />}
        </div>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        {nBtnUrl && <img draggable={false} className={style.sliderBtn} src={nBtnUrl} alt='' />}
    </div>
}

interface UISliderFormItemProps {
    onUpdate?: Function,
    /**设置条名称 */
    title: string,
    name: string,
}
/**UI设置条表单项目 */
export function UISliderFormItem(props: UISliderFormItemProps) {
    const text = useContext(LanguageContext);
    const form = Form.useFormInstance<{ [key: string]: UISliderType }>();
    const { setFieldsValue } = form
    const { title, name, onUpdate } = props;
    const values = Form.useWatch([], form);
    const value = values?.[name]
    return <>
        <Flex className={style.formItem}>
            <div className={style.tl}>{text.name}</div>
            {title}
        </Flex>
        {/* 设置条图片 */}
        <div className={style.formItem}>
            <div className={style.tl}>{text.uiFormTitle7}</div>
            {/* 背景图 */}
            <UIFormImg canDel height={value?.sliderBackHeight} url={value?.sliderBackUrl} width={value?.sliderBackWidth} imgName={value?.sliderBackName} title={text.popupText191} onChange={(data) => {
                const { height, width, url, id } = data
                setFieldsValue({
                    [name]: {
                        sliderBackHeight: height,
                        sliderBackWidth: width,
                        sliderBackName: data.name,
                        sliderBackUrl: url,
                        sliderBackId: id
                    }
                });
                onUpdate?.();
            }} />
            {/* 前景图 */}
            <UIFormImg canDel height={value?.sliderFrontHeight} url={value?.sliderFrontUrl} width={value?.sliderFrontWidth} imgName={value?.sliderFrontName} title={text.popupText190} onChange={(data) => {
                const { height, width, url, id } = data
                setFieldsValue({
                    [name]: {
                        sliderFrontHeight: height,
                        sliderFrontWidth: width,
                        sliderFrontName: data.name,
                        sliderFrontUrl: url,
                        sliderFrontId: id
                    }
                })
                onUpdate?.();
            }} />
        </div>
        {/* 设置条按钮 */}
        <div className={style.formItem}>
            <div className={style.tl}>{text.uiFormTitle8}</div>
            {/* 正常态 */}
            <UIFormImg canDel height={value?.nBtnHeight} url={value?.nBtnUrl} width={value?.nBtnWidth} imgName={value?.nBtnName} title={text.popupText45} onChange={(data) => {
                const { height, width, url, id } = data
                form.setFieldsValue({
                    [name]: {
                        nBtnHeight: height,
                        nBtnWidth: width,
                        nBtnName: data.name,
                        nBtnUrl: url,
                        nBtnId: id
                    }
                })
                onUpdate?.();
            }} />
            {/* 悬停态 */}
            <UIFormImg canDel height={value?.hBtnHeight} url={value?.hBtnUrl} width={value?.hBtnWidth} imgName={value?.hBtnName} title={text.popupText290} onChange={(data) => {
                const { height, width, url, id } = data
                form.setFieldsValue({
                    [name]: {
                        hBtnHeight: height,
                        hBtnWidth: width,
                        hBtnName: data.name,
                        hBtnUrl: url,
                        hBtnId: id
                    }
                })
                onUpdate?.();
            }} />
            {/* 点击态 */}
            <UIFormImg canDel height={value?.aBtnHeight} url={value?.aBtnUrl} width={value?.aBtnWidth} imgName={value?.aBtnName} title={text.popupText46} onChange={(data) => {
                const { height, width, url, id } = data
                form.setFieldsValue({
                    [name]: {
                        aBtnHeight: height,
                        aBtnWidth: width,
                        aBtnName: data.name,
                        aBtnUrl: url,
                        aBtnId: id
                    }
                })
                onUpdate?.();
            }} />
        </div>
        <UiFormXY onChange={(pos) => { setFieldsValue({ [name]: pos }) }} x={value?.x} y={value?.y} onUpdate={onUpdate} />

    </>
}