import { createAsyncThunk } from "@reduxjs/toolkit";
import { getResourceInfoApi } from "@/app/api/resource";
import { store } from "@/lib/store";
import { OpenDialogData, ResourceInfo } from "@/types/modalType";
import { getAllUiDataApi } from "@/app/api/UI";
import { uiDialogToCocosDialog } from "@/common";
import { OpenDialogDefaultData } from "@/common/defaultData";
import { DialogForm } from "@/types/uiFormType";
const name = 'resource'

/**获取资源 */
export const fetchResourceInfo = createAsyncThunk<ResourceInfo[], { ids: string[], force?: boolean }>(
    name + '/fetchInfo',
    async ({ ids, force }) => {
        if (!force) {
            const data = store.getState().resource.data
            ids = ids.filter(id => !!id && !data[id])
        }
        if (!ids.length) return []
        const response = await getResourceInfoApi(ids);
        return JSON.parse(response.data) as ResourceInfo[]
    }
);

/**获取ui对话框 */
export const fetchUidiogiaInfo = createAsyncThunk<Record<string, { cocosData: OpenDialogData, uiData: DialogForm }>, { ids: string[] }>(
    name + '/fetchUidialogInfo',
    async ({ ids }) => {
        const data = store.getState().resource.uiDialog
        ids = ids.filter(id => !!id && !data[id])
        if (!ids.length) return {}
        const response = await getAllUiDataApi(ids);
        const obj: Record<string, { cocosData: OpenDialogData, uiData: DialogForm }> = {}
        for (let k in response.data) {
            try {
                const res = JSON.parse(response.data[k])
                const cocosData = uiDialogToCocosDialog(res.data, OpenDialogDefaultData)
                obj[k] = { cocosData, uiData: res.data }
            } catch (e) { console.error(e) }
        }
        return obj
    }
)