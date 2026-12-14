import { createAsyncThunk } from "@reduxjs/toolkit";
import { InfoState } from "./infoSlice";
import { getInfoApi } from "@/app/api/game";
const name = 'info'
export const fetchInfoData = createAsyncThunk<InfoState['info']>(
    name + '/fetchInfo',
    async () => {
        const response = await getInfoApi();
        return JSON.parse(response.data) as InfoState['info']
    }
);