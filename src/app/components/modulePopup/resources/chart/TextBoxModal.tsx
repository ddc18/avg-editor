'use client'

import style from '../../page.module.scss';
import { Modal, Flex, Form, Input, Select, Switch, Button } from 'antd';
import type { InputNumberProps } from 'antd';
import React, { useContext, useState, useEffect, useMemo } from 'react';
import _, { merge } from 'lodash';
import { LanguageContext } from '@/app/context/languageContext';
import type { TextBoxData, TextBoxProps, CssStyleData, CustomStyleMap, ScrollViewData, EventItem, AddLayerData } from '@/types/modalType';
import DraggableOrResize from '@/app/components/draggableOrResize/DraggableOrResize';
import { textBoxDefaultData } from '@/common/defaultData';
import {
  Editor,
  EditorState,
  convertToRaw,
} from 'draft-js';
import { isNotEmptyObject, formatCssStyle, stylesFormatTag, createUuid, replaceAllPlaceholders, getVerticalTextAlignCss, getRichTextLabelStringText } from '@/common/index';
import RichText from '../../commonComponent/RichText';
import { useAppSelector } from "@/lib/hooks";
import type { RootState } from "@/lib/store";
import PreviewComponent from '../../commonComponent/PreviewComponent';
import AppInputNumber from '@/app/components/appInputNumber';
import SetConditionModalByCode from '@/app/components/setConditionModalByCode';
import { CloseCircleOutlined } from '@ant-design/icons';

export default function TextBoxModal(props: TextBoxProps<TextBoxData | { tab: { name: string; }; key: string; }>) {
  const { textStyleOptions, parentLayerOptions, previewList, data, open, onOk, onCancel, add ,partVarOptions} = props;
  const text = useContext(LanguageContext);
  const config = useAppSelector((state:RootState) => state.config);
  const [myData, setMyData] = useState<TextBoxData>(textBoxDefaultData);
  const [myEditorState, setMyEditorState] = useState(EditorState.createEmpty());
  const [myPreviewEditorState, setMyPreviewEditorState] = useState(EditorState.createEmpty());
  const [draggableFlag, setDraggableFlag] = useState(true);
  const [radioItemActive, setRadioItemActive] = useState(0);
  const [textBoxTextStyles, setTextBoxTextStyles] = useState<React.CSSProperties>({
    top: 0,
    width: '100%',
    position: 'absolute'
  });
  const [myPreviewList, setMyPreviewList] = useState(previewList);

  const thatMyKey = useMemo(() => {
    return myData.key
  }, [myData.key]);
  const textBoxText = useMemo(() => {
    return myData.label.string
  }, [myData.label.string]);
  const textBoxLineHeight = useMemo(() => {
    return myData.label.spacing
  }, [myData.label.spacing]);
  const customStyleMap: CustomStyleMap = useMemo(() => {
    let newMap: {
      [key: string]: any
    } = {
      global_text: formatCssStyle(config.textBoxTextData)
    };
    if(textStyleOptions.length >= 1) {
      textStyleOptions.forEach((item: CssStyleData) => {
        if(item.name !== 'global_text') {
          newMap[item.name] = formatCssStyle(item)
        }
      })
    }
    console.log('-----newMap config', newMap)
    return newMap;
  }, [config.textBoxTextData, textStyleOptions]);
  const strokeCustomStyleMap: CustomStyleMap = useMemo(() => {
    let newMap: {
      [key: string]: any
    } = {
      global_text: formatCssStyle(config.textBoxTextData, true)
    };
    if(textStyleOptions.length >= 1) {
      textStyleOptions.forEach((item: CssStyleData) => {
        if(item.name !== 'global_text') {
          newMap[item.name] = formatCssStyle(item, true)
        }
      })
    }
    
    return newMap;
  }, [config.textBoxTextData, textStyleOptions]);

  const [isModalSetConditionFlag, setIsModalSetConditionFlag] = useState(false);


  const showSetConditionModal = () => {
    setIsModalSetConditionFlag(true);
  };

  useEffect(() => {
    console.log('-----data 变化', data);
    if(data && isNotEmptyObject(data) && data.key) {
      const thatData = _.cloneDeep(data) as TextBoxData;
      console.log('------bianhuahou:', thatData);

      const nData = merge(JSON.parse(JSON.stringify(textBoxDefaultData)), JSON.parse(JSON.stringify(thatData)));

      //旧数据兼容
      const condition_func= (() => {
        let code = typeof thatData?.node?.active_condition?.condition_func === 'string' ? thatData?.node?.active_condition?.condition_func : '';
        if (!code) { code = typeof (thatData as any)?.node?.active_condition?.condition_func?.code === 'string' ? (thatData as any).node?.active_condition?.condition_func?.code : ''; }
        if (!code) { code = typeof (thatData as any)?.node?.active_condition?.condition === 'string' ? (thatData as any).node?.active_condition?.condition : ''; }
        return code
      })()

      setMyData({...nData, node:{...nData?.node,active_condition:{...nData?.node?.active_condition,condition_func}},label:{...nData?.label,string:getRichTextLabelStringText(nData?.label?.string)}});
      setTextBoxTextStyles(getVerticalTextAlignCss(thatData.label?.verticalAlign));
    } else {
      setMyData({
        ...textBoxDefaultData, 
        tab: {
          ...textBoxDefaultData.tab,
          name: data.tab?.name || 'text'
        },
        key: createUuid()
      });
    }
  }, [data]);
  useEffect(() => {
    let thatPreviewList: EventItem[] = [];

    if(data && isNotEmptyObject(data) && data.key) {
      thatPreviewList = [...previewList].map(item => {
        if(item.key === myData.key) {
          item = {...myData}
        }
        return item
      })
    } else {
      thatPreviewList = [ ...previewList, myData ];
    }

    console.log('-------newList: ', thatPreviewList);
    setMyPreviewList(thatPreviewList);
  }, [data, myData.key, myData.in_node_name, previewList]);

  const nameChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setMyData((obj: TextBoxData) => ({...obj, tab: {...obj.tab, name: e.target.value}}));
  }
  const sizeWidthChange: InputNumberProps['onChange'] = (value) => {
    const myValue = value ? +value : 0;
    setMyData((obj: TextBoxData) => ({ ...obj, transform: {...obj.transform, size: {width: myValue, height: obj.transform.size.height}} }));
  }
  const sizeHeightChange: InputNumberProps['onChange'] = (value) => {
    const myValue = value ? +value : 0;
    setMyData((obj: TextBoxData) => ({ ...obj, transform: {...obj.transform, size: {width: obj.transform.size.width, height: myValue}} }));
  }
  const positionXChange: InputNumberProps['onChange'] = (value) => {
    const myValue = value ? +value : 0;
    setMyData((obj: TextBoxData) => ({ ...obj, node: {...obj.node, position: {x: myValue, y: obj.node.position.y}} }));
  }
  const positionYChange: InputNumberProps['onChange'] = (value) => {
    const myValue = value ? +value: 0;
    setMyData((obj: TextBoxData) => ({ ...obj, node: {...obj.node, position: {x: obj.node.position.x, y: myValue}} }));
  }
  const anchorPointXChange: InputNumberProps['onChange'] = (value) => {
    setMyData((obj: TextBoxData) => ({ ...obj, transform: {...obj.transform, anchor: {x: value as number, y: obj.transform.anchor.y}} }));
  }
  const anchorPointYChange: InputNumberProps['onChange'] = (value) => {
    setMyData((obj: TextBoxData) => ({ ...obj, transform: {...obj.transform, anchor: {x: obj.transform.anchor.x, y: value as number}} }));
  }
  const indexChange: InputNumberProps['onChange'] = (value) => {
    setMyData((obj: TextBoxData) => ({ ...obj, node: {...obj.node, index: value as number }}));
  }
  const parentLayerChange = (value: string) => {
    setMyData((obj: TextBoxData) => ({...obj, in_node_name: value}));
  }
  const isVisiableChange = (checked: boolean) => {
    setMyData((obj: TextBoxData) => ({...obj, node: {...obj.node, active: checked}}));
  }

  const editorOnChange = (newEditorState: EditorState) => {
    setMyEditorState(newEditorState);
    // replacePlaceholderInnerTextWithStyles(newEditorState, '0000')
    setMyPreviewEditorState(replaceAllPlaceholders(newEditorState));
  }

  const setThatData = (data: any) => {
    console.log('-----setThatData', data);

    if(data.horizontalAlign) {
      setMyData((obj: TextBoxData) => ({...obj, label: {...obj.label, horizontalAlign: data.horizontalAlign}}));
    }

    if(data.verticalAlign) {
      setTextBoxTextStyles(getVerticalTextAlignCss(data.verticalAlign));
      setMyData((obj: TextBoxData) => ({...obj, label: {...obj.label, verticalAlign: data.verticalAlign}}));
    }

    if(data.lineHeight) {
      setMyData((obj: TextBoxData) => ({...obj, label: {...obj.label, spacing: data.lineHeight}}));
    }
  }

  const focusEvent = (e: any) => {
    const isDraggable: any = (element: any, _className: string) => {
      // console.log('-----focusEvent.element:', element);
      if (element.className.indexOf(_className) > -1) {
        return true;
      }
      if (element.parentElement) {
        return isDraggable(element.parentElement, _className);
      }
      return false;
    };
  
    setDraggableFlag(isDraggable(e.target, 'textBoxBox'));
  };
  const onMyOk = () => {
    const rawContentState = convertToRaw(myEditorState.getCurrentContent());
    let string: string = '';

    console.log('----rawContentState', rawContentState);

    rawContentState.blocks.forEach((item, index) => {
      let styles = item.inlineStyleRanges;
      let textValue = item.text;

      styles.sort((a, b) => a.offset - b.offset);

      console.log('------styles：', styles, textValue);
      let tagString = stylesFormatTag(textValue, styles, 'global_text');
      console.log('------tagString:', tagString);
      if(index !== 0) string += `\n${tagString}`;
      else string += `${tagString}`;
    })
    console.log('----string:', string);
    
    setMyData(obj => ({
      ...obj,
      label: {
        ...obj.label,
        string: string
      }
    }))
    onOk({
      ...myData,
      label: {
        ...myData.label,
        string
      }
    });
  };

  const preview = useMemo(() => {
    const layer = parentLayerOptions?.find((item: { value: string; }) => item.value === myData?.in_node_name);
    let myBoxStyle = {
      marginTop: `${-(myData.transform.anchor.y * myData.transform.size.height)}px`,
      marginLeft: `${-(myData.transform.anchor.x * myData.transform.size.width)}px`,
      top: `50%`,
      left: `50%`
    }

    if(layer) {
      const thatData = layer.data as AddLayerData | ScrollViewData;

      myBoxStyle.top = `${thatData.transform.anchor.y * 100}%`;
      myBoxStyle.left = `${thatData.transform.anchor.x * 100}%`;
    }
    const transform = myData?.node?.rotation?.z ? `rotate(${myData.node.rotation.z}deg)`:''
    const dom = <DraggableOrResize
      myBoxStyle={myBoxStyle}
      data={myData}
      setData={setMyData}
      myClassName='textBoxBox'
      draggableFlag={draggableFlag}
      isEqualResize={false}
      myStyle={{transform}}
    >
      <div
        className={
          `${style.textBoxText} 
        ${myData.label.horizontalAlign === 'HorizontalTextAlignment.RIGHT'
            ? style.rightAlign
            : myData.label.horizontalAlign === 'HorizontalTextAlignment.CENTER'
              ? style.centerAlign
              : style.leftAlign}`
        }
        style={{
          ...textBoxTextStyles,
          ...customStyleMap['global_text'],
          lineHeight: myData.label.spacing,
        }}
      >
        <Editor
          customStyleMap={customStyleMap}
          editorState={myEditorState}
          onChange={editorOnChange}
          readOnly={true}
        />
      </div>
      <div
        className={
          `${style.strokeView} ${style.textBoxText}
        ${myData.label.horizontalAlign === 'HorizontalTextAlignment.RIGHT'
            ? style.rightAlign
            : myData.label.horizontalAlign === 'HorizontalTextAlignment.CENTER'
              ? style.centerAlign
              : style.leftAlign}`
        }
        style={{
          ...textBoxTextStyles,
          ...customStyleMap['global_text'],
          lineHeight: myData.label.spacing,
          zIndex: -1
        }}
      >
        <Editor
          customStyleMap={strokeCustomStyleMap}
          editorState={myEditorState}
          onChange={editorOnChange}
          readOnly={true}
        />
      </div>
    </DraggableOrResize>
    return dom
  }, [parentLayerOptions, myData, draggableFlag, textBoxTextStyles, customStyleMap, myPreviewEditorState])

  return (
    <>
    <Modal
      okText={text.confirm}
      cancelText={text.cancel}
      open={open}
      onOk={onMyOk} 
      onCancel={onCancel}
      title={text.chartBtn3}
      width={1048}
      maskClosable={false}
      centered
    > 
      <Form>
        <Flex className={`${style.modalContent} ${style.flexContent} ${style.textBoxContent}`}>
          <div className={style.left}>
            <PreviewComponent 
              focusEvent={focusEvent}
              parentLayerOptions={parentLayerOptions} 
              textStyleOptions={textStyleOptions}
              previewList={myPreviewList}
              thatMyKey={thatMyKey}
            >
              {preview}
            </PreviewComponent>
            <div className='split'></div>
            <RichText 
              myStyle={{  
                ...customStyleMap['global_text'],
                backgroundColor: radioItemActive === 0 ? '#ffffff' : '#000000',
                width: `100%`, 
                height: 130,
                border: `1px solid #d9d9d9`,
                borderRadius: 2,
              }}
              textStyleOptions={textStyleOptions} 
              customStyleMap={customStyleMap}
              flag='text'
              myText={textBoxText}
              lineHeight={textBoxLineHeight}
              setThatData={setThatData}
              editorOnChange={editorOnChange}
              add={add}
            >
            </RichText>
            <Flex className={style.editorBg} justify='right'>
              <Flex>
                <div className='greySpan'>{ text.popupText123 }</div>
                <div onClick={()=> {setRadioItemActive(0)}} className={`${style.radioItem} ${style.radioItem1} ${radioItemActive === 0 ? style.radioItemActive : ''}`}></div>
                <div onClick={()=> {setRadioItemActive(1)}} className={`${style.radioItem} ${style.radioItem2} ${radioItemActive === 1 ? style.radioItemActive : ''}`}></div>
              </Flex>
            </Flex>
          </div>
          <div className={style.right}>
            <div className={`${style.setUp} ${style.basicConfig}`}>
              <p className={style.subTitle}><span>{ text.popupText4 }</span></p>
              <Form.Item
                label={text.popupText26}
                required={true}
                rules={[{required: true, message: ''}]}
              >
                <Input value={myData.tab.name} onChange={nameChange} maxLength={20}></Input>
              </Form.Item>
              <Form.Item className={`relative`} label={text.size}>
                <AppInputNumber min={0} onChange={sizeWidthChange} value={myData.transform.size.width} className={`${style.smallInput} ${style.myInput}`} max={99999} suffix="px"></AppInputNumber>
                <AppInputNumber min={0} onChange={sizeHeightChange} value={myData.transform.size.height} className={`${style.smallInput}`} max={99999} suffix="px"></AppInputNumber>
                <Flex className={style.groupTip}>
                  <div className={`${style.tip}`}>{text.width}</div>
                  <div className={`${style.tip}`}>{text.height}</div>
                </Flex>
              </Form.Item>
              <Form.Item className={`${style.location} relative`} label={text.location}>
                <AppInputNumber onChange={positionXChange} value={myData.node.position.x} className={`${style.smallInput} ${style.myInput}`} max={99999} suffix="px"></AppInputNumber>
                <AppInputNumber onChange={positionYChange} value={myData.node.position.y} className={`${style.smallInput}`} max={99999} suffix="px"></AppInputNumber>
                <Flex className={style.groupTip}>
                  <div className={`${style.tip}`}>X</div>
                  <div className={`${style.tip}`}>Y</div>
                </Flex>
              </Form.Item>
              <Form.Item label={text.anchorPoint}>
                <AppInputNumber onChange={anchorPointXChange} precision={1} step={0.1} value={myData.transform.anchor.x} max={99999} className={`${style.smallInput} ${style.myInput}`}></AppInputNumber>
                <AppInputNumber onChange={anchorPointYChange} precision={1} step={0.1} value={myData.transform.anchor.y} max={99999} className={`${style.smallInput}`}></AppInputNumber>
                <Flex className={style.groupTip}>
                  <div className={`${style.tip}`}>X</div>
                  <div className={`${style.tip}`}>Y</div>
                </Flex>
              </Form.Item>
              <Form.Item
                label={text.popupText27}
              >
                <AppInputNumber className={style.defaultInput} value={myData.node.index} onChange={indexChange} max={999999}></AppInputNumber>
              </Form.Item>
            </div>
            <p className={style.subTitle}><span>{ text.popupText6 }</span></p>
            <Form.Item label={text.popupText28}>
              <Select
                value={myData.in_node_name === '' ? 'window' : myData.in_node_name}
                onChange={parentLayerChange}
                options={parentLayerOptions}
              />
            </Form.Item>
              {/* 旋转角度 */}
            <Form.Item label={text.popupText243}>
              <AppInputNumber value={myData?.node?.rotation?.z || 0} onChange={(z) => { setMyData(old => ({ ...old, node: { ...old?.node, rotation: { ...old?.node?.rotation, z } } })) }} suffix='°' />
            </Form.Item>
            <Form.Item label={text.popupText29}>
              <Switch checked={myData.node.active} onChange={isVisiableChange} />
            </Form.Item>
            {/* 出现条件 */}
            <p className={style.subTitle}><span>{text.popupText181}</span></p>
            <div style={{ position: 'relative' }}>
              <Button block onClick={showSetConditionModal} className={`${style.myBtn} ellipsis`}>{myData?.node?.active_condition?.condition_func || <span style={{ opacity: 0.5 }}>{text.not}</span>}</Button>
              {myData?.node?.active_condition?.condition_func && <Button type="link" style={{ position: 'absolute', right: 0 }} onClick={() => { setMyData((old) => ({ ...old, node: { ...old.node, active_condition: { ...old.node.active_condition, condition_func: '' } } })) }}><CloseCircleOutlined /></Button>}
            </div>
          </div>
        </Flex>
      </Form>
    </Modal>
    {isModalSetConditionFlag && <SetConditionModalByCode code={myData?.node?.active_condition?.condition_func || ''} partVarOptions={partVarOptions} onOk={(condition_func) => { setMyData((old)=>({...old,node:{...old.node,active_condition:{...old.node.active_condition,condition_func}}})); setIsModalSetConditionFlag(false) }} onCancel={() => { setIsModalSetConditionFlag(false) }} />}

    </>
  )
}