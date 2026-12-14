import { CheatCondition } from '@/types/modalType'
import { PayloadAction, createSlice } from '@reduxjs/toolkit'

export const cheatDetectSlice = createSlice({
    name: 'cheatDetect',
    initialState: {
        /**防作弊列表 */
        cheatDetectList: [] as CheatCondition[]
    },
    reducers: {
        setCheatDetectList: (state, action: PayloadAction<CheatCondition[]>) => {
            state.cheatDetectList = JSON.parse(JSON.stringify(action.payload))
        }
    },
})

// Action creators are generated for each case reducer function
export const { setCheatDetectList } = cheatDetectSlice.actions

export default cheatDetectSlice.reducer