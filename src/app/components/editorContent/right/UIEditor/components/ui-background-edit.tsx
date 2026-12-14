import { Button, Flex, Form, Popover } from "antd";
import { PlusOutlined, DeleteOutlined } from "@ant-design/icons";
import UITemplateModal from "../../../top/UITemplateModal";
import style from '../index.module.scss'
import { useContext, useState } from "react";
import UIFormWidthHeight from "./ui-form-WH";
import UiFormXY from "./ui-form-XY";
import { LanguageContext } from "@/app/context/languageContext";
import { CloseCircleOutlined } from "@ant-design/icons";
import SetConditionModalByCode from '@/app/components/setConditionModalByCode';

interface UIBackGroundFormItemProps2 {
    onUpdate?: Function,
    name: string;
    componentflag?: string;
}
export function UIBackGroundFormItem(props: UIBackGroundFormItemProps2) {
    const text = useContext(LanguageContext);
    const { name, onUpdate, componentflag } = props
    const form = Form.useFormInstance();
    const values = Form.useWatch([], form);
    const value = values?.[name];
    const [isModalSetConditionFlag, setIsModalSetConditionFlag] = useState(false);

    const [flag, setFlag] = useState(2)
    const [openImgSelect, setOpenImgSelect] = useState(false)

    const [conditionItemIndex, setConditionItemIndex] = useState(-1);

    function setValues(data: any) {
        form.setFieldsValue({ [name]: data })
    }

    const showSetConditionModal = (index: number) => {
        setConditionItemIndex(index)
        setIsModalSetConditionFlag(true);
    };
    const showImgSelect = (index: number) => {
        setConditionItemIndex(index)
        setOpenImgSelect(true);
    }
    const closeImgSelect = () => {
        setOpenImgSelect(false); 
        setConditionItemIndex(-1)
    }
    const selectImg = (data: any) => {
        console.log('图片:', data);
        const { height, width, url, id } = data;

        if(conditionItemIndex === -1) {
            setValues({ height, width, url, id, name: data.name, w: width, h: height })
            onUpdate?.()
        } else {
            let newList = values.bgConditionImgs || [];

            newList = newList.map((item: any, index: number) => {
                if(index === conditionItemIndex) {
                    item = {...item, ...data};
                }
                return item;
            })
            form.setFieldsValue({
                bgConditionImgs: newList
            });
            console.log('--------条件中选择图片', conditionItemIndex, newList)
            onUpdate?.();
        }
        
        setOpenImgSelect(false)
        setConditionItemIndex(-1)
    }
    const addCondition = () => {
        console.log('------添加条件');
        const newList = values.bgConditionImgs || [];
        
        form.setFieldsValue({
            bgConditionImgs: [...newList, { id: '', name: '', size: 0, time: 0, url: '', width: 0, height: 0, condition_func: '' }]
        })
        onUpdate?.();
    }
    const deleteBgConditionImg = (index: number) => () => {
        const newList = values.bgConditionImgs || []; 
        newList.splice(index, 1);
        form.setFieldsValue({
            bgConditionImgs: newList
        });
        onUpdate?.();
    }
    const setConditionOk = (data: any) => {  
        console.log('-----data', data);
        let newList = values.bgConditionImgs || [];

        newList = newList.map((item: any, index: number) => {
            if(index === conditionItemIndex) {
                item.condition_func = data;
            }
            return item;
        })
        console.log('------修改条件:', newList);
        form.setFieldsValue({
            bgConditionImgs: newList
        });
        onUpdate?.();
        setIsModalSetConditionFlag(false);
    }
    const delBgConditionImg = (index: number) => {
        let newList = values.bgConditionImgs || [];

        newList = newList.map((item: any, idx: number) => {
            if(index === idx) {
                item = { height: 0, width: 0, name: '', url: '', id: '', condition_func: item.condition_func };
            }
            return item;
        })
        console.log('------修改条件:', newList);
        form.setFieldsValue({
            bgConditionImgs: newList
        });
        onUpdate?.();
    }

    return <>
        <Flex className={`${style.formItem}`}>
            <div className={style.tl}>{text.name}</div>
            <Flex align="center" style={{ flex: 1, width: 0 }}>
                <div className={style.onelineText}>{value?.name}</div>
                {!!value?.id && <CloseCircleOutlined className={style.imgDelIcon} onClick={() => {
                    setValues({ id: '', name: '', url: '' })
                    onUpdate?.()
                }} />}
            </Flex>
            <Button style={{margin: '0 5px'}} size='small' onClick={() => { setFlag(2); setOpenImgSelect(true) }}>{text.replace + ' '}</Button>
            {componentflag === 'record' 
            && <Popover content={text.message43}>
                <Button onClick={addCondition} size='small' shape="circle" icon={<PlusOutlined />}></Button>
            </Popover>}
        </Flex>
        {
            values?.bgConditionImgs && values?.bgConditionImgs.length > 0 
            &&  <div className={`${style.formItem}`}>
                {
                    values?.bgConditionImgs.map((item: any, index: number) => (
                        <Flex key={item.id || index} className={style.conditionItem}>
                            <div className={style.label}>{text.condition}：</div>
                            <Button className={`${style.btn} ellipsis`} size='small' onClick={() => showSetConditionModal(index)}>{ item.condition_func || text.not }</Button>
                            <div style={{width: 90}} className={`${style.imageName} ellipsis`}>{ item.name }</div>
                            { item.id && <CloseCircleOutlined className={style.imgDelIcon} onClick={() => delBgConditionImg(index)}></CloseCircleOutlined> }
                            <Button onClick={() => showImgSelect(index)} size='small'>{ text.upload }</Button>
                            <DeleteOutlined className={style.deleteIcon} onClick={deleteBgConditionImg(index)} />
                        </Flex>
                    ))
                }
            </div>
        }
        <UIFormWidthHeight lock onUpdate={onUpdate} width={value?.w} height={value?.h} onHChange={(h) => form.setFieldsValue({ [name]: { h, w: Math.floor(form.getFieldValue([name, 'width']) / form.getFieldValue([name, 'height']) * h) } })} onWChange={(w) => form.setFieldsValue({ [name]: { w, h: Math.floor(form.getFieldValue([name, 'height']) / form.getFieldValue([name, 'width']) * w) } })} />
        <UiFormXY x={value?.x} y={value?.y} onChange={(pos) => setValues(pos)} onUpdate={onUpdate} />
        {
            openImgSelect && <UITemplateModal flag={flag} setFlag={setFlag} selectImg={selectImg} open onOk={closeImgSelect} onCancel={closeImgSelect} />
        }
        {isModalSetConditionFlag && <SetConditionModalByCode code={values?.bgConditionImgs[conditionItemIndex]?.condition_func || ''} partVarOptions={[]} onOk={setConditionOk} onCancel={() => { setIsModalSetConditionFlag(false) }} />}
    </>
}


