import { createSlice, PayloadAction } from '@reduxjs/toolkit'

export interface EditState {
    /**可以使用素材 */
    canUseMaterial: boolean;
    /**当前剧情ID */
    plotId: string;
    /**插入控件列表 */
    insertEvents: null | { type: string, data: any }[];
    /**当前剧情导出对话 */
    currentExportDialogsList: null | any[]
}

const initialState: EditState = {
    canUseMaterial: false,
    plotId: '',
    insertEvents: null,
    currentExportDialogsList: null,
}
export const editSlice = createSlice({
    name: 'edit',
    initialState,
    reducers: {
        removeEditData: (state) => {
            state.insertEvents = null;
            state.currentExportDialogsList = null
        },
        setEditCanUseMaterial: (state, action: PayloadAction<boolean>) => {
            state.canUseMaterial = action.payload
        },
        setEditInsertEvents: (state, action: PayloadAction<Exclude<EditState['insertEvents'], null>>) => {
            if (!action.payload?.length) return
            state.insertEvents = action.payload
        },
        setEditPlotId: (state, action: PayloadAction<string>) => {
            state.plotId = action.payload
        }
    },
})

export const { removeEditData, setEditCanUseMaterial, setEditInsertEvents, setEditPlotId } = editSlice.actions
export default editSlice.reducer