'use client'

import style from '../page.module.scss';
import { Modal, Tree } from 'antd';
import { FolderFilled } from '@ant-design/icons';
import React, { useContext, useState, useEffect } from 'react';
import { LanguageContext } from '@/app/context/languageContext';
import { useAppSelector } from "@/lib/hooks";
import type { RootState } from "@/lib/store";

const PlotTreeModal = (props: any) => {
  console.log('--------PlotTreeModal')
  const { plotTreeList, open, onOk, onCancel } = props;
  const text = useContext(LanguageContext);
  
  const [selectedKeys, setSelectedKeys] = useState<React.Key[]>(['']);
  const [expandedKeys, setExpandedKeys] = useState<React.Key[]>(['0-0']);

  const plotTreeOpen = useAppSelector((state: RootState) => state.config.preferenceData?.plotTreeOpen);

  useEffect(() => {
    let keys = ['0-0'];

    function getPlotTreeIds(list: any) {
      list.forEach((item: any) => {
        if('children' in item) {
          keys.push(item.key);
          getPlotTreeIds(item.children);
        }
      })
    }
    if(!plotTreeOpen) getPlotTreeIds(plotTreeList);
    console.log('-----剧情树展开的keys', keys);
    setExpandedKeys(keys);
  }, [plotTreeList, plotTreeOpen]);

  const treeSelect = (selectedKeysValue: React.Key[]) => {
    // console.log('onSelect',selectedKeysValue);
    setSelectedKeys(selectedKeysValue);
  };

  const onMyOk = () => {
    onOk({
      selectedKey: selectedKeys[0]
    })
  }

  // 剧情tree结构
  const plotTitleRender = function(data: any) {
    return <div className={`${style.treeTr} ${style.myTreeTr}`}>
      {
        <div>
          { data.children && <FolderFilled className={style.treeIcon} />}
          { <span className={style.treeText}>{ data.title }</span> }
        </div>
      }
    </div>
  }
  return (
    <>
      <Modal
        okText={text.confirm}
        cancelText={text.cancel}
        open={open}
        onOk={onMyOk} 
        centered
        onCancel={onCancel}
        title={text.popupText141}
        width={500}
      > 
        <div className={`${style.modalContent} ${style.plotTreeContent}`}>
          {/* <Input onChange={onChange} placeholder={text.message26}></Input> */}
          <div className={style.content}>
            <Tree
              showIcon
              selectedKeys={selectedKeys}
              expandedKeys={expandedKeys}
              showLine={true}
              blockNode
              onSelect={treeSelect}
              titleRender={plotTitleRender}
              treeData={plotTreeList}
              onExpand={(expandedKeys) => setExpandedKeys(expandedKeys)}
            ></Tree>
          </div>
        </div>
        <p>{ text.plot }ID：{ selectedKeys[0] }</p>
    </Modal>
    </>
  )
}

export default React.memo(PlotTreeModal)