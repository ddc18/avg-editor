import { Client } from "@stomp/stompjs";
import SockJS from "sockjs-client";
import { getCookie } from "@/common/index";
import { getURLParams } from "@/common";
import EventEmitter from "eventemitter3";

const gameId = getURLParams().game_id;

// 事件总线（所有组件共享）
export const eventBus = new EventEmitter();

class StompService {
  private static instance: StompService | null = null;
  private stompClient: Client | null = null;
  private subscribedTopics: Set<string> = new Set(); // 记录已订阅的频道
  private pendingSubscriptions: Set<string> = new Set(); // 连接前的待订阅队列
  private isConnected: boolean = false; // STOMP 连接状态

  private constructor() {}

  // 获取单例实例
  public static getInstance(customBaseURL: string): StompService {
    if (!StompService.instance) {
      StompService.instance = new StompService();
      console.log("🚀 初始化 STOMP 服务");
      StompService.instance.connect(customBaseURL);
    }
    return StompService.instance;
  }

  private connect(customBaseURL: string) {
    if (typeof window === "undefined") return; // 仅在浏览器环境下运行

    if (this.stompClient && this.stompClient.active) return;

    const userId = getCookie("u_id");
    const token = getCookie("TOKEN");
    
    const socket = new SockJS(`${customBaseURL}/ws?userId=${userId}&token=${token}`);
    this.stompClient = new Client({
      webSocketFactory: () => socket,
      reconnectDelay: 1000,
      onConnect: () => {
        console.log("✅ STOMP 连接成功！");
        this.isConnected = true; // 标记连接成功
        this.processPendingSubscriptions(); // 连接成功后处理待订阅队列
      },
      onDisconnect: () => {
        console.log("❌ STOMP 断开连接");
        this.isConnected = false;
      },
      onStompError: (error) => console.error("⚠️ STOMP error:", error),
    });

    this.stompClient.activate();
  }

  //  只订阅一次，并通过 eventBus 广播
  public subscribe(topic: string) {
    if (this.subscribedTopics.has(topic)) {
      console.warn(`频道 ${topic} 已订阅，跳过重复订阅`);
      return;
    }

    if (!this.isConnected) {
      console.warn(`🕗 STOMP 未连接，将 ${topic} 加入待订阅队列`);
      this.pendingSubscriptions.add(topic);
      return;
    }

    console.log(`📢 订阅频道: ${topic}${gameId}`);
    this.stompClient?.subscribe(`${topic}${gameId}`, (message) => {
      const data = JSON.parse(message.body);
      eventBus.emit(topic, data); // 通过 EventEmitter 广播消息
    });

    this.subscribedTopics.add(topic);
  }

  private processPendingSubscriptions() {
    console.log("🔄 处理待订阅频道:", Array.from(this.pendingSubscriptions));
    this.pendingSubscriptions.forEach((topic) => this.subscribe(topic));
    this.pendingSubscriptions.clear(); // 清空待订阅队列
  }

  public unsubscribe(topic: string) {
    this.subscribedTopics.delete(topic);
  }

  public disconnect() {
    this.stompClient?.deactivate();
    console.log("🛑 STOMP 连接已断开");
  }
}

export default StompService;