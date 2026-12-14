import { configureStore, combineReducers } from '@reduxjs/toolkit'
import { homeSlice } from "@/lib/features/home/homeSlice";
import { configSlice } from "@/lib/features/config/configSlice";
import { infoSlice } from "@/lib/features/info/infoSlice";
import { editSlice } from "@/lib/features/edit/editSlice";
import { eventListSlice } from './features/eventList/eventListSlice';
import { resourceSlice } from "@/lib/features/resource/resourceSlice";
import { cheatDetectSlice } from "@/lib/features/cheatDetect/cheatDetectSlice";
import { actionSlice } from "@/lib/features/action/actionSlice";
import { baseUrlSlice } from "@/lib/features/config/baseUrlSlice";
import { i18nSlice } from "@/lib/features/i18n/indexSlice";

const rootReducer = combineReducers({
  [homeSlice.name]: homeSlice.reducer,
  [configSlice.name]: configSlice.reducer,
  [infoSlice.name]: infoSlice.reducer,
  [editSlice.name]: editSlice.reducer,
  [eventListSlice.name]: eventListSlice.reducer,
  [resourceSlice.name]: resourceSlice.reducer,
  [cheatDetectSlice.name]: cheatDetectSlice.reducer,
  [actionSlice.name]: actionSlice.reducer,
  [baseUrlSlice.name]: baseUrlSlice.reducer,
  [i18nSlice.name]: i18nSlice.reducer,
})

export const store = configureStore({
  reducer: rootReducer
})

// Infer the type of makeStore
export type AppStore = typeof store
// Infer the `RootState` and `AppDispatch` types from the store itself
export type RootState = ReturnType<AppStore['getState']>
export type AppDispatch = AppStore['dispatch']