import type { GroupItem, GroupChildrenItem } from './modalType';

interface UITabsProps {
  flag: number;
  // setFlag?: any;
  bgGroupList: GroupItem<GroupChildrenItem>[];
  setBgGroupList: any;
  setActiveFlag: any;
  activeFlag: number;
}

interface UIImageListProps {
  flag?: number;
  setFlag?: any;
  list: any;
  selectImg?: any;
  init: any;
  setBgGroupList: any;
  bgGroupList: GroupItem<GroupChildrenItem>[];
  activeFlag: number;
  /**点击修改回调 */
  // eslint-disable-next-line no-unused-vars
  onSelectEdit?: (id:string)=>void; 
  /**排序方式 0默认 1名称正序 2名称倒序 */
  sortType:number;
}

interface SaveUITemProps {
  isModalSaveUITemplateFlag: boolean;
  onOk: any;
  onCancel: any;
}

export type {
  UITabsProps,
  UIImageListProps,
  SaveUITemProps,
}