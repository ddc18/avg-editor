'use client'
import { LanguageContext } from "@/app/context/languageContext";
import { CaretDownOutlined, CaretUpOutlined, DeleteOutlined, FormOutlined, InfoCircleFilled, PlusCircleOutlined } from "@ant-design/icons";
import { TableProps, Table, Form, Space, Button, Radio, Input, Modal, Select, message, Popconfirm, Flex, Row, Col } from "antd";
import { useContext, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import style from './index.module.scss'
import SelectVarModal from "@/app/components/modulePopup/commonModal/SelectVarModal";
import { TableRef } from "antd/es/table";
import { SingleGoodsType, VarOperationData } from "@/types/goodType";
import { createGoodsApi, editGoodsApi } from "@/app/api/goods";
import { goodsNameReg } from "@/common";
import AppInputNumber from "@/app/components/appInputNumber";

interface SingleGoodsTableProps {
    list: SingleGoodsType[],
    // eslint-disable-next-line no-unused-vars
    deleteGoods: (id?: string) => void;
    // eslint-disable-next-line no-unused-vars
    updateList: (id: string, data: Partial<SingleGoodsType>) => void;
    nameList: string[];
    loading?: boolean;
}
/**单个商品表格 */
export const SingleGoodsTable = (props: SingleGoodsTableProps) => {
    const { list, deleteGoods, updateList, nameList } = props;
    const text = useContext(LanguageContext);
    const [expandedRowKeys, setExpandedRowKeys] = useState<string[]>([])//展开的id行
    const tableRef = useRef<TableRef>(null)
    const hasNew = useMemo(() => list.find(item => !item.created)?.id, [list])
    useEffect(() => {
        hasNew && tableRef.current?.scrollTo({ key: hasNew })
    }, [hasNew])
    function onCellShow(data: SingleGoodsType) {
        if (data.edit) return { colSpan: 7 };
        return {}
    }
    function onCellHide(data: SingleGoodsType) {
        if (data.edit) return { colSpan: 0 }
        return {}
    }
    const disableEdit = useMemo(() => list.some(item => item.edit || !item.created), [list])
    /**表格配置 */
    const columns: TableProps<SingleGoodsType>['columns'] = [
        // 序号
        {
            title: text.dataBtn9,
            render: (_, _data, index) => index + 1,
            width: '8%',

        },
        // 商品名称
        {
            title: text.goodsName,
            onCell: onCellShow,
            render: (_, data) => {
                if (!data.edit) return data.name;
                // 编辑表单/创建表单
                return <GoodsEditForm nameList={nameList} onOk={(nData) => updateList(data.id, nData)} data={data} onCancel={() => {
                    if (!data.created) {
                        return deleteGoods()
                    }
                    updateList(data.id, { edit: false })
                }} />
            },
            width: '10%',
        },
        {
            title: text.goods + 'ID',
            dataIndex: 'id',
            onCell: onCellHide,
            width: '25%',

        },
        // 价格
        {
            title: text.price,
            onCell: onCellHide,
            render: (_, data) => <>
                {!!data.priceCoins && <div className="ellipsis">{text.priceOfMcoins}:{data.priceCoins}</div>}
                {!!data.priceCoupons && <div className="ellipsis">{text.priceOfMcoupons}:{data.priceCoupons}</div>}
                {!data.priceCoins && !data.priceCoupons && '0'}
            </>,
            width: '15%',

        },
        // 商品类型
        {
            title: text.type,
            // width: 130,
            dataIndex: 'type',
            onCell: onCellHide,
            render: (_, { type }) => (
                <>
                    {type === 1 && text.goodsType1}
                    {type === 2 && text.goodsType2}
                    {type === 3 && text.goodsType3}
                </>
            ),
            width: '10%',

        },
        // 购买属性
        {
            title: text.buyType,
            dataIndex: 'buyNum',
            onCell: onCellHide,
            render: (_, { buyNum }) => (
                <>
                    {buyNum === 1 ? text.buyType1 : text.buyType2}
                </>
            ),
            width: '10%',

        },
        {
            title: text.numberAction,
            onCell: onCellHide,
            render: (_, { type, id }) => (
                <>
                    {/* 查看数值操作按钮 */}
                    {(type === 3 || type === 2) && <Button type="link" onClick={() => { setExpandedRowKeys(arr => arr.includes(id) ? arr.filter(item => item !== id) : [...arr, id]) }}>{text.dataBtn15}{expandedRowKeys.includes(id) ? <CaretUpOutlined /> : <CaretDownOutlined />}</Button>}
                </>
            ),
            width: '10%',

        },
        {
            title: text.dataBtn14,
            onCell: onCellHide,
            width: '13%',

            render: (_, data) => (
                disableEdit ? null : <>
                    {/* 编辑按钮 */}
                    <Button type="link" onClick={() => { updateList(data.id, { edit: true }); setExpandedRowKeys(ids => ids.filter(id => id !== data.id)) }} ><FormOutlined /></Button>
                    {/* 删除按钮 */}
                    <Popconfirm title={text.goodsFormText2} okText={text.confirm} cancelText={text.cancel} description="" onConfirm={() => deleteGoods(data.id)}>
                        <Button type="link"><DeleteOutlined /></Button>
                    </Popconfirm>
                </>
            ),
        }
    ];
    const expandableProps: TableProps<SingleGoodsType>['expandable'] = {
        expandedRowRender: ({ effect }) => <Flex align="center" justify="center">
            <VarOperationTable onlyView data={effect} />
        </Flex>,
        rowExpandable: () => true,
        expandIcon: () => '',
        expandedRowKeys
    }
    return <div style={{ minHeight: 594 }}><Table scroll={{ y: 539 }} loading={props.loading} rowKey={(data) => data.id} expandable={expandableProps} ref={tableRef} className={style.singleGoodsTable} columns={columns} dataSource={list} pagination={false} /></div>
}


/**商品编辑/创建表单入参 */
interface GoodsFormProps {
    data: SingleGoodsType;
    onCancel?: () => void;
    // eslint-disable-next-line no-unused-vars
    onOk?: (data: Partial<SingleGoodsType>) => void;
    nameList: string[]
}

/**商品编辑/创建表单 */
function GoodsEditForm(props: GoodsFormProps) {
    const text = useContext(LanguageContext);
    const { onCancel, data } = props
    const [form] = Form.useForm<SingleGoodsType>();
    const { setFieldsValue, validateFields } = form
    const values = Form.useWatch([], form);
    const [loading, setLoading] = useState(false)
    const [canSubmit, setCanSubmit] = useState(false)//是否可以提交

    function validateOnly() {
        validateFields({ validateOnly: true }).then(() => {
            setCanSubmit(true)
        }).catch(() => setCanSubmit(false))
    }
    useEffect(() => {
        if (!values) return
        validateOnly()
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [values])

    async function createOrUpdateGoods() {
        if (loading) return
        setLoading(true)
        try {
            const values = await validateFields()
            console.log('单个商品提交', values)
            //编辑商品
            if (props.data.created) {
                const { id } = props.data
                let { priceCoins, priceCoupons, buyNum, effect } = values
                typeof buyNum !== 'number' && (buyNum = parseInt(`${buyNum}`))
                typeof priceCoins !== 'number' && (priceCoins = parseInt(`${priceCoins}`) || 0)
                typeof priceCoupons !== 'number' && (priceCoupons = parseInt(`${priceCoupons}`) || 0)
                await editGoodsApi({ id, priceCoins, priceCoupons, buyNum, effect: JSON.stringify(effect) })
                message.success(text.goodsFormText3)
                props.onOk?.({ ...values, edit: false })
            }
            //创建商品
            else {
                let { priceCoins, priceCoupons, buyNum, type } = values
                typeof type !== 'number' && (type = parseInt(`${type}`))
                typeof buyNum !== 'number' && (buyNum = parseInt(`${buyNum}`))
                typeof priceCoins !== 'number' && (priceCoins = parseInt(`${priceCoins}`) || 0)
                typeof priceCoupons !== 'number' && (priceCoupons = parseInt(`${priceCoupons}`) || 0)
                const nValues = { ...values, priceCoins, priceCoupons, buyNum, type }
                const { data: id } = await createGoodsApi({
                    productType: 1,
                    ...nValues,
                    effect: JSON.stringify(nValues.effect)
                })
                message.success(text.goodsFormText4)
                props.onOk?.({ ...nValues, id, edit: false, created: true })
            }
        } catch (e) {
            console.log(e)
        }
        setLoading(false)
    }
    /**确定 */
    // function submit() {
    //     !loading && form.validateFields().then((values) => {
    //         createOrUpdateGoods()
    //     })
    // }
    useLayoutEffect(() => {
        if (values && typeof values.type !== 'number') {
            let type = parseInt(`${values.type}`)
            if (type !== 1 && type !== 2 && type !== 3) { type === 1 }
            setFieldsValue({ type: parseInt(`${type}`) })
        }
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [!!values, values?.type, setFieldsValue])

    //变量类型 
    let varType = '';
    if (values?.type === 2) {
        varType = '1'
    }
    if (values?.type === 3) {
        varType = '2'
    }
    const nameMaxLength = 50
    return (
        <Form
            labelCol={{ span: 4 }}
            wrapperCol={{ span: 18 }}
            form={form}
            initialValues={data}
        >
            {/* 名称 */}
            <Form.Item name="name" label={text.name} rules={[{
                required: true, validator(_, value) {
                    //已经创建,直接通过
                    if (props.data.created) return Promise.resolve()
                    //不能为空
                    if (!value) return Promise.reject(text.goodsFormText5)
                    //长度超出
                    if (value.length > nameMaxLength) return Promise.reject(text.popupText63)
                    //不能重复
                    const hasSame = props.nameList.some(name => name === value)
                    if (hasSame) return Promise.reject(text.goodsFormText6)
                    //商品名有非法字符
                    if (!goodsNameReg.test(value)) return Promise.reject(text.goodsFormText10)
                    //通过
                    return Promise.resolve()
                },
            }]} >
                <Input onChange={(e) => { form.setFieldsValue({ name: e.target.value.trim() }); form.validateFields() }} autoFocus={!data.created} disabled={data.created} showCount maxLength={nameMaxLength} />
            </Form.Item>
            {/* M币价格 */}
            <Form.Item name="priceCoins" label={text.priceOfMcoins} rules={[{ required: true, message: text.versionMsg1 }]}>
                <Space align="center">
                    <Form.Item noStyle name="priceCoins">
                        <AppInputNumber autoFocus={data.created} style={{ width: 200 }} min={0} max={10000} />
                    </Form.Item>
                    <div className="desc" style={{ marginTop: 0 }}><i className="infoIcon"><InfoCircleFilled /></i><span className={style.descText}>{text.goodsDesc4}</span></div>
                </Space>
            </Form.Item>
            {/* M券价格 */}
            <Form.Item name="priceCoupons" label={text.priceOfMcoupons} rules={[{ required: true, message: text.versionMsg1 }]}>
                <Space align="center">
                    <Form.Item noStyle name="priceCoupons">
                        <AppInputNumber autoFocus={data.created} style={{ width: 200 }} min={0} max={10000} />
                    </Form.Item>
                    <div className="desc" style={{ marginTop: 0 }}><i className="infoIcon"><InfoCircleFilled /></i><span className={style.descText}>{text.goodsDesc4}</span></div>
                </Space>
            </Form.Item>
            <Row><Col offset={4}><div className="desc" style={{ marginTop: 0, padding: '0 0 10px 0' }}>*{text.popupText262}</div></Col></Row>
            {/* 类型 */}
            <Form.Item label={text.type} required>
                <Space align="center">
                    <Form.Item name="type" noStyle>
                        <Radio.Group disabled={data.created} optionType="button" onChange={() => { form.setFieldsValue({ effect: [] }) }}>
                            <Radio.Button value={1}>{text.goodsType1}</Radio.Button>
                            <Radio.Button value={2}>{text.goodsType2}</Radio.Button>
                            <Radio.Button value={3}>{text.goodsType3}</Radio.Button>
                        </Radio.Group>
                    </Form.Item>
                    <Form.Item noStyle><div className="desc" style={{ marginTop: 0 }}><i className="infoIcon"><InfoCircleFilled /></i><span className={style.descText}>{text.goodsDesc5}</span></div></Form.Item>
                </Space>
            </Form.Item>
            {/* 购买属性 */}
            <Form.Item hidden={values?.type === 1} name="buyNum" label={text.buyType} rules={[{ required: true }]}  >
                <Radio.Group  >
                    <Radio.Button value={1}>{text.buyType1}</Radio.Button>
                    <Radio.Button value={0}>{text.buyType2}</Radio.Button>
                </Radio.Group>
            </Form.Item>
            {/* 数值操作 */}
            <Form.Item hidden={values?.type === 1} name="effect" label={text.numberAction} rules={[{
                required: true, validator(_, value) {
                    if (parseInt(`${values?.type}`) !== 1 && !value?.length) {
                        return Promise.reject(new Error(text.goodsFormText7))
                    }
                    return Promise.resolve();
                }
            }]}>
                {/* 数值操作编辑表格 */}
                <VarOperationTable data={values?.effect || []} varType={varType} />
            </Form.Item>
            <Row>
                <Col offset={4}>
                    <Space>
                        {/* 确定按钮 */}
                        <Button loading={loading} onClick={createOrUpdateGoods} disabled={!canSubmit} type="primary" htmlType="submit">
                            {props.data.created ? text.goodsFormTBtn1 : text.goodsFormTBtn2}
                        </Button>
                        {/* 取消按钮 */}
                        <Button disabled={loading} htmlType="button" onClick={onCancel}>{text.cancel}</Button>
                    </Space>
                </Col>
            </Row>
        </Form>
    );
}


interface VarOperationTableProps {
    data: VarOperationData[];
    varType?: string;//增加变量的类型
    // eslint-disable-next-line no-unused-vars
    onChange?: (list: VarOperationData[]) => void //数值操作变化回调
    onlyView?: boolean //是否只读
}

/**商品数值操作表格 */
function VarOperationTable(props: VarOperationTableProps) {
    const { data: varOperationList, onlyView, onChange, varType } = props
    const text = useContext(LanguageContext);
    const onCellShow = (data: VarOperationData) => data.addBtn ? { colSpan: 4 } : {}
    const onCellHide = (data: VarOperationData) => data.addBtn ? { colSpan: 0 } : {}
    const columns: TableProps<VarOperationData & { key: string }>['columns'] = [
        // 序号 或 增加按钮
        {
            title: text.dataBtn9,
            onCell: onCellShow,
            render: (_, { addBtn }, index) => addBtn ? <Button type="link" onClick={() => open()}><PlusCircleOutlined /></Button> : index + 1,
        },
        //变量名
        {
            title: text.dataBtn10,
            dataIndex: 'varName',
            onCell: onCellHide
        },
        //数值操作
        {
            title: text.numberAction,
            dataIndex: 'value',
            render: (_, { value, operation }) => <> {operation === "ADD" && '+'}{operation === 'REDUCE' && '-'}{operation === 'EQUALS' && '='}{value}</>,
            onCell: onCellHide
        },
        //操作
        {
            title: text.dataBtn14,
            hidden: !!onlyView,
            render: (_, data, index) => {
                // 删除按钮
                return <Button type="link" onClick={() => {
                    onChange?.(varOperationList.filter((_, i) => i !== index))
                }}><DeleteOutlined /></Button>
            },
            onCell: onCellHide
        }
    ];
    const showList = useMemo<(VarOperationData & { key: string })[]>(() => {
        if (onlyView) return varOperationList.map((item, i) => ({ ...item, key: `${i}` }))
        return [...varOperationList, { addBtn: true, varName: '', operation: 'ADD', value: 0 }].map((item, i) => ({ ...item, key: `${i}` })) as (VarOperationData & { key: string })[]
    }, [onlyView, varOperationList])
    const { open, FormModal } = useValueActionFormModal({
        addVarOperation: (data) => {
            onChange?.([...varOperationList, { ...data }])
        }, varType: varType || ''
    })
    return <>
        <Table rowKey={(data) => data.key} rowClassName={style.goodsValueTableRow} dataSource={showList} pagination={false} columns={columns} />
        {FormModal}
    </>
}





/**数值操作表单弹窗hooks */
const useValueActionFormModal = (props: Pick<VarOperationFormModalProps, 'varType' | 'addVarOperation'>) => {
    const [open, setOpen] = useState(false);
    return {
        FormModal: <VarOperationFormModal {...props} onCancel={() => setOpen(false)} open={open} />, open: () => setOpen(true)
    }
}



interface VarOperationFormModalProps {
    /**变量类型 永久数值/普通数值 */
    varType: string;
    /**增加数值操作 */
    // eslint-disable-next-line no-unused-vars
    addVarOperation: (data: any) => void;
    /**弹窗显示 */
    open: boolean;
    /**关闭弹窗回调 */
    onCancel: Function;
}
/**数值操作弹窗表单 */
const VarOperationFormModal = (props: VarOperationFormModalProps) => {
    const text = useContext(LanguageContext);
    const [form] = Form.useForm();
    const initVal = { varName: '', operation: "ADD", value: 10 }
    const { validateFields, setFieldsValue } = form
    const values = Form.useWatch([], form);
    const [canSubmit, setCanSubmit] = useState(false)//是否可提交

    //校验通过按钮可用
    useEffect(() => {
        if (!values) return
        validateFields({ validateOnly: true }).then(() => {
            setCanSubmit(true)
        }).catch(() => setCanSubmit(false))
    }, [values, validateFields])

    const [varData, setVarData] = useState<any>(null)
    const [isModalSelectVarFlag, setIsModalSelectVarFlag] = useState(false)//变量选择弹窗开关
    /**关闭变量选择弹窗 */
    function closeSelectVar() {
        setIsModalSelectVarFlag(false)
    }
    
    useLayoutEffect(() => { 
        setFieldsValue({...initVal})
    // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [props.open, props.varType])

    //获取到变量数据更新表单
    useEffect(() => {
        if (varData) {
            form.setFieldsValue({ varName: varData.typeKey, varGroup: varData.typeGroup })
        }
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [varData])

    /**提交表单 */
    function onSubmit() {
        form.validateFields().then((data) => {
            props.addVarOperation(data)
            props.onCancel()
        }).catch(() => setCanSubmit(false))
    }
    return <>
        <Modal destroyOnClose title={text.numberAction} open={props.open} maskClosable={false} centered onCancel={() => props.onCancel()} footer={[
            // 确认按钮
            <Button key="submit" onClick={onSubmit} disabled={!canSubmit} type="primary">{text.confirm}</Button>,
            //取消按钮
            <Button key="cancel" htmlType="button" onClick={() => props.onCancel()}>{text.cancel}</Button>
        ]}>
            <Form form={form} initialValues={initVal}>
                <Form.Item name="varName" label={text.dataBtn1} rules={[{
                    required: true, validator(_, value) {
                        // 未选择变量
                        if (!value) return Promise.reject(new Error(text.goodsFormText8))
                        return Promise.resolve();
                    }
                }]}>
                    <Space align="center">
                        <Form.Item noStyle hidden name="varGroup"><div /></Form.Item>
                        {/* 变量 点选按钮 */}
                        <Form.Item noStyle name="varName" >
                            <Input readOnly style={{ cursor: "pointer" }} onClick={() => setIsModalSelectVarFlag(true)} />
                        </Form.Item>
                        {/* 加减操作选择 */}
                        <Form.Item noStyle name="operation">
                            <Select options={[{ value: 'ADD', label: '+' }, { value: 'REDUCE', label: '-' }, { value: 'EQUALS', label: '=' }]} />
                        </Form.Item>
                    </Space>
                </Form.Item>
                {/* 操作数值 */}
                <Form.Item name="value" label={text.fixedValue}>
                    <AppInputNumber
                        precision={2}
                        step={0.01}
                        min={0}
                        style={{ width: 200 }} />
                </Form.Item>
            </Form >
        </Modal >
        {isModalSelectVarFlag && <SelectVarModal valueType={1} designateVarType={props.varType} partVarOptions={[]} selectVar={(data: any) => {
            setVarData(data)
            closeSelectVar()
        }} open onOk={closeSelectVar} onCancel={closeSelectVar} />}
    </>
}