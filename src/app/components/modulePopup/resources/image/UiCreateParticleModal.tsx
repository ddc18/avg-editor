import { LanguageContext } from "@/app/context/languageContext";
import style from '@/app/components/modulePopup/page.module.scss';
import { createUuid, getResourcebyIds, particleEffectName } from "@/common";
import { createParticleDefaultData } from "@/common/defaultData";
import { CreateParticleData, ImgSelectProps, ModalProps, ParentLayerOptions } from "@/types/modalType"
import { Button, Flex, Form, Input, Modal, Select, Slider, message } from "antd";
import { useForm } from "antd/es/form/Form";
import { memo, useContext, useEffect, useMemo, useState } from "react"
import { CloseCircleFilled, ExclamationCircleFilled } from "@ant-design/icons";
import classNames from "classnames";
import UITemplateModal from "@/app/components/editorContent/top/UITemplateModal";
import { useModalContext } from "@/app/context/modalHooksContext";
import TimeInputNumer from "@/app/components/timeInputNumer";
import AppInputNumber from "@/app/components/appInputNumber";


interface UiCreateParticleModalProps extends ModalProps {
    parentLayerOptions: ParentLayerOptions
    data: CreateParticleData
}
/**添加粒子弹窗 */
function UiCreateParticleModal(props: UiCreateParticleModalProps) {

    const text = useContext(LanguageContext);
    const { modal } = useModalContext()
    const { open, onOk, data, onCancel, parentLayerOptions } = props
    const layerOptions = useMemo(() => parentLayerOptions.filter((item) => item?.data?.myType !== 'ScrollView'), [parentLayerOptions])
    const [form] = useForm<CreateParticleData>()
    const values = Form.useWatch([], form)
    const [isModalUITemplateFlag, setIsModalUITemplateFlag] = useState(false);
    const { setFieldsValue, validateFields } = form
    const [flag, setFlag] = useState(2)
    const [myImageRes, setMyImageRes] = useState<ImgSelectProps | null>(null);

    const getImg = async (id: string) => {
        if (id) {
            let imageRes = await getResourcebyIds([id])
            setMyImageRes(imageRes[id] || null)
        }
    }
    useEffect(() => {
        setFieldsValue({ ...data })
        getImg(data?.res_id?.replace?.('$', ''))
    }, [data, setFieldsValue])

    /**效果类型选项 */
    const effectTypeOptions = useMemo<{ label: string; value: string; customizeValue: string }[]>(() => {
        return [{ label: text.rain, value: '0', customizeValue: particleEffectName.rain }, { label: text.snow, value: '1', customizeValue: particleEffectName.snow }, { label: text.wind, value: '2', customizeValue: particleEffectName.wind }, { label: text.fire, value: '3', customizeValue: particleEffectName.fire },].map(item => ({ ...item, customizeValue: particleEffectName['main'] + '.' + item.customizeValue }))
    }, [text.fire, text.rain, text.snow, text.wind])

    /**效果类型值 */
    const effectTypeValue = useMemo(() => {
        let value = ''
        if (values?.type) { value = effectTypeOptions.find(item => values.type?.startsWith(item.customizeValue))?.value || '' }
        return value
    }, [values?.type, effectTypeOptions])

    /**样式全部列表 */
    const effectStyleList = useMemo(() => {
        let list: { label: string; value: string; from: string; data: Partial<CreateParticleData> }[] = []
        effectTypeOptions.forEach(item => {
            if (item.value === '0') { list = [...list, { label: text.rainSmallest, value: item.customizeValue + 'Smallest', from: item.value, data: { totalParticles: 200, emissionRate: 25, duration: -1000, life: { base: 6000, var: 100 }, shootAngle: { base: 270, var: 0 }, moveSpeed: { base: 150, var: 30 } } }, { label: text.rainLight, value: item.customizeValue + 'Light', from: item.value, data: { totalParticles: 800, emissionRate: 80, duration: -1000, life: { base: 4000, var: 0 }, shootAngle: { base: 270, var: 0 }, moveSpeed: { base: 150, var: 30 } } }, { label: text.rainHeavy, value: item.customizeValue + 'Heavy', from: item.value, data: { totalParticles: 3000, emissionRate: 200, duration: -1000, life: { base: 5000, var: 0 }, shootAngle: { base: 270, var: 0 }, moveSpeed: { base: 200, var: 30 } } },] }
            if (item.value === '1') { list = [...list, { label: text.snowLight, value: item.customizeValue + 'Light', from: item.value, data: { totalParticles: 40, emissionRate: 40, duration: -1000, life: { base: 3000, var: 2000 }, shootAngle: { base: 270, var: 0 }, moveSpeed: { base: 80, var: 20 } } }, { label: text.snowMedium, value: item.customizeValue + 'Medium', from: item.value, data: { totalParticles: 200, emissionRate: 160, duration: -1000, life: { base: 3000, var: 2000 }, shootAngle: { base: 270, var: 0 }, moveSpeed: { base: 120, var: 30 } } }, { label: text.snowHeavy, value: item.customizeValue + 'Heavy', from: item.value, data: { totalParticles: 600, emissionRate: 300, duration: -1000, life: { base: 3000, var: 2000 }, shootAngle: { base: 270, var: 0 }, moveSpeed: { base: 150, var: 30 } } },] }
            if (item.value === '2') { list = [...list, { label: text.windLight, value: item.customizeValue + 'Light', from: item.value, data: { totalParticles: 80, emissionRate: 500, duration: -1000, life: { base: 10000, var: 4000 }, shootAngle: { base: 180, var: 5 }, moveSpeed: { base: 80, var: 10 } } }, { label: text.windMedium, value: item.customizeValue + 'Medium', from: item.value, data: { totalParticles: 140, emissionRate: 600, duration: -1000, life: { base: 10000, var: 4000 }, shootAngle: { base: 180, var: 5 }, moveSpeed: { base: 160, var: 20 } } }, { label: text.windHeavy, value: item.customizeValue + 'Heavy', from: item.value, data: { totalParticles: 200, emissionRate: 800, duration: -1000, life: { base: 10000, var: 4000 }, shootAngle: { base: 180, var: 5 }, moveSpeed: { base: 300, var: 20 } } },] }
            if (item.value === '3') { list = [...list, { label: text.fireLight, value: item.customizeValue + 'Light', from: item.value, data: { totalParticles: 1000, emissionRate: 60, duration: -1000, life: { base: 1000, var: 300 }, shootAngle: { base: 90, var: 10 }, moveSpeed: { base: 60, var: 20 } } }, { label: text.fireMedium, value: item.customizeValue + 'Medium', from: item.value, data: { totalParticles: 3000, emissionRate: 88, duration: -1000, life: { base: 3000, var: 500 }, shootAngle: { base: 90, var: 10 }, moveSpeed: { base: 60, var: 20 } } }, { label: text.fireHeavy, value: item.customizeValue + 'Heavy', from: item.value, data: { totalParticles: 8000, emissionRate: 200, duration: -1000, life: { base: 3000, var: 500 }, shootAngle: { base: 90, var: 10 }, moveSpeed: { base: 180, var: 20 } } },] }
        })
        return list
    }, [text.fireHeavy, text.fireLight, text.fireMedium, text.rainHeavy, text.rainLight, text.rainSmallest, text.snowHeavy, text.snowLight, text.snowMedium, text.windHeavy, text.windLight, text.windMedium, effectTypeOptions])

    /**样式选项 */
    const effectStyleOptions = useMemo<{ label: string; value: string }[]>(() => {
        if (!effectTypeValue) return []
        const currentEffectType = effectTypeOptions.find(item => effectTypeValue === item.value)
        if (currentEffectType) {
            return [...effectStyleList.filter(item => item.from === currentEffectType.value).map(({ label, value }) => ({ label, value })), { label: text.popupText220, value: currentEffectType.customizeValue }]
        }
        return []
    }, [effectStyleList, effectTypeValue, effectTypeOptions, text.popupText220])

    /**表单占位 */
    const formHolder = useMemo(() => {
        return ['res_id', 'myType', 'key', 'name'].map((item, i) => <Form.Item key={i} name={item} hidden noStyle><div /></Form.Item>)
    }, [])

    /**显示位置表单 */
    const showPosForm = useMemo(() => {
        return !!values?.type?.startsWith(particleEffectName.main + '.' + particleEffectName.fire)
    }, [values?.type])

    const myOnok = () => {
        if (!values) return
        if (!values.name?.trim()) {
            return message.error(text.popupText326)
        }
        validateFields({ validateOnly: true }).then((formData) => {
            onOk(formData)
        })
    }
    return <> <Modal
        okText={text.confirm}
        cancelText={text.cancel}
        open={open}
        onOk={myOnok}
        title={text.addParticle}
        width={1048}
        centered
        onCancel={onCancel}
        maskClosable={false}
    >
        <div className={classNames(style.modalContent, style.uiCreateParticleModal)}>
            <Form form={form} initialValues={{ ...createParticleDefaultData, key: createUuid() }}>
                <p className={style.subTitle}><span>{text.popupText4}</span></p>
                <Flex align='center' gap={20}>
                    <Form.Item
                        label={text.popupText26}
                        required={true}
                        style={{ flex: 1, width: 0 }}
                    >
                        <Input maxLength={20} value={values?.name || ''} onChange={({ target: { value: name } }) => { setFieldsValue({ name: name.trim() }) }} />
                    </Form.Item>
                    <div style={{ flex: 1, width: 0 }} />
                </Flex>
                <Flex align='center' gap={20}>
                    {/* 效果类型 */}
                    <Form.Item
                        label={text.effectType}
                        style={{ flex: 1, width: 0 }}
                    >
                        <Select value={effectTypeValue} onChange={(value) => {
                            const data = effectStyleList.find(item => item.from === value)
                            data && setFieldsValue({ type: data.value, ...data.data, ...createParticleDefaultData.position })
                        }} options={effectTypeOptions} />
                    </Form.Item>
                    {/* 样式 */}
                    <Form.Item
                        label={text.style}
                        style={{ flex: 1, width: 0 }}
                        name='type'
                    >
                        <Select options={effectStyleOptions} onChange={(value) => {
                            const data = effectStyleList.find(item => item.value === value)
                            data && setFieldsValue({ ...data.data, ...createParticleDefaultData.position })
                        }} />
                    </Form.Item>
                </Flex>
                <Flex align='center' gap={20}>
                    {/* 层级 */}
                    <Form.Item
                        label={text.popupText27}
                        style={{ flex: 1, width: 0 }}
                        name='index'
                    >
                        <AppInputNumber min={0} changeOnWheel precision={0} />
                    </Form.Item>
                    {/* 所属层 */}
                    <Form.Item
                        label={text.popupText28}
                        style={{ flex: 1, width: 0 }}
                        name='in_node_name'
                    >
                        <Select options={layerOptions} />
                    </Form.Item>
                </Flex>
                {/* 样式设置 */}
                <p className={style.subTitle} style={{ zIndex: 2, position: 'relative' }}><span style={{ position: 'relative' }}>{text.popupText5}<div className={style.tipsBox}><ExclamationCircleFilled className={style.tipsIcon} /><div className={style.styleTips} dangerouslySetInnerHTML={{ __html: text.popupText327 }} /></div></span></p>
                <Form.Item label={text.particleImg} style={{ margin: 0, width: '50%' }} />
                <Flex align="flex-end" gap={20} style={{ marginBottom: 20 }}>
                    {/* 粒子图片 */}
                    <div style={{ flex: 1, width: 0 }}>
                        <Flex gap={12}>
                            <div className={style.particleImgBox}>
                                {/* eslint-disable-next-line @next/next/no-img-element */}
                                {myImageRes?.url && <img src={myImageRes.url} alt="" />}
                            </div>
                            <Flex vertical style={{ flex: 1, width: 0 }} align="flex-start" justify="center" >
                                {myImageRes && <>
                                    <div className={classNames('ellipsis', style.imgName)}>{myImageRes.name}</div>
                                    <div className={classNames('ellipsis', style.imgName)}>{myImageRes.width}*{myImageRes.height}</div>
                                </>}
                                <Button style={{ marginTop: 7 }} onClick={() => { setIsModalUITemplateFlag(true) }}>{text.modify + ' '}</Button>
                            </Flex>
                        </Flex>
                    </div>

                    <div style={{ flex: 1, width: 0 }} >
                        {/* 生命周期 */}
                        <Form.Item label={text.lifeCycle} >
                            <Flex align="center" style={{ width: '100%' }}>
                                <Form.Item name={['life', 'base']} noStyle><Slider step={100} tooltip={{ formatter: formatSliderTime }} min={-999900} max={999900} style={{ flex: 1, width: 0, marginRight: 11 }} /></Form.Item>
                                <TimeInputNumer style={{ width: 120 }} value={(values?.life?.base || 0) / 1000} min={-999.9} max={999.9} onChange={(base) => { setFieldsValue({ life: { base } }) }} />
                            </Flex>
                        </Form.Item>
                        {/* 生命周期 偏移*/}
                        <Form.Item label='±' >
                            <Flex align="center" style={{ width: '100%' }}>
                                <Form.Item name={['life', 'var']} noStyle><Slider step={100} tooltip={{ formatter: formatSliderTime }} min={0} max={999900} style={{ flex: 1, width: 0, marginRight: 11 }} /></Form.Item>
                                <TimeInputNumer style={{ width: 120 }} value={(values?.life?.var || 0) / 1000} min={0} max={999.9} onChange={(base) => { setFieldsValue({ life: { base } }) }} />
                            </Flex>
                        </Form.Item>
                        {/* 发射角度 */}
                        <Form.Item label={text.launchAngle} style={{ marginBottom: 0 }}>
                            <Flex align="center" style={{ width: '100%' }}>
                                <Form.Item name={['shootAngle', 'base']} noStyle><Slider tooltip={{ formatter: val => `${val}°` }} min={0} max={360} style={{ flex: 1, width: 0, marginRight: 11 }} /></Form.Item>
                                <Form.Item name={['shootAngle', 'base']} noStyle><AppInputNumber style={{ width: 120 }} min={0} max={360} changeOnWheel suffix='°' precision={0} /></Form.Item>
                            </Flex>
                        </Form.Item>
                    </div>
                </Flex>
                <Flex align="center" gap={20}>
                    {/* 粒子总数 */}
                    <Form.Item label={text.particleCount} style={{ flex: 1, width: 0 }}>
                        <Flex align="center" style={{ width: '100%' }}>
                            <Form.Item name='totalParticles' noStyle><Slider min={1} max={10000} style={{ flex: 1, width: 0, marginRight: 11 }} /></Form.Item>
                            <Form.Item name='totalParticles' noStyle><AppInputNumber style={{ width: 120 }} min={1} max={10000} changeOnWheel precision={0} /></Form.Item>
                        </Flex>
                    </Form.Item>
                    {/* 发射角度 偏移 */}
                    <Form.Item label='±' style={{ flex: 1, width: 0 }}>
                        <Flex align="center" style={{ width: '100%' }}>
                            <Form.Item name={['shootAngle', 'var']} noStyle><Slider tooltip={{ formatter: val => `${val}°` }} min={0} max={360} style={{ flex: 1, width: 0, marginRight: 11 }} /></Form.Item>
                            <Form.Item name={['shootAngle', 'var']} noStyle><AppInputNumber style={{ width: 120 }} min={0} max={360} changeOnWheel suffix='°' precision={0} /></Form.Item>
                        </Flex>
                    </Form.Item>

                </Flex>
                <Flex align="center" gap={20}>
                    {/* 喷发速度 */}
                    <Form.Item label={text.eruptionVelocity} style={{ flex: 1, width: 0 }}>
                        <Flex align="center" style={{ width: '100%' }}>
                            <Form.Item name='emissionRate' noStyle><Slider min={1} max={99999} style={{ flex: 1, width: 0, marginRight: 11 }} /></Form.Item>
                            <Form.Item name='emissionRate' noStyle><AppInputNumber style={{ width: 120 }} min={1} max={99999} changeOnWheel precision={0} /></Form.Item>
                        </Flex>
                    </Form.Item>
                    {/* 移动速度 */}
                    <Form.Item label={text.moveSpeed} style={{ flex: 1, width: 0 }}>
                        <Flex align="center" style={{ width: '100%' }}>
                            <Form.Item name={['moveSpeed', 'base']} noStyle><Slider tooltip={{ formatter: val => `${val}px/s` }} min={-9999} max={9999} style={{ flex: 1, width: 0, marginRight: 11 }} /></Form.Item>
                            <Form.Item name={['moveSpeed', 'base']} noStyle><AppInputNumber style={{ width: 120 }} min={-9999} max={9999} changeOnWheel suffix='px/s' precision={0} /></Form.Item>
                        </Flex>
                    </Form.Item>
                </Flex>
                <Flex align="center" gap={20}>
                    {/* 持续时间 */}
                    <Form.Item label={text.popupText143} style={{ flex: 1, width: 0 }}>
                        <Flex align="center" style={{ width: '100%' }}>
                            <Form.Item name='duration' noStyle><Slider step={100} tooltip={{ formatter: formatSliderTime }} min={-1000} max={999900} style={{ flex: 1, width: 0, marginRight: 11 }} /></Form.Item>
                            <TimeInputNumer style={{ width: 120 }} value={(values?.duration || 0) / 1000} min={-1} max={999.9} onChange={(duration) => { setFieldsValue({ duration }) }} />
                        </Flex>
                    </Form.Item>
                    {/* 移动速度 偏移 */}
                    <Form.Item label='±' style={{ flex: 1, width: 0 }}>
                        <Flex align="center" style={{ width: '100%' }}>
                            <Form.Item name={['moveSpeed', 'var']} noStyle><Slider tooltip={{ formatter: val => `${val}px/s` }} min={-9999} max={9999} style={{ flex: 1, width: 0, marginRight: 11 }} /></Form.Item>
                            <Form.Item name={['moveSpeed', 'var']} noStyle><AppInputNumber style={{ width: 120 }} min={-9999} max={9999} changeOnWheel suffix='px/s' precision={0} /></Form.Item>
                        </Flex>
                    </Form.Item>
                </Flex>
                <Form.Item noStyle hidden={!showPosForm}>
                    <Flex align="center" gap={20}>
                        {/* 位置X */}
                        <Form.Item label={text.location + 'X'} style={{ flex: 1, width: 0 }}>
                            <Flex align="center" style={{ width: '100%' }}>
                                <Form.Item name={['position', 'xBase']} noStyle><Slider tooltip={{ formatter: val => `${val}px` }} min={-999999} max={999999} style={{ flex: 1, width: 0, marginRight: 11 }} /></Form.Item>
                                <Form.Item name={['position', 'xBase']} noStyle><AppInputNumber style={{ width: 120 }} min={-999999} max={999999} changeOnWheel suffix='px' precision={0} /></Form.Item>
                            </Flex>
                        </Form.Item>
                        {/* 位置Y */}
                        <Form.Item label={text.location + 'Y'} style={{ flex: 1, width: 0 }}>
                            <Flex align="center" style={{ width: '100%' }}>
                                <Form.Item name={['position', 'yBase']} noStyle><Slider tooltip={{ formatter: val => `${val}px` }} min={-999999} max={999999} style={{ flex: 1, width: 0, marginRight: 11 }} /></Form.Item>
                                <Form.Item name={['position', 'yBase']} noStyle><AppInputNumber style={{ width: 120 }} min={-999999} max={999999} changeOnWheel suffix='px' precision={0} /></Form.Item>
                            </Flex>
                        </Form.Item>
                    </Flex>

                    <Flex align="center" gap={20}>
                        {/* 位置X 偏移*/}
                        <Form.Item label='±' style={{ flex: 1, width: 0 }}>
                            <Flex align="center" style={{ width: '100%' }}>
                                <Form.Item name={['position', 'xVar']} noStyle><Slider tooltip={{ formatter: val => `${val}px` }} min={-999999} max={999999} style={{ flex: 1, width: 0, marginRight: 11 }} /></Form.Item>
                                <Form.Item name={['position', 'xVar']} noStyle><AppInputNumber style={{ width: 120 }} min={-999999} max={999999} changeOnWheel suffix='px' precision={0} /></Form.Item>
                            </Flex>
                        </Form.Item>
                        {/* 位置Y 偏移*/}
                        <Form.Item label='±' style={{ flex: 1, width: 0 }}>
                            <Flex align="center" style={{ width: '100%' }}>
                                <Form.Item name={['position', 'yVar']} noStyle><Slider tooltip={{ formatter: val => `${val}px` }} min={-999999} max={999999} style={{ flex: 1, width: 0, marginRight: 11 }} /></Form.Item>
                                <Form.Item name={['position', 'yVar']} noStyle><AppInputNumber style={{ width: 120 }} min={-999999} max={999999} changeOnWheel suffix='px' precision={0} /></Form.Item>
                            </Flex>
                        </Form.Item>
                    </Flex>
                </Form.Item>
                {formHolder}
            </Form>
        </div>
    </Modal>
        {isModalUITemplateFlag && <UITemplateModal selectImg={(data) => {
            console.log(data)
            if (data.height > 64 || data.width > 64 || data.size > 1024 * 1024) {
                modal.error({
                    icon: null,
                    centered: true, okText: text.confirm, title: text.changeImg, content: <Flex vertical align="center">
                        <CloseCircleFilled style={{ color: '#E2294F', fontSize: 36 }} />
                        <div style={{ fontSize: 16, marginBottom: 8 }}>{text.uploadError}</div>
                        <div style={{ color: '#666' }}>{text.dimensions} <span style={{ color: '#E2294F', padding: '0 10px' }}>{text.lessorEqual} 64 * 64</span> {text.size} {'<'}1M</div>
                    </Flex>
                })
            } else {
                setMyImageRes(data)
                setFieldsValue({ res_id: '$' + data.id })
            }

            setIsModalUITemplateFlag(false)
        }} flag={flag} setFlag={setFlag} open={isModalUITemplateFlag} onOk={() => { setIsModalUITemplateFlag(false) }} onCancel={() => { setIsModalUITemplateFlag(false) }} />}
    </>
}
export default memo(UiCreateParticleModal)

const formatSliderTime = (num: number | undefined) => {
    if (typeof num !== 'number') { return '' }
    num = parseInt(`${num}`)
    if (!num || (num > -100 && num < 100)) { return '0s' }
    let str = `${num}`
    while (str.length < 4) {
        str = '0' + str
    }
    const arr = str.split('').reverse().slice(2)
    arr.splice(1, 0, '.')
    return arr.reverse().join('') + 's'
}