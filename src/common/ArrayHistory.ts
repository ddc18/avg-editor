import { myClone } from ".";
type OperationFn<T> = (_array: T[]) => void;

class ArrayHistory<T> {
  private maxSteps: number; // 最大记录数
  private undoStack: T[][]; // 撤销栈
  private redoStack: T[][]; // 重做栈
  private currentArray: T[]; // 当前数组

  constructor(maxSteps: number = 10) {
    this.maxSteps = maxSteps;
    this.undoStack = [];
    this.redoStack = [];
    this.currentArray = [];
  }

  // 初始化数组
  init(array: T[]): void {
    this.currentArray = myClone(array);
    this.undoStack = [];
    this.redoStack = [];
  }

  // 保存当前状态到历史记录
  private saveState(): void {
    // console.log('-----保存当前状态：', this.currentArray);
    this.undoStack.push(myClone(this.currentArray));
    // console.log('-----undoStack push后：', this.undoStack);
    if (this.undoStack.length > this.maxSteps) {
      this.undoStack.shift(); // 超过最大记录数时移除最旧记录
    }
    this.redoStack = []; // 新操作会清空重做栈
  }

  // 执行操作
  performOperation(newStateOrFn: T[] | OperationFn<T>): void {
    this.saveState(); // 保存当前状态

    if (typeof newStateOrFn === "function") {
      newStateOrFn(this.currentArray);
    } else if (Array.isArray(newStateOrFn)) {
      this.currentArray = [...newStateOrFn];
    } else {
      throw new Error("error");
    }
  }

  // 撤销操作
  undo(): boolean {
    if (this.undoStack.length === 0) return false;
    this.redoStack.push(myClone(this.currentArray)); // 保存当前状态到重做栈
    this.currentArray = this.undoStack.pop() as T[]; // 恢复到上一个状态
    return true;
  }

  // 重做操作
  redo(): boolean {
    if (this.redoStack.length === 0) return false;
    this.undoStack.push(myClone(this.currentArray)); // 保存当前状态到历史栈
    this.currentArray = this.redoStack.pop() as T[]; // 恢复到重做状态
    return true;
  }

  // 获取当前数组状态
  getArray(): T[] {
    return myClone(this.currentArray);
  }

  // 获取撤销栈
  getUndoStack(): T[][] {
    return myClone(this.undoStack);
  }

  // 获取重做栈
  getRedoStack(): T[][] {
    return myClone(this.redoStack);
  }
}

export default ArrayHistory;