import { TabData } from "@/types/modalType";
import { Dispatch, SetStateAction, createContext, useContext } from "react";

// const [selectNode, setSelectNode] = useState<TabData | null>(null);
export const uiTabContext = createContext<{
    /**当前选中节点 */
    selectNode: TabData | null,
    /**设置当前选中节点 */
    setSelectNode: Dispatch<SetStateAction<TabData | null>>,
    /**ui界面列表 */
    list: TabData[],
    /**设置ui界面列表 */
    setList: Dispatch<SetStateAction<TabData[]>>,
    editUITree: Function
}>({ list: [], setList: () => { }, setSelectNode: () => { }, selectNode: null, editUITree: () => { } });
/**ui界面目录hooks */
export const useUITabContext = () => useContext(uiTabContext);


