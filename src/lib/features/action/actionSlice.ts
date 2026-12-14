import { createSlice } from '@reduxjs/toolkit'

type LoockNode = {
  id: string;
  nickName: string;
  topic: string;
  userAvatar: string;
  urserId: string;
}
export interface actionState {
  loockNodes: LoockNode[];
}

const initialState: actionState = {
  loockNodes: [],
}
export const actionSlice = createSlice({
    name: 'action',
    initialState,
    reducers: {
        updateLoockNodes: (state, action) => {
          state.loockNodes = action.payload
        }
    },
})

export const { updateLoockNodes } = actionSlice.actions
export default actionSlice.reducer