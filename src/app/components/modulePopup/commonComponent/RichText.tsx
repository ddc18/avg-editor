import style from './page.module.scss';
import Image from 'next/image';
import { Button, Flex, Select, Dropdown, Input, Popover, message } from 'antd';
import type { MenuProps } from 'antd';
import {
  CaretDownFilled
} from '@ant-design/icons'
import React, { useState, useMemo, useContext, useRef, useEffect } from 'react';
import { LanguageContext } from '@/app/context/languageContext';
import type { RichTextProps } from '@/types/modalType';
import { checkVarNameAble, createUuid, initVarOrArr, myClone, tagFormatArr } from '@/common';
import { LineHeightOptions } from '@/common/config';
import { 
  Editor,
  EditorState,
  Modifier,
  RichUtils,
  SelectionState,
  convertToRaw,
  ContentState,
} from 'draft-js';
import "draft-js/dist/Draft.css";
import SelectVarOrArrModal from '../commonModal/SelectVarOrArrModal';
import AlignIcon from '@/../public/images/align_to_left.png';
import classNames from 'classnames';
import SelectVarModal from '../commonModal/SelectVarModal';
import { useAppSelector, useAppDispatch } from '@/lib/hooks';
import type { RootState } from '@/lib/store';
import SelectI18nModal from './SelectI18nModal';
import { setI18nListApi } from '@/app/api/i18n';
import { updateI18n } from '@/lib/features/i18n/indexSlice';

function TextControlBox(props: { 
  lineHeight: number;
  setThatData: any;
}) {
  const { lineHeight, setThatData } = props;
  const [myTextBoxLineHeight, setMyTextBoxLineHeight] = useState(1);
  const text = useContext(LanguageContext);

  useEffect(() => {
    setMyTextBoxLineHeight(lineHeight);
  }, [lineHeight])

  const handleLevelAlign: MenuProps['onClick'] = (e: any) => {
    console.log('---e', e);
    setThatData({
      horizontalAlign: e.key
    })
  }
  const handleVerticalAlign: MenuProps['onClick'] = (e: any) => {
    console.log('---e', e);
    
    setThatData({
      verticalAlign: e.key
    })
  }
  const levelAlignMenu = {
    items: [
      { key: 'HorizontalTextAlignment.LEFT', label: text.popupText34 },
      { key: 'HorizontalTextAlignment.CENTER', label: text.popupText35 },
      { key: 'HorizontalTextAlignment.RIGHT', label: text.popupText36 }
    ],
    onClick: handleLevelAlign
  };
  const verticalAlignMenu = { 
    items: [
      { key: 'VerticalTextAlignment.TOP', label: text.popupText37 },
      { key: 'VerticalTextAlignment.CENTER', label: text.popupText35 },
      { key: 'VerticalTextAlignment.BOTTOM', label: text.popupText38 }
    ],
    onClick: handleVerticalAlign
  };

  const lineHeightChange = (value: number) => {
    setThatData({
      lineHeight: value
    });
  }

  return (
    <>
      <Flex className={style.itemList}>
        <div className={`${style.item}`}>
          <span className={style.label}>{text.direction}</span>
          <Select
            className={style.smallSelect}
            defaultValue={text.transverse}
            options={[
              {value: '1', label: text.transverse}
            ]}
          >
          </Select>
        </div>
        <Flex className={`${style.item}`}>
          <span className={style.label}>{text.alignment}</span>
          <Dropdown menu={ levelAlignMenu } trigger={['click']}>
            <div title={text.popupText39} className={`${style.iconGroup} relative`}>
              <Image className={style.icon} width={20} height={20} src={AlignIcon} alt="#"></Image>
              <CaretDownFilled className={style.downIcon} />
            </div>
          </Dropdown>
          <Dropdown menu={ verticalAlignMenu } trigger={['click']}>
            <div title={text.popupText40} className={`${style.iconGroup} relative`}>
              <Image className={`${style.icon2} ${style.icon}`} width={20} height={20} src={AlignIcon} alt="#"></Image>
              <CaretDownFilled className={style.downIcon} />
            </div>
          </Dropdown>
        </Flex>
        <div className={`${style.item}`}>
          <span className={style.label}>{text.lineHeight}</span>
          <Select value={myTextBoxLineHeight} onChange={lineHeightChange} className={style.spacingSelect} options={LineHeightOptions}></Select>
        </div>
      </Flex>
    </>
  )
}

function DialogControlBox(props: {
  myNameText: string;
  myNameTextBlur: any;
  setIsModalSelectVarFlag: any;
  openI18nModalFn: any;
}) {
  const { myNameText, myNameTextBlur, setIsModalSelectVarFlag, openI18nModalFn } = props;
  const text = useContext(LanguageContext);
  const [thatMyNameTextData, setThatMyNameTextData] = useState(text.roleName);

  useEffect(() => {
    setThatMyNameTextData(myNameText);
  }, [myNameText])

  const roleNameChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setThatMyNameTextData(e.target.value);
  }
  const roleNameBlur = (e: React.ChangeEvent<HTMLInputElement>) => {
    console.log('----e', e);
    myNameTextBlur(e.target.value);
  }
  const showSelectVarModal = () => {
    setIsModalSelectVarFlag(true);
  }
  return (
    <>
      <Flex className={style.dialogControl}>
        <div className={style.item}>
          <Input value={thatMyNameTextData} onChange={roleNameChange} onBlur={roleNameBlur} maxLength={10}></Input>
        </div>
        <Button onClick={() => openI18nModalFn(1)} className={style.myLinkBtn} size='small' type='link'>{ text.dialogText2 }</Button>
        <Button onClick={showSelectVarModal} className={style.myLinkBtn} size='small' type='link'>{ text.dialogText1 }</Button>
      </Flex>
    </>
  )
}

function StyleButton(props: {
  toggleStyle: any;
  currentStyle: any;
  myTextStyleOptions: any;
  showSelectVarOrArrModal: any
}) {
  const { toggleStyle, currentStyle, myTextStyleOptions } = props;

  return (
    <>
      <div className={style.styleList}>
      {
        myTextStyleOptions.map((item: { value: string; label: string }) => (
          <span
            onMouseDown={(e) => { toggleStyle(e, item.value) }}
            className={`ellipsis ${style.styleItem} ${currentStyle.has(item.value) ? style.styleActive : ''}`}
            key={item.value}
            title={item.label}
          >
            { item.label }
          </span>
        ))
      }
      </div>
    </>
  )
}

function RichText(props: RichTextProps) {
  const {
    myText,
    myStyle, 
    textStyleOptions, 
    customStyleMap, 
    flag, 
    editorOnChange,
    myNameText,
    myNameTextBlur,
    lineHeight,
    setThatData,
    editorOnBlur,
    add,
  } = props;
  const text = useContext(LanguageContext);
  const editorRef = useRef<Editor | null>(null);
  const [editorState, setEditorState] = useState(EditorState.createEmpty());
  const [isModalSelectVarOrArrFlag, setIsModalSelectVarOrArrFlag] = useState(false);
  const [isModalSelectVarFlag, setIsModalSelectVarFlag] = useState(false);

  const i18nData = useAppSelector((state:RootState) => state.i18n.i18n);
  const [openI18nModal, setOpenI18nModal] = useState(false);
  const [addI18nDataLoading, setAddI18nDataLoading] = useState(false);
  const dispatch = useAppDispatch();
  const currentLanguage = window.localStorage.getItem('language');
  const [nameOrTextFlag, setNameOrTextFlag] = useState(0);

  const myTextStyleOptions = useMemo(() => {
    let newList = [...textStyleOptions];

    newList.unshift({ value: `global_${flag}`, label: text.popupText41 },);
    // console.log('-----newList: ', newList);
    return newList
  }, [flag, text.popupText41, textStyleOptions]);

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

  useEffect(() => {
    console.log('---初始化---RichText', myText)
    console.log('---i18nData---RichText', i18nData);
    if(myText) {
      const arr = tagFormatArr(myText);
      const emptyContentState = ContentState.createFromText('');
      let newEditorState = EditorState.createWithContent(emptyContentState);

      console.log('-----arr:', arr);
      if(arr.length === 0) {
        newEditorState = insertText(newEditorState, myText, '');
      } else {
        arr.forEach(item => {
          newEditorState = insertText(newEditorState, !item.label && item.newLine ? '\n' : item.label, item.style);
          const currentStyle = newEditorState.getCurrentInlineStyle();

          currentStyle.forEach((currentStyle: any) => {
            newEditorState = RichUtils.toggleInlineStyle(newEditorState, currentStyle); // 取消当前样式
          });
        });
      }
      
      setTimeout(() => {
        myEditorOnChange(newEditorState);
      }, 0);
    } else {
      myEditorOnChange(EditorState.createEmpty());
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [myText]);

  const focusFn = () => { 
    editorRef.current?.focus();
    // cancelSelection(editorState);
   };

  // const cancelSelection = (editorState: EditorState) => {
  //   const selection = editorState.getSelection();
    
  //   const collapsedSelection = selection.merge({
  //   anchorOffset: selection.getEndOffset(), // 光标折叠到选区末尾
  //   focusOffset: selection.getEndOffset(),  // 折叠光标
  //   isBackward: false
  // });

  // // 使用新的折叠选区更新 editorState
  // const newEditorState = EditorState.forceSelection(editorState, collapsedSelection);
    
  //   // 更新编辑器状态
  //   myEditorOnChange(newEditorState);
  // };

  const toggleStyle = (e: any, style: string) => {
    e.preventDefault();
    
    const selection = editorState.getSelection();

    // focusFn();
    const nextContentState = Object.keys(customStyleMap)
      .reduce((contentState, color) => {
        return Modifier.removeInlineStyle(contentState, selection, color)
      }, editorState.getCurrentContent());

    let nextEditorState = EditorState.push(
      editorState,
      nextContentState,
      'change-inline-style'
    );
    // nextEditorState = EditorState.moveFocusToEnd(editorState);

    const currentStyle = editorState.getCurrentInlineStyle();
    // Unset style override for current color.
    if (selection.isCollapsed()) {
      nextEditorState = currentStyle.reduce((state: any, style: any) => {
        return RichUtils.toggleInlineStyle(state, style);
      }, nextEditorState);
    }

    // If the color is being toggled on, apply it.
    console.log('-----style: ',style, currentStyle.has(style))
    if (!currentStyle.has(style)) {
      nextEditorState = RichUtils.toggleInlineStyle(
        nextEditorState,
        style
      );
    }

    myEditorOnChange(nextEditorState);
    console.log(currentStyle.has(style));
  }

  const myEditorOnChange = (newEditorState: EditorState) => {
    // console.log('------myEditorOnChange.newEditorState', newEditorState)
    setEditorState(newEditorState);
    editorOnChange(newEditorState);
  };
  const myEditorOnBlur = () => {
    editorOnBlur && editorOnBlur(editorState);
  }

  const selectVarItem = (params: {varTypeName: any;valueType: number, typeGroup: string, typeKey: string}) => {
    console.log('-------selectVarItem', params);

    var str = initVarOrArr({
      varTypeName: params.varTypeName,
      type: 1,
      typeGroup: params.typeGroup,
      typeKey: params.typeKey
    });
    console.log('---str', str);
    setIsModalSelectVarOrArrFlag(false);
    // focusFn();
    let newEditorState = editorState;
    let textStyleValue = editorState.getCurrentInlineStyle()?.toArray();
    // console.log('----textStyleValue:', textStyleValue);
    let updatedEditorState = insertText(newEditorState, '${' + str + '}', textStyleValue[0] || `global_${flag === 'message' ? 'text' : flag}`);
    updatedEditorState = EditorState.moveFocusToEnd(updatedEditorState);
    
    // setEditorState(updatedEditorState);
    myEditorOnChange(updatedEditorState);
    
  }
  const selectArrItem = (params: { valueType: any; varTypeName: any; typeGroup: any; typeKey: any; }) => {
    console.log('-----selectArrItem', params);

    var str = initVarOrArr({
      varTypeName: params.varTypeName ==='4'?'1':'2',
      type: 2,
      typeGroup: params.typeGroup,
      typeKey: params.typeKey
    });
    console.log('---str', str);
    let newEditorState = editorState
    let textStyleValue = editorState.getCurrentInlineStyle().toArray() || 'global_text';
    let updatedEditorState = insertText(newEditorState, '${' + str + '}', textStyleValue[0]);
    // const updatedEditorState = insertText(newEditorState, '${' + str + '}', textStyleValue);
    
    setEditorState(updatedEditorState);
    
    setTimeout(() => {
      focusFn();
    }, 0)
    setIsModalSelectVarOrArrFlag(false);
  }
  const showSelectVarOrArrModal = () => {
    focusFn();
    setIsModalSelectVarOrArrFlag(true);
  }
  const handleSelectVarOrArrOk = () => {
    setIsModalSelectVarOrArrFlag(false);
  };
  const handleSelectVarOrArrCancel = () => {
    setIsModalSelectVarOrArrFlag(false);
  };

  // 添加文本样式
  const addTextStyle = () => {
    console.log(1111222);
    add && add();
  }

  // 角色名变量操作
  const selectVarItemRoleName = (params: {varTypeName: any;valueType: number, typeGroup: string, typeKey: string}) => {
    console.log('-------selectVarItemRoleName', params);
    var str = initVarOrArr({
      varTypeName: params.varTypeName,
      type: 1,
      typeGroup: params.typeGroup,
      typeKey: params.typeKey
    });
    console.log('---str', str);
    myNameTextBlur('${' + str + '}');
    setIsModalSelectVarFlag(false);
  }
  const handleSelectVarOk = () => {
    setIsModalSelectVarFlag(false);
  }
  const handleSelectVarCancel = () => {
    setIsModalSelectVarFlag(false);
  }
  // 多语言相关
  const openI18nModalFn = (flag?: number) => {
    setNameOrTextFlag(flag || 0)
    setOpenI18nModal(true);
  }
  const selectI18nItem = (item: any) => {
    console.log('---richText.selectI18nItem', item, nameOrTextFlag);
    setOpenI18nModal(false);

    if(nameOrTextFlag === 1) {
      // 角色名多语言
      myNameTextBlur('${' + item.id + '}');
    } else {
      const newEditorState = editorState
      const textStyleValue = editorState.getCurrentInlineStyle().toArray() || `global_${flag}`;
      const updatedEditorState = insertText(newEditorState, '${' + item.id + '}', textStyleValue[0]);
      
      setEditorState(updatedEditorState);
    }
  }
  const addI18nData = async () => {
    setAddI18nDataLoading(true);
    console.log('---addI18nData', currentLanguage);
    const rawContentState = convertToRaw(editorState.getCurrentContent());
    const textContent = rawContentState.blocks.map(item => item.text).join('');

    if (!textContent) return;
    if (!checkVarNameAble(textContent)) {
      message.error(text.message17);
      setAddI18nDataLoading(false);
      return;
    }

    const newI18nData = {
      key: createUuid(),
      id: textContent,
      'zh-CN': '',
      'zh-TW': '',
      'en-US': '',
      'ja-JP': '',
      'ko-KR': '',
    }
    switch (currentLanguage) {
      case 'zhTW':
        newI18nData['zh-TW'] = textContent;
        break;
      case 'en':
        newI18nData['en-US'] = textContent;
        break;
      case 'jp':
        newI18nData['ja-JP'] = textContent;
        break;
      case 'ko':
        newI18nData['ko-KR'] = textContent;
        break;
      default:
        newI18nData['zh-CN'] = textContent;
        break;
    }
    
    try {
      let newI18nDataList = myClone(i18nData);
    
      if(!(newI18nDataList.some((item: any) => item.id === newI18nData.id))) {
        // 保存多语言数据
        newI18nDataList.push(newI18nData);
        console.log('--------未找到相同的key，新增', newI18nDataList);
        await setI18nListApi(JSON.stringify(newI18nDataList));
        dispatch(updateI18n(newI18nDataList));
      }
      message.success(text.popupText295);
      // EditorState应用多语言数据
      let newEditorState = EditorState.createEmpty();
      
      newEditorState = insertText(newEditorState, '${' + newI18nData.id + '}', `global_${flag}`);
      myEditorOnChange(newEditorState);
    } finally {
      setAddI18nDataLoading(false);
    }
  }

  return (
    <>
      <div className={style.richTextBox}>
        <Flex className={`${style.control} ${flag !== 'option' ? style.borderControl : style.optionControl}`} wrap='wrap'>
          {
            flag !== 'message'
            && <>
              {
                flag === 'text'
                && <TextControlBox
                  lineHeight={lineHeight as number}
                  setThatData={setThatData}
                >
                </TextControlBox>
              }
              {
                flag === 'dialog'
                && <DialogControlBox
                  myNameText={myNameText as string}
                  myNameTextBlur={myNameTextBlur}
                  setIsModalSelectVarFlag={setIsModalSelectVarFlag}
                  openI18nModalFn={openI18nModalFn}
                >
                </DialogControlBox>
              }
            </>
          }
          <div className={style.i18nBtnGroup}>
            <Button onClick={() => openI18nModalFn()} className={style.i18nBtn} size='small' type='link'>{ text.popupText391 }</Button>
            <Popover content={text.popupText393}>
              <Button onClick={addI18nData} loading={addI18nDataLoading} className={style.i18nBtn} size='small' type='link'>{ text.popupText392 }</Button>
            </Popover>
          </div>
          <Button onClick={showSelectVarOrArrModal} className={style.myLinkBtn} size='small' type='link'>{ text.popupText33 }</Button>
          <Flex className={classNames({[style.styleBox]: flag !== 'option'})}><Button onClick={addTextStyle} className={style.myLinkBtn} size='small' type='link'>{ text.popupText285 }</Button>
          <StyleButton 
            currentStyle={editorState.getCurrentInlineStyle()}
            toggleStyle={toggleStyle}
            showSelectVarOrArrModal={showSelectVarOrArrModal}
            myTextStyleOptions={myTextStyleOptions}
          /></Flex>
          {flag !== 'option' && <div className={style.mline}/>}
        </Flex>
        <div onClick={focusFn} className={`${style.editorContent} ${flag === 'option' ? style.optionEditorContent : ''}`} style={{...myStyle, WebkitTextStroke: 0}}>
          <Editor
            ref={editorRef}
            customStyleMap={customStyleMap}
            editorState={editorState}
            onChange={myEditorOnChange}
            onBlur={myEditorOnBlur}
          />
        </div>
      </div>

      {isModalSelectVarOrArrFlag && <SelectVarOrArrModal
        selectVar={selectVarItem} selectArr={selectArrItem} open={isModalSelectVarOrArrFlag} onOk={handleSelectVarOrArrOk} onCancel={handleSelectVarOrArrCancel} />
      }
      {
        isModalSelectVarFlag && <SelectVarModal
          partVarOptions={[]}
          selectVar={selectVarItemRoleName}
          open={isModalSelectVarFlag}
          onOk={handleSelectVarOk}
          onCancel={handleSelectVarCancel} />
      }
      {
        openI18nModal && <SelectI18nModal
          open={openI18nModal}
          onCancel={() => setOpenI18nModal(false)}
          selectI18nItem={selectI18nItem}
        />
      }
    </>
  )
}

export default React.memo(RichText)