import { createSlice } from '@reduxjs/toolkit'

export const eventListSlice = createSlice({
  name: 'eventList',
  initialState: {
    expandedKeys: [],
    listItemActive: [],
    isShear: false
  },
  reducers: {
    updateExpandedKeys: (state, action) => {
      state.expandedKeys = action.payload
    },
    updateListItemActive: (state, action) => {
      state.listItemActive = action.payload
    },
    updateIsShear: (state, action) => {
      state.isShear = action.payload
    },
  },
})

export const { updateExpandedKeys, updateListItemActive, updateIsShear } = eventListSlice.actions

export default eventListSlice.reducer