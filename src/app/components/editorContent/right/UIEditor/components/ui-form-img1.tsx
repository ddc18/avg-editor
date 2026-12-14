import style from '../index.module.scss'
import { Button, Flex } from "antd"
import { ReactNode, memo, useContext, useState } from 'react';
import UITemplateModal from '../../../top/UITemplateModal';
import { ImgSelectProps } from '@/types/modalType';
import { LanguageContext } from '@/app/context/languageContext';
import { resourceDefaultData } from '@/common/defaultData';
import { CloseCircleOutlined } from '@ant-design/icons';
export function UIFormImg(props: {
    data?: ImgSelectProps
    /**图片更换回调 */
    // eslint-disable-next-line no-unused-vars
    onChange?: (data: ImgSelectProps) => void,
    /**图片表单标题 */
    title?: ReactNode
}) {
    const { title, data, onChange } = props;
    const { url, name: imgName, height, width, id } = data || {}
    const text = useContext(LanguageContext);
    const [flag, setFlag] = useState(2)
    const [open, setOpen] = useState(false);//打开图片选择弹窗
    return <>
        <Flex className={style.formItem} vertical>
            {title && <div className={style.tl}>{title}:</div>}
            <Flex align='center' className={style.coverBtnFormItem}>
                {/*  eslint-disable-next-line @next/next/no-img-element */}
                {id && <div style={{ position: 'relative' }}><img className={style.coverBtnImg} src={url} alt="" /><CloseCircleOutlined className={style.imgDelBtn} onClick={() => { onChange?.({ ...resourceDefaultData, width: width || 0, height: height || 0 }) }} /></div>}
                <div className={style.coverBtnMsg}>
                    {id && <>
                        <div className={style.coverBtnName}>{imgName}</div>
                        <div className={style.coverBtnSize}>{width}*{height}</div>
                    </>}
                    <Button size='small' onClick={() => { setFlag(2); setOpen(true) }}>{text.modify}</Button>
                </div>
            </Flex>
        </Flex>
        {
            open && <UITemplateModal flag={flag} setFlag={setFlag} selectImg={(data) => {
                onChange?.(data);
                setOpen(false)
            }} open onOk={() => setOpen(false)} onCancel={() => setOpen(false)} />
        }
    </>
}
export default memo(UIFormImg)