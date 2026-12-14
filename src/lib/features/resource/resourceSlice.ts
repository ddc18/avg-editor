import { createSlice, PayloadAction } from '@reduxjs/toolkit'
import { fetchResourceInfo, fetchUidiogiaInfo } from './reducers'
import { OpenDialogData, ResourceInfo } from '@/types/modalType'
import { DialogForm } from '@/types/uiFormType'

export interface ResourceState {
    /**资源对象,id为key */
    data: Record<string, ResourceInfo>,
    /**ui对话框 */
    uiDialog: Record<string, { cocosData: OpenDialogData, uiData: DialogForm } | undefined>
}

const initialState: ResourceState = {
    data: {},
    uiDialog: {}
}
export const resourceSlice = createSlice({
    name: 'resource',
    initialState,
    reducers: {
        /**设置ui对话框数据 */
        setUIDialogs: (state, action: PayloadAction<Record<string, { cocosData: OpenDialogData, uiData: DialogForm }>>) => {
            state.uiDialog = { ...state.uiDialog, ...action.payload }
        },
    },
    extraReducers: (builder) => {
        builder.addCase(fetchResourceInfo.fulfilled, (state, action: PayloadAction<ResourceInfo[]>) => {
            action.payload.forEach(item => {
                if (item.spineId) {
                    state.data = { ...state.data, [item.spineId]: item }
                }
                if (item.id) {
                    state.data = { ...state.data, [item.id]: item }
                }
            })
        })
        builder.addCase(fetchResourceInfo.rejected, (_, action) => {
            console.error(action.error)
        })
        builder.addCase(fetchUidiogiaInfo.fulfilled, (state, action: PayloadAction<Record<string, { cocosData: OpenDialogData, uiData: DialogForm }>>) => {
            state.uiDialog = { ...state.uiDialog, ...action.payload }
        })
        builder.addCase(fetchUidiogiaInfo.rejected, (_, action) => {
            console.error(action.error)
        })

    }
})
export const { setUIDialogs } = resourceSlice.actions
export default resourceSlice.reducer