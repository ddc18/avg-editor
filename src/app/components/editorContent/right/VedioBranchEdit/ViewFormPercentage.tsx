import { ImgSelectProps } from "@/types/modalType"
import style from './index.module.scss'
import { Button, Flex, Select, Space } from "antd";
import AppInputNumber from "@/app/components/appInputNumber";
import { vedioBranchEventName } from "@/common/event";
import { ReactNode, memo, useContext, useMemo, useState } from "react";
import { LanguageContext } from "@/app/context/languageContext";
import { CloseCircleOutlined } from "@ant-design/icons";
import UITemplateModal from "../../top/UITemplateModal";
import SelectVarModal from "@/app/components/modulePopup/commonModal/SelectVarModal";
import SelectArrModal from "@/app/components/modulePopup/commonModal/SelectArrModal";
import { initVarOrArr } from "@/common";
import { PercentageNode } from "@/types/vedioBranchType";
import { sendVideoEvent } from "./util";
interface Num { obj: string; key: string | number; type: number }
interface RightFormProps {
    nodeData: PercentageNode;
    nodeId: string;
    updateForm: () => void;
}

// 数值条编辑表单
const ViewFormPercentage = (props: RightFormProps) => {
    const text = useContext(LanguageContext);
    const { nodeData, nodeId, updateForm } = props

    /**数值类型选项 */
    const typeOptions = useMemo(() => [
        { value: 1, label: text.dataBtn1 },
        { value: 2, label: text.dataBtn2 },
        { value: 3, label: text.popupText79 },
    ], [text.dataBtn1, text.dataBtn2, text.popupText79]);

    /**所属层选项 */
    const fromOptions = useMemo(() => [
        { value: false, label: text.videoBranch_outScroll },
        { value: true, label: text.videoBranch_inScroll },
    ], [text.videoBranch_inScroll, text.videoBranch_outScroll]);

    function getText(obj: Num) {
        if (!obj.obj && !obj.key) return ''
        if (obj.type === 2) return obj.obj + '[' + obj.key + ']'
        return obj.obj + '.' + obj.key
    }

    const updateNodeData = (data: Partial<PercentageNode>, needUpdate?: boolean) => {
        sendVideoEvent(vedioBranchEventName.percentageNodesDataUpdate, { arr: [{ id: nodeId, data }], needUpdate })
    }

    const upDateNum = (i: number, obj: Num, needUpdate?: boolean) => {
        if (i === 0) {
            updateNodeData({ maxNum: obj }, needUpdate)
        }
        if (i === 1) {
            updateNodeData({ minNum: obj }, needUpdate)
        }
        if (i === 2) {
            updateNodeData({ num: obj }, needUpdate)
        }
    }

    const [openObj, setOpenObj] = useState<{ index: number, type: number } | null>(null)



    return <>
        <div className={style.formView}>
            {!!nodeData && <>
                <div className={style.topTitle}>{text.videoBranch_editNumberSlider}</div>
                <Flex className={`${style.formItem}`}>
                    <div className={style.tl}>{text.location}</div>
                    <Space>
                        <Flex align='center' vertical>
                            <AppInputNumber precision={0} onBlur={updateForm} value={nodeData.x} onChange={(x) => updateNodeData({ x })} suffix='px' />
                            X
                        </Flex>
                        <Flex align='center' vertical>
                            <AppInputNumber precision={0} onBlur={updateForm} value={nodeData.y} onChange={(y) => updateNodeData({ y })} suffix='px' />
                            Y
                        </Flex>
                    </Space>
                </Flex >
                {/* 背景 */}
                <FormImg {...nodeData.bg} onChange={bg => {
                    updateNodeData({ bg }, true)
                }} title={text.bg} />
                {/* 所属层 */}
                <Flex className={`${style.formItem}`} align="center">
                    <div className={style.tl}>{text.popupText28}</div>
                    <Select style={{ flex: 1, width: 0 }} options={fromOptions} value={nodeData.inScroll} onChange={(inScroll) => updateNodeData({ inScroll }, true)} />
                </Flex >
                <div className={`${style.formItem}`}>
                    {/* 数值 */}
                    <div className={style.tl}>{text.numericalValue}</div>
                    {[nodeData.maxNum, nodeData.minNum, nodeData.num].map((item, i) => <Flex align="center" key={i} className={style.formItem}>
                        <div className={style.tl}>
                            {i === 0 && text.popupText174}
                            {i === 1 && text.popupText175}
                            {i === 2 && text.popupText176}
                        </div>
                        <Select style={{ width: 90 }} options={typeOptions} value={item.type} onChange={(type) => {
                            upDateNum(i, { type, obj: '', key: type === 3 ? 0 : '' }, true)
                        }} />
                        {item.type === 3 ? <AppInputNumber style={{ flex: 1 }} precision={2} value={item.key} onBlur={updateForm} onChange={(key) => {
                            upDateNum(i, { ...item, key })
                        }} /> : <Button title={getText(item)} style={{ flex: 1, width: 0 }} onClick={() => {
                            setOpenObj({ index: i, type: item.type })
                        }}><div className="ellipsis">{getText(item) || <span style={{ opacity: 0.5 }}>{text.not}</span>}</div></Button>}
                    </Flex>)}
                    {/* <Flex className={style.formItem}><div className={style.tl}>{'数值'}</div>123</Flex> */}
                    {/* <Flex className={style.formItem}>123</Flex> */}
                </div >
            </>
            }
        </div>
        {openObj?.type === 1 && <SelectVarModal partVarOptions={[]} selectVar={(params: { varTypeName: any; valueType: number, typeGroup: string, typeKey: string }) => {
            const objStr: any = initVarOrArr({
                noTypeKey: true,
                type: openObj.type,
                typeGroup: params.typeGroup,
                typeKey: params.typeKey,
                varTypeName: params.varTypeName
            })
            upDateNum(openObj.index, { key: params.typeKey, obj: objStr, type: openObj.type }, true)
            setOpenObj(null)
        }} open onOk={() => setOpenObj(null)} onCancel={() => setOpenObj(null)} />}
        {openObj?.type === 2 && <SelectArrModal selectArr={(params: { varTypeName: any; typeGroup: any; typeKey: any; }) => {
            const objStr: any = initVarOrArr({
                noTypeKey: true,
                type: openObj.type,
                typeGroup: params.typeGroup,
                typeKey: params.typeKey,
                varTypeName: params.varTypeName
            })
            upDateNum(openObj.index, { key: params.typeKey, obj: objStr, type: openObj.type }, true)
            setOpenObj(null)

        }} open onOk={() => setOpenObj(null)} onCancel={() => setOpenObj(null)} />}

    </>
}

export default memo(ViewFormPercentage)

function FormImg(props: {
    url?: string,
    /**图片名 */
    imgName?: string,
    width?: number | string,
    height?: number | string,
    /**图片更换回调 */
    // eslint-disable-next-line no-unused-vars
    onChange?: (data: ImgSelectProps) => void,
    /**图片表单标题 */
    title?: ReactNode
}) {
    const { title, url, imgName, height, width, onChange } = props;
    const text = useContext(LanguageContext);
    const [flag, setFlag] = useState(2)
    const [open, setOpen] = useState(false);//打开图片选择弹窗
    return <>
        <Flex className={style.formItem}>
            <Flex align='center' className={style.coverBtnFormItem}>
                <div className={style.tl} >{title}</div>
                {/*  eslint-disable-next-line @next/next/no-img-element */}
                {url && <div className={style.coverBtnImg} style={{ backgroundImage: `url(${url})` }}>
                    <CloseCircleOutlined className={style.delConditionIcon} onClick={() => {
                        onChange?.({
                            id: '',
                            name: '',
                            url: '',
                            size: 0,
                            time: 0,
                            width: 120,
                            height: 20
                        })
                    }} />
                </div>}
                <div className={style.coverBtnMsg}>
                    {url && <>
                        <div className={style.coverBtnName}>{imgName}</div>
                        <div className={style.coverBtnSize}>{width}*{height}</div>
                    </>}
                    <Button size='small' onClick={() => { setFlag(2); setOpen(true) }}>{text.modify}</Button>
                </div>
            </Flex>
        </Flex>
        {
            open && <UITemplateModal flag={flag} setFlag={setFlag} selectImg={(data) => {
                onChange?.({ ...data, id: '$' + data.id });
                setOpen(false)
            }} open onOk={() => setOpen(false)} onCancel={() => setOpen(false)} />
        }
        {/* {isModalSelectVarFlag && <SelectVarModal partVarOptions={[]} selectVar={selectVarItem} open onOk={handleSelectVarOk} onCancel={handleSelectVarCancel} />} */}
        {/* {isModalSelectArrFlag && <SelectArrModal selectArr={selectArrItem} open onOk={handleSelectArrOk} onCancel={handleSelectArrCancel} />} */}
    </>
}