//音乐控件

import { Button, Flex, Form, FormInstance, Input, Slider, Space, Switch } from "antd";
import { useContext, useEffect, useRef, useState } from "react";
import style from '../index.module.scss'
import { CaretRightOutlined, PauseOutlined } from "@ant-design/icons";
import UITemplateModal from "../../../top/UITemplateModal";
import { LanguageContext } from "@/app/context/languageContext";
import classNames from "classnames";
import AppInputNumber from "@/app/components/appInputNumber";
interface MusicControlProps {
    url: string;
    selectValue: number;
    itemValue: number;
    volume: number;
}

export function MusicUIView(props: MusicControlProps) {
    const [playing, setPlaying] = useState(false)
    const [time, setTime] = useState('')
    const [max, setMax] = useState(0);
    const [value, setValue] = useState(0);
    function format(str: string) {
        if (str.length < 2) return '0' + str
        return str
    }
    function formatTime(num: number | undefined) {
        num = num || 0
        const min = format(`${Math.floor(num / 60)}`)
        const sec = format(`${Math.floor(num % 60)}`)
        return `${min}:${sec}`
    }
    const audioRef = useRef<HTMLAudioElement | null>(null)
    useEffect(() => {
        const audio = new Audio(props.url);

        /**音频文件加载完成触发 */
        function loadedmetadata() {
            // 获取音频文件的总时长
            const duration = audio.duration;
            //格式化音乐时长
            setTime(formatTime(duration))
            //设置音乐最大值
            setMax(Math.floor(duration))
            audioRef.current = audio
            audio.volume = props.volume / 100;
        }
        /**播放进度变化触发 */
        function timeupdate() {
            // 获取当前播放时间
            const currentTime = audio.currentTime;

            // 设置进度条的值
            setValue(Math.floor(currentTime))
        }
        /**播放完毕触发 */
        function ended() {
            setPlaying(false)
            audio.currentTime = 0
        }

        audio.addEventListener('loadedmetadata', loadedmetadata);
        audio.addEventListener('timeupdate', timeupdate);
        audio.addEventListener('ended', ended);
        // 加载音频文件
        audio.load();
        return () => {
            audioRef.current = null
            audio.pause()
            setPlaying(false)
            audio.removeEventListener('loadedmetadata', loadedmetadata);
            // 监听音频的timeupdate事件，该事件会在播放位置发生变化时触发
            audio.removeEventListener('timeupdate', timeupdate);
            audio.removeEventListener('ended', ended);
        }
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [props.url])
    useEffect(() => {
        if (!audioRef.current) return
        audioRef.current.volume = props.volume / 100;
    }, [props.volume])
    function playOrPause() {
        if (!audioRef.current) return
        if (playing) {
            audioRef.current.pause()
            setPlaying(false)
        } else {
            audioRef.current.play()
            setPlaying(true)
        }
    }
    function UpdateCurrentTime(num: number) {
        if (!audioRef.current) return;
        audioRef.current.currentTime = num
    }
    return <Flex className={classNames(style.coverMusicBlock, { [style.coverMusicBlockActive]: props.selectValue === props.itemValue })} onMouseDown={(e) => {
        (e.target as HTMLElement).setAttribute('data-uiSelectId', `${props.itemValue}`)
    }} >
        <Flex align='center' className={style.coverMusicBox}>
            <Flex onClick={playOrPause} align='center' justify='center' className={style.coverMusicCircle}>
                {playing ? <PauseOutlined className={style.coverMusicControlIcon} /> : <CaretRightOutlined className={style.coverMusicControlIcon} />}
            </Flex>
            <Slider tooltip={{ formatter: formatTime }} style={{ width: 120 }} value={value} onChange={(val) => UpdateCurrentTime(val)} max={max} />
            <div className={style.coverMusicTime}>{time}</div>
        </Flex>
    </ Flex>
}

interface MusicFormItemProps {
    onUpdate?: Function,
    /**表单实例 */
    form: FormInstance,
    /**数据form字段名 */
    name: string,
    /**隐藏表单 */
    hidden?: boolean,
}
export function MusicFormItem(props: MusicFormItemProps) {
    const text = useContext(LanguageContext);
    const { form, name, hidden, onUpdate } = props
    const [flag, setFlag] = useState(5);
    const [openMusicSelect, setOpenMusicSelect] = useState(false)
    const value = Form.useWatch([name], form);

    return <> <Form.Item noStyle hidden={!!hidden}>
        <Flex className={`${style.formItem}`}>
            <div className={style.tl}>{text.music}</div>
            <Form.Item noStyle hidden name={[name, 'name']}><Input /></Form.Item>
            <Form.Item noStyle hidden name={[name, 'id']}><Input /></Form.Item>
            <Form.Item noStyle hidden name={[name, 'url']}><Input /></Form.Item>
            <div style={{ flex: 1, overflow: 'hidden', marginRight: 10 }}>{value?.name}</div>
            <Button size='small' onClick={() => setOpenMusicSelect(true)}>{text.replace + ' '}</Button>
        </Flex>
        <Flex align='center' className={`${style.formItem}`}>
            <div className={style.tl}>{text.volume}</div>
            <Space align='center'>
                <Form.Item noStyle name={[name, 'volume']}>
                    <Slider onChangeComplete={() => onUpdate?.()} style={{ width: 120 }} min={0} max={100} tooltip={{ formatter: val => `${val}%` }} />
                </Form.Item>
                <Form.Item noStyle name={[name, 'volume']}>
                    <AppInputNumber onBlur={() => onUpdate?.()} style={{ width: 100 }} min={0} max={100} suffix="%" />
                </Form.Item>
            </Space>
        </Flex>
        <Flex align='center' className={`${style.formItem}`}>
            <div className={style.tl}>{text.popupText152}</div>
            <Form.Item noStyle name={[name, 'loop']}>
                <Switch onChange={() => onUpdate?.()} />
            </Form.Item>
        </Flex>
        <Flex align='center' className={`${style.formItem}`}>
            <div className={style.tl}>{text.uiFormTitle6}</div>
            <Form.Item noStyle name={[name, 'disable']}>
                <Switch onChange={() => onUpdate?.()} />
            </Form.Item>
        </Flex>
    </Form.Item>
        {
            openMusicSelect && <UITemplateModal flag={flag} setFlag={setFlag} selectImg={(data) => {
                const { url, id } = data
                form.setFieldsValue({ [name]: { url, id, name: data.name } })
                onUpdate?.()
                setOpenMusicSelect(false)
            }} open onOk={() => setOpenMusicSelect(false)} onCancel={() => setOpenMusicSelect(false)} />
        }
    </>
}
