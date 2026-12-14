declare module '*.scss' {
  const content: any;
  export default content;
}

// eslint-disable-next-line no-unused-vars
interface CustomEvent<T = any> extends Event {
  customData: T;
}