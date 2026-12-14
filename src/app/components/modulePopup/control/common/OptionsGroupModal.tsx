'use client'

import style from '../../page.module.scss';
import { Modal, Flex, Form, Select, Button, Checkbox, Input, ColorPicker, Slider, message, Switch } from 'antd';
import type { InputNumberProps, CheckboxProps, ColorPickerProps } from 'antd';
import {
  PlusOutlined
} from '@ant-design/icons';
import React, { useContext, useState, useEffect, useMemo, useCallback } from 'react';
import { LanguageContext } from '@/app/context/languageContext';
import type { OptionsGroupData, OptionsGroupProps, CustomStyleMap, EventItem, CssStyleData, ImgSelectProps, BranchData, OptionsIfData, IfData, ConditionChildrenData, AddLayerData, ScrollViewData, OptionData } from '@/types/modalType';
import { OptionsGroupDefaultData, optionDefaultData, resourceDefaultData, WhileDefaultData } from '@/common/defaultData';
import { operatorOptions } from '@/common/config';
import { getURLParams, isNotEmptyObject, formatCssStyle, initVarOrArr, stylesFormatTag, findResourceById, tagFormatArr, astFn, conditionChildrenDataFn, createUuid, getResourcebyIds, replaceAllPlaceholders, deepMerge, myClone } from '@/common';
import { request } from '@/common/request/index';
// import _ from 'lodash';
import { 
  Editor,
  EditorState,
  convertToRaw,
  Modifier,
  SelectionState,
  ContentState,
  RichUtils
} from 'draft-js';
import type { RootState } from "@/lib/store";

import DraggableOrResize from '@/app/components/draggableOrResize/DraggableOrResize';
import UITemplateModal from '@/app/components/editorContent/top/UITemplateModal';
import SetConditionModal from '../../commonModal/SetConditionModal';
import { useAppSelector, useAppDispatch } from "@/lib/hooks";
import { updateQuickCreate } from '@/lib/features/home/homeSlice';
import { formatTime } from '@/common';
import RichText from '../../commonComponent/RichText';
import PreviewComponent from '../../commonComponent/PreviewComponent';
import AppInputNumber from '@/app/components/appInputNumber';
import MyUpload from '@/app/components/myUpload';
import DragResizeRotate from '@/app/components/draggableOrResize/DragResizeRotate';
import classNames from 'classnames';

const gameId = getURLParams().game_id;

export default function OptionsGroupModal(props: OptionsGroupProps<OptionsGroupData | { tab: { name: string; }; key: string; }>) {
  const { functionOptions, partVarOptions, parentLayerOptions, textStyleOptions, previewList, data, open, onOk, onCancel, add } = props;
  const text = useContext(LanguageContext);
  // const goodsListStr = useAppSelector((state:RootState) => state.home.goodsList);
  const dispatch = useAppDispatch();
  const home = useAppSelector((state:RootState) => state.home);
  const config = useAppSelector((state:RootState) => state.config);
  const [myData, setMyData] = useState(OptionsGroupDefaultData);
  const [timerData, setTimerData] = useState(OptionsGroupDefaultData.timer);
  const [myImageItem, setMyImageItem] = useState({
    option: [{
      default: config.data.option.default,
      click: config.data.option.click,
      hover: config.data.option.hover,
    }],
    timer: {
      activeBg: resourceDefaultData,
      bg: resourceDefaultData
    },
    sound: resourceDefaultData
  })
  const [myImageItemFlag, setMyImageItemFlag] = useState<number | string>(1);
  const [draggableFlag, setDraggableFlag] = useState(true);
  const [timerDraggableFlag, setTimerDraggableFlag] = useState(false);
  const [optionsData, setOptionsData] = useState([{ 
    ...optionDefaultData, 
    draggableFlag: false, 
    editorState: EditorState.createEmpty(),
    previewEditorState: EditorState.createEmpty(),
    ifBranch: {
      ...WhileDefaultData.ifBranch
    } as OptionsIfData
  }]);
  const [formData, setFormData] = useState({
    optionNum: config.data.option.number,
    currentOption: 0,
    showOptions: Array.from({ length: config.data.option.number }, () => ({ isShow: false })),
    isPay: false,
  });
  const [selectOptions, setSelectOptions] = useState([
    { value: 0, label: text.option + '1'}
  ]);
  const [isModalUITemplateFlag, setIsModalUITemplateFlag] = useState(false);
  const [colorRgb, setColorRgb] = useState<ColorPickerProps['value']>('rgba(0, 0, 0, 1)');
  const [isModalSetConditionFlag, setIsModalSetConditionFlag] = useState(false);
  // const dispatch = useAppDispatch();
  const [goodsList, setGoodsList] = useState();
  const [myPreviewList, setMyPreviewList] = useState(previewList);
  const [listenSelectOpen, setListenSelectOpen] = useState(false);

  const timingStyleOptions = [
    { value: 0, label: text.popupText187 },
    { value: 1, label: text.popupText188 },
    { value: 2, label: text.popupText189 },
  ];

  const thatMyKey = useMemo(() => {
    return myData.key
  }, [myData.key]);
  const timerStyle = useMemo(() => {
    let res: any = {};

    if(timerData.styleType === 1) {
      res = {
        backgroundImage: `url(${myImageItem.timer.activeBg?.url ? myImageItem.timer.activeBg?.url : ''})`,
        backgroundSize: 'cover'
      }
    }
    return res
  }, [myImageItem.timer.activeBg.url, timerData.styleType]);
  const timerText = useMemo(() => {
    return formatTime(timerData.time);
  }, [timerData.time]);
  const customStyleMap: CustomStyleMap = useMemo(() => {
    let newMap: {
      [key: string]: any
    } = {
      global_option: formatCssStyle(config.optionTextData)
    };
    if(textStyleOptions.length >= 1) {
      textStyleOptions.forEach((item: CssStyleData) => {
        if(item.name !== 'global_option') {
          newMap[item.name] = formatCssStyle(item)
        }
      })
    }
    console.log('-----newMap config', newMap)
    return newMap;
  }, [config.optionTextData, textStyleOptions]);
  const strokeCustomStyleMap: CustomStyleMap = useMemo(() => {
    let newMap: {
      [key: string]: any
    } = {
      global_option: formatCssStyle(config.optionTextData, true)
    };
    if(textStyleOptions.length >= 1) {
      textStyleOptions.forEach((item: CssStyleData) => {
        if(item.name !== 'global_option') {
          newMap[item.name] = formatCssStyle(item, true)
        }
      })
    }
    
    return newMap;
  }, [config.optionTextData, textStyleOptions]);
  const currentOptionText = useMemo(() => {
    console.log('-----huanl', optionsData[formData.currentOption])
    console.log('-----huanl', optionsData[formData.currentOption]?.button.richContent)
    return optionsData[formData.currentOption]?.button?.richContent
  }, [formData.currentOption, optionsData]);

  const labelRender = useCallback((props: any) => <Flex style={{ width: '100%' }} align="center" justify="center">{props.value ? (props.value === props.key ? props.label : <span title={props.value}>{ props.value }</span>) : <span style={{ opacity: 0.4 }}>{text.not}</span>}</Flex>, [text.not])

  const getList = useCallback((async() => {
    try {
      const res = await request({
        url: "/commodity/queryList",
        method: 'get',
        params: {
          gameId,
          type: 0
        }
      })

      // dispatch(updateGoodsList(res.data));
      return res.data;
    } catch (error) {
      message.error(text.message3)
    }
  }), [text.message3]);

  const initImage = useCallback(async (ids: string[], thatData: any) => {
    try {
      let imageRes = await getResourcebyIds(ids)

        let data = Object.values(imageRes)

        console.log('---图片data', data);
        let timer = {
          activeBg: findResourceById(data, thatData.timer?.progress_ResId.replace('$', '')) || resourceDefaultData,
          bg: findResourceById(data, thatData.timer?.progress_bg_ResId.replace('$', '')) || resourceDefaultData,
        };
        let sound = findResourceById(data, thatData.click_sound_resId.replace('$', '')) || resourceDefaultData;
        let option: any = [];
        let i = 0;

        while(i < thatData.optionGroup?.length) {
          let optionItem = thatData.optionGroup[i];

          option.push({
            default: findResourceById(data, optionItem?.button?.nRes_id?.replace('$', '')) || resourceDefaultData,
            click: findResourceById(data, optionItem?.button?.pRes_id?.replace('$', '')) || resourceDefaultData,
            hover: findResourceById(data, optionItem?.button?.hRes_id?.replace('$', '')) || resourceDefaultData,
          })
          i++;
        }
        console.log('---------format: ', timer, sound, option);
        setMyImageItem({
          option,
          timer,
          sound
        })
    } catch (error) {
      console.error('----error', error);
      message.error(text.message3);
      return false;
    }
  }, [text.message3]);

  useEffect(() => {
    console.log('-----data 变化', data, config);
    if(data && isNotEmptyObject(data) && data.key) {
      console.log('------双击修改')
      let thatData = data as OptionsGroupData;
      let newSelectOptions: { value: number; label: string; }[] = [];

      const thatMergeData = deepMerge(OptionsGroupDefaultData, thatData, optionDefaultData);
      console.log('----选项组补充后：', thatMergeData);
      let thatOptionGroup = thatMergeData.optionGroup;
      let newOptionsData = [...thatOptionGroup].map((item, index) => {
        newSelectOptions.push({value: index, label: text.option + (index + 1)})
        const arr = tagFormatArr(item.button.richContent);
        console.log('----arr tag转的数组', arr);
        
        const emptyContentState = ContentState.createFromText('');
        let newEditorState = EditorState.createWithContent(emptyContentState);

        console.log('-----arr:', arr);
        if(arr.length === 0) {
          newEditorState = insertText(newEditorState, item.button.richContent, '');
        } else {
          arr.forEach(item => {
            newEditorState = insertText(newEditorState, !item.label && item.newLine ? '\n' : item.label, item.style);
            const currentStyle = newEditorState.getCurrentInlineStyle();

            currentStyle.forEach((currentStyle: any) => {
              newEditorState = RichUtils.toggleInlineStyle(newEditorState, currentStyle); // 取消当前样式
            });
          });
        }

        //条件转化
        let ifBranch: OptionsIfData = {
          // ...WhileDefaultData.ifBranch,
          key: '',
          code: '',
          conditionType: 1,
          btnText: '',
          children: [],
          data: []
        };
        
        if((item.node?.active_condition?.condition_func === '' && item.node?.active_condition?.condition != '')) {
          item.node.active_condition.condition_func = item.node.active_condition.condition;
          delete item.node.active_condition.condition
        }
        let code = item.node?.active_condition?.condition_func
        let ifAst = code ? astFn(code)[0] : '';

        console.log('----ifAst:', ifAst);
        if(ifAst) {
          if(ifAst.expression?.operator !== '&&' && ifAst.expression?.operator !== '||') {
            let itemData: IfData = {
              conditionType: 1,
              children: []
            }
            itemData.conditionType = 1;
            let childrenData: ConditionChildrenData  = conditionChildrenDataFn(ifAst);
      
            itemData.children.push(childrenData);
            console.log('------只有一个条件：', itemData)
            ifBranch.data.push(itemData);
          } 
          else {
            code.split(`)${ifAst.expression?.operator}(`).forEach((myItem: string) => {
              ifBranch.conditionType = ifAst.expression?.operator === '&&' ? 1 : 2;
              let itemData: IfData = {
                conditionType: 1,
                children: []
              }
              
              console.log('---item3333',myItem);
              myItem = myItem.replace(/[\s()]+/g, '');
      
              if(myItem.indexOf('&&') > -1) {
                itemData.conditionType = 1;
                
                myItem.split('&&').forEach(childItem => {
                  console.log('-----astFn(childItem)[0]:', astFn(childItem)[0]);
                  let childrenData: ConditionChildrenData = conditionChildrenDataFn(astFn(childItem)[0]);
      
                  itemData.children.push(childrenData);
                })
              } else if(myItem.indexOf('||') > -1) {
                itemData.conditionType = 2;
                myItem = myItem.replace(/^\(|\)$/g, '');
                myItem.split('||').forEach(childItem => {
                  console.log('-----astFn(childItem)[0]:', childItem, astFn(childItem)[0]);
                  let childrenData: ConditionChildrenData = conditionChildrenDataFn(astFn(childItem)[0]);
      
                  itemData.children.push(childrenData);
                })
              } else {
                // 就只有一个
                itemData.conditionType = 1;
                let childrenData: ConditionChildrenData = conditionChildrenDataFn(astFn(myItem)[0]);
      
                itemData.children.push(childrenData);
              }
              console.log('----itemData------11111', itemData)
              ifBranch.data.push(itemData);
            })
          }
        }
        
        return {
          ...item,
          draggableFlag: false,
          ifBranch,
          editorState: newEditorState,
          previewEditorState: replaceAllPlaceholders(newEditorState)
        }
      });

      // 计时器相关
      let newTimerData = thatData.timer ? thatData.timer : OptionsGroupDefaultData.timer;

      console.log('------newOptionsData:', newOptionsData);
      setMyData(thatMergeData);
      setTimerData(newTimerData);
      setTimeout(() => setOptionsData(newOptionsData), 0);
      setSelectOptions(newSelectOptions);

      const showOptions = newOptionsData.map((item: any) => {
        return { isShow: !item?.node?.active_condition?.condition_func ? false : true }
      })
      console.log('---showOptions', showOptions);
      setFormData(obj => ({
        ...obj,
        optionNum: thatOptionGroup.length,
        showOptions: showOptions,
        isPay: !newOptionsData[0]?.productId ? false : true
      }))
      
      let imgArr = [
        thatData.timer?.progress_ResId.replace('$', '') || '',
        thatData.timer?.progress_bg_ResId.replace('$', '') || '',
        thatData.click_sound_resId?.replace('$', '') || ''
      ]

      thatOptionGroup.forEach((item: OptionData) => {
        imgArr.push(item.button?.nRes_id.replace('$', ''));
        imgArr.push(item.button?.pRes_id.replace('$', ''));
      })
      console.log('---imgArr', imgArr);
      // 判断都是空的情况 ?
      initImage(imgArr, thatData);
      
    } else {
      setMyData({
        ...OptionsGroupDefaultData,
        key: createUuid(),
        tab: {
          ...OptionsGroupDefaultData.tab,
          name: data.tab?.name || 'optionGroup'
        },
        isSound: config.data.option.isSound,
        click_sound_resId: `$${config.data.option.sound.id}`,
        click_sound_volume: config.data.option.volume
      });
      setMyImageItem(obj => ({
        ...obj,
        sound: {
          ...config.data.option.sound,
          width: 0,
          height: 0
        }
      }));
      optionNumFn(config.data.option.number, 'init');
    }

    async function goodsListInit() {
      const listStr = await getList();
      let list = listStr ? JSON.parse(listStr) : [];

      const options = list.filter((item: any) => item.type === 1).map((item: { id: string; name: string; }) => {
        return {
          value: item.id,
          label: item.name
        }
      })

      setGoodsList(options);
    }
    goodsListInit();
  }, [data]);
  useEffect(() => {
    let thatPreviewList: EventItem[] = [];

    if(data && isNotEmptyObject(data) && data.key) {
      thatPreviewList = [...previewList].map(item => {
        if(item.key === myData.key) {
          item = {
            ...myData,
            timer: timerData,
            optionGroup: optionsData
          }
        }
        return item
      })
    } else {
      thatPreviewList = [ ...previewList, myData ];
    }

    console.log('-------newList: ', thatPreviewList);
    setMyPreviewList(thatPreviewList);
  }, [data, myData.key, myData.in_node_name, previewList]);

  useEffect(() => {
    console.log('--------监听functionOptions', functionOptions, '-----quick name: ', home.quickCreate);
    if(home.quickCreate) {
      let newList = [...optionsData];

      newList = newList.map((item, index) => {
        if(index === formData.currentOption) {
          return {
            ...item,
            node: {
              ...item.node,
              onClick: home.quickCreate
            }
          }
        }
        return item;
      })
      setOptionsData(newList);
      dispatch(updateQuickCreate(''));
    }
  }, [functionOptions]);

  const insertText = (editorState: EditorState, text: any, style: string) => {
    let newEditorState = EditorState.moveFocusToEnd(editorState);
    const contentState = editorState.getCurrentContent();
    const selectionState = editorState.getSelection();
    const currentInlineStyle = editorState.getCurrentInlineStyle().add(style);

    const newContentState = Modifier.insertText(contentState, selectionState, text, currentInlineStyle);
    newEditorState = EditorState.push(editorState, newContentState, 'insert-characters');

    const newSelection = SelectionState.createEmpty(newEditorState.getSelection().getAnchorKey()).merge({
      anchorOffset: newEditorState.getSelection().getStartOffset() + text.length,
      focusOffset: newEditorState.getSelection().getStartOffset() + text.length,
    });

    newEditorState = EditorState.forceSelection(newEditorState, newSelection);
    newEditorState = EditorState.moveFocusToEnd(newEditorState);

    return newEditorState;
  };

  const optionNumFn = (num: number, flag?: string) => {
    let newList = flag ? [] : [...optionsData];
    let newListLen = newList.length;
    let newSelectOptionList = flag ? [] : [...selectOptions];
    let newOptionImageList = [...myImageItem.option];
    
    console.log('-------optionNumFn:', num, newListLen)
    if(newListLen === num) {
      return false;
    } else if(newListLen < num) {
      
      let i = 0;
      let len = num - newListLen;
      let myOptionDefaultData = {
        ...optionDefaultData,
        transform: {
          ...optionDefaultData.transform,
          size: { 
            width: config.data.option.default.width || 350,
            height: config.data.option.default.height || 50, 
          },
        },
        button: {
          ...optionDefaultData.button,
          nRes_id: config.data.option.default.id ? `$${config.data.option.default.id}` : '',
          pRes_id: config.data.option.click.id ? `$${config.data.option.click.id}` : '',
          hRes_id: config.data.option.hover.id ? `$${config.data.option.hover.id}` : '',
        }
      };
      // let layerHeight = (myOptionDefaultData.transform.size.height + 10) * num;

      while(i < len) {
        newList.push({
          ...myOptionDefaultData,
          node: {
            ...myOptionDefaultData.node,
            position: {
              x: 0,
              y: (-(myData.transform.size.height * 0.5 - (5 * (i+newListLen)) - (myOptionDefaultData.transform.size.height * 0.5) - (myOptionDefaultData.transform.size.height * (i+newListLen))))
            }
          },
          draggableFlag: false,
          editorState: EditorState.createEmpty(),
          previewEditorState: EditorState.createEmpty(),
          ifBranch: {
            ...WhileDefaultData.ifBranch,
            data: []
          }
        });
        newSelectOptionList.push({ value: newListLen + i, label: text.option + (newListLen + i + 1) });
        newOptionImageList.push({
          default: config.data.option.default,
          click: config.data.option.click,
          hover: config.data.option.hover,
        })
        i++
      }
    } else {
      let i = 0;
      let len = newListLen - num;

      while(i < len) {
        newList.pop();
        newSelectOptionList.pop();
        newOptionImageList.pop();
        i++;
      }
      setFormData(obj => ({
        ...obj,
        currentOption: 0
      }))
    }
    console.log('------nenwList结果：', newList);
    setOptionsData(newList);
    setSelectOptions(newSelectOptionList);
    setMyImageItem(obj => ({
      ...obj,
      option: newOptionImageList
    }));
  }

  const currentOptionChange = (value: number) => {
    console.log('------currentOptionChange.value', value)
    setFormData(obj => ({
      ...obj, 
      currentOption: value
    }))
    let newList = [...optionsData];

    newList = newList.map((item, index) => {
      if(index === value) {
        return {
          ...item,
          draggableFlag: true
        }
      }
      else {
        return {
          ...item,
          draggableFlag: false
        }
      }
    })
    console.log('-----newList111122222222', newList);
    // setEditorState(optionsData[value].editorState);
    setOptionsData(newList);
  }
  const optionsClickChange = (value: string) => {
    let newList = [...optionsData];

    newList = newList.map((item, index) => {
      if(index === formData.currentOption) {
        return {
          ...item,
          node: {
            ...item.node,
            onClick: value
          }
        }
      }
      return item;
    })
    setOptionsData(newList);
  }
  const optionPositionXChange: InputNumberProps['onChange'] = (value) => {
    const myValue = value ? +value : 0;
    let newList = [...optionsData];
    console.log('----newList', newList);
    newList = newList.map((item, index) => {
      if(index === formData.currentOption) {
        return {
          ...item,
          node: {
            ...item.node,
            position: {
              ...item.node.position,
              x: myValue
            }
          }
        };
      }
      return item;
    })
    setOptionsData(newList)
  }
  const optionPositionYChange: InputNumberProps['onChange'] = (value) => {
    const myValue = value ? +value : 0;
    let newList = [...optionsData];

    newList = newList.map((item, index) => {
      if(index === formData.currentOption) {
        return {
          ...item,
          node: {
            ...item.node,
            position: {
              ...item.node.position,
              y: myValue
            }
          }
        };
      }
      return item;
    })
    setOptionsData(newList)
  }
  const isShowChange: CheckboxProps['onChange'] = (e) => {
    let newShowOptions = [...formData.showOptions];
    newShowOptions[formData.currentOption].isShow = e.target.checked;

    setFormData(obj => ({
      ...obj,
      showOptions: newShowOptions
    }))

    let newList = [...optionsData];

    newList = newList.map((item: any, index) => {
      if(index === formData.currentOption) {
        return {
          ...item,
          node: {
            ...item.node,
            active_condition: { condition: '' }
          },
          ifBranch: {
            key: '',
            code: '',
            conditionType: 1,
            btnText: '',
            children: [],
            data: [{
              conditionType: 1,
              children: [{
                leftType: 1,
                leftTypeGroup: '',
                leftTypeKey: '',
                leftVarTypeName: '',
                operator: 1,
                rightType: 3,
                rightTypeGroup: '',
                rightTypeKey: '',
                rightVarTypeName: '',
              }]
            }]
          }
        }
      }
      return item;
    });
    console.log('------选择', newList);
    setOptionsData(newList);
  };
  const isPayChange: CheckboxProps['onChange'] = (e) => {
    setFormData(obj => ({
      ...obj,
      isPay: e.target.checked
    }))
    let newList = [...optionsData];

    newList = newList.map((item, index) => {
      if(index === formData.currentOption) {
        return {
          ...item,
          productId: ''
        }
      }
      return item;
    })
    setOptionsData(newList);
  };
  const nameChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setMyData((obj) => ({...obj, tab: {...obj.tab, name: e.target.value}}));
  }
  const zIndexChange: InputNumberProps['onChange'] = (value) => {
    const myValue = value ? +value : 0;
    setMyData((obj) => ({...obj, node: {...obj.node, index: myValue}}));
  }
  const sizeWidthChange: InputNumberProps['onChange'] = (value) => {
    const myValue = value ? +value : 0;
    setMyData((obj) => ({ ...obj, transform: {...obj.transform, size: {width: myValue, height: obj.transform.size.height}} }));
  }
  const sizeHeightChange: InputNumberProps['onChange'] = (value) => {
    const myValue = value ? +value : 0;
    setMyData((obj) => ({ ...obj, transform: {...obj.transform, size: {width: obj.transform.size.width, height: myValue}} }));
  }
  const anchorPointXChange: InputNumberProps['onChange'] = (value) => {
    const myValue = value ? +value : 0;
    setMyData((obj) => ({ ...obj, transform: {...obj.transform, anchor: {x: myValue, y: obj.transform.anchor.y}} }));
  }
  const anchorPointYChange: InputNumberProps['onChange'] = (value) => {
    const myValue = value ? +value : 0;
    setMyData((obj) => ({ ...obj, transform: {...obj.transform, anchor: {x: obj.transform.anchor.x, y: myValue}} }));
  }
  const parentLayerChange = (value: string) => {
    console.log('---value', value);
    setMyData((obj) => ({...obj, in_node_name: value}));
  }
  const timerPositionXChange: InputNumberProps['onChange'] = (value) => {
    const myValue = value ? +value : 0;

    setTimerData(obj => ({
      ...obj,
      node: {
        ...obj.node,
        position: {
          ...obj.node.position,
          x: myValue
        }
      }
    }))
  }
  const timerPositionYChange: InputNumberProps['onChange'] = (value) => {
    const myValue = value ? +value : 0;

    setTimerData(obj => ({
      ...obj,
      node: {
        ...obj.node,
        position: {
          ...obj.node.position,
          y: myValue
        }
      }
    }))
  }
  const timeroverFuncChange = (value: string) => {
    setTimerData(obj => ({
      ...obj,
      overFunc: value
    }))
  }

  // myDraggable callback
  const draggableStop = useCallback((position: {lastX: number; lastY: number;}) => {
    console.log('-------position stop', position, formData.currentOption);
    let newList = [...optionsData];

    newList = newList.map((item, index) => {
      if(index === formData.currentOption) {
        // item.node.position = {x: position.lastX, y: position.lastY}
        return {
          ...item,
          node: {
            ...item.node,
            position: {
              x: position.lastX, 
              y: position.lastY
            }
          }
        }
      }
      return item;
    });

    setOptionsData(newList)
  }, [formData.currentOption, optionsData])
  const optionNumChange: InputNumberProps['onChange'] = (value) => {
    const myValue = value !== '0' && value ? +value : 1;
    
    if(!myValue) return false;
    setFormData(obj => ({
      ...obj,
      optionNum: myValue
    }));

    // 对比formData.showOptions和formData.optionNum
    // 如果formData.showOptions的长度小于formData.optionNum，则新增showOptions  
    // 如果formData.showOptions的长度大于formData.optionNum，则删除showOptions
    let newShowOptions = myClone(formData.showOptions);
    if(newShowOptions.length < myValue) {
      newShowOptions.push({ isShow: false });
    } else if(newShowOptions.length > myValue) {
      newShowOptions.pop();
    }
    setFormData(obj => ({
      ...obj,
      showOptions: newShowOptions
    }));  
  }
  const optionNumBlur = (e: any) => {
    const value = e.target.value !== '0' && e.target.value ? e.target.value : 1;
    
    optionNumFn(value);
  }
  const isAlphaHitChange = (checked: boolean) => {
    setMyData((obj) => ({...obj, isAlphaHit: checked}));
  }

  const isUseTimerChange: CheckboxProps['onChange'] = (e) => {
    setMyData(obj => ({
      ...obj,
      isUseTimer: e.target.checked
    }))
  };
  const timingStyleChange = (value: number) => {
    let newObj = {...timerData};

    newObj.styleType = value;
    if(value === 1) {
      newObj.node.position = { x: 0, y: -256 };
      newObj.transform.size = { width: 1280, height: 24 }
    }
    if(value === 2) {
      newObj.node.position = { x: -498, y: -256 };
      newObj.transform.size = { width: 188, height: 54 }
    }
    setTimerData(newObj);
  };
  const colorChange = (value: ColorPickerProps['value']) => {
    setColorRgb(value);

    let color = (typeof value === 'string' ? value : value?.toRgbString()) || 'rgba(0, 0, 0, 1)';
    
    setTimerData(obj => ({
      ...obj,
      color: color
    }))
  };
  const payChange = (value: string) => {
    let newList = [...optionsData];

    newList = newList.map((item, index) => {
      if(index === formData.currentOption) {
        // item.productId = value;
        return {
          ...item,
          productId: value
        }
      }
      return item;
    })
    setOptionsData(newList)
  }
  const timerSizeWidthChange: InputNumberProps['onChange'] = (value) => {
    const myValue = value ? +value : 0;
    setTimerData((obj) => ({ ...obj, transform: {...obj.transform, size: {width: myValue, height: obj.transform.size.height}} }));
  }
  const timerSizeHeightChange: InputNumberProps['onChange'] = (value) => {
    const myValue = value ? +value : 0;
    setTimerData((obj) => ({ ...obj, transform: {...obj.transform, size: {width: obj.transform.size.width, height: myValue}} }));
  }
  const timerDataChange: InputNumberProps['onChange'] = (value) => {
    const myValue = value ? +value : 0;
    setTimerData((obj) => ({ ...obj, fontSize: myValue }));
  }
  const timeNumChange: InputNumberProps['onChange'] = (value) => {
    const myValue = value ? +value : 0;

    setTimerData((obj) => ({ ...obj, time: myValue }));
  }
  const isSoundOnChange: CheckboxProps['onChange'] = (e) => {
    setMyData(obj => ({
      ...obj,
      isSound: e.target.checked
    }))
  }
  const volumeChangeComplete = (value: number) => {
    setMyData((obj) => ({ ...obj, click_sound_volume: value}));
  }
  const volumeChange: InputNumberProps['onChange'] = (value) => {
    const myValue = (value ? +value : 0);
    setMyData((obj) => ({ ...obj, click_sound_volume: myValue}));
  }

  const editorOnBlur = (newEditorState: EditorState) => {
    let newList = [...optionsData];
    const rawContentState = convertToRaw(newEditorState.getCurrentContent());
    let string: string = '';

    console.log('----rawContentState', rawContentState);

    rawContentState.blocks.forEach((item, index) => {
      let styles = item.inlineStyleRanges;
      let textValue = item.text;

      styles.sort((a, b) => a.offset - b.offset);
      let tagString = stylesFormatTag(textValue, styles, 'global_option');
      if(index !== 0) string += `\n${tagString}`;
      else string += `${tagString}`;
    })
    console.log('----string:', string);
    
    newList = newList.map((item, index) => {
      if(index === formData.currentOption) {
        return {
          ...item,
          button: {
            ...item.button,
            richContent: string
          },
          editorState: newEditorState,
          previewEditorState: replaceAllPlaceholders(newEditorState)
        }
      }
      return item
    });
    
    setOptionsData(newList);
  }

  // 选择素材弹窗操作
  const handleBtnBg = (flag: number) => {
    setMyImageItemFlag(flag);
    showUITemplateModal()
  }
  const showUITemplateModal = () => {
    setIsModalUITemplateFlag(true);
  }
  const handleUITemplateOk = () => {
    setIsModalUITemplateFlag(false);
  };
  const handleUITemplateCancel = () => {
    setIsModalUITemplateFlag(false);
  };
  const selectImg = (data: ImgSelectProps) => {
    console.log('----data', data);
    const size = {
      width: data.width,
      height: data.height
    };

    switch (myImageItemFlag) {
      case 1:
        { // 选项正常态
          let newList = [...myImageItem.option];
          let newOptionList = [...optionsData];

          newList = newList.map((item, index) => {
            if(index === formData.currentOption) {
              item.default = data;
            }
            return item;
          })
          newOptionList = newOptionList.map((item, index) => {
            if(index === formData.currentOption) {
              item.transform.size = size;
              item.button.nRes_id = `$${data.id}`;
            }
            return item;
          })
          setMyImageItem(obj => ({
            ...obj,
            option: newList
          }));
          setOptionsData(newOptionList);
        }
        break;
      case 2:
        {
          let newList = [...myImageItem.option];
          let newOptionList = [...optionsData];

          newList = newList.map((item, index) => {
            if(index === formData.currentOption) {
              item.click = data;
            }
            return item;
          })
          newOptionList = newOptionList.map((item, index) => {
            if(index === formData.currentOption) {
              item.button.pRes_id = `$${data.id}`;
            }
            return item;
          })
          setMyImageItem(obj => ({
            ...obj,
            option: newList
          }));
          setOptionsData(newOptionList);
        }
        break;
      case 3:
        {
          setTimerData(obj => ({
            ...obj,
            transform: {
              ...obj.transform,
              size: size
            },
            progress_ResId: `$${data.id}`
          }));
          setMyImageItem(obj => ({
            ...obj,
            timer: {
              ...obj.timer,
              activeBg: data
            }
          }));
        }
        break;
      case 4:
        {
          setTimerData(obj => ({
            ...obj,
            transform: {
              ...obj.transform,
              size: size
            },
            progress_bg_ResId: `$${data.id}`
          }));
          setMyImageItem(obj => ({
            ...obj,
            timer: {
              ...obj.timer,
              bg: data
            }
          }));
        }
        break;
      case 5:
        {
          setMyImageItem(obj => ({
            ...obj,
            sound: data
          }))
        }
        break;
      case 6:
        {
          let newList = [...myImageItem.option];
          let newOptionList = [...optionsData];

          newList = newList.map((item, index) => {
            if(index === formData.currentOption) {
              item.hover = data;
            }
            return item;
          })
          newOptionList = newOptionList.map((item, index) => {
            if(index === formData.currentOption) {
              item.button.hRes_id = `$${data.id}`;
            }
            return item;
          })
          setMyImageItem(obj => ({
            ...obj,
            option: newList
          }));
          setOptionsData(newOptionList);
        }
        break;
    }

    setIsModalUITemplateFlag(false);
  }
  const deleteImage = (flag: number | string) => {
    // const size = {
    //   width: 100,
    //   height: 50
    // }
    console.log('----flag"', flag, formData);
    switch (flag) {
      case 1:
        { // 选项正常态
          let newList = [...myImageItem.option];
          let newOptionList = [...optionsData];
          
          newList = newList.map((item, index) => {
            if(index === formData.currentOption) {
              item.default = { ...resourceDefaultData };
            }
            return item;
          })
          newOptionList = newOptionList.map((item, index) => {
            if(index === formData.currentOption) {
              // item.transform.size = size;
              item.button.nRes_id = '';
            }
            return item;
          })
          setMyImageItem(obj => ({
            ...obj,
            option: newList
          }));
          setOptionsData(newOptionList);
        }
        break;
      case 2:
        {
          let newList = [...myImageItem.option];
          let newOptionList = [...optionsData];

          newList = newList.map((item, index) => {
            if(index === formData.currentOption) {
              item.click = { ...resourceDefaultData };
            }
            return item;
          })
          newOptionList = newOptionList.map((item, index) => {
            if(index === formData.currentOption) {
              item.button.pRes_id = '';
            }
            return item;
          })
          setMyImageItem(obj => ({
            ...obj,
            option: newList
          }));
          setOptionsData(newOptionList);
        }
        break;
      case 3:
        {
          setTimerData(obj => ({
            ...obj,
            // transform: {
            //   ...obj.transform,
            //   size: size
            // },
            progress_ResId: ''
          }));
          setMyImageItem(obj => ({
            ...obj,
            timer: {
              ...obj.timer,
              activeBg: { ...resourceDefaultData }
            }
          }));
        }
        break;
      case 4:
        {
          setTimerData(obj => ({
            ...obj,
            // transform: {
            //   ...obj.transform,
            //   size: size
            // },
            progress_bg_ResId: ''
          }));
          setMyImageItem(obj => ({
            ...obj,
            timer: {
              ...obj.timer,
              bg: { ...resourceDefaultData }
            }
          }));
        }
        break;
      case 6:
        {
          let newList = [...myImageItem.option];
          let newOptionList = [...optionsData];

          newList = newList.map((item, index) => {
            if(index === formData.currentOption) {
              item.hover = { ...resourceDefaultData };
            }
            return item;
          })
          newOptionList = newOptionList.map((item, index) => {
            if(index === formData.currentOption) {
              item.button.hRes_id = '';
            }
            return item;
          })
          setMyImageItem(obj => ({
            ...obj,
            option: newList
          }));
          setOptionsData(newOptionList);
        }
        break;
    }
  }

  const showSetConditionModal = () => {
    setIsModalSetConditionFlag(true);
  };
  const handleSetConditionOk = (data: BranchData) => {
    console.log('----ok data', data);
    let arr: string[] = [];
    const joinType = data.conditionType === 1 ? '&&' : '||';
    data.data.forEach(item => {
      const itemArr: string[] = [];
      const itemJoinType = item.conditionType === 1 ? '&&' : '||';
      
      item.children.forEach(childItem => {
        const itemOperator = operatorOptions.find(findItem => findItem.value === childItem.operator);
        const leftText = initVarOrArr({type: childItem.leftType, varTypeName: childItem.leftVarTypeName, typeGroup: childItem.leftTypeGroup, typeKey: childItem.leftTypeKey});
        const rightText = initVarOrArr({type: childItem.rightType, varTypeName: childItem.rightVarTypeName, typeGroup: childItem.rightTypeGroup, typeKey: childItem.rightTypeKey});
        
        itemArr.push(`${leftText}${itemOperator?.text}${rightText}`);
      })
      arr.push(`(${itemArr.join(itemJoinType)})`);
    })
    data.btnText = `${arr.join(joinType)}`;
    console.log('-------data', data);

    let newList = [...optionsData];

    newList = newList.map((item: any, index) => {
      if(index === formData.currentOption) {
        return {
          ...item,
          node: {
            ...item.node,
            active_condition: { condition_func: data.btnText }
          },
          ifBranch: JSON.parse(JSON.stringify(data))
        }
      }
      return item;
    });
    console.log('------选择', newList);
    setOptionsData(newList);
    setIsModalSetConditionFlag(false);
  };
  const handleSetConditionCancel = () => {
    setIsModalSetConditionFlag(false);
  };

  const focusEvent = (e: any) => {
    setTimeout(() => {
      const isDraggable: any = (element: any, _className: string) => {
        if (element.className.indexOf(_className) > -1) {
          return true;
        }
        if (element.parentElement) {
          return isDraggable(element.parentElement, _className);
        }
        return false;
      };
      console.log('-----isDraggable', e.target)
      setDraggableFlag(isDraggable(e.target, 'draggableBox'));
      setTimerDraggableFlag(isDraggable(e.target, 'timerBox'));
  
      let newList = [...optionsData];
      newList = newList.map((item, index) => {
        if (isDraggable(e.target, `option${index}`)) {
          console.log('------点击的选项:', `option${index}`);
          // setFormData((prevFormData) => ({
          //   ...prevFormData,
          //   currentOption: index,
          // }));
          currentOptionChange(index);
          setDraggableFlag(false);
  
          return {
            ...item,
            draggableFlag: true
          }
        } else {
          console.log('------else', index);
          return {
            ...item,
            draggableFlag: false
          }
        }
      });
      console.log('-----newList', newList);
      setOptionsData(newList);
    }, 0)
  };

  const onMyOk = () => {
    onOk({
      ...myData,
      timer: timerData,
      optionGroup: optionsData,
      click_sound_resId: `$${myImageItem?.sound?.id}`
    });
  }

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
    const dom = <>
      {
        (myData.isUseTimer && timerData.styleType !== 0)
        && <DraggableOrResize
          myBoxStyle={{
            marginTop: `${-(0.5 * myImageItem?.timer?.activeBg?.height)}px`,
            marginLeft: `${-(0.5 * myImageItem?.timer?.activeBg?.width)}px`,
            top: `50%`,
            left: `50%`
          }}
          data={timerData}
          setData={setTimerData}
          myClassName='timerBox'
          draggableFlag={timerDraggableFlag}
          isEqualResize={false}
          myStyle={timerStyle}
        >
          {timerData.styleType === 2
            && <div
              className={style.timeText}
              style={{
                color: timerData.color,
                fontSize: timerData.fontSize
              }}
            >
              {timerText}
            </div>
          }
        </DraggableOrResize>
      }
      <DragResizeRotate
        data={myData}
        setDataFn={setMyData}
        myClassName='draggableBox'
        draggableFlag={draggableFlag}
      >
        {
          optionsData.map((item, index) => (
            <DragResizeRotate
              key={index}
              data={item}
              // setDataFn={setOptionsData}
              setData={(data) => {
                const lastX = data.node.position.x
                const lastY = data.node.position.y
                draggableStop({ lastX, lastY })
              }}
              draggableFlag={item.draggableFlag}
              myStyle={{
                backgroundImage: `url(${myImageItem.option[index]?.default?.url || ''})`,
                backgroundSize: 'cover'
              }}
              myClassName={`option${index}`}
              resizable={false}
              rotatable={false}
            >
              <div className={style.richTextItemView} style={{
                ...customStyleMap['global_option'],
                lineHeight: `${item.transform?.size?.height}px`,
                zIndex: 2
              }}>
                <Editor
                  customStyleMap={customStyleMap}
                  editorState={item.previewEditorState}
                  onChange={() => false}
                  readOnly={true}
                />
              </div>
              <div className={style.richTextItemView} style={{
                ...customStyleMap['global_option'],
                lineHeight: `${item.transform?.size?.height}px`,
                zIndex: 1
              }}>
                <Editor
                  customStyleMap={strokeCustomStyleMap}
                  editorState={item.previewEditorState}
                  onChange={() => false}
                  readOnly={true}
                />
              </div>
            </DragResizeRotate>
          ))
        }
      </DragResizeRotate>
    </>
    return dom
  }, [parentLayerOptions, myData, timerData, timerDraggableFlag, timerStyle, timerText, draggableFlag, optionsData, myImageItem.option, draggableStop, customStyleMap])
  
  return (
    <>
      <Modal
      okText={text.confirm}
      cancelText={text.cancel}
      open={open}
      onOk={onMyOk} 
      centered
      onCancel={onCancel}
      title={text.popupText177}
      width={1048}
      maskClosable={false}
    > 
      <Form>
        <Flex className={`${style.modalContent} ${style.flexContent} ${style.optionsGroupContent} optionsGroupPopupContent`}>
          <div className={style.left}>
            <PreviewComponent 
              focusEvent={focusEvent}
              parentLayerOptions={parentLayerOptions} 
              textStyleOptions={textStyleOptions}
              previewList={myPreviewList}
              thatMyKey={thatMyKey}
            >
              { preview }
            </PreviewComponent>
            
            <div>
              <p className={style.subTitle}><span>{text.popupText163}</span></p>
              <div className={style.scrollLeft}>
                <Flex gap='small'>
                  <Form.Item className='flexChild' label={text.option}>
                    <Select
                      value={formData.currentOption}
                      onChange={currentOptionChange}
                      options={selectOptions}
                      className={style.defaultSelect}
                    ></Select>
                  </Form.Item>
                  <Form.Item className='flexChild' label={text.option + (formData.currentOption+1) + text.popupText47}>
                    {/* <Select
                      onChange={optionsClickChange}
                      value={optionsData[formData.currentOption].node.onClick}
                      options={functionOptions}
                      className={style.defaultSelect}
                    ></Select> */}
                    <Select 
                        open={listenSelectOpen} 
                        value={optionsData[formData.currentOption]?.node?.onClick}
                        onChange={optionsClickChange}
                        labelRender={labelRender} 
                        className={style.defaultSelect}
                        onDropdownVisibleChange={(open) => setListenSelectOpen(open)} 
                        options={functionOptions} 
                        dropdownRender={(menu) => <>
                          {menu}<Button block type="primary" onClick={() => { add('Function'); setListenSelectOpen(false) }}><PlusOutlined />{text.popupText121}</Button>
                        </>} 
                      />
                  </Form.Item>
                </Flex>
                <Flex className={`${style.myFormItem} ${style.optionMyFormItem}`}>
                  <div className={style.label}>{ text.option + (formData.currentOption+1) + text.popupText180 }：</div>
                  <div className='flex1'>
                    <RichText 
                      myStyle={{  
                        ...customStyleMap['global_option'],
                      }}
                      textStyleOptions={textStyleOptions} 
                      customStyleMap={customStyleMap}
                      myText={currentOptionText}
                      flag='option'
                      editorOnBlur={editorOnBlur}
                      editorOnChange={() => false}
                      add={add}
                    >
                    </RichText>
                  </div>
                  
                </Flex>
                <Flex className={style.myFormItem}>
                  <Flex>
                    <div className={style.label}>
                      {text.option + (formData.currentOption+1) + text.popupText45}： 
                    </div>
                    <MyUpload
                      myStyle={{ width: 111 }}
                      selectImg={selectImg}
                      imageItem={myImageItem.option[formData.currentOption]?.default}
                      imgFlag={1}
                      setMyImageItemFlag={setMyImageItemFlag}
                      deleteImage={deleteImage}
                    >
                      {text.popupText49}
                    </MyUpload>
                  </Flex>
                  <Flex>
                    {/* 悬停态 */}
                    <div className={style.label}>
                      {text.option + (formData.currentOption+1) + text.popupText290}：
                    </div>
                    <MyUpload
                      myStyle={{ width: 111 }}
                      selectImg={selectImg}
                      imageItem={myImageItem.option[formData.currentOption]?.hover}
                      imgFlag={6}
                      setMyImageItemFlag={setMyImageItemFlag}
                      deleteImage={deleteImage}
                    >
                      {text.popupText291}
                    </MyUpload>
                  </Flex>
                </Flex>
                  <Flex className={style.myFormItem}>
                    {/* 点击态 */}
                    <Flex>
                      <div className={style.label}>
                        {text.option + (formData.currentOption + 1) + text.popupText46}：
                      </div>
                      <MyUpload
                        myStyle={{ width: 111 }}
                        selectImg={selectImg}
                        imageItem={myImageItem.option[formData.currentOption]?.click}
                        imgFlag={2}
                        setMyImageItemFlag={setMyImageItemFlag}
                        deleteImage={deleteImage}
                      >
                        {text.popupText50}
                      </MyUpload>
                    </Flex>
                  </Flex>
                <Flex>
                  <Form.Item className={`${style.location} relative flexChild`} label={text.option + (formData.currentOption+1) + text.location}>
                    <Flex>
                      <AppInputNumber onChange={optionPositionXChange} value={optionsData[formData.currentOption]?.node?.position?.x} className={classNames(style.myInput,'flex1')} max={9999} suffix="px"></AppInputNumber>
                      <AppInputNumber onChange={optionPositionYChange} value={optionsData[formData.currentOption]?.node?.position?.y} className={'flex1'} max={9999} suffix="px"></AppInputNumber>
                    </Flex>
                    <Flex className={style.groupTip}>
                      <div className={`${style.tip}`}>X</div>
                      <div className={`${style.tip}`}>Y</div>
                    </Flex>
                  </Form.Item>
                  <div className='flexChild'></div>
                </Flex>
                  <Form.Item className={`${style.myFormItem} flexChild`} label={text.option + (formData.currentOption+1) + text.popupText181}>
                    <Flex align='center'>
                      <Checkbox checked={formData.showOptions[formData.currentOption].isShow} onChange={isShowChange}>{ text.enable }</Checkbox>
                      { formData.showOptions[formData.currentOption].isShow && <Button className='flex1' onClick={showSetConditionModal}>{ optionsData[formData.currentOption]?.node?.active_condition?.condition_func || text.popupText113 }</Button> }
                    </Flex>
                  </Form.Item>
                  <Form.Item className={`${style.myFormItem} flexChild`} label={text.option + (formData.currentOption+1) + text.pay}>
                    <Flex align='center'>
                      <Checkbox checked={formData.isPay} onChange={isPayChange}>{ text.enable }</Checkbox>
                      {
                        formData.isPay &&
                        <Select
                          className='flex1'
                          value={optionsData[formData.currentOption]?.productId || text.message27}
                          onChange={payChange}
                          options={goodsList}
                          placeholder={text.message27}
                        >
                        </Select>
                      }
                    </Flex>
                  </Form.Item>
              </div>
              
            </div>
          </div>
          <div className={style.right}>
            <p className={style.subTitle}><span>{text.popupText4}</span></p>
            <Form.Item
              label={text.popupText26}
              required={true}
              rules={[{required: true, message: ''}]}
            >
              <Input value={myData.tab.name} onChange={nameChange} className={style.defaultInput}></Input>
            </Form.Item>
            <Form.Item label={text.popupText27}>
              <AppInputNumber onChange={zIndexChange} className={style.defaultInput} value={myData.node.index} max={99999}></AppInputNumber>
            </Form.Item>
            <Form.Item label={text.popupText28}>
              <Select
                value={myData.in_node_name === '' ? 'window' : myData.in_node_name}
                onChange={parentLayerChange}
                options={parentLayerOptions.filter((item:any)=>item.data?.myType !== 'ScrollView')}
                className={style.defaultSelect}
              />
            </Form.Item>
            <Form.Item className={`${style.location} relative flexChild`} label={text.location}>
              <Flex>
                <AppInputNumber onChange={(x) => { setMyData(old => ({ ...old, node: { ...old?.node, position:{...old?.node?.position,x} } })) }} value={myData.node.position.x} className={classNames(style.myInput,'flex1')} max={9999} suffix="px"></AppInputNumber>
                <AppInputNumber onChange={(y) => { setMyData(old => ({ ...old, node: { ...old?.node, position:{...old?.node?.position,y} } })) }} value={myData.node.position.y} className={'flex1'} max={9999} suffix="px"></AppInputNumber>
              </Flex>
              <Flex className={style.groupTip}>
                <div className={`${style.tip}`}>X</div>
                <div className={`${style.tip}`}>Y</div>
              </Flex>
            </Form.Item>
            <Form.Item label={text.size}>
              <Flex>
                <AppInputNumber min={0} onChange={sizeWidthChange} value={myData.transform.size.width} className={classNames(style.myInput,'flex1')} max={99999} suffix="px"></AppInputNumber>
                <AppInputNumber min={0} onChange={sizeHeightChange} value={myData.transform.size.height} className={'flex1'} max={99999} suffix="px"></AppInputNumber>
              </Flex>
              <Flex className={style.groupTip}>
                <div className={`${style.tip}`}>{text.width}</div>
                <div className={`${style.tip}`}>{text.height}</div>
              </Flex>
            </Form.Item>
            <Form.Item label={text.anchorPoint}>
              <Flex>
                <AppInputNumber precision={1} step={0.1} onChange={anchorPointXChange} value={myData.transform.anchor.x} max={99999} className={classNames(style.myInput,'flex1')}></AppInputNumber>
                <AppInputNumber precision={1} step={0.1} onChange={anchorPointYChange} value={myData.transform.anchor.y} max={99999} className={'flex1'}></AppInputNumber>
              </Flex>
              <Flex className={style.groupTip}>
                <div className={`${style.tip}`}>X</div>
                <div className={`${style.tip}`}>Y</div>
              </Flex>
            </Form.Item>
            {/* 旋转角度 */}
            <Form.Item label={text.popupText243}>
              <AppInputNumber value={myData?.node?.rotation?.z || 0} onChange={(z) => { setMyData(old => ({ ...old, node: { ...old?.node, rotation: { ...old?.node?.rotation, z } } })) }} suffix='°' />
            </Form.Item>
            <Form.Item label={text.option + text.count}>
              <AppInputNumber onBlur={optionNumBlur} onChange={optionNumChange} value={formData.optionNum} max={10} className={`${style.defaultInput}`}></AppInputNumber>
            </Form.Item>
            <Form.Item label={text.popupText372}>
              <Switch checked={myData.isAlphaHit} onChange={isAlphaHitChange} />
            </Form.Item>
            <p className={style.subTitle}><span>{text.popupText182}</span></p>
            <Form.Item label={text.popupText182}>
              <Checkbox checked={myData.isUseTimer} onChange={isUseTimerChange}>{ text.enable }</Checkbox>
            </Form.Item>
            {
              myData.isUseTimer
              && <>
                <Form.Item label={text.popupText183}>
                  <AppInputNumber onChange={timeNumChange} value={timerData.time} max={600} suffix='s' className={`${style.defaultInput}`}></AppInputNumber>
                </Form.Item>
                <Form.Item label={text.popupText184}>
                  <Select onChange={timingStyleChange} value={timerData.styleType} options={timingStyleOptions} className={style.defaultSelect}></Select>
                </Form.Item>
                {
                  timerData.styleType === 1
                  && <>
                    <Flex className={style.myFormItem}>
                      <div className={style.label}>
                        {text.popupText190}： 
                      </div>
                      <MyUpload
                        myStyle={{ width: 103 }}
                        selectImg={selectImg}
                        imageItem={myImageItem.timer?.activeBg}
                        imgFlag={3}
                        setMyImageItemFlag={setMyImageItemFlag}
                        deleteImage={deleteImage}
                      >
                        {text.popupText190}
                      </MyUpload>
                    </Flex>
                    <Flex className={style.myFormItem}>
                      <div className={style.label}>
                        {text.popupText191}： 
                      </div>
                      <MyUpload
                        myStyle={{ width: 103 }}
                        selectImg={selectImg}
                        imageItem={myImageItem.timer?.bg}
                        imgFlag={4}
                        setMyImageItemFlag={setMyImageItemFlag}
                        deleteImage={deleteImage}
                      >
                        {text.popupText191}
                      </MyUpload>
                    </Flex>
                  </>
                }
                {
                  timerData.styleType === 2
                  && <>
                    <Form.Item label={text.popupText186}>
                      <Flex>
                        <ColorPicker
                          format='rgb'
                          value={colorRgb}
                          onChange={colorChange}
                        >
                          <div className={`${style.colorPickerBox} ${style.item}`}>
                            <div className={`${style.colorPicker} ${style.item}`} style={{ background: timerData.color }}></div>
                          </div>
                        </ColorPicker>
                        <AppInputNumber onChange={timerDataChange} value={timerData.fontSize} className={style.samllInput} suffix='px'></AppInputNumber>
                      </Flex>
                    </Form.Item>
                    <Form.Item label={text.size}>
                      <AppInputNumber onChange={timerSizeWidthChange} value={timerData.transform.size.width} className={`${style.smallInput} ${style.myInput}`} max={99999} suffix="px"></AppInputNumber>
                      <AppInputNumber onChange={timerSizeHeightChange} value={timerData.transform.size.height} className={`${style.smallInput}`} max={99999} suffix="px"></AppInputNumber>
                      <Flex className={style.groupTip}>
                        <div className={`${style.tip}`}>{text.width}</div>
                        <div className={`${style.tip}`}>{text.height}</div>
                      </Flex>
                    </Form.Item>
                  </>
                }
                {
                  timerData.styleType !== 0
                  && <>
                    <Form.Item className={`${style.location} relative flexChild`} label={text.location}>
                      <Flex>
                        <AppInputNumber onChange={timerPositionXChange} value={timerData.node.position.x} className={classNames(style.myInput,'flex1')} max={9999} suffix="px"></AppInputNumber>
                        <AppInputNumber onChange={timerPositionYChange} value={timerData.node.position.y} className={'flex1'}  max={9999} suffix="px"></AppInputNumber>
                      </Flex>
                      <Flex className={style.groupTip}>
                        <div className={`${style.tip}`}>X</div>
                        <div className={`${style.tip}`}>Y</div>
                      </Flex>
                    </Form.Item>
                  </>
                }
                <Form.Item label={text.popupText185}>
                  <Select
                    onChange={timeroverFuncChange}
                    value={timerData.overFunc}
                    options={functionOptions}
                    className={style.defaultSelect}
                  />
                </Form.Item>
              </>
            }
            <p className={style.subTitle}><span>{ text.configText7 }</span></p>
                <Form.Item label={text.configText7}>
                  <Checkbox checked={myData.isSound} onChange={isSoundOnChange}>{text.enable}</Checkbox>
                </Form.Item>
                {
                  myData.isSound &&
                  <div>
                    <Form.Item label={text.sound}>
                      <Flex>
                        <p className={`${style.soundName} ellipsis`}>
                          {myImageItem.sound.name}
                        </p>
                        <Button onClick={() => {handleBtnBg(5)}} size='small'>{text.modify}</Button>
                      </Flex>
                    </Form.Item>
                    <Form.Item label={text.volume}>
                      <Flex>
                        <Slider
                          className={style.smallSlider}
                          min={1}
                          max={99}
                          onChange={volumeChangeComplete}
                          value={myData.click_sound_volume}
                        />
                        <AppInputNumber
                          className={style.myInputSmall} 
                          onChange={volumeChange}
                          value={myData.click_sound_volume} 
                          min={1} max={99}>
                        </AppInputNumber>
                      </Flex>
                    </Form.Item>
                  </div>
                }
          </div>
        </Flex>
      </Form>
    </Modal>
    {isModalUITemplateFlag && <UITemplateModal selectImg={selectImg} flag={5} open={isModalUITemplateFlag} onOk={handleUITemplateOk} onCancel={handleUITemplateCancel}></UITemplateModal>}
    {isModalSetConditionFlag && <SetConditionModal flag={-1} partVarOptions={partVarOptions} open={isModalSetConditionFlag} data={optionsData[formData.currentOption]} onOk={handleSetConditionOk} onCancel={handleSetConditionCancel} />}
    </>

  )
}