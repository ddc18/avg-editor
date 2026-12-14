'use client'

import style from '../../page.module.scss';
import { Modal, Flex, Form, Input, Select, Switch, Button } from 'antd';
import type { InputNumberProps } from 'antd';
import { PlusOutlined } from '@ant-design/icons';
import React, { useContext, useState, useEffect, useCallback, useMemo } from 'react';
import { LanguageContext } from '@/app/context/languageContext';
import type { InputModuleProps, InputModuleData, ImgSelectProps, EventItem } from '@/types/modalType';
import SelectVarModal from '../../commonModal/SelectVarModal';
import SelectArrModal from '../../commonModal/SelectArrModal';
import { inputModuleDefaultData, editBoxItemDefaultData, inputBoxBtnDefaultData, resourceDefaultData } from '@/common/defaultData';
import { isNotEmptyObject, createUuid, getResourcebyIds, deepMerge, formatObjItem } from '@/common/index';
import type { RootState } from "@/lib/store";
import { useAppSelector, useAppDispatch } from "@/lib/hooks";
import { updateQuickCreate } from '@/lib/features/home/homeSlice';
import PreviewComponent from '../../commonComponent/PreviewComponent';
import AppInputNumber from '@/app/components/appInputNumber';
import MyUpload from '@/app/components/myUpload';
import DragResizeRotate from '@/app/components/draggableOrResize/DragResizeRotate';
import classNames from 'classnames';

export default function InputModal(props: InputModuleProps<InputModuleData | { tab: { name: string; }; key: string; }>) {
  const { partVarOptions, parentLayerOptions, functionOptions, previewList, data, open, onOk, onCancel, textStyleOptions, addFunction } = props;
  const config = useAppSelector((state:RootState) => state.config);
  const home = useAppSelector((state:RootState) => state.home);
  const dispatch = useAppDispatch();
  const [myData, setMyData] = useState(inputModuleDefaultData);
  const [inputsData, setInputsData] = useState([{ 
    ...editBoxItemDefaultData, 
    draggableFlag: false,
  }]);
  const [confirmBtnData, setConfirmBtnData] = useState(inputBoxBtnDefaultData);
  const [isModalSelectVarFlag, setIsModalSelectVarFlag] = useState(false);
  const [isModalSelectArrFlag, setIsModalSelectArrFlag] = useState(false);
  const text = useContext(LanguageContext);
  const [inputOptions, setInputOptions] = useState([
    { value: 1, label: text.common2Btn6 + '1'}
  ]);
  const [formData, setFormData] = useState({
    inputNum: 1,    //input 数量
    inputItem: 1,   // input当前index+1
  })
  const [myImageItem, setMyImageItem] = useState<{
    default: ImgSelectProps;
    click: ImgSelectProps;
    hover: ImgSelectProps;
  }>({
    default: config?.data.confirmBtn.default,
    click: config?.data.confirmBtn.click,
    hover: config?.data.confirmBtn.hover,
  });
  const [myImageItemFlag, setMyImageItemFlag] = useState<number | string>(1);
  const [myPreviewList, setMyPreviewList] = useState(previewList);
  const [draggableFlag, setDraggableFlag] = useState(true);
  const [btnDraggableFlag, setBtnDraggableFlag] = useState(false);
  const [listenSelectOpen, setListenSelectOpen] = useState(false);

  const thatMyKey = useMemo(() => {
    return myData.key
  }, [myData.key]);
  const myTextStyleOptions = useMemo(() => {
    let newList = [...textStyleOptions];

    newList.unshift({ value: 'global_text', label: text.popupText41, name: 'global_text' },);
    console.log('-----newList: ', newList);
    return newList
  }, [text.popupText41, textStyleOptions]);
  const labelRender = useCallback((props: any) => <Flex style={{ width: '100%' }} align="center" justify="center">{props.value ? (props.value === props.key ? props.label : <span title={props.value}>{ props.value }</span>) : <span style={{ opacity: 0.4 }}>{text.not}</span>}</Flex>, [text.not])
  
  const init = useCallback(async (idList: string[]) => {
    const ids = idList.filter(item => !!item).join(',');
    if (!ids) return
    try {
      const res = await getResourcebyIds(idList)
      const defaultImg= res[idList[0]] || myImageItem.default;
      const clickImg= res[idList[1]] || myImageItem.click;
      const hoverImg= res[idList[2]] || myImageItem.hover;
      setMyImageItem({
        default: defaultImg,
        click: clickImg,
        hover:hoverImg
      });
      setConfirmBtnData(obj => ({
        ...obj,
        transform: {
          ...obj.transform,
          size: {
            width: defaultImg.width,
            height: defaultImg.height
          }
        },
        button: {
          ...obj.button,
          nRes_id: `$${defaultImg.id}`,
          pRes_id: `$${clickImg.id}`,
          hRes_id: `$${hoverImg.id}`,
        }
      }))
    } catch (error) {
      console.error('----group rename error', error);
      return false;
    }
  }, [myImageItem])

  useEffect(() => {
    console.log('-----data 变化', data);
    if(data && isNotEmptyObject(data) && data.key) {
      let thatData = data as InputModuleData;
      // const thatEditBoxGroup = thatData?.editBoxGroup || inputModuleDefaultData.editBoxGroup;
      const thatMergeData = deepMerge({...inputModuleDefaultData}, thatData, editBoxItemDefaultData);
      const thatEditBoxGroup = thatMergeData.editBoxGroup;

      setMyData(thatMergeData);
      setInputsData([...thatEditBoxGroup].map(item => {
        if(item.editBox.saveValueFunc) {
          const thatValue = formatObjItem(item.editBox.saveValueFunc);
          console.log('-----输入框', thatValue);
          let varTypeName;

          switch (thatValue.varTypeName) {
            case '1':
              varTypeName = thatValue.type === 1 ? 'var_sample' : thatValue.type === 2 ? 'array_sample' : '';
              break;
            case '2':
              varTypeName = thatValue.type === 1 ? 'var_forver' : thatValue.type === 2 ? 'array_forver' : '';
              break;
            case '3':
              varTypeName = '';
              break;
          }
          item.editBox.var_typeName = varTypeName;
          item.editBox.var_groupName = thatValue.typeGroup;
          item.editBox.var_valueName = thatValue.typeKey;
          item.editBox.var_valueOrArray = thatValue.type === 3 ? 1 : thatValue.type;
        } else {
          if(item.editBox.var_valueName) {
            item.editBox.saveValueFunc = !item.editBox.var_typeName 
                                        ? item.editBox.var_valueName 
                                        : item.editBox.var_valueOrArray === 1
                                          ? `win.${item.editBox.var_typeName}.${item.editBox.var_groupName}.${item.editBox.var_valueName}`
                                          : `win.${item.editBox.var_typeName}.${item.editBox.var_groupName}[${item.editBox.var_valueName}]`
          }
        }
        return {
          ...item,
          draggableFlag: false
        }
      }));
      setConfirmBtnData(thatMergeData.confirmButton);
      setFormData({
        inputItem: 1,
        inputNum: thatEditBoxGroup.length
      });

      let list = [];

      for(let i = 0, len = thatEditBoxGroup.length; i < len; i++) {
        const suffix = i+1;

        list.push({
          value: suffix,
          label: text.common2Btn6 + suffix
        });
      }
      setInputOptions(list);

      init([
        thatData?.confirmButton?.button?.nRes_id?.replace?.('$', ''),
        thatData?.confirmButton?.button?.pRes_id?.replace?.('$', ''),
        thatData?.confirmButton?.button?.hRes_id?.replace?.('$', ''),
      ]);
    } else {
      setMyData({
        ...inputModuleDefaultData,
        key: createUuid(),
        tab: {
          ...inputModuleDefaultData.tab,
          name: data.tab?.name || 'input'
        },
      });
      setMyImageItem({
        default: config.data?.confirmBtn?.default || resourceDefaultData,
        click: config.data?.confirmBtn?.click || resourceDefaultData,
        hover: config.data?.confirmBtn?.hover || resourceDefaultData,
      });
      const imageItem = myImageItem?.default;
      setConfirmBtnData(obj => ({
        ...obj,
        node: {
          ...obj.node,
          position: {
            ...obj.node.position,
            x: Number((myData.transform?.size?.width * 0.5 - (imageItem?.width * 0.5)).toFixed()),
            y: Number(((myData.transform?.size?.height * 0.5) - (imageItem?.height * 0.5)).toFixed())
          },
        },
        transform: {
          ...obj.transform,
          size: {
            width: imageItem?.width || 200,
            height: imageItem?.height || 50
          }
        },
        button: {
          ...obj.button,
          nRes_id: imageItem?.id ? `$${imageItem?.id}` : '',
          pRes_id: myImageItem?.click?.id ? `$${myImageItem?.click?.id}` : '',
          hRes_id: myImageItem?.hover?.id ? `$${myImageItem?.hover?.id}` : '',
        }
      }))
      inputNumFn(1, 'init');
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [data])
  useEffect(() => {
    let thatPreviewList: EventItem[] = [];

    if(data && isNotEmptyObject(data) && data.key) {
      thatPreviewList = [...previewList].map(item => {
        if(item.key === myData.key) {
          item = {
            ...myData,
            editBoxGroup: inputsData,
            confirmButton: confirmBtnData
          }
        }
        return item
      })
    } else {
      thatPreviewList = [ ...previewList, myData ];
    }

    console.log('-------newList: ', thatPreviewList);
    setMyPreviewList(thatPreviewList);
  }, [confirmBtnData, data, inputsData, myData, previewList]);

  // myDraggable callback
  const draggableStop = useCallback((position: {lastX: number; lastY: number;}) => {
    console.log('-------position stop', position, formData.inputItem);
    const newList = [...inputsData].map((item, index) => {
      if(index === (formData.inputItem-1)) {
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

    setInputsData(newList)
  }, [formData.inputItem, inputsData])

  const inputNumFn = (num: number, flag?: string) => {
    let newList = flag ? [] : [...inputsData];
    let newListLen = newList.length;
    let newInputOptionList = flag ? [] : [...inputOptions];
    const layerHeight = (120 + (50 * (num - 1)));
    
    console.log('-------inputNumFn:', num, newListLen)

    if(newListLen === num) {
      return false;
    } else if(newListLen < num) {
      let i = newListLen;

      while(i < num) {
        newList.push({
          ...editBoxItemDefaultData,
          draggableFlag: false
        });
        newInputOptionList.push({ value: i+1, label: text.common2Btn6 + (i+1) });
        i++
      }
    } else {
      let i = 0;
      let len = newListLen - num;

      while(i < len) {
        newList.pop();
        newInputOptionList.pop();
        i++;
      }
    }

    newList = newList.map((item, index) => {
      return {
        ...item,
        node: {
          ...editBoxItemDefaultData.node,
          position: {
            ...editBoxItemDefaultData.node.position,
            y: (-(layerHeight * 0.5  - (20 + (50 * index))))
          }
        }
      }
    })
    console.log('-------layerHeight: ', layerHeight)
    setMyData(obj => ({
      ...obj,
      transform: {
        ...obj.transform,
        size: {
          ...obj.transform.size,
          height: layerHeight
        }
      }
    }));
    setInputsData(newList);
    setInputOptions(newInputOptionList);
  }
  const updateEditBoxGroup = (target: string, value: string | number | object) => {
    console.log('-----myData:', myData);
    const newEditBoxGroup = [...inputsData].map((editBox, index) => {
      console.log('------editBox: ', editBox)
      if (index === (formData.inputItem-1)) {
        return {
          ...editBox,
          editBox: {
            ...editBox.editBox,
            [target]: value
          }
        };
      } else {
        return editBox;
      }
    });

    return newEditBoxGroup;
  }

  const inputItemOnChange = (value: number) => {
    setFormData({
      ...formData,
      inputItem: value
    })

    let newList = [...inputsData];

    newList = newList.map((item, index) => {
      if(index === value-1) {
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
    setInputsData(newList);
  }
  const typeOnChange = (value: number) => {
    let newList = updateEditBoxGroup('var_valueOrArray', value);

    setInputsData(newList);
  }
  const placeholderOnChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    let newList = updateEditBoxGroup('placeholder', e.target.value);

    setInputsData(newList);
  }
  const inputPositionXChange: InputNumberProps['onChange'] = (value) => {
    const myValue = value ? +value : 0;

    const newEditBoxGroup = inputsData.map((editBoxItem, index) => {
      if (index === (formData.inputItem-1)) {
        return {
          ...editBoxItem,
          editBox: {
            ...editBoxItem.editBox,
          },
          node: {
            ...editBoxItem.node,
            position: {
              ...editBoxItem.node.position,
              x: myValue
            }
          }
        };
      } else {
        return editBoxItem;
      }
    });

    setInputsData(newEditBoxGroup);
  }
  const inputPositionYChange: InputNumberProps['onChange'] = (value) => {
    const myValue = value ? +value : 0;

    const newEditBoxGroup = [...inputsData].map((editBoxItem, index) => {
      console.log('------editBox: ', editBoxItem)
      if (index === (formData.inputItem-1)) {
        return {
          ...editBoxItem,
          editBox: {
            ...editBoxItem.editBox,
          },
          node: {
            ...editBoxItem.node,
            position: {
              ...editBoxItem.node.position,
              y: myValue
            }
          }
        };
      } else {
        return editBoxItem;
      }
    });

    setInputsData(newEditBoxGroup);
  }
  const textStyleOnChange = (value: string) => {
    let newList = updateEditBoxGroup('inputStyle', value);

    setInputsData(newList);
  }
  const minInputOnChange: InputNumberProps['onChange'] = (value) => {
    const myValue = value ? +value : 0;
    let newList = updateEditBoxGroup('minLength', myValue);

    setInputsData(newList);
  }
  const maxInputOnChange: InputNumberProps['onChange'] = (value) => {
    const myValue = value ? +value : 0;
    let newList = updateEditBoxGroup('maxLength', myValue);

    setInputsData(newList);
  }

  const nameChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setMyData((obj) => ({...obj, tab: {...obj.tab, name: e.target.value}}));
  }
  const zIndexChange: InputNumberProps['onChange'] = (value) => {
    const myValue = value ? +value : 0;
    setMyData((obj) => ({...obj, node: {...obj.node, index: myValue}}));
  }
  const positionXChange: InputNumberProps['onChange'] = (value) => {
    const myValue = value ? +value : 0;
    console.log('---positionx', myValue);
    setMyData((obj) => ({ ...obj, node: {...obj.node, position: {x: myValue, y: obj.node.position.y}} }));
  }
  const positionYChange: InputNumberProps['onChange'] = (value) => {
    const myValue = value ? +value : 0;
    setMyData((obj) => ({ ...obj, node: {...obj.node, position: {x: obj.node.position.x, y: myValue}} }));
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
  const switchChange = (value: boolean) => {
    setMyData((obj) => ({ ...obj, node: {...obj.node, active: value} }));
  }
  const sizeWidthChange: InputNumberProps['onChange'] = (value) => {
    // setData((obj: InputModuleData) => ({...obj, size: {width: value, height: obj.size.height}}));
    console.log('---sizewidthchange', value);
    const myValue = value ? +value : 0;
    setMyData((obj) => ({ ...obj, transform: {...obj.transform, size: {width: myValue, height: obj.transform.size.height}} }));
  }
  const sizeHeightChange: InputNumberProps['onChange'] = (value) => {
    const myValue = value ? +value : 0;
    setMyData((obj) => ({ ...obj, transform: {...obj.transform, size: {width: obj.transform.size.width, height: myValue}} }));
  }

  const inputNumOnChange: InputNumberProps['onChange'] = (value) => {
    const myValue = value !== '0' && value ? +value : 1;
    
    if(!myValue) return false;
    setFormData({
      ...formData,
      inputNum: myValue
    });
  }
  const inputNumBlur = (e: any) => {
    const value = e.target.value !== '0' && e.target.value ? e.target.value : 1;

    inputNumFn(value);
  }
  const errTextStyleOnChange = (value: string) => {
    setMyData({
      ...myData,
      errorTipStyle: value
    });
  }
  const btnPositionXOnChange:InputNumberProps['onChange'] = (value) => {
    const myValue = value ? +value : 0;
    
    setConfirmBtnData(obj => ({
      ...obj,
      node: {
        ...obj.node,
        position: {
          x: myValue,
          y: obj.node.position.y
        }
      }
    }))
  }
  const btnPositionYOnChange:InputNumberProps['onChange'] = (value) => {
    const myValue = value ? +value : 0;
    
    setConfirmBtnData(obj => ({
      ...obj,
      node: {
        ...obj.node,
        position: {
          x: obj.node.position.x,
          y: myValue
        }
      }
    }))
  }

  const scaleChange: InputNumberProps['onChange'] = (value) => {
    let myValue = value ? +value : 0;

    setConfirmBtnData(obj => ({
      ...obj,
      node: {
        ...obj.node,
        scale: {
          ...obj.node.scale,
          x: myValue,
          y: myValue
        }
      }
    }))
  }
  const scaleBlur = (e: any) => {
    console.log('----e', e);
    let myValue = e.target.value ? +e.target.value : 0;
    console.log('-------myImageItem', myImageItem);
    setConfirmBtnData((obj) => ({
      ...obj, 
      node: {
        ...obj.node, 
        scale: {
          x: myValue,
          y: myValue
        }
      },
      transform: {
        ...obj.transform,
        size: {
          width: +((myImageItem.default.width * myValue / 100).toFixed()),
          height: +((myImageItem.default.height * myValue / 100).toFixed()),
        }
      }
    }));
  }
  useEffect(() => {
    const scale = Math.ceil((confirmBtnData.transform.size.width / myImageItem.default.width) * 100);
    // console.log('-------scale:', scale)
    setConfirmBtnData(obj => ({
      ...obj,
      node: {
        ...obj.node,
        scale: {
          ...obj.node.scale,
          x: scale,
          y: scale
        }
      }
    }))
  }, [confirmBtnData.transform.size, myImageItem]);

  useEffect(() => {
    console.log('--------监听functionOptions', functionOptions, '-----quick name: ', home.quickCreate);
    if(home.quickCreate) {
      setConfirmBtnData(obj => ({
        ...obj,
        node: {
          ...obj.node,
          onClick: home.quickCreate
        }
      }))
      dispatch(updateQuickCreate(''));
    }
  }, [dispatch, functionOptions, home.quickCreate]);

  const setClickChange = (value: string) => {
    setConfirmBtnData(obj => ({
      ...obj,
      node: {
        ...obj.node,
        onClick: value
      }
    }))
  }

  const showSelect = () => {
    if(inputsData[formData.inputItem-1].editBox.var_valueOrArray === 1) {
      showSelectVar()
    } else {
      showSelectArr()
    }
  }
  const showSelectVar = () => {
    setIsModalSelectVarFlag(true);
  }
  const handleSelectVarOk = () => {
    setIsModalSelectVarFlag(false);
  }
  const handleSelectVarCancel = () => {
    setIsModalSelectVarFlag(false);
  }
  const showSelectArr = () => {
    setIsModalSelectArrFlag(true);
  }
  const handleSelectArrOk = () => {
    setIsModalSelectArrFlag(false);
  }
  const handleSelectArrCancel = () => {
    setIsModalSelectArrFlag(false);
  }
  const selectVarItem = (params: {varTypeName: any;valueType: number, typeGroup: string, typeKey: string}) => {
    console.log('-------selectVarItem', params);
    const newEditBoxGroup = inputsData.map((editBox, index) => {
      if (index === (formData.inputItem-1)) {
        let varTypeName = '';

        switch (params.varTypeName) {
          case '1':
            varTypeName = 'var_sample'
            break;
          case '2':
            varTypeName = 'var_forever'
            break;
        }
        return {
          ...editBox,
          editBox: {
            ...editBox.editBox,
            var_typeName: varTypeName,
            var_groupName: params.typeGroup,
            var_valueName: params.typeKey,
            var_valueType: params.valueType,
            var_valueOrArray: 1,
            saveValueFunc: params.varTypeName != '3' ? `win.${varTypeName}.${params.typeGroup}.${params.typeKey}` : params.typeKey,
            
          }
        };
      } else {
        return editBox;
      }
    });

    setInputsData(newEditBoxGroup)
    setIsModalSelectVarFlag(false);
  }
  const selectArrItem = (params: { varTypeName: any; typeGroup: any; typeKey: any; valueType: number, }) => {
    console.log('-----selectArrItem', params);

    const newEditBoxGroup = inputsData.map((editBox, index) => {
      if (index === (formData.inputItem-1)) {
        let varTypeName = '';

        switch (params.varTypeName) {
          case '1':
            varTypeName = 'array_sample'
            break;
          case '2':
            varTypeName = 'array_forever'
            break;
        }
        
        return {
          ...editBox,
          editBox: {
            ...editBox.editBox,
            var_typeName: varTypeName,
            var_groupName: params.typeGroup,
            var_valueName: params.typeKey,
            var_valueType: params.valueType,
            var_valueOrArray: 2,
            saveValueFunc: `win.${varTypeName}.${params.typeGroup}[${params.typeKey}]`,
          }
        };
      } else {
        return editBox;
      }
    });

    setInputsData(newEditBoxGroup)
    setIsModalSelectArrFlag(false);
  }

  const updateMyImageItem = (key: string, data: any) => {
    setMyImageItem((obj: any) => ({
      ...obj,
      [key]: data
    }));
  };
  const updateConfirmBtnData = (resIdKey: string, data: any, flag: number, thatSize?: {width: number; height: number;}) => {
    setConfirmBtnData((obj) => ({
      ...obj,
      transform: {
        ...obj.transform,
        size: myImageItemFlag === 1 && thatSize ? thatSize : obj.transform.size,
      },
      button: {
        ...obj.button,
        [resIdKey+'Res_id']: `$${data?.id}`,
        [resIdKey+'Name']: flag === 9 ? data?.name : ''
      }
    }));
  };
  const selectImg = (data: ImgSelectProps, flag?: number) => {
    console.log('----data', data, '----flag', flag);
    const thatFlag = flag || 1;
    const size = {
      width: data.width,
      height: data.height
    };
    
    switch (myImageItemFlag) {
      case 1:
        console.log('-----是正常态');
        updateMyImageItem('default', data);
        updateConfirmBtnData('n', data, thatFlag, size);
        break;
      case 2:
        console.log('------点击态');
        updateMyImageItem('click', data);
        updateConfirmBtnData('p', data, thatFlag);
        break;
      case 3:
        updateMyImageItem('hover', data);
        updateConfirmBtnData('h', data, thatFlag);
        break;
    }
  }
  const deleteImage = (flag: number | string) => {
    switch (flag) {
      case 1:
        console.log('-----是正常态');
        updateMyImageItem('default', {...resourceDefaultData});
        updateConfirmBtnData('n', '', 1);
        break;
      case 2:
        console.log('------点击态');
        updateMyImageItem('click', {...resourceDefaultData});
        updateConfirmBtnData('p', '', 1);
        break;
      case 3:
        updateMyImageItem('hover', {...resourceDefaultData});
        updateConfirmBtnData('h', '', 1);
        break;
    }
  }

  const onMyOk = () => {
    onOk({
      ...myData,
      editBoxGroup: inputsData,
      confirmButton: confirmBtnData
    });
  }

  const focusEvent = (e: any) => {
    const isDraggable = (element: any, _className: string): boolean => {
      if (element.className.indexOf(_className) > -1) {
        return true;
      }
      if (element.parentElement) {
        return isDraggable(element.parentElement, _className);
      }
      return false;
    };
    console.log('-----isDraggable', e.target, isDraggable(e.target, 'inputGroupBox'))
    setDraggableFlag(isDraggable(e.target, 'inputGroupBox'));
    if(isDraggable(e.target, 'confrimBtnBox')) {
      setBtnDraggableFlag(true);
      setDraggableFlag(false);
    } else {
      setBtnDraggableFlag(false);
    }

    let newList = [...inputsData];
    newList = newList.map((item, index) => {
      if (isDraggable(e.target, `input${index}`)) {
        console.log('------点击的选项:', `input${index}`);
        // setFormData((prevFormData) => ({
        //   ...prevFormData,
        //   currentOption: index,
        // }));
        inputItemOnChange(index+1);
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
    setInputsData(newList);
  };

  const preview = useMemo(() => {

    const dom = <DragResizeRotate 
      data={myData} 
      setData={setMyData}
      myClassName='inputGroupBox'
      draggableFlag={draggableFlag}
      isEqualResize={false}
    >
      <>
        { inputsData.map((item, index) => (
          <DragResizeRotate
            key={index}
            myClassName={`input${index}`}
            data={item}
            setData={(data) => {
              const lastX = data.node.position.x
              const lastY = data.node.position.y
              draggableStop({ lastX, lastY })
            }}
            // setData={setInputsData}
            draggableFlag={item.draggableFlag}
            resizable={false}
            rotatable={false}
            // draggableStop={draggableStop}
          >
            <Input 
              style={{
                height: '100%',
                background: 'none'
              }}
              readOnly
              placeholder={item.editBox.placeholder || text.message15}>
            </Input>
          </DragResizeRotate>
        )) }
        <DragResizeRotate
          myStyle={{
            backgroundImage: `url(${myImageItem.default?.url || ''})`,
            backgroundSize: `cover`,
          }}
          myClassName='confrimBtnBox'
          data={confirmBtnData}
          setData={setConfirmBtnData}
          draggableFlag={btnDraggableFlag}
          isEqualResize={true}
          rotatable={false}
        >
        </DragResizeRotate>
        
      </>
    </DragResizeRotate>
    
    return dom
  }, [btnDraggableFlag, confirmBtnData, draggableFlag, draggableStop, inputsData, myData,  myImageItem.default?.url,text.message15])


  return (
    <>
      <Modal
        okText={text.confirm}
        cancelText={text.cancel}
        open={open}
        onOk={onMyOk} 
        onCancel={onCancel}
        title={text.popupText52}
        width={1048}
        maskClosable={false}
        centered
      > 
        <Form>
          <Flex className={`${style.modalContent} ${style.flexContent} ${style.inputContent}`}>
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
             
              <div>
                <p className={style.subTitle}><span>{text.popupText53}</span></p>
                  <Flex>
                    <div className={style.setUpLeft}>
                      <Form.Item label={text.common2Btn6}>
                        <Select
                          options={inputOptions}
                          value={formData.inputItem}
                          onChange={inputItemOnChange}
                        ></Select>
                      </Form.Item>
                      <Form.Item label={text.location + formData.inputItem}>
                        <Flex>
                          <AppInputNumber onChange={inputPositionXChange} value={inputsData[formData.inputItem - 1].node.position.x} className={classNames(style.myInput,'flex1')} max={99999} suffix="px"></AppInputNumber>
                          <AppInputNumber onChange={inputPositionYChange} value={inputsData[formData.inputItem - 1].node.position.y} className={'flex1'} max={99999} suffix="px"></AppInputNumber>
                        </Flex>
                        <Flex className={style.groupTip}>
                          <div className={`${style.tip}`}>X</div>
                          <div className={`${style.tip}`}>Y</div>
                        </Flex>
                      </Form.Item>
                      <Form.Item label={text.popupText59 + formData.inputItem}>
                        <Input onChange={placeholderOnChange} className={'w100p'} value={inputsData[formData.inputItem-1].editBox.placeholder} maxLength={50} placeholder={text.message15}></Input>
                      </Form.Item>
                      <p className={style.tipP}>*{text.popupText60}</p>
                    </div>
                    <div className={style.setUpRight}>
                      <Form.Item label={text.popupText57 + formData.inputItem}>
                        <Flex>
                          <Select
                            className={style.smallSelect}
                            options={[
                              { value: 1, label: text.dataBtn1 },
                              { value: 2, label: text.dataBtn2 },
                            ]}
                            value={inputsData[formData.inputItem-1].editBox.var_valueOrArray}
                            onChange={typeOnChange}
                          ></Select>
                          <Button onClick={showSelect} className={`${style.dataBox} ellipsis`}>
                            {
                              inputsData[formData.inputItem-1].editBox.var_valueOrArray === 1
                              ? inputsData[formData.inputItem-1].editBox.var_valueName ? inputsData[formData.inputItem-1].editBox.var_valueName : text.popupText62
                              : inputsData[formData.inputItem-1].editBox.var_groupName ? `${inputsData[formData.inputItem-1].editBox.var_groupName}[${inputsData[formData.inputItem-1].editBox.var_valueName}]` : text.popupText62
                            }
                          </Button>
                        </Flex>
                      </Form.Item>
                      <Form.Item label={text.chartBtn4 + formData.inputItem}>
                        <Select
                          placeholder={text.popupText51}
                          options={myTextStyleOptions}
                          value={inputsData[formData.inputItem-1].editBox.inputStyle}
                          onSelect={textStyleOnChange}
                        />
                        <Flex className={style.groupTip}>
                          <div className={`${style.tip}`}>&nbsp;</div>
                        </Flex>
                      </Form.Item>
                      {
                        inputsData[formData.inputItem-1].editBox.var_valueType === 2
                        ? <>
                            <Form.Item label={text.popupText63 + formData.inputItem}>
                              <AppInputNumber onChange={minInputOnChange} value={inputsData[formData.inputItem-1].editBox.minLength} className={`${style.smallInput} ${style.myInput}`} max={10} suffix={text.popupText68}></AppInputNumber>
                              <AppInputNumber onChange={maxInputOnChange} value={inputsData[formData.inputItem-1].editBox.maxLength} className={`${style.smallInput}`} max={10} suffix={text.popupText68}></AppInputNumber>
                            </Form.Item>
                            <p className={style.tipP}>*{text.popupText64}</p>
                          </>
                        : <div className={style.largeSpacing}></div>
                      }
                    </div>
                  </Flex>
              </div>
            </div>
            <div className={style.right}>
              <div>
                <p className={style.subTitle}><span>{text.popupText4}</span></p>
                <Form.Item
                  label={text.popupText26}
                  required={true}
                  rules={[{required: true, message: ''}]}
                >
                  <Input value={myData.tab.name} onChange={nameChange} className='w100p'></Input>
                </Form.Item>
                <Form.Item label={text.popupText27}>
                  <AppInputNumber onChange={zIndexChange} className={'w100p'} value={myData.node.index} max={99999}></AppInputNumber>
                </Form.Item>
                <Form.Item label={text.popupText28}>
                  <Select
                    value={myData.in_node_name === '' ? 'window' : myData.in_node_name}
                    onChange={parentLayerChange}
                    options={parentLayerOptions}
                  />
                </Form.Item>
                <Form.Item label={text.size}>
                  <Flex>
                    <AppInputNumber onChange={sizeWidthChange} value={myData.transform.size.width} className={classNames(style.myInput,'flex1')} max={99999} suffix="px"></AppInputNumber>
                    <AppInputNumber onChange={sizeHeightChange} value={myData.transform.size.height} className={'flex1'} max={99999} suffix="px"></AppInputNumber>
                  </Flex>
                  <Flex className={style.groupTip}>
                    <div className={`${style.tip}`}>{text.width}</div>
                    <div className={`${style.tip}`}>{text.height}</div>
                  </Flex>
                </Form.Item>
                <p className={style.tipP}>*{text.popupText61}</p>
                <Form.Item label={text.location}>
                  <Flex>
                    <AppInputNumber onChange={positionXChange} value={myData.node.position.x} className={classNames(style.myInput,'flex1')} max={99999} suffix="px"></AppInputNumber>
                    <AppInputNumber onChange={positionYChange} value={myData.node.position.y} className={'flex1'} max={99999} suffix="px"></AppInputNumber>
                  </Flex>
                  <Flex className={style.groupTip}>
                    <div className={`${style.tip}`}>X</div>
                    <div className={`${style.tip}`}>Y</div>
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
                <Form.Item label={text.popupText29}>
                  <Switch checked={myData.node.active} onChange={switchChange} />
                </Form.Item>
              </div>
              <div className='relative'>
                <p className={style.subTitle}><span>{text.popupText54}</span></p>
                <Form.Item label={text.popupText55}>
                  <AppInputNumber onBlur={inputNumBlur} onChange={inputNumOnChange} className={'w100p'} value={formData.inputNum} min={1} max={10}></AppInputNumber>
                </Form.Item>
                <Form.Item className={`relative`} label={text.popupText56}>
                  <Select
                    placeholder={text.popupText51}
                    options={myTextStyleOptions}
                    value={myData.errorTipStyle}
                    onSelect={errTextStyleOnChange}
                  />
                </Form.Item>
              </div>
              <div className='relative'>
                <p className={style.subTitle}><span>{text.popupText53}</span></p>
                <Form.Item label={text.popupText45} labelCol={{ span: 24}} wrapperCol={{span:24}}>
                  <MyUpload
                    myStyle={{ width: 103 }}
                    selectImg={selectImg}
                    imageItem={myImageItem.default}
                    imgFlag={1}
                    setMyImageItemFlag={setMyImageItemFlag}
                    deleteImage={deleteImage}
                  >
                    {text.popupText49}
                  </MyUpload>
                </Form.Item>
                <Form.Item label={text.popupText290} labelCol={{ span: 24}} wrapperCol={{span:24}}>
                  <MyUpload
                    myStyle={{ width: 103 }}
                    selectImg={selectImg}
                    imageItem={myImageItem.hover}
                    imgFlag={3}
                    setMyImageItemFlag={setMyImageItemFlag}
                    deleteImage={deleteImage}
                  >
                    {text.popupText291}
                  </MyUpload>
                </Form.Item>
                <Form.Item label={text.popupText46} labelCol={{ span: 24}} wrapperCol={{span:24}}>
                  <MyUpload
                    myStyle={{ width: 103 }}
                    selectImg={selectImg}
                    imageItem={myImageItem.click}
                    imgFlag={2}
                    setMyImageItemFlag={setMyImageItemFlag}
                    deleteImage={deleteImage}
                  >
                    {text.popupText50}
                  </MyUpload>
                </Form.Item>
                {/* <Form.Item label={text.popupText47}>
                  <Select
                    placeholder='无'
                    // className={style.defaultSelect}
                  >
                    </Select>
                </Form.Item> */}
                <Form.Item label={text.location}>
                  <AppInputNumber onChange={btnPositionXOnChange} value={confirmBtnData.node.position.x} max={99999} className={`${style.smallInput} ${style.myInput}`}></AppInputNumber>
                  <AppInputNumber onChange={btnPositionYOnChange} value={confirmBtnData.node.position.y} max={99999} className={`${style.smallInput}`}></AppInputNumber>
                  <Flex className={style.groupTip}>
                    <div className={`${style.tip}`}>X</div>
                    <div className={`${style.tip}`}>Y</div>
                  </Flex>
                </Form.Item>
                <Form.Item
                  label={text.codeText3}
                >
                  <AppInputNumber 
                    max={99999}
                    className={'w100p'} 
                    value={confirmBtnData.node.scale.x} 
                    onChange={scaleChange}
                    onBlur={scaleBlur}
                  >
                </AppInputNumber>
                </Form.Item>

                <Form.Item label={text.popupText47}>
                  <Select 
                    open={listenSelectOpen} 
                    value={confirmBtnData.node.onClick || text.not}
                    onChange={setClickChange}
                    labelRender={labelRender} 
                    // className={style.defaultSelect}
                    onDropdownVisibleChange={(open) => setListenSelectOpen(open)} 
                    options={functionOptions} 
                    dropdownRender={(menu) => <>
                      {menu}<Button block type="primary" onClick={() => { addFunction(); setListenSelectOpen(false) }}><PlusOutlined />{text.popupText121}</Button>
                    </>} 
                  />
                  </Form.Item>
              </div>
            </div>
          </Flex>
        </Form>
      </Modal>

      {isModalSelectVarFlag && <SelectVarModal flag={'all'} partVarOptions={partVarOptions} selectVar={selectVarItem} open={isModalSelectVarFlag} onOk={handleSelectVarOk} onCancel={handleSelectVarCancel} />}
      {isModalSelectArrFlag && <SelectArrModal selectArr={selectArrItem} open={isModalSelectArrFlag} onOk={handleSelectArrOk} onCancel={handleSelectArrCancel} />}
    </>
  )
}