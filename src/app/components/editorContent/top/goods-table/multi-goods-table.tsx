import { LanguageContext } from "@/app/context/languageContext";
import { CaretDownOutlined, CaretUpOutlined, DeleteOutlined, FormOutlined, InfoCircleFilled } from "@ant-design/icons";
import { Button, Checkbox, Col, Flex, Form, Input, InputNumber, Popconfirm, Row, Space, Table, TableProps, message } from "antd";
import { useContext, useEffect, useMemo, useRef, useState } from "react"
import style from './index.module.scss'
import { MultiGoodsEffectType, MultiGoodsType, SingleGoodsType } from "@/types/goodType";
import { createGoodsApi, editGoodsApi } from "@/app/api/goods";
import { goodsNameReg } from "@/common";

interface MultiGoodsTableProps {
    multiGoodslist: MultiGoodsType[],
    singleGoodsList: SingleGoodsType[],
    // eslint-disable-next-line no-unused-vars
    deleteGoods: (id?: string) => void;
    // eslint-disable-next-line no-unused-vars
    updateList: (id: string, data: Partial<MultiGoodsType>) => void;
    nameList: string[];
    loading?: boolean;
}
/**复合商品表格 */
export const MultiGoodsTable = (props: MultiGoodsTableProps) => {
    const { multiGoodslist, singleGoodsList, deleteGoods, updateList, nameList } = props;
    const text = useContext(LanguageContext);

    const [expandedRowKeys, setExpandedRowKeys] = useState<string[]>([])//展开的id行

    const tableRef = useRef(null)

    /**展开行 */
    function onCellShow(data: MultiGoodsType) {
        if (data.edit) return { colSpan: 5 };
        return {}
    }
    /**隐藏行 */
    function onCellHide(data: MultiGoodsType) {
        if (data.edit) return { colSpan: 0 }
        return {}
    }
    const disableEdit = useMemo(() => multiGoodslist.some(item => item.edit || !item.created), [multiGoodslist])

    /**表格配置 */
    const columns: TableProps<MultiGoodsType>['columns'] = [
        //序号
        {
            title: text.dataBtn9,
            render: (_, data, index) => index + 1,
            width: '10%',
        },
        //商品名称
        {
            title: text.goodsName,
            dataIndex: 'name',
            key: 'name',
            onCell: onCellShow,
            render: (_, data) => {
                if (!data.edit) return data.name;
                //编辑状态下显示编辑表单
                return <GoodsEditForm nameList={nameList} singleGoodsList={singleGoodsList} onOk={(nData) => updateList(data.id, nData)} data={data} onCancel={() => {
                    if (!data.created) {
                        return deleteGoods()
                    }
                    updateList(data.id, { edit: false })
                }} />
            },
            width: '20%',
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
            width: '18%',
        },
        //包含商品
        {
            title: text.includedGoods,
            onCell: onCellHide,
            render: (_, { id }) => (
                //点击展开详细
                <Button type="link" onClick={() => { setExpandedRowKeys(ids => ids.includes(id) ? ids.filter(item => item !== id) : [...ids, id]) }}>{text.dataBtn15}{expandedRowKeys.includes(id) ? <CaretUpOutlined /> : <CaretDownOutlined />}</Button>
            ),
            width: '12%',
        },
        {
            title: text.dataBtn14,
            onCell: onCellHide,
            width: '15%',
            render: (_, data) => (
                disableEdit ? null : <>
                    {/* 编辑按钮 */}
                    <Button type="link" onClick={() => { updateList(data.id, { edit: true }); setExpandedRowKeys(ids => ids.filter(item => item !== data.id)) }}><FormOutlined /></Button>
                    {/* 删除按钮 */}
                    <Popconfirm title={text.goodsFormText2} okText={text.confirm} cancelText={text.cancel} description="" onConfirm={() => deleteGoods(data.id)}>
                        <Button type="link"><DeleteOutlined /></Button>
                    </Popconfirm>
                </>
            ),
        }
    ];
    const expandableProps: TableProps<MultiGoodsType>['expandable'] = {
        // columnWidth: 48,
        expandedRowRender: (data) => <Flex justify="center" align="center"><SingleGoodsCountTable onlyView singleGoodsList={data.effect} /></Flex>,
        rowExpandable: () => true,
        expandIcon: () => '',
        expandedRowKeys
    }
    return <div style={{ minHeight: 594 }}><Table scroll={{ y: 539 }} loading={props.loading} rowKey={(data) => data.id} className={style.mutliGoodsTable} expandable={expandableProps} ref={tableRef} columns={columns} dataSource={multiGoodslist} pagination={false} /></div>

}


/**商品编辑/创建表单入参 */
interface GoodsFormProps {
    /**单个商品列表 */
    singleGoodsList: SingleGoodsType[];
    data: MultiGoodsType;
    onCancel?: () => void;
    // eslint-disable-next-line no-unused-vars
    onOk?: (data: Partial<MultiGoodsType>) => void;
    nameList: string[]
}
/**商品编辑/创建表单 */
function GoodsEditForm(props: GoodsFormProps) {
    const text = useContext(LanguageContext);
    const { onCancel, data } = props
    const [form] = Form.useForm<MultiGoodsType>();
    // const { setFieldsValue } = form;
    const values = Form.useWatch([], form);
    const [canSubmit, setCanSubmit] = useState(false)
    const [loading, setLoading] = useState(false)

    function validateOnly() {
        form.validateFields({ validateOnly: true }).then(() => {
            setCanSubmit(true)
        }).catch(() => setCanSubmit(false))
    }
    async function createOrUpdateGoods(values: MultiGoodsType) {
        if (loading) return
        setLoading(true)
        try {
            let { priceCoins, priceCoupons } = values
            typeof priceCoins !== 'number' && (priceCoins = parseInt(`${priceCoins}`) || 0)
            typeof priceCoupons !== 'number' && (priceCoupons = parseInt(`${priceCoupons}`) || 0)
            const nValues = { ...values, priceCoins, priceCoupons }
            if (props.data.created) {
                const { id } = props.data
                const { priceCoins, priceCoupons, effect } = nValues
                await editGoodsApi({ id, priceCoins, priceCoupons, effect: JSON.stringify(effect) })
                message.success(text.goodsFormText3)
                props.onOk?.({ ...nValues, edit: false })
            } else {
                const { data: id } = await createGoodsApi({
                    productType: 2,
                    ...nValues,
                    effect: JSON.stringify(nValues.effect)
                })
                message.success(text.goodsFormText4)
                props.onOk?.({ ...nValues, id, edit: false, created: true })
            }
        } catch (e) {
            console.error(e)
        }
        setLoading(false)
    }
    /**确定 */
    function submit() {
        !loading && form.validateFields().then((values) => {
            createOrUpdateGoods(values)
        }).catch(() => setCanSubmit(false))
    }
    useEffect(() => {
        if (!values) return
        validateOnly()
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [values])

    const nameMaxLength = 50
    return (
        <Form
            labelCol={{ span: 4 }}
            wrapperCol={{ span: 18 }}
            form={form}
            initialValues={data}
        >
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
                }
            }]} >
                <Input onChange={(e) => { form.setFieldsValue({ name: e.target.value.trim() }); form.validateFields() }} autoFocus={!data.created} disabled={data.created} showCount maxLength={nameMaxLength} />
            </Form.Item>
            {/* M币价格 */}
            <Form.Item name="priceCoins" label={text.priceOfMcoins} rules={[{ required: true, message: text.versionMsg1 }]}>
                <Space align="center">
                    <Form.Item noStyle name="priceCoins">
                        <InputNumber changeOnWheel autoFocus={data.created} style={{ width: 200 }} min={0} max={10000} precision={0} />
                    </Form.Item>
                    <div className="desc" style={{ marginTop: 0 }}><i className="infoIcon"><InfoCircleFilled /></i><span className={style.descText}>{text.goodsDesc4}</span></div>
                </Space>
            </Form.Item>
            {/* M券价格 */}
            <Form.Item name="priceCoupons" label={text.priceOfMcoupons} rules={[{ required: true, message: text.versionMsg1 }]}>
                <Space align="center">
                    <Form.Item noStyle name="priceCoupons">
                        <InputNumber changeOnWheel autoFocus={data.created} style={{ width: 200 }} min={0} max={10000} precision={0} />
                    </Form.Item>
                    <div className="desc" style={{ marginTop: 0 }}><i className="infoIcon"><InfoCircleFilled /></i><span className={style.descText}>{text.goodsDesc4}</span></div>
                </Space>
            </Form.Item>
            <Row><Col offset={4}><div className="desc" style={{ marginTop: 0, padding: '0 0 10px 0' }}>*{text.popupText262}</div></Col></Row>
            <Form.Item name="effect" label={text.includedGoods} rules={[{ required: true, message: text.goodsFormText9 }]}  >
                <SingleGoodsCountTable onChange={(list) => form.setFieldsValue({ effect: list })} singleGoodsList={props.singleGoodsList as any as MultiGoodsEffectType[]} />
            </Form.Item>
            <Row>
                <Col offset={4}>
                    <Space>
                        <Button loading={loading} onClick={submit} disabled={!canSubmit} type="primary" htmlType="submit">
                            {props.data.created ? text.goodsFormTBtn1 : text.goodsFormTBtn2}
                        </Button>
                        <Button disabled={loading} htmlType="button" onClick={onCancel}>
                            {text.cancel}
                        </Button>
                    </Space>
                </Col>
            </Row>
        </Form >
    );
}



/**单个商品编辑表格传参类型 */
interface SingleGoodsTableProps {
    // eslint-disable-next-line no-unused-vars
    onChange?: (value: MultiGoodsEffectType[]) => void;
    singleGoodsList: MultiGoodsEffectType[];
    value?: MultiGoodsEffectType[];
    onlyView?: boolean;
}

/**单个商品设置数量表格 */
function SingleGoodsCountTable(props: SingleGoodsTableProps) {
    const text = useContext(LanguageContext);
    const { singleGoodsList, value, onlyView } = props
    const dataList = value || []

    /**点击商品复选框回调 */
    function selectItem(data: MultiGoodsEffectType, checked: boolean) {

        const nValue = dataList.filter((item) => item.id !== data.id)
        if (checked) {
            const { name, id } = data
            nValue.push({ name, id, count: 1 })
        }
        props.onChange?.(nValue)
    }

    /**数量变更回调 */
    function countChange(data: MultiGoodsEffectType, val: number) {
        props.onChange?.(dataList.map(item => ({ ...item, count: item.id === data.id ? val : item.count })))
    }

    /**表格配置 */
    const columns: TableProps<MultiGoodsEffectType & { buyNum?: number }>['columns'] = [
        {
            title: text.dataBtn9,
            render: (_, data, index) => index + 1,
        },
        {
            title: text.goodsName,
            dataIndex: 'name',
        },
        {
            title: text.goods + 'ID',
            dataIndex: 'id',
        }, {
            title: text.count,
            hidden: !onlyView,
            dataIndex: 'count',
        },
        {
            hidden: !!onlyView,
            title: text.dataBtn14,
            render: (_, data) => {
                /**在符合商品中已经存有的数据 */
                const effectData = value?.find((item) => item.id === data.id)
                return <Space align="center">
                    {/* 有存相应数据 显示选中标识/数量编辑 */}
                    <Checkbox checked={!!effectData} className="ellipsis" onChange={(e) => {
                        selectItem(data, e.target.checked)
                    }}>{text.join}</Checkbox>
                    {!!effectData && <Form.Item style={{ marginBottom: 0 }} label={text.count}>
                        <InputNumber disabled={!(data.buyNum === 0)} autoFocus changeOnWheel value={effectData?.count || 1} min={1} onChange={(val) => { typeof val === 'number' && countChange(data, val) }} />
                    </Form.Item>}
                </Space>
            },
        }
    ];
    return <Table rowKey={(data) => data.id} rowClassName={style.goodsValueTableRow} pagination={false} columns={columns} dataSource={singleGoodsList}></Table>
}