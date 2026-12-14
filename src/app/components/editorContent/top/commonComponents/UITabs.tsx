import style from '../page.module.scss';
import React, { useContext, useState } from 'react';
import { Input, Dropdown, Button, message, Flex, ConfigProvider } from 'antd';
import type { MenuProps, ThemeConfig } from 'antd';
import { DownCircleFilled, EditOutlined, DeleteOutlined } from '@ant-design/icons';
import type { UITabsProps } from '@/types/topType';
import { LanguageContext } from '@/app/context/languageContext';
import { useModalContext } from '@/app/context/modalHooksContext';
import { useAppSelector } from "@/lib/hooks";
import type { 
  GroupItem,
  GroupChildrenItem
} from '@/types/modalType';
import LanguageCheckModal from './languageCheckModal';
import { createCatalogApi, renameCatalogApi, deleteCatalogApi } from '@/app/api/resource';
import { getLabelTextFn } from '@/common';

function UITabs(props: UITabsProps) {
  const { modal } = useModalContext();
  const { bgGroupList, setBgGroupList, flag, setActiveFlag, activeFlag } = props;
  const text = useContext(LanguageContext);
  const [isGroupReadonly, setIsGroupReadonly] = useState<number>(0);
  const [addFlag, setAddFlag] = useState(false);        // 是否分组添加标识
  const [groupInputV, setGroupInputV] = useState('');   // 分组名称 额外存储
  const [nameArr, setNameArr] = useState<string[]>([]);
  const [isDropdownIconVis, setIsDropdownIconVis] = useState<number>(-1);
  const myInfo = useAppSelector(state => state.info.teamData);
  const [isLanguageCheckModal, setIsLanguageCheckModal] = useState(false);

  const labelTextFn = ((label: string, index: number) => {
    if(flag !== 9) return index === 1 ? text.myself : label;
    
    return getLabelTextFn(label);
  });
  // 操作分组
  const selectTab = (index: number) => {
    setActiveFlag(index);
  }
  const addGroup = () => {
    console.log('----bgGroupList',bgGroupList)
    setNameArr(bgGroupList.map(item => item.label));
    console.log('----nameArr', nameArr);
    setBgGroupList([
      ...bgGroupList,
      {
        label: '',
        children: []
      }
    ])
    setIsGroupReadonly(bgGroupList.length);
    setAddFlag(true);
  }
  const groupNameBlur = async (index: number) => {
    console.log('-----groupInputV',groupInputV)
    const label = groupInputV || bgGroupList[index].label;
    console.log('----label', label)
    if(label === ''){
      setBgGroupList(bgGroupList.filter((item) => item.label !== ''));
      return false;
    }
    const currentNameArr = bgGroupList.map(item => item.label !== label && item.label)
    console.log('----currentNameArr', currentNameArr);
    if(currentNameArr.includes(label)) {
      message.error(text.controlText2);
      return false;
    }
    if(addFlag) { // 增加
      try {
        await createCatalogApi({type: flag, catalog: groupInputV});
        setAddFlag(false);
      } catch (error) {
        message.error(text.message3);
        console.error('----group rename error', error);
        return false;
      }
    } else {  //重命名
      const oldGroupName = bgGroupList[index].label;

      if(groupInputV && groupInputV !== oldGroupName) {
        try {
          await renameCatalogApi({
            type: flag,
            fromName: oldGroupName,
            toName: groupInputV
          })
        } catch (error) {
          message.error(text.message3);
          console.error('----group rename error', error);
          return false;
        }
      }
    }
    const newData = bgGroupList.map((item, idx) => {
      if(index === idx) {
        return {
          ...item,
          label
        }
      } else {
        return item;
      }
    });
    setGroupInputV('');
    setBgGroupList(newData);
    setIsGroupReadonly(0);
  }
  const groupNameChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setGroupInputV(e.target.value);
  }
  const handleDropdownIconVis = (index?: number) => {
    if(index) {  // 进入
      setIsDropdownIconVis(index-1)
    } else {          // 移出
      setIsDropdownIconVis(-1)
    }
  }

  const handleGroup: MenuProps['onClick'] = async (e: any) => {
    if(e.key === '1') { // 重命名
      // setOldGroupName(bgGroupList[isDropdownIconVis].label)
      setIsGroupReadonly(isDropdownIconVis)
    } else {            // 删除
      //警告弹窗
      const { update } = modal.confirm({
        okText: text.confirm,
        cancelText: text.cancel,
        centered: true,
        maskClosable: false,
        title: text.UIDemoBtn21,
        content: text.UIDemoBtn22,
        okButtonProps: {},
        cancelButtonProps: {},
        onOk: async () => {
          update({ okButtonProps: { loading: true }, cancelButtonProps: { disabled: true } })
          //删除目录
          try {
            await deleteCatalogApi({
              type: flag,
              name: bgGroupList[isDropdownIconVis].label
            })
          } catch (error) {
            message.error(text.controlText2);
            console.error('----delCatalog error', error)
            return false;
          }
          message.success(text.message5);
          if (activeFlag === isDropdownIconVis) {
            setActiveFlag(0)
          }

          const newList = bgGroupList.filter((_item, index) => index !== isDropdownIconVis && (flag === 9 || index !== 0));

          if (flag !== 9) {
            const all: GroupItem<GroupChildrenItem> = {
              label: text.all,
              children: newList.flatMap(item => item.children)
            };
            setBgGroupList([all, ...newList]);
          } else {
            setBgGroupList(newList);
          }
        }
      })
    }
  }

  const showLanguageCheckModal = () => {
    setIsLanguageCheckModal(true)
  }
  const onLanguageCheckModalOk = async (data: string[]) => {
    console.log('---选择的多语言', data);
    setIsLanguageCheckModal(false);
    // 获取当前所有分组
    const allGroup = bgGroupList.map(item => item.label);
    // 获取对比选择的多语言不存在的分组
    const diffGroup = data.filter(item => !allGroup.includes(item));
    console.log('---diffGroup', diffGroup);
    if(diffGroup.length === 0) return false;
    
    // 添加新分组
    await createCatalogApi({type: flag, catalog: diffGroup.join(';')});

    const addGroupItem = diffGroup.map(item => ({
      label: item,
      children: []
    }));
    setBgGroupList((pre: any) => ([
      ...pre,
      ...addGroupItem
    ]))
  }

  /**jsx */
  const DropdownItem = {
    items: [
      ...flag !== 9 ? [{
        key: '1',
        label: (<p><EditOutlined />{text.rename}</p>)
      }] : [],
      {
        key: '2',
        label: (<p><DeleteOutlined />{text.delete}</p>),
        disabled: myInfo.authority !== 0
      },
    ],
    onClick: handleGroup
  }
  return (
    <>
    <Flex vertical style={{ height: '100%' }}>
      <ul style={{ flex: 1, height: 0, overflow: 'hidden auto' }}>
        {bgGroupList.map((item, index) =>
          <li
            onMouseOver={() => handleDropdownIconVis(index + 1)}
            onMouseLeave={() => handleDropdownIconVis()}
            key={item.label}
            className={`${style.item} ${index === activeFlag ? style.active : ''}`}
          >
            {index !== isGroupReadonly || index === 0
              ? <p onClick={() => selectTab(index)} >
                {labelTextFn(item.label, index)}
              </p>
              : <Input
                autoFocus={index === isGroupReadonly}
                onBlur={() => { groupNameBlur(index) }}
                onKeyDown={({ key }) => key === 'Enter' && groupNameBlur(index)}
                onChange={groupNameChange}
                maxLength={20}
                size='small'
                defaultValue={item.label}>
              </Input>}
            <Dropdown menu={DropdownItem}>
              <DownCircleFilled className={`${style.dropdownIcon} ${isDropdownIconVis === index && (isDropdownIconVis > 1 || flag === 9) ? style.active : ''}`} />
            </Dropdown>
          </li>)}
      </ul>
      { flag !== 9 
        ? <ConfigProvider theme={theme}><Button type='primary' onClick={addGroup} className={style.addGroup}>{text.dataBtn16}</Button></ConfigProvider>
        : <ConfigProvider theme={theme}><Button type='primary' onClick={showLanguageCheckModal} className={style.addGroup}>{text.popupText375}</Button></ConfigProvider>
      }
    </Flex>

    { isLanguageCheckModal && <LanguageCheckModal open={isLanguageCheckModal} onOk={onLanguageCheckModalOk} onCancel={() => setIsLanguageCheckModal(false)} /> }
    </>
  )
}

export default React.memo(UITabs);

const theme: ThemeConfig  = {
  token:{
    colorPrimary: "#4C4C4C"
  },
  components: {
    Button: {
      controlHeight: 32,
      colorPrimary: "rgb(240,240,240)",
      primaryColor: "rgb(54,54,54)",
      colorTextLightSolid: "rgb(54,54,54)",
      colorPrimaryHover: "rgb(226,226,226)",
      primaryShadow: "0 0px 0 rgba(0,0,0,0)",
      colorPrimaryActive: "#D5D5D5"
    }
  }
}