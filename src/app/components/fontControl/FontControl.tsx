'use client'

import style from './page.module.scss';
import { useState, useEffect } from 'react';
import { 
  Select,
  Button, 
  ColorPicker, 
  Radio, 
  Slider,
  Popover,
  Flex
} from 'antd';
import type {
  ColorPickerProps,
  RadioChangeEvent,
  InputNumberProps
} from 'antd';
import { 
  AlignLeftOutlined, 
  AlignCenterOutlined, 
  AlignRightOutlined,
  QuestionCircleFilled,
 } from '@ant-design/icons';
 import {
  FontControlProps,
  FontStyleMap,
 } from '../../../types/modalType';
import { useContext, useMemo } from 'react';
import { LanguageContext } from '../../context/languageContext';
import { LineHeightOptions } from '@/common/config';
// import { configDataUpdate } from "@/lib/features/config/configSlice";
import type { RootState } from "@/lib/store";
import { useAppSelector } from "@/lib/hooks";
import AppInputNumber from '../appInputNumber';

export default function FontControl(props: FontControlProps) {
  const text = useContext(LanguageContext);
  const { data, setData, viewFlag=false, noLineHeight = false, noSpeed = false, noTextAlign = false } = props;
  const fontFamilyList = useAppSelector((state:RootState) => state.home.fontFamilyList);
  const [ styleText, setStyleText ] = useState({});
  const [colorRgb, setColorRgb] = useState<ColorPickerProps['value']>('rgba(0, 0, 0, 1)');
  const [shadowRgb, setShadowRgb] = useState<ColorPickerProps['value']>('rgba(0, 0, 0, 1)');
  const [strokeRgb, setStrokeRgb] = useState<ColorPickerProps['value']>('rgba(0, 0, 0, 1)');
  const [formatRgb, setFormatRgb] = useState<ColorPickerProps['format']>('rgb');
  const LineHeightSelect = LineHeightOptions;
  const textAlignOptions = useMemo(() => [
    { label: <AlignLeftOutlined />, value: 'left' },
    { label: <AlignCenterOutlined />, value: 'center' },
    { label: <AlignRightOutlined />, value: 'right' }
  ], []);
  const fontOptions = useMemo(() => fontFamilyList.map(item => ({
    value: item.name.split('.')[0],
    label: item.name.split('.')[0]
  })), [fontFamilyList]);

  const handleFontFamilyChange = (value: string) => {
    setData({
      ...data,
      font: value
    })
  }
  const fontSizeChange: InputNumberProps['onChange'] = (value) => {
    setData({
      ...data,
      fontSize: value
    })
  }
  const fontWeightClick = () => {
    setData({
      ...data,
      bold: !data.bold
    })
  }
  const colorChange = (value: ColorPickerProps['value']) => {
    setColorRgb(value);

    let color = (typeof value === 'string' ? value : value?.toRgbString())
    
    setData({
      ...data,
      color: color
    })
  }
  const shadowColorChange = (value: ColorPickerProps['value']) => {
    setShadowRgb(value);

    let color = (typeof value === 'string' ? value : value?.toRgbString())
    
    setData({
      ...data,
      shadowColor: color
    })
  }
  const strokeColorChange = (value: ColorPickerProps['value']) => {
    setStrokeRgb(value);

    let color = (typeof value === 'string' ? value : value?.toRgbString())
    
    setData({
      ...data,
      strokeColor: color
    })
  }

  const fontStyleClick = () => {
    setData({
      ...data,
      italic: !data.italic
    })
  }
  const textAlignOnChange = ({ target: { value } }: RadioChangeEvent) => {
    setData({
      ...data,
      textAlignValue: value
    })
  }
  const speechSpeedOnChange: InputNumberProps['onChange'] = (value) => {
    setData({
      ...data,
      speed: value
    })
  }
  const speedChangeComplete = (value: number) => {
    setData({
      ...data,
      speed: value
    })
  }
  const handleLineHeightChange = (value: number) => {
    setData({
      ...data,
      lineHeight: value
    })
  }
  const shadowXChange: InputNumberProps['onChange'] = (value) => {
    setData({
      ...data,
      shadowPos: {
        ...data.shadowPos,
        x: value
      }
    })
  }
  const shadowYChange: InputNumberProps['onChange'] = (value) => {
    setData({
      ...data,
      shadowPos: {
        ...data.shadowPos,
        y: value
      }
    })
  }
  const strokeChange: InputNumberProps['onChange'] = (value) => {
    setData({
      ...data,
      strokeWidth: value
    })
  }
  const TextAlignEl = (
    !noTextAlign
    ? <Radio.Group options={textAlignOptions} onChange={textAlignOnChange} value={data.textAlignValue} optionType="button" /> 
    : ''
  )
  const SpeechSpeedEl = (
    !noSpeed
    ? (<Flex className={`${style.formTd} ${style.formTd3}`}>
      <p className={style.item}>{ text.speechSpeed }</p>
      <div className={style.item}>
        <Slider
          min={1}
          max={99}
          onChange={speedChangeComplete}
          value={data.speed}
        />
      </div>
      <AppInputNumber className={style.myInputSmall} onChange={speechSpeedOnChange} value={data.speed} min={1} max={99}></AppInputNumber>
    </Flex>)
    : ''
  )
  const LineHeightEl = (
    !noLineHeight
    ? (<Flex className={`${style.formTd} ${style.formTd4}`}>
      <span className={style.itemLabel}>{ text.lineHeight }</span>
      <Select
        className={style.lineHeightS}
        value={data.lineHeight}
        onChange={handleLineHeightChange}
        options={LineHeightSelect}
      />
      { text.multiple }
    </Flex>)
    : ''
  )

  useEffect(() => {
    const newStyle: FontStyleMap = {
      fontFamily: data.font,
      fontSize: data.fontSize + 'px',
      fontWeight: data.bold ? 'bold' : 'normal',
      fontStyle: data.italic ? 'italic' : 'normal',
      color: data.color,
      textAlign: data.textAlignValue,
      lineHeight: data.lineHeight,
      textShadow: (data.shadowPos.x || data.shadowPos.y) ? `${data.shadowColor} ${data.shadowPos.x}px ${data.shadowPos.y}px` : '',
      WebkitTextStroke: (data.strokeWidth) ? `${data.strokeWidth * 2}px ${data.strokeColor}` : '',
    }
    
    setStyleText(() => ({
      ...newStyle
    }))
  }, [data.bold, data.color, data.font, data.fontSize, data.italic, data.lineHeight, data.shadowColor, data.shadowPos.x, data.shadowPos.y, data.strokeColor, data.strokeWidth, data.textAlignValue])

  return (
    <Flex className={style.box}>
      <div className={style.left}>
        <div className={style.formTd}>
          <Select
            className={`${style.fontFamilyItem} ${style.item}`}
            value={data.font || text.popupText132}
            onChange={handleFontFamilyChange}
            options={fontOptions}
          />
          <AppInputNumber onChange={fontSizeChange} value={data.fontSize} min={1} className={style.inlineBlock} max={9999} suffix="px" />
        </div>
        <Flex className={`${style.formTd} ${style.formTd2}`}>
          <Button className={`${style.itemS} ${style.item}`} type={data.bold?'primary':'default'} onClick={fontWeightClick}>B</Button>
          <Button className={`${style.itemS} ${style.item}`} type={data.italic?'primary':'default'} onClick={fontStyleClick}>/</Button>
          <ColorPicker
            format={formatRgb}
            value={colorRgb}
            onFormatChange={setFormatRgb}
            onChange={colorChange}
          >
            <div className={`${style.colorPickerBox} ${style.item}`}>
              <div className={`${style.colorPicker} ${style.item}`} style={{ background: data.color }}></div>
            </div>
          </ColorPicker>
          {TextAlignEl}
        </Flex>
        {SpeechSpeedEl}
        {LineHeightEl}
        <div className={`${style.formTd} ${style.formTd5}`}>
          <Flex>
            <div>
              <span className={style.itemLabel}>{ text.shadow }</span>
              <Popover content={text.popupText13}>
                <QuestionCircleFilled className={style.myPopoverIcon} />
              </Popover>
              <AppInputNumber onChange={shadowXChange} value={data.shadowPos.x} className={`${style.inlineBlock} ${style.myInputSmall}`} max={9999} suffix="px" />
              <AppInputNumber onChange={shadowYChange} value={data.shadowPos.y} className={`${style.inlineBlock} ${style.myInputSmall}`} max={9999} suffix="px" />
            </div>
          </Flex>
          <div className={`${style.tips} ${style.tipsX}`}>X</div>
          <div className={`${style.tips} ${style.tipsY}`}>Y</div>
        </div>
        <div className={`${style.formTd}`} style={{ marginLeft: 56 }}>
          <ColorPicker
            format={formatRgb}
            value={shadowRgb}
            onChange={shadowColorChange}
            onFormatChange={setFormatRgb}
          >
            <div className={style.colorPickerBox}>
              <div className={style.colorPicker} style={{ background: data.shadowColor }}></div>
            </div>
          </ColorPicker>
        </div>
        <div className={`${style.formTd} ${style.formTd6}`}>
          <Flex>
            <div>
              <span className={style.itemLabel}>{ text.stroke }</span>
              <AppInputNumber changeOnWheel onChange={strokeChange} value={data.strokeWidth} className={`${style.inlineBlock} ${style.myInputSmall}`} min={0} max={20} suffix="px" />
            </div>
            <div>
              <ColorPicker
                format={formatRgb}
                value={strokeRgb}
                onChange={strokeColorChange}
                onFormatChange={setFormatRgb}
              >
                <div className={style.colorPickerBox}>
                  <div className={style.colorPicker} style={{ background: data.strokeColor }}></div>
                </div>
              </ColorPicker>
            </div>
          </Flex>
          
          
          <div className={`${style.tips}`}>{ text.width }</div>
        </div>
      </div>
      <div className={style.right}>
        <div className={style.viewBox}>
          <div className={style.view} style={{...styleText, WebkitTextStroke: 0}}>
            <p>{ text.textStyle }</p>
            { viewFlag ? '' : <p>{ text.textStyle }</p>}
          </div>
          {
            data.strokeWidth != 0 &&
            <div className={style.strokeView} style={styleText}>
              <p>{ text.textStyle }</p>
              { viewFlag ? '' : <p>{ text.textStyle }</p>}
            </div>
          }
        </div>
      </div>
    </Flex>
  )
}