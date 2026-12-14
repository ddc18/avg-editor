import { createSlice } from '@reduxjs/toolkit'

export const homeSlice = createSlice({
  name: 'home',
  initialState: {
    fontFamilyList: [{
      name: '',
    }],
    plotTreeList: '',
    goodsList: '',
    tabsActive: 3,
    quickCreate: '',
    plotSelectNode: {
      key: '0-0',
      title: ``,
      children: []
    },
    plotSelectedKeys: [],
    plotTabExpandedKeys: ['0-0']
  },
  reducers: {
    updateFontFamilyList: (state, action) => {
      state.fontFamilyList = [
        ...action.payload
      ]
    },
    updatePlotTreeList: (state, action) => {
      state.plotTreeList = action.payload
    },
    updateGoodsList: (state, action) => {
      state.goodsList = action.payload
    },
    updateTabsActive: (state, action) => {
      state.tabsActive = action.payload
    },
    updateQuickCreate: (state, action) => {
      state.quickCreate = action.payload
    },
    updatePlotSelectNode: (state, action) => {
      state.plotSelectNode = action.payload
    },
    updatePlotTabExpandedKeys: (state, action) => {
      state.plotTabExpandedKeys = action.payload
    },
    updatePlotSelectedKeys: (state, action) => {
      state.plotSelectedKeys = action.payload
    }
  },
})

// Action creators are generated for each case reducer function
export const { updateFontFamilyList, updatePlotTreeList, updateGoodsList, updateTabsActive, updateQuickCreate, updatePlotSelectNode, updatePlotTabExpandedKeys, updatePlotSelectedKeys } = homeSlice.actions

export default homeSlice.reducer