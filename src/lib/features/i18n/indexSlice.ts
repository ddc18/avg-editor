import { createSlice } from '@reduxjs/toolkit';
import type { I18nData } from '@/types/i18n';

const initialState: { i18n: I18nData[] } = {
  i18n: [],
}
export const i18nSlice = createSlice({
    name: 'i18n',
    initialState,
    reducers: {
        updateI18n: (state, action) => {
            state.i18n = action.payload
        },
    },
})

export const { updateI18n } = i18nSlice.actions
export default i18nSlice.reducer