import { createSlice } from '@reduxjs/toolkit'

export const baseUrlSlice = createSlice({
  name: 'baseUrl',
  initialState: {
    baseUrlData: {
      editor_front_url: '',
      editor_cocos_url: process.env.NEXT_PUBLIC_COCOSLINK,
      editor_server_url: process.env.NEXT_PUBLIC_API_URL,
      editor_creator_url: process.env.NEXT_PUBLIC_ADMINLINK,
      editor_platform_url: process.env.NEXT_PUBLIC_PLATFORMLINK,
    },
    isInitBaseURL: false,
  },
  reducers: {
    setBaseURL: (state, action) => {
      state.baseUrlData = action.payload;
    },
    setInitBaseURL: (state, action) => {
      state.isInitBaseURL = action.payload;
    }
  },
})

export const { setBaseURL, setInitBaseURL } = baseUrlSlice.actions

export default baseUrlSlice.reducer