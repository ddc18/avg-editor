import style from '../index.module.scss'
import { Button, Flex, Popover, Form } from "antd"
import { ReactNode, memo, useContext, useState } from 'react';
import UITemplateModal from '../../../top/UITemplateModal';
// import { ImgSelectProps } from '@/types/modalType';
import { LanguageContext } from '@/app/context/languageContext';
import { CloseCircleOutlined } from '@ant-design/icons';
import { resourceDefaultData } from '@/common/defaultData';
import {
    PlusOutlined,
    DeleteOutlined
} from '@ant-design/icons';
import { UIBtnType } from "@/types/uiFormType";
import SetConditionModalByCode from '@/app/components/setConditionModalByCode';

export function UIFormImg(props: {
    url?: string,
    /**图片名 */
    imgName?: string,
    width?: number,
    height?: number,
    /**图片更换回调 */
    // eslint-disable-next-line no-unused-vars
    onChange?: (data: any) => void,
    /**图片表单标题 */
    title?: ReactNode,
    /**是否能删除 */
    canDel?: boolean,
    closeFlag?: string;
    onUpdate?: Function;
    btnType?: 'n' | 'h' | 'a' | ''
}) {
    const { title, url, imgName, height, width, onChange, canDel, closeFlag, onUpdate, btnType } = props;
    const text = useContext(LanguageContext);
    const [flag, setFlag] = useState(2)
    const [open, setOpen] = useState(false);//打开图片选择弹窗
    const form = Form.useFormInstance();
    const values = Form.useWatch([], form);
    const [isModalSetConditionFlag, setIsModalSetConditionFlag] = useState(false);
    const [conditionItemIndex, setConditionItemIndex] = useState(-1);

    const addCondition = () => {
        console.log('------添加条件');
        const btnInit: UIBtnType = { 
            nId: '', nName: '', nUrl: '', 
            nHeight: 0, nWidth: 0,
            aHeight: 0, aId: '', aName: '', aUrl: '', aWidth: 0, 
            x: 0, y: 0, w: 0, h: 0,
            hHeight: 0, hWidth: 0, hId: '', hName: '', hUrl: '', 
            condition_func: ''
        };
        const newList = values.closeConditionImgs || [];
        
        form.setFieldsValue({
            closeConditionImgs: [...newList, btnInit]
        });
        onUpdate?.();
    }
    const showSetConditionModal = (index: number) => {
        setConditionItemIndex(index)
        setIsModalSetConditionFlag(true);
    };
    const delCloseConditionImg = (index: number) => {
        console.log('----delCloseConditionImg', index);
        let newList = values.closeConditionImgs || [];

        newList = newList.map((item: any, idx: number) => {
            if(index === idx) {
                item = {
                    ...item,
                    [`${btnType}Height`]: 0,
                    [`${btnType}Width`]: 0,
                    [`${btnType}Name`]: '',
                    [`${btnType}Url`]: '',
                    [`${btnType}Id`]: '',
                     condition_func: item.condition_func 
                };
            }
            return item;
        })
        console.log('------修改条件:', newList);
        form.setFieldsValue({
            closeConditionImgs: newList
        });
        onUpdate?.();
    }
    const deleteCloseConditionImg = (index: number) => () => {
        const newList = values.closeConditionImgs || []; 
        newList.splice(index, 1);
        form.setFieldsValue({
            closeConditionImgs: newList
        });
        onUpdate?.();
    }
    const setConditionOk = (data: any) => {  
        console.log('-----data', data);
        let newList = values.closeConditionImgs || [];

        newList = newList.map((item: any, index: number) => {
            if(index === conditionItemIndex) {
                item.condition_func = data;
            }
            return item;
        })
        console.log('------修改条件:', newList);
        form.setFieldsValue({
            closeConditionImgs: newList
        });
        onUpdate?.();
        setIsModalSetConditionFlag(false);
    }
    const showImgSelect = (index: number) => {
        setFlag(2);
        setConditionItemIndex(index)
        setOpen(true);
    }
    const selectImg = (data: any) => {
        console.log('图片:', data);
        if(conditionItemIndex === -1) {
            onChange?.(data);
        } else {
            let newList = values.closeConditionImgs || [];

            console.log('-----btnType', btnType);
            newList = newList.map((item: any, index: number) => {
                if(index === conditionItemIndex) {
                    item = {
                        ...item, 
                        [`${btnType}Height`]: data.height,
                        [`${btnType}Width`]: data.width,
                        [`${btnType}Name`]: data.name,
                        [`${btnType}Url`]: data.url,
                        [`${btnType}Id`]: data.id,
                    };
                }
                return item;
            })
            form.setFieldsValue({
                closeConditionImgs: newList
            });
            console.log('--------条件中选择图片', conditionItemIndex, newList)
            onUpdate?.();
        }

        setOpen(false)
        setConditionItemIndex(-1)
    }

    return <>
        <Flex className={style.formItem} vertical>
            {title && <div className={style.tl}>{title}:</div>}
            <Flex align='center' className={style.coverBtnFormItem}>
                {/*  eslint-disable-next-line @next/next/no-img-element */}
                {url && <div style={{ position: 'relative' }}><img className={style.coverBtnImg} src={url} alt="" />{!!canDel && <CloseCircleOutlined className={style.imgDelBtn} onClick={() => { onChange?.({ ...resourceDefaultData, width: width || 0, height: height || 0 }) }} />}</div>}
                <div className={style.coverBtnMsg}>
                    {url && <>
                        <div className={style.coverBtnName}>{imgName}</div>
                        <div className={style.coverBtnSize}>{width}*{height}</div>
                    </>}
                    <Button size='small' onClick={() => { setFlag(2); setOpen(true) }}>{text.modify}</Button>
                    { closeFlag === 'record' && <Popover content={text.message43}>
                        <Button onClick={addCondition} size='small' shape="circle" icon={<PlusOutlined />}></Button>
                    </Popover> }
                </div>
            </Flex>
        </Flex>
        {
            closeFlag === 'record' && values?.closeConditionImgs && values?.closeConditionImgs.length > 0 
            &&  <div className={`${style.formItem}`}>
                {
                    values?.closeConditionImgs.map((item: any, index: number) => (
                        <Flex key={item.id || index} className={style.conditionItem}>
                            <div className={style.label}>{text.condition}：</div>
                            <Popover content={item.condition_func || text.not}>
                                <Button className={`${style.btn} ellipsis`} size='small' onClick={() => showSetConditionModal(index)}>{ item.condition_func || text.not }</Button>
                            </Popover>
                            <div style={{width: 50}} className={`${style.imageName} ellipsis`}>{ item[`${btnType}Name`] }</div>
                            { item[`${btnType}Id`] && <CloseCircleOutlined className={style.imgDelIcon} onClick={() => delCloseConditionImg(index)}></CloseCircleOutlined> }
                            <Button onClick={() => showImgSelect(index)} size='small'>{ text.upload }</Button>
                            <DeleteOutlined className={style.deleteIcon} onClick={deleteCloseConditionImg(index)} />
                        </Flex>
                    ))
                }
            </div>
        }
        {
            open && <UITemplateModal flag={flag} setFlag={setFlag} selectImg={selectImg} open onOk={() => setOpen(false)} onCancel={() => setOpen(false)} />
        }
        {isModalSetConditionFlag && <SetConditionModalByCode code={values?.closeConditionImgs[conditionItemIndex]?.condition_func || ''} partVarOptions={[]} onOk={setConditionOk} onCancel={() => { setIsModalSetConditionFlag(false) }} />}
    </>
}
export default memo(UIFormImg)