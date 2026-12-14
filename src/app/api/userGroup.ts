import { getURLParams } from "@/common";
import { request } from "@/common/request";
import { getCookie } from "@/common/index";

const gameId = getURLParams().game_id;

export const getTeamLoginApi = () => request({ url: 'team/login', method: 'post', data: { gameId } });

export const getTeamListApi = () => request({ url: 'team/info', method: 'get', params: { gameId } });

export const getTeamSearchApi = (userId: string) => request({ url: 'team/search', method: 'get', params: { user: userId } });

export const addTeamApi = (userIds: string) => request({ url: 'team/add', method: 'post', data: { userIds: userIds, gameId } });

export const editTeamApi = (userId: string, authority: number) => request({ url: 'team/edit', method: 'post', data: { userId: userId, authority, gameId } });

export const quitTeamApi = () => request({ url: 'team/quit', method: 'post', data: { gameId } });

export const unlockTeamApi = (topic: string = '', target?: number) => request({ url: 'team/unlock', method: 'post', data: { gameId, target: target || getCookie('u_id'), topic } });

export const getTeamActionApi = () => request({ url: 'team/action', method: 'get', params: { gameId } });