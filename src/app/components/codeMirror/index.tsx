'use client';

import style from './page.module.scss';
import { message, Flex, Select, Input, Button, Table, Modal } from 'antd';
import {
  CaretDownOutlined,
  CaretUpOutlined,
  VerticalLeftOutlined,
  // EditOutlined,
  SearchOutlined,
  RollbackOutlined,
  EditFilled
} from '@ant-design/icons';
import React, { useState, useEffect, useContext, useRef } from 'react';
import CodeMirror from '@uiw/react-codemirror';
import { javascript } from '@codemirror/lang-javascript';
import { autocompletion, CompletionContext } from '@codemirror/autocomplete';
// import { gutter } from "@codemirror/gutter";
import { 
  searchKeymap, 
  search,
  SearchQuery,
  setSearchQuery,
  findNext,
  findPrevious,
  replaceNext,
  replaceAll,
  openSearchPanel,
  closeSearchPanel
} from '@codemirror/search';
import { 
  EditorView, 
  Decoration, 
  DecorationSet,
  keymap,
  GutterMarker,
  gutter
} from '@codemirror/view';
import { 
  EditorState, 
  StateField,
  RangeSet,
  RangeSetBuilder
 } from '@codemirror/state';
import { undo, redo, historyField } from '@codemirror/commands';
import dict from '@/common/codeDict';
import { LanguageContext } from '@/app/context/languageContext';
import { request } from '@/common/request/index';
import { getURLParams, findTreeNodePath } from '@/common';
import { codelineNum, noEditInCodeComponents } from '@/common/variable';
import { updatePlotSelectNode, updatePlotTabExpandedKeys, updatePlotSelectedKeys } from '@/lib/features/home/homeSlice';
import type { RootState } from "@/lib/store";
import { useAppSelector, useAppDispatch } from "@/lib/hooks";
import CodeInfo from '../editorContent/right/codeInfo';
import type { MyCodeMirrorProps } from '@/types/codeType';
import { createRoot } from 'react-dom/client';
import { EventItem } from '@/types/modalType';

const { TextArea } = Input;
const gameId = getURLParams().game_id;

// 自定义补全逻辑
const customAutoComplete = (context: CompletionContext) => {
  let word = context.matchBefore(/\w*/);
  if (!word || word.from === word.to) return null;
  return {
    from: word.from,
    options: dict.map(item => ({
      label: item.label,
      type: item.type
    }))
  };
};
// 错误行
const errorLineDeco = (state: EditorState, lineNumber: number) => {
  if (lineNumber <= 0 || lineNumber > state.doc.lines) {
    console.warn(`----Invalid line number ${lineNumber} in document with ${state.doc.lines} lines.`);
    return null; // 返回 null 以指示无效行
  }
  const line = state.doc.line(lineNumber); // 获取行
  return Decoration.line({
    attributes: { class: 'cm-error-line' }
  }).range(line.from); // 返回装饰器
};
// 创建 StateField，用于管理错误行装饰
const errorLinesField = (errorLines: number[] = []) => StateField.define<DecorationSet>({
  create(_state) {
    return Decoration.none;
  },
  update(decorations, transaction) {
    // 确保 errorLines 是一个数组，防止 map 报错
    if (transaction.docChanged || transaction.effects.length) {
      const validErrorLines = errorLines || []; // 确保 errorLines 为数组
      const newDecorations = validErrorLines
        .map(lineNumber => errorLineDeco(transaction.state, lineNumber))
        .filter((decoration): decoration is any => decoration !== null); // 过滤掉 null 装饰器

      return Decoration.set(newDecorations); // 只返回有效装饰器
    }
    return decorations; // 返回现有装饰器
  },
  provide: field => EditorView.decorations.from(field)
});
// 自定义的 GutterMarker 类
class CustomMarker extends GutterMarker {
  constructor(private _onClick: (_data: EventItem) => void, private _data: any, private _text: string) {
    super();
  }

  toDOM(_view: EditorView) {
    const iconContainer = document.createElement('div');
    const root = createRoot(iconContainer);

    iconContainer.classList.add('custom-marker');
    root.render(
      // <Popover open={flag} placement="top" content={this._text}>
        <EditFilled title={this._text} />
      // </Popover>
    );

    iconContainer.onclick = () => {
      this._onClick(this._data);
    };
    
    return iconContainer;
  }
}

export default function MyCodeMirror({
  value,
  codeBlur,
  errorLines, // 接收错误行列表
  setErrorLines,
  plotKey,
  currentPlotTotal,
  listItemActive, 
  list,
  handleModifyEvent,
  itemClick
}: MyCodeMirrorProps) {
  const text = useContext(LanguageContext);
  const [code, setCode] = useState('');
  const [formData, setFormData] = useState({
    type: 0,
    source: '',
    target: ''
  });
  const editorRef = useRef<EditorView | null>(null);
  const plotTreeListStr = useAppSelector((state:RootState) => state.home.plotTreeList);
  const plotTabExpandedKeys = useAppSelector((state:RootState) => state.home.plotTabExpandedKeys);
  const [tableData, setTableData] = useState([]);
  const [searchShow, setSearchShow] = useState(false);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [plotIds, setPlotIds] = useState<string[]>([]);
  const [replaceAllDisable, setReplaceAllDisable] = useState(true);
  const [undoDisable, setUndoDisable] = useState(true);
  const [redoDisable, setRedoDisable] = useState(true);
  const [isEdit, setIsEdit] = useState(true);
  const dispatch = useAppDispatch();

  const selectOptions = [
    { label: text.popupText302, value: 0 },
    { label: text.popupText303, value: 1 },
  ];

  const columns = [
    {
      title: text.dataBtn9,
      dataIndex: 'order',
      key: 'order'
    },
    {
      title: text.resource,
      dataIndex: 'resource',
      key: 'resource'
    },
    {
      title: text.path,
      dataIndex: 'path',
      key: 'path'
    },
  ];

  // 创建自定义的 gutter
  const customGutter = gutter({
    class: "cm-custom-gutter",
    renderEmptyElements: true,
    markers(view: EditorView): RangeSet<GutterMarker> { // 确保返回类型一致
      const builder = new RangeSetBuilder<GutterMarker>();
      const totalLines = view.state.doc.lines;
      
      function builderFn(data: any[]) {
        data.forEach((item: any) => {
          if(noEditInCodeComponents.includes(item.myType)) return false;
          
          const marker = new CustomMarker(handleGutterClick, item, text.codeMirrorText1);
          const line = item.loc ? item.loc.start.line - codelineNum + 1 : 0;
          
          if (line > 0 && line <= totalLines) {
            const fromLine = view.state.doc.line(line);

            // console.log('------line:', line,'------fromLine:', fromLine);
            if (fromLine) {
              builder.add(fromLine.from, fromLine.from, marker);
            }
          }

          if (item.ifBranch) {
            builderFn([item.ifBranch]);
          }
          // 递归搜索elIfBranch数组中的每个对象
          if (item.elIfBranch && Array.isArray(item.elIfBranch)) {
              item.elIfBranch.forEach((branch: any) => {
                builderFn([branch]);
              });
          }
          // 递归搜索elseBranch
          if (item.elseBranch) {
            builderFn([item.elseBranch]);
          }
      
          if (item.children && Array.isArray(item.children)) {
            builderFn(item.children);
          }
        })
      }

      builderFn(list);
      
      return builder.finish(); // 确保返回的类型正确
    },
  });

  // 创建一个函数来处理点击事件并接收参数
  const handleGutterClick = (data: EventItem) => {
    console.log('-----handleGutterClick: ', data);
    if(!isEdit) return false;
    itemClick([data]);
    handleModifyEvent(data);
  };

  useEffect(() => {
    setIsEdit(true);
  }, [list])
  useEffect(() => {
    const editorView = editorRef.current;
  
    if (!editorView) {
      setUndoDisable(true);
      setRedoDisable(true);
      return;
    }

    const historyState: any = editorView.state.field(historyField, false);

    if (!historyState) {
      setUndoDisable(true);
      setRedoDisable(true);
      return;
    }

    setUndoDisable(historyState.done.length === 0);
    setRedoDisable(historyState.undone.length === 0);
  }, [code]);

  useEffect(() => {
    if(formData.source && formData.type === 0) setReplaceAllDisable(false);
    else if (formData.source && plotIds.length > 0) setReplaceAllDisable(false);
    else setReplaceAllDisable(true);
  }, [formData, plotIds])

  useEffect(() => {
    setCode(value);
    
    const handleKeyDown = async (e: { ctrlKey: any; metaKey: any; keyCode: any; key: string; preventDefault: () => void; stopPropagation: () => void; }) => {
      if((e.ctrlKey || e.metaKey) && e.key === 'f'){
        e.preventDefault();
        e.stopPropagation();
        console.log('----activeElement: ', document.activeElement);
        if(document.activeElement?.classList.contains('cm-textfield')) {
          setSearchShow(true);
          const el = document.activeElement as HTMLInputElement;

          el.value && setFormData(pre => ({ ...pre, source: el.value }));
        }
      }
      if(e.key === 'Escape' || e.keyCode === 27) {
        e.preventDefault();
        e.stopPropagation();
        if(document.activeElement?.classList.contains('cm-content')) {
          setSearchShow(false);
        }
      }
    }
    document.addEventListener('keydown', handleKeyDown);

    // 清理函数
    return () => {
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [value]);

  useEffect(() => {
    console.log('------useEffect.listItemActive',listItemActive);
    if(listItemActive !== -1) {
      const thatItem = listItemActive as any;
      setTimeout(() => {
        const editorView = editorRef.current;
        
        if(editorView && thatItem.loc) {
          let line = thatItem.loc.start.line - codelineNum + 1;
          line = line >= 0 ? line : 1;
          // editorView.focus();
          goToLine(editorView, line);
        }
      }, 0)
    }
  }, [listItemActive]);

  // 跳转行数
  function goToLine(view: EditorView, lineNumber: number) {
    const line = view.state.doc.line(lineNumber);
    const transaction = view.state.update({
      selection: { anchor: line.from }, // 移动光标到该行的开始
      scrollIntoView: true, // 滚动到该行
    });
    view.dispatch(transaction);

    // const lineTop = view.coordsAtPos(line.from)?.top;
    // console.log('-----lineTop', lineTop);
    // if (lineTop !== undefined) {
    //   view.scrollDOM.scrollTop = lineTop;
    // }
  }
  // 在编辑器实例创建时保存实例
  const handleCreateEditor = (view: EditorView) => {
    editorRef.current = view;
  };
  const handleChange = (newValue: string) => {
    if (newValue.length <= 500000) {
      setCode(newValue);  // 更新内容
      setErrorLines([]);
    } else {
      message.error(`内容不能超过 ${500000} 个字符！`);
    }
  };
  const onBlur = (e: React.FocusEvent) => {
    if (e.target.classList.contains('cm-content')) {
      codeBlur(code);
      setIsEdit(false);
    }
  }

  // 搜索相关
  const searchAllFn = async (value: string) => {
    try {
      const { data } = await request({
        url: `/edit/findAll`,
        method: 'get',
        params: { 
          gameId,
          source: value
        }
      });
      const plotTreeList = JSON.parse(plotTreeListStr);

      if(data.length > 0) {
        setPlotIds(data);
        const newList = data.map((item: string, index: number) => {
          const findRes = findTreeNodePath(plotTreeList[0].children, item);
          console.log('-------findRes', findRes);
          if(findRes) {
            const pathText = findRes.path.length > 0 ? findRes.path.map((item: { title: string; }) => item.title).join('-') : '';

            return {
              key: item,
              order: index + 1,
              resource: findRes.node.title,
              originalPath: findRes.path,
              path: pathText
            }
          }
        })
        setTableData(newList);
      } else {
        setTableData([])
      }

      console.log('-----res', data, plotTreeList);
    } catch (error) {
      message.error(text.message3)
    }
  }
  const handleSearchBox = () => {
    if(editorRef.current) {
      editorRef.current.focus();
      if(!searchShow) openSearchPanel(editorRef.current);
      else closeSearchPanel(editorRef.current)
    }
    setSearchShow(!searchShow)
  }
  const typeChange = (value: number) => {
    setFormData(obj => ({
      ...obj,
      type: value
    }));
    if(formData.source) {
      if(value === 0) {
        const editorView = editorRef.current;

        if (editorView) {
          const searchQuery = new SearchQuery({ search: formData.source });
          editorView.dispatch({
            effects: setSearchQuery.of(searchQuery),
          });
        }
      } else searchAllFn(formData.source);
    }
  }
  const sourceChange = (e: React.ChangeEvent<HTMLTextAreaElement>) => {
    setFormData(obj => ({
      ...obj,
      source: e.target.value
    }))
  }
  const sourceBlur = async (e: React.ChangeEvent<HTMLTextAreaElement>) => {
    const editorView = editorRef.current;
    const value = e.target.value;
    if (editorView) {
      let searchQuery = new SearchQuery({ search: value });
      
      if(formData.target) {
        searchQuery = new SearchQuery({ 
          search: formData.source,
          replace: formData.target
        });
      }
      editorView.dispatch({
        effects: setSearchQuery.of(searchQuery),
      });
    }
    if (formData.type === 1) {
      if(!value) {
        setTableData([]);
        setPlotIds([]);
        return false;
      }
      searchAllFn(value);
    }
  }
  const targetChange = (e: React.ChangeEvent<HTMLTextAreaElement>) => {
    setFormData(obj => ({
      ...obj,
      target: e.target.value
    }))
  }
  const targetBlur = async (e: React.ChangeEvent<HTMLTextAreaElement>) => {
    if (editorRef.current) {
      const searchQuery = new SearchQuery({ 
        search: formData.source,
        replace: e.target.value,
      });
      editorRef.current.dispatch({
        effects: setSearchQuery.of(searchQuery),
      });
    }
  }
  const searchNext = (e: React.MouseEvent<HTMLDivElement, MouseEvent>) => {
    e.preventDefault();

    if(!formData.source) return false;
    const editorView = editorRef.current;
    if(editorView) {
      editorView.focus();
      findNext(editorView);
    }
  }
  const searchPrev = (e: React.MouseEvent<HTMLDivElement, MouseEvent>) => {
    e.preventDefault();

    if(!formData.source) return false;
    const editorView = editorRef.current;
    if(editorView) {
      editorView.focus();
      findPrevious(editorView);
    }
  }
  const onReplace = (e: React.MouseEvent<HTMLDivElement, MouseEvent>) => {
    e.preventDefault();

    if(!formData.source) return false;
    const editorView = editorRef.current;
    if(editorView) {
      editorView.focus();
      replaceNext(editorView);
    }
  }
  const onReplaceAll = (e: React.MouseEvent<HTMLDivElement, MouseEvent>) => {
    e.preventDefault();

    if(!formData.source) return false;
    const editorView = editorRef.current;
    
    if(formData.type === 0) {
      if(editorView) {
        editorView.focus();
        replaceAll(editorView);
      }
    } else setIsModalOpen(true);
  }
  const handleRowClick = (record: any) => {
    console.log('--------record', record);
    const path = record.originalPath.length > 0 ? record.originalPath.map((item: { key: string; }) => item.key) : '';
    dispatch(updatePlotSelectNode({
      key: record.key,
      title: record.resouce
    }));
    dispatch(updatePlotTabExpandedKeys([
      ...plotTabExpandedKeys,
      ...path
    ]));
    dispatch(updatePlotSelectedKeys([record.key]))
  }
  const handleOk = async () => {
    setIsModalOpen(false);
  
    try {
      await request({
        url: `/edit/replaceAll`,
        method: 'post',
        data: { 
          gameId,
          source: formData.source,
          target: formData.target,
          ids: plotIds.length > 0 ? plotIds.join(',') : ''
        }
      });
      
      message.success(text.popupText331);
      const editorView = editorRef.current;
    
      if(editorView) replaceAll(editorView);
    } catch (error) {
      message.error(text.popupText332)
    }
  };

  // 编辑器撤销/重做操作
  const handleUndo = (e: React.MouseEvent<HTMLDivElement, MouseEvent>) => {
    e.preventDefault();

    const editorView = editorRef.current;
    if(editorView) {
      editorView.focus();
      undo(editorView);
    }
  }
  const handleRedo = (e: React.MouseEvent<HTMLDivElement, MouseEvent>) => {
    e.preventDefault();

    const editorView = editorRef.current;
    if(editorView) {
      editorView.focus();
      redo(editorView);
    }
  }
  
  const handleCancel = () => {
    setIsModalOpen(false);
  };

  return (
    <>
      <div className={style.codeBox}>
        <div className={style.codeMirrorBox} style={{ height: `calc(100% - 36px - ${!searchShow ? 0 : formData.type === 0 ? 52 : 252}px)`, paddingBottom: 2 }}>
          <CodeMirror
            height="100%"
            value={code}
            extensions={[
              customGutter,
              javascript(),
              keymap.of(searchKeymap),
              search(),
              autocompletion({ override: [customAutoComplete] }),
              errorLinesField(errorLines), // 添加错误行标记功能
              EditorView.theme({
                '.cm-error-line': {
                  backgroundColor: 'rgba(255, 0, 0, 0.1)', // 错误行背景色
                  borderLeft: '3px solid red'               // 左边添加红色边框
                }
              }),
            ]}
            onChange={handleChange}
            onBlur={onBlur}
            onCreateEditor={handleCreateEditor}
          />
        </div>
        <Flex className={style.bottom}>
          <Flex className={style.left}>
            <Button onMouseDown={handleUndo} disabled={undoDisable} shape="circle" className={`${style.commandsIcon} ${style.undo}`} icon={<RollbackOutlined />}></Button>
            <Button onMouseDown={handleRedo} disabled={redoDisable} shape="circle" className={`${style.commandsIcon} ${style.redo}`} icon={<RollbackOutlined />}></Button>
            <Button onClick={handleSearchBox} icon={<SearchOutlined />} className={style.searchBtn} type="default">{ text.search }</Button>
            <VerticalLeftOutlined onClick={handleSearchBox} className={`${style.icon} ${searchShow ? style.bottom : style.top}`} />
          </Flex>
          <div style={{flex: 8, position: 'relative'}}>
            <CodeInfo plotKey={plotKey} currentPlotTotal={currentPlotTotal} codeLen={code.length}></CodeInfo>
          </div>
        </Flex>
        {
          searchShow &&
        <div className={style.searchBox}>
          <Flex gap='small' className={style.searchForm}>
            <Flex>
              <div><Select value={formData.type} onChange={typeChange} style={{ width: 100 }} options={selectOptions}></Select></div>
              <div><TextArea autoSize={{maxRows: 1}} value={formData.source} onChange={sourceChange} onBlur={sourceBlur} maxLength={1000}></TextArea></div>
            </Flex>
            <Button style={{color: '#000000', padding: '4px 0'}} type='link'>{ text.popupText304 }</Button>
            <div>
              <TextArea autoSize={{maxRows: 1}} value={formData.target} onChange={targetChange} onBlur={targetBlur} maxLength={2000}></TextArea>
            </div>
            <Flex>
              <Button onMouseDown={searchNext} type='primary' icon={<CaretDownOutlined />}></Button>
              <Button onMouseDown={searchPrev} type='primary' icon={<CaretUpOutlined />}></Button>
            </Flex>
            <Button onMouseDown={onReplace} type='primary'>{ text.replace }</Button>
            <Button disabled={replaceAllDisable} onMouseDown={onReplaceAll} type='primary'>{ text.popupText328 }</Button>
          </Flex>
          <div className={style.allPlotBox}>
            <Table 
              size='small' 
              columns={columns} 
              dataSource={tableData} 
              pagination={false} 
              scroll={{ y: 160 }}
              onRow={(record) => ({
                onClick: () => handleRowClick(record),
              })}
            >
            </Table>
          </div>
        </div>
        }
      </div>
      <Modal width={300} okText={text.confirm} cancelText={text.cancel} centered title={text.popupText328} open={isModalOpen} onOk={handleOk} onCancel={handleCancel}>
        <p style={{fontSize: 18}}>{ text.popupText329 }</p>
        <p>{ text.popupText330 }</p>
      </Modal>
    </>
  );
}