import { Modal } from "antd";
import { HookAPI } from "antd/es/modal/useModal";
import { createContext, useContext } from "react";

export const ModalContext = createContext<{ modal: HookAPI }>({ modal: Modal as any });
/**modal方法hooks */
export const useModalContext = () => useContext(ModalContext);